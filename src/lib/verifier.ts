import { ml_dsa87 } from "@noble/post-quantum/ml-dsa.js";
import type {
  BundleSigningAlg,
  JwksDocument,
  LegacyEd25519PublicJwk,
  MlDsa87PublicJwk,
  ScoreIdentifier,
  SignedAttestationBundle,
  SigningPublicJwk,
} from "../types";

const BASE64URL_RE = /^[A-Za-z0-9_-]*$/;

export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJson(item)).join(",")}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(",")}}`;
}

function base64UrlToBytes(input: string): Uint8Array<ArrayBuffer> {
  if (typeof input !== "string" || input.length === 0 || input.length % 4 === 1 || !BASE64URL_RE.test(input)) {
    throw new Error("Invalid base64url encoding");
  }
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (input.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function bytesToHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export interface BrowserVerificationReport {
  valid: boolean;
  algorithm: BundleSigningAlg | string;
  isPostQuantum: boolean;
  legacyWarning?: string;
  computedSha256: string;
  checks: {
    keyFound: boolean;
    digestMatches: boolean;
    signatureValid: boolean;
    githubHostedRunner: boolean;
    pinnedOfficialWorkflow: boolean;
    approvedModelBinding: boolean;
  };
  errors: string[];
}

export interface BrowserVerifyOptions {
  /** Rejects legacy Ed25519 bundles and enforces NIST FIPS 204 ML-DSA-87. */
  requirePqc?: boolean;
}

const MODEL_BINDING: Record<string, ScoreIdentifier> = {
  "gemini-neon xhard": "23Sec-V1.0-Gemini",
  "opus 5.6 max": "23Sec-V1.0-Opus",
  "Astra 6.3 max": "23Sec-V1.0-Astra",
};

/**
 * Genuine client-side post-quantum cryptographic verification executing
 * NIST FIPS 204 ML-DSA-87 (RFC 9964 AKP JWKS) directly in the browser, with
 * read-only legacy verification support for historical Ed25519 bundles.
 */
export async function verifyAttestationInBrowser(
  bundle: SignedAttestationBundle,
  jwks: JwksDocument,
  options: BrowserVerifyOptions = {},
): Promise<BrowserVerificationReport> {
  const errors: string[] = [];
  const alg = bundle.alg;
  const isPostQuantum = alg === "ML-DSA-87";
  let legacyWarning: string | undefined;

  let key: SigningPublicJwk | undefined;
  if (alg === "ML-DSA-87") {
    key = jwks.keys.find(
      (k): k is MlDsa87PublicJwk => k.kid === bundle.kid && k.kty === "AKP" && k.alg === "ML-DSA-87",
    );
  } else if (alg === "EdDSA") {
    key = jwks.keys.find(
      (k): k is LegacyEd25519PublicJwk => k.kid === bundle.kid && k.kty === "OKP" && k.crv === "Ed25519",
    );
    legacyWarning =
      "Legacy Ed25519 (EdDSA) bundle — NIST/NSA deprecated Ed25519 on Dec 30, 2026 (disallowed for new signatures after Dec 31, 2027).";
  } else {
    errors.push(`Unsupported signature algorithm "${String(alg)}". Expected post-quantum ML-DSA-87 (FIPS 204).`);
  }

  const keyFound = Boolean(key);
  if (!keyFound && (alg === "ML-DSA-87" || alg === "EdDSA")) {
    errors.push(`Signing key "${bundle.kid}" (${alg}) not found in published 23Security JWKS.`);
  }

  const canonical = canonicalJson(bundle.payload);
  const payloadBytes = new TextEncoder().encode(canonical);
  const digestBuf = await crypto.subtle.digest("SHA-256", payloadBytes);
  const computedSha256 = `sha256:${bytesToHex(digestBuf)}`;
  const digestMatches = computedSha256 === bundle.payloadSha256;
  if (!digestMatches) {
    errors.push("Canonical payload SHA-256 digest does not match signed bundle digest.");
  }

  let signatureValid = false;
  if (alg === "EdDSA" && options.requirePqc) {
    errors.push("Legacy Ed25519 signature rejected because strict post-quantum mode is enabled.");
  } else if (key) {
    try {
      const sigBytes = base64UrlToBytes(bundle.signature);
      if (key.kty === "AKP" && alg === "ML-DSA-87") {
        const pubBytes = base64UrlToBytes(key.pub);
        if (pubBytes.length !== ml_dsa87.lengths.publicKey) {
          errors.push(`Invalid ML-DSA-87 public key length (${pubBytes.length} bytes).`);
        } else if (sigBytes.length !== ml_dsa87.lengths.signature) {
          errors.push(`Invalid ML-DSA-87 signature length (${sigBytes.length} bytes).`);
        } else {
          signatureValid = ml_dsa87.verify(sigBytes, payloadBytes, pubBytes);
          if (!signatureValid) {
            errors.push("Post-quantum ML-DSA-87 cryptographic signature failed verification — payload has been modified.");
          }
        }
      } else if (key.kty === "OKP" && alg === "EdDSA") {
        const cryptoKey = await crypto.subtle.importKey(
          "jwk",
          { kty: "OKP", crv: "Ed25519", x: key.x, ext: true },
          { name: "Ed25519" },
          false,
          ["verify"],
        );
        signatureValid = await crypto.subtle.verify("Ed25519", cryptoKey, sigBytes, payloadBytes);
        if (!signatureValid) {
          errors.push("Legacy Ed25519 cryptographic signature failed verification — payload has been modified.");
        }
      }
    } catch (err) {
      errors.push(`Cryptographic verification error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  const githubHostedRunner = bundle.payload.oidc?.runnerEnvironment === "github-hosted";
  if (!githubHostedRunner) {
    errors.push("OIDC runner_environment is not an official github-hosted runner.");
  }

  const pinnedOfficialWorkflow =
    typeof bundle.payload.oidc?.jobWorkflowRef === "string" &&
    bundle.payload.oidc.jobWorkflowRef.startsWith(
      "23Step/23security-actions/.github/workflows/23sec-attest.yml@",
    ) &&
    /^[a-f0-9]{40}$/.test(bundle.payload.oidc.jobWorkflowSha ?? "");
  if (!pinnedOfficialWorkflow) {
    errors.push("OIDC job_workflow_ref does not match a pinned official 23Security reusable workflow.");
  }

  const approvedModelBinding = MODEL_BINDING[bundle.payload.modelId] === bundle.payload.scoreIdentifier;
  if (!approvedModelBinding) {
    errors.push("Model ID and 23Sec score identifier binding is invalid.");
  }

  return {
    valid:
      keyFound &&
      digestMatches &&
      signatureValid &&
      githubHostedRunner &&
      pinnedOfficialWorkflow &&
      approvedModelBinding &&
      !(alg === "EdDSA" && options.requirePqc),
    algorithm: alg,
    isPostQuantum,
    ...(legacyWarning ? { legacyWarning } : {}),
    computedSha256,
    checks: {
      keyFound,
      digestMatches,
      signatureValid,
      githubHostedRunner,
      pinnedOfficialWorkflow,
      approvedModelBinding,
    },
    errors,
  };
}

