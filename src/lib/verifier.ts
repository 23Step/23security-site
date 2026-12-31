import type { JwksDocument, ScoreIdentifier, SignedAttestationBundle } from "../types";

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
  computedSha256: string;
  checks: {
    keyFound: boolean;
    digestMatches: boolean;
    ed25519SignatureValid: boolean;
    githubHostedRunner: boolean;
    pinnedOfficialWorkflow: boolean;
    approvedModelBinding: boolean;
  };
  errors: string[];
}

const MODEL_BINDING: Record<string, ScoreIdentifier> = {
  "gemini-neon xhard": "23Sec-V1.0-Gemini",
  "opus 5.6 max": "23Sec-V1.0-Opus",
  "Astra 6.3 max": "23Sec-V1.0-Astra",
};

/**
 * Genuine client-side cryptographic verification executing Web Crypto API
 * (`crypto.subtle.verify("Ed25519", ...)`) directly in the browser.
 */
export async function verifyAttestationInBrowser(
  bundle: SignedAttestationBundle,
  jwks: JwksDocument,
): Promise<BrowserVerificationReport> {
  const errors: string[] = [];
  const key = jwks.keys.find((k) => k.kid === bundle.kid && k.kty === "OKP" && k.crv === "Ed25519");
  const keyFound = Boolean(key);
  if (!keyFound) {
    errors.push(`Signing key "${bundle.kid}" not found in published 23Security JWKS.`);
  }

  const canonical = canonicalJson(bundle.payload);
  const payloadBytes = new TextEncoder().encode(canonical);
  const digestBuf = await crypto.subtle.digest("SHA-256", payloadBytes);
  const computedSha256 = `sha256:${bytesToHex(digestBuf)}`;
  const digestMatches = computedSha256 === bundle.payloadSha256;
  if (!digestMatches) {
    errors.push("Canonical payload SHA-256 digest does not match signed bundle digest.");
  }

  let ed25519SignatureValid = false;
  if (key) {
    try {
      const cryptoKey = await crypto.subtle.importKey(
        "jwk",
        { kty: "OKP", crv: "Ed25519", x: key.x, ext: true },
        { name: "Ed25519" },
        false,
        ["verify"],
      );
      const sigBytes = base64UrlToBytes(bundle.signature);
      ed25519SignatureValid = await crypto.subtle.verify("Ed25519", cryptoKey, sigBytes, payloadBytes);
      if (!ed25519SignatureValid) {
        errors.push("Ed25519 cryptographic signature failed verification — payload has been modified.");
      }
    } catch (err) {
      errors.push(`Web Crypto verification error: ${err instanceof Error ? err.message : String(err)}`);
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
      ed25519SignatureValid &&
      githubHostedRunner &&
      pinnedOfficialWorkflow &&
      approvedModelBinding,
    computedSha256,
    checks: {
      keyFound,
      digestMatches,
      ed25519SignatureValid,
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