export function buildSingleBadgeDataUri(scoreIdentifier: string, score: number, grade: string): string {
  const accent =
    score >= 900 ? "#10b981" : score >= 830 ? "#22c55e" : score >= 740 ? "#38bdf8" : score >= 620 ? "#f59e0b" : "#ef4444";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="244" height="24">
  <rect width="244" height="24" rx="4" fill="#0f172a"/>
  <rect x="148" width="96" height="24" rx="4" fill="${accent}"/>
  <rect x="148" width="6" height="24" fill="${accent}"/>
  <g font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="11" font-weight="600" text-anchor="middle">
    <text x="74" y="16" fill="#e2e8f0">${scoreIdentifier}</text>
    <text x="196" y="16" fill="#020617">${score}/950 (${grade})</text>
  </g>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function buildSummaryBadgeDataUri(
  companyName: string,
  entries: Array<{ scoreIdentifier: string; score: number; grade: string }>,
): string {
  const colW = 132;
  const headW = 158;
  const totalW = headW + entries.length * colW;
  const cols = entries
    .map((e, i) => {
      const x = headW + i * colW;
      const accent =
        e.score >= 900 ? "#10b981" : e.score >= 830 ? "#22c55e" : e.score >= 740 ? "#38bdf8" : "#f59e0b";
      const shortName = e.scoreIdentifier.replace("23Sec-V1.0-", "");
      return `<g transform="translate(${x},0)">
      <rect width="${colW}" height="34" fill="#0f172a" stroke="#1e293b"/>
      <text x="${colW / 2}" y="13" fill="#94a3b8" font-size="9" text-anchor="middle">${shortName} V1.0</text>
      <text x="${colW / 2}" y="27" fill="${accent}" font-size="12" font-weight="700" text-anchor="middle">${e.score} · ${e.grade}</text>
    </g>`;
    })
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="34">
  <rect width="${totalW}" height="34" rx="5" fill="#020617"/>
  <g font-family="ui-monospace,SFMono-Regular,Menlo,monospace">
    <text x="12" y="14" fill="#38bdf8" font-size="9" font-weight="700">23SECURITY ATTESTED</text>
    <text x="12" y="27" fill="#f8fafc" font-size="11" font-weight="600">${companyName.slice(0, 22)}</text>
    ${cols}
  </g>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
