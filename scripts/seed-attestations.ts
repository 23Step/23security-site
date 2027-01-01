import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { webcrypto } from "node:crypto";
import { ml_dsa87 } from "@noble/post-quantum/ml-dsa.js";
import { TESTING_PROFILES, computePromptDigest } from "../../23security-actions/src/profiles.js";
import { compute23SecScore } from "../../23security-actions/src/scoring.js";
import { canonicalJson } from "../../23security-actions/src/crypto.js";

const subtle = webcrypto.subtle;

function bytesToHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function bytesToBase64Url(buf: ArrayBuffer | Uint8Array): string {
  const arr = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength).toString("base64url");
}

interface SeedCompanyConfig {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  industry: string;
  headquarters: string;
  website: string;
  securityContactEmail: string;
  securityPolicyUrl: string;
  githubOrgUrl: string;
  owners: string[];
  repositoryId: string;
  visibility: "public" | "invite_only";
  trustCenterLinks: Array<{ label: string; url: string }>;
  runs: Array<{
    runId: string;
    commitSha: string;
    attestedAt: string;
    profiles: string[];
    filesAnalyzed: number;
    totalBytesAnalyzed: number;
    models: {
      gemini: { critical: number; high: number; medium: number; low: number; info: number; coverage: number; inTok: number; outTok: number };
      opus: { critical: number; high: number; medium: number; low: number; info: number; coverage: number; inTok: number; outTok: number };
      astra: { critical: number; high: number; medium: number; low: number; info: number; coverage: number; inTok: number; outTok: number };
    };
  }>;
}

const COMPANIES: SeedCompanyConfig[] = [
  {
    slug: "23pass",
    name: "23Pass Pty Ltd",
    tagline: "Sovereign Australian Identity & Phishing-Resistant Passkey Federation",
    description:
      "23Pass provides sovereign Australian identity verification, OIDC 1.0 + PKCE S256 enterprise federation, and hardware-bound passkey authentication built for regulated financial, legal, and government workloads.",
    industry: "Identity & Access Management",
    headquarters: "Sydney, Australia",
    website: "https://23pass.com.au",
    securityContactEmail: "security@23pass.com.au",
    securityPolicyUrl: "https://23pass.com.au/security",
    githubOrgUrl: "https://github.com/23Step",
    owners: ["konradjanica"],
    repositoryId: "884120319",
    visibility: "public",
    trustCenterLinks: [
      { label: "Security Architecture", url: "https://23pass.com.au/security" },
      { label: "Status & Uptime", url: "https://status.23pass.com.au" },
    ],
    runs: [
      {
        runId: "run_23pass_001",
        commitSha: "4f21a9e7c3b810d4e29a8f1203b9c4d7e1a05211",
        attestedAt: "2026-09-14T04:12:00.000Z",
        profiles: ["crest", "soc2-type2", "owasp-asvs"],
        filesAnalyzed: 284,
        totalBytesAnalyzed: 1248000,
        models: {
          gemini: { critical: 0, high: 1, medium: 2, low: 4, info: 6, coverage: 92, inTok: 142000, outTok: 9200 },
          opus: { critical: 0, high: 1, medium: 3, low: 3, info: 5, coverage: 91, inTok: 142000, outTok: 10100 },
          astra: { critical: 0, high: 1, medium: 2, low: 5, info: 4, coverage: 92, inTok: 142000, outTok: 8800 },
        },
      },
      {
        runId: "run_23pass_002",
        commitSha: "91b7c2e4a8d105f6e3c91a2048b7d5e2f9c01322",
        attestedAt: "2026-10-22T06:40:00.000Z",
        profiles: ["crest", "fedramp-3pao", "soc2-type2", "iso-27001", "owasp-asvs"],
        filesAnalyzed: 312,
        totalBytesAnalyzed: 1394000,
        models: {
          gemini: { critical: 0, high: 0, medium: 2, low: 3, info: 4, coverage: 95, inTok: 168000, outTok: 11400 },
          opus: { critical: 0, high: 0, medium: 3, low: 2, info: 5, coverage: 94, inTok: 168000, outTok: 12200 },
          astra: { critical: 0, high: 0, medium: 2, low: 3, info: 3, coverage: 95, inTok: 168000, outTok: 10700 },
        },
      },
      {
        runId: "run_23pass_003",
        commitSha: "c83e1f9b20a47d6c5e18b49023f7a1d6c8e94433",
        attestedAt: "2026-11-28T03:18:00.000Z",
        profiles: ["crest", "fedramp-3pao", "soc2-type2", "iso-27001", "owasp-asvs", "owasp-llm-agentic"],
        filesAnalyzed: 336,
        totalBytesAnalyzed: 1482000,
        models: {
          gemini: { critical: 0, high: 0, medium: 1, low: 2, info: 3, coverage: 97, inTok: 184000, outTok: 12800 },
          opus: { critical: 0, high: 0, medium: 1, low: 3, info: 4, coverage: 96, inTok: 184000, outTok: 13500 },
          astra: { critical: 0, high: 0, medium: 1, low: 2, info: 2, coverage: 97, inTok: 184000, outTok: 11900 },
        },
      },
      {
        runId: "run_23pass_004",
        commitSha: "e7d92b4a10f8c3e5a6b9012d4e8f7c3a5b109944",
        attestedAt: "2026-12-29T08:05:00.000Z",
        profiles: ["crest", "fedramp-3pao", "soc2-type2", "iso-27001", "owasp-asvs", "owasp-llm-agentic"],
        filesAnalyzed: 348,
        totalBytesAnalyzed: 1521000,
        models: {
          gemini: { critical: 0, high: 0, medium: 0, low: 2, info: 2, coverage: 99, inTok: 192000, outTok: 13100 },
          opus: { critical: 0, high: 0, medium: 1, low: 1, info: 3, coverage: 98, inTok: 192000, outTok: 14200 },
          astra: { critical: 0, high: 0, medium: 0, low: 3, info: 2, coverage: 98, inTok: 192000, outTok: 12600 },
        },
      },
    ],
  },
  {
    slug: "23vault",
    name: "23Vault",
    tagline: "Sovereign Encrypted Document Vault & Anti-Fraud AU Bank Details Exchange",
    description:
      "Envelope AES-256-GCM encrypted file delivery, watermarked read-only document rooms, and verified Australian BSB/account exchange backed by isolated Sydney cloud infrastructure.",
    industry: "Encrypted Data Rooms & LegalTech",
    headquarters: "Sydney, Australia",
    website: "https://www.23vault.com.au",
    securityContactEmail: "security@23vault.com.au",
    securityPolicyUrl: "https://www.23vault.com.au/security",
    githubOrgUrl: "https://github.com/23Step",
    owners: ["konradjanica"],
    repositoryId: "884120987",
    visibility: "public",
    trustCenterLinks: [
      { label: "Encryption Whitepaper", url: "https://www.23vault.com.au/security" },
    ],
    runs: [
      {
        runId: "run_23vault_001",
        commitSha: "2a91e4c8b7f031d5a6e842c9b0f1d3e5a7c92011",
        attestedAt: "2026-10-18T02:30:00.000Z",
        profiles: ["crest", "iso-27001", "owasp-asvs"],
        filesAnalyzed: 198,
        totalBytesAnalyzed: 892000,
        models: {
          gemini: { critical: 0, high: 0, medium: 2, low: 3, info: 4, coverage: 94, inTok: 112000, outTok: 8100 },
          opus: { critical: 0, high: 0, medium: 1, low: 3, info: 3, coverage: 96, inTok: 112000, outTok: 8900 },
          astra: { critical: 0, high: 0, medium: 2, low: 4, info: 5, coverage: 93, inTok: 112000, outTok: 7900 },
        },
      },
      {
        runId: "run_23vault_002",
        commitSha: "5c14d7f9e2a840b6c3d915e7a2f4b8c6d0e13122",
        attestedAt: "2026-12-27T11:20:00.000Z",
        profiles: ["crest", "soc2-type2", "iso-27001", "owasp-asvs", "nis2"],
        filesAnalyzed: 224,
        totalBytesAnalyzed: 1012000,
        models: {
          gemini: { critical: 0, high: 0, medium: 1, low: 1, info: 2, coverage: 98, inTok: 128000, outTok: 9400 },
          opus: { critical: 0, high: 0, medium: 0, low: 2, info: 2, coverage: 99, inTok: 128000, outTok: 10200 },
          astra: { critical: 0, high: 0, medium: 1, low: 2, info: 3, coverage: 97, inTok: 128000, outTok: 8900 },
        },
      },
    ],
  },
  {
    slug: "aegis-pay",
    name: "AegisPay Financial",
    tagline: "Real-Time Cross-Border Settlement Rails & Tokenized Card Infrastructure",
    description:
      "API-first institutional settlement and card issuing platform operating across EU, UK, and APAC corridors with strict CDE isolation and automated threat-led resilience testing.",
    industry: "Payments & Financial Infrastructure",
    headquarters: "London, United Kingdom",
    website: "https://aegispay.example.com",
    securityContactEmail: "secops@aegispay.example.com",
    securityPolicyUrl: "https://aegispay.example.com/security",
    githubOrgUrl: "https://github.com/aegispay-example",
    owners: ["aegis-secops"],
    repositoryId: "741902331",
    visibility: "public",
    trustCenterLinks: [
      { label: "PCI DSS Attestation Scope", url: "https://aegispay.example.com/pci" },
      { label: "DORA Resilience Portal", url: "https://aegispay.example.com/dora" },
    ],
    runs: [
      {
        runId: "run_aegis_001",
        commitSha: "7d3e9a1c5b824f60e1d4a7b9c2f5e8a1d3b64011",
        attestedAt: "2026-10-05T15:10:00.000Z",
        profiles: ["pci-dss-qsa", "tiber-eu", "dora-tlpt", "cbest", "star-fs"],
        filesAnalyzed: 412,
        totalBytesAnalyzed: 1840000,
        models: {
          gemini: { critical: 0, high: 1, medium: 2, low: 3, info: 4, coverage: 92, inTok: 215000, outTok: 14100 },
          opus: { critical: 0, high: 0, medium: 3, low: 2, info: 5, coverage: 94, inTok: 215000, outTok: 15800 },
          astra: { critical: 0, high: 0, medium: 2, low: 2, info: 3, coverage: 95, inTok: 215000, outTok: 13700 },
        },
      },
      {
        runId: "run_aegis_002",
        commitSha: "8e4f0b2d6c935a71f2e5b8c0d3a6f9b2e4c75122",
        attestedAt: "2026-12-21T17:45:00.000Z",
        profiles: ["pci-dss-qsa", "tiber-eu", "dora-tlpt", "cbest", "star-fs", "icast"],
        filesAnalyzed: 438,
        totalBytesAnalyzed: 1924000,
        models: {
          gemini: { critical: 0, high: 0, medium: 2, low: 3, info: 2, coverage: 95, inTok: 229000, outTok: 14900 },
          opus: { critical: 0, high: 0, medium: 1, low: 3, info: 4, coverage: 96, inTok: 229000, outTok: 16200 },
          astra: { critical: 0, high: 0, medium: 0, low: 2, info: 3, coverage: 99, inTok: 229000, outTok: 14400 },
        },
      },
    ],
  },
  {
    slug: "kestrel-gov",
    name: "Kestrel Sovereign GovCloud",
    tagline: "Zero-Trust Citizen Digital Services & Regulated Public-Sector Platform",
    description:
      "Hardened public-sector application fabric designed for federal and parliamentary agencies with FIPS-compliant cryptography, strict boundary isolation, and continuous NIST/NCSC assurance.",
    industry: "GovTech & Public Sector Cloud",
    headquarters: "Canberra, Australia",
    website: "https://kestrelgov.example.com",
    securityContactEmail: "security@kestrelgov.example.com",
    securityPolicyUrl: "https://kestrelgov.example.com/security",
    githubOrgUrl: "https://github.com/kestrelgov-example",
    owners: ["kestrel-sec"],
    repositoryId: "659812440",
    visibility: "public",
    trustCenterLinks: [
      { label: "Compliance & Controls", url: "https://kestrelgov.example.com/controls" },
    ],
    runs: [
      {
        runId: "run_kestrel_001",
        commitSha: "1b5c8d2e9f043a67b8c1d4e7f0a3b6c9d2e56011",
        attestedAt: "2026-11-12T05:00:00.000Z",
        profiles: ["fedramp-3pao", "ncsc-check", "nist-sp-800-115", "nis2"],
        filesAnalyzed: 305,
        totalBytesAnalyzed: 1320000,
        models: {
          gemini: { critical: 0, high: 0, medium: 2, low: 2, info: 3, coverage: 96, inTok: 164000, outTok: 10900 },
          opus: { critical: 0, high: 0, medium: 2, low: 3, info: 4, coverage: 95, inTok: 164000, outTok: 11800 },
          astra: { critical: 0, high: 0, medium: 3, low: 2, info: 3, coverage: 94, inTok: 164000, outTok: 10400 },
        },
      },
      {
        runId: "run_kestrel_002",
        commitSha: "3d7e0f4a1b265c89d0e3f6a9b2c5d8e1f4a77122",
        attestedAt: "2026-12-26T04:15:00.000Z",
        profiles: ["fedramp-3pao", "ncsc-check", "nist-sp-800-115", "nis2", "iso-27001"],
        filesAnalyzed: 319,
        totalBytesAnalyzed: 1378000,
        models: {
          gemini: { critical: 0, high: 0, medium: 1, low: 2, info: 2, coverage: 97, inTok: 171000, outTok: 11300 },
          opus: { critical: 0, high: 0, medium: 1, low: 3, info: 3, coverage: 96, inTok: 171000, outTok: 12100 },
          astra: { critical: 0, high: 0, medium: 2, low: 1, info: 2, coverage: 96, inTok: 171000, outTok: 10900 },
        },
      },
    ],
  },
  {
    slug: "meridian-health",
    name: "Meridian Clinical Cloud",
    tagline: "HIPAA-Aligned FHIR Interoperability & Zero-Leakage ePHI Exchange",
    description:
      "Clinical telemetry and HL7/FHIR data routing platform serving hospital networks with automated authorization boundary verification and strict ePHI redaction across all pipelines.",
    industry: "HealthTech & Clinical Data",
    headquarters: "Boston, United States",
    website: "https://meridianhealth.example.com",
    securityContactEmail: "security@meridianhealth.example.com",
    securityPolicyUrl: "https://meridianhealth.example.com/security",
    githubOrgUrl: "https://github.com/meridianhealth-example",
    owners: ["meridian-appsec"],
    repositoryId: "512093847",
    visibility: "public",
    trustCenterLinks: [
      { label: "HIPAA Safeguards", url: "https://meridianhealth.example.com/hipaa" },
    ],
    runs: [
      {
        runId: "run_meridian_001",
        commitSha: "6a1b4c7d0e3f2a5b8c1d4e7f0a3b6c9d2e5f8011",
        attestedAt: "2026-11-04T19:00:00.000Z",
        profiles: ["hipaa", "soc2-type2", "owasp-asvs"],
        filesAnalyzed: 265,
        totalBytesAnalyzed: 1140000,
        models: {
          gemini: { critical: 0, high: 1, medium: 2, low: 2, info: 4, coverage: 93, inTok: 138000, outTok: 9500 },
          opus: { critical: 0, high: 1, medium: 3, low: 3, info: 3, coverage: 91, inTok: 138000, outTok: 10400 },
          astra: { critical: 0, high: 1, medium: 2, low: 3, info: 2, coverage: 92, inTok: 138000, outTok: 9100 },
        },
      },
      {
        runId: "run_meridian_002",
        commitSha: "9d4e7f0a3b6c5d8e1f4a7b0c3d6e9f2a5b8c9122",
        attestedAt: "2026-12-19T21:30:00.000Z",
        profiles: ["hipaa", "soc2-type2", "iso-27001", "owasp-asvs"],
        filesAnalyzed: 278,
        totalBytesAnalyzed: 1196000,
        models: {
          gemini: { critical: 0, high: 0, medium: 2, low: 3, info: 3, coverage: 95, inTok: 145000, outTok: 9900 },
          opus: { critical: 0, high: 0, medium: 3, low: 3, info: 4, coverage: 94, inTok: 145000, outTok: 10700 },
          astra: { critical: 0, high: 0, medium: 2, low: 4, info: 2, coverage: 95, inTok: 145000, outTok: 9400 },
        },
      },
    ],
  },
  {
    slug: "solaris-agents",
    name: "Solaris Agentic Systems",
    tagline: "Enterprise MCP Tool Orchestration & Guardrailed AI Workflow Runtime",
    description:
      "Multi-agent enterprise automation engine focused on deterministic tool sandboxing, prompt-injection defense, and zero-exfiltration MCP boundaries.",
    industry: "AI Infrastructure & Agentic Security",
    headquarters: "Melbourne, Australia",
    website: "https://solarisagents.example.com",
    securityContactEmail: "security@solarisagents.example.com",
    securityPolicyUrl: "https://solarisagents.example.com/security",
    githubOrgUrl: "https://github.com/solaris-example",
    owners: ["solaris-sec"],
    repositoryId: "440192837",
    visibility: "public",
    trustCenterLinks: [
      { label: "Agentic Threat Model", url: "https://solarisagents.example.com/threat-model" },
    ],
    runs: [
      {
        runId: "run_solaris_001",
        commitSha: "b2c5d8e1f4a790b3c6d9e2f5a8b1c4d7e0f30011",
        attestedAt: "2026-12-23T09:15:00.000Z",
        profiles: ["owasp-llm-agentic", "owasp-asvs", "crest", "icast"],
        filesAnalyzed: 184,
        totalBytesAnalyzed: 780000,
        models: {
          gemini: { critical: 0, high: 1, medium: 1, low: 3, info: 4, coverage: 94, inTok: 108000, outTok: 8300 },
          opus: { critical: 0, high: 1, medium: 2, low: 4, info: 5, coverage: 91, inTok: 108000, outTok: 9100 },
          astra: { critical: 0, high: 0, medium: 3, low: 3, info: 3, coverage: 95, inTok: 108000, outTok: 8100 },
        },
      },
    ],
  },
  // Invite-Only company — EXCLUDED from public leaderboard & search engines, accessible ONLY via Edge Invite Gate!
  {
    slug: "meridian-defense",
    name: "Meridian Sovereign Defense",
    tagline: "Invite-Only Defense & Critical Infrastructure Telemetry Platform",
    description:
      "Restricted defense supply-chain security platform operating in Invite-Only mode. Cryptographic 23Sec attestations are strictly scoped to invited buyers, auditors, and sovereign procurement teams.",
    industry: "Defense & Critical Infrastructure",
    headquarters: "Canberra, Australia",
    website: "https://meridiandefense.example.com",
    securityContactEmail: "clearance-sec@meridiandefense.example.com",
    securityPolicyUrl: "https://meridiandefense.example.com/security",
    githubOrgUrl: "https://github.com/meridian-defense-example",
    owners: ["meridian-ciso"],
    repositoryId: "900112233",
    visibility: "invite_only",
    trustCenterLinks: [],
    runs: [
      {
        runId: "run_mdef_001",
        commitSha: "f9e8d7c6b5a43210fedcba9876543210abcdef12",
        attestedAt: "2026-12-30T01:00:00.000Z",
        profiles: ["fedramp-3pao", "ncsc-check", "nist-sp-800-115", "tiber-eu", "owasp-asvs"],
        filesAnalyzed: 392,
        totalBytesAnalyzed: 1710000,
        models: {
          gemini: { critical: 0, high: 0, medium: 1, low: 1, info: 2, coverage: 98, inTok: 204000, outTok: 13800 },
          opus: { critical: 0, high: 0, medium: 1, low: 2, info: 2, coverage: 97, inTok: 204000, outTok: 14500 },
          astra: { critical: 0, high: 0, medium: 0, low: 2, info: 3, coverage: 99, inTok: 204000, outTok: 13200 },
        },
      },
    ],
  },
];

async function main(): Promise<void> {
  const root = process.cwd();
  let kid = process.env.SEED_KEY_ID || "23sec-mldsa87-2027-v1";

  // Use provided NIST FIPS 204 ML-DSA-87 RFC 9964 AKP private JWK when syncing with live platform JWKS,
  // otherwise generate a fresh ML-DSA-87 keypair.
  let secretKey: Uint8Array;
  let publicKey: Uint8Array;
  if (process.env.SEED_PRIVATE_KEY_JWK) {
    const privJwk = JSON.parse(process.env.SEED_PRIVATE_KEY_JWK) as {
      kty?: string;
      alg?: string;
      priv?: string;
      kid?: string;
    };
    if (privJwk.kty !== "AKP" || privJwk.alg !== "ML-DSA-87" || !privJwk.priv) {
      throw new Error(
        `SEED_PRIVATE_KEY_JWK must be an RFC 9964 AKP ML-DSA-87 private JWK (received kty=${String(privJwk.kty)}, alg=${String(privJwk.alg)}).`,
      );
    }
    if (privJwk.kid) {
      kid = privJwk.kid;
    }
    const privBytes = new Uint8Array(Buffer.from(privJwk.priv, "base64url"));
    const seedLen = ml_dsa87.lengths.seed ?? 32;
    if (privBytes.length === seedLen) {
      const kp = ml_dsa87.keygen(privBytes);
      secretKey = kp.secretKey;
      publicKey = kp.publicKey;
    } else if (privBytes.length === ml_dsa87.lengths.secretKey) {
      secretKey = privBytes;
      publicKey = ml_dsa87.getPublicKey(secretKey);
    } else {
      throw new Error(
        `Invalid ML-DSA-87 priv length: expected ${seedLen}-byte seed or ${ml_dsa87.lengths.secretKey}-byte secret key, got ${privBytes.length}.`,
      );
    }
  } else {
    const seed = new Uint8Array(ml_dsa87.lengths.seed ?? 32);
    webcrypto.getRandomValues(seed);
    const kp = ml_dsa87.keygen(seed);
    secretKey = kp.secretKey;
    publicKey = kp.publicKey;
  }

  const jwksDoc = {
    keys: [
      {
        kty: "AKP" as const,
        alg: "ML-DSA-87" as const,
        pub: bytesToBase64Url(publicKey),
        kid,
        use: "sig" as const,
      },
    ],
  };

  // Build profiles catalog with deterministic SHA-256 prompt digests
  const profileMap = new Map(TESTING_PROFILES.map((p) => [p.id, p]));
  const profilesCatalog = TESTING_PROFILES.map((p) => ({
    ...p,
    promptDigest: computePromptDigest(p),
  }));

  mkdirSync(join(root, "data"), { recursive: true });
  mkdirSync(join(root, "src", "data"), { recursive: true });
  mkdirSync(join(root, "public", ".well-known"), { recursive: true });
  mkdirSync(join(root, "worker", "data"), { recursive: true });

  writeFileSync(join(root, "data", "jwks.json"), `${JSON.stringify(jwksDoc, null, 2)}\n`);
  writeFileSync(join(root, "src", "data", "jwks.json"), `${JSON.stringify(jwksDoc, null, 2)}\n`);
  writeFileSync(join(root, "public", ".well-known", "23sec-jwks.json"), `${JSON.stringify(jwksDoc, null, 2)}\n`);

  writeFileSync(join(root, "data", "profiles-catalog.json"), `${JSON.stringify(profilesCatalog, null, 2)}\n`);
  writeFileSync(join(root, "src", "data", "profiles-catalog.json"), `${JSON.stringify(profilesCatalog, null, 2)}\n`);

  const publicDirectoryEntries: Array<Record<string, unknown>> = [];
  const inviteOnlyRecords: Record<string, unknown> = {};

  for (const company of COMPANIES) {
    const signedRuns = [];
    for (const run of company.runs) {
      const profObjects = run.profiles.map((id) => {
        const p = profileMap.get(id)!;
        return {
          profileId: p.id,
          version: p.version,
          promptDigest: computePromptDigest(p),
          rigorWeight: p.rigorWeight,
        };
      });
      const avgRigor = profObjects.reduce((a, b) => a + b.rigorWeight, 0) / profObjects.length;

      const modelDefs = [
        { key: "gemini" as const, modelId: "gemini-neon xhard" as const, scoreIdentifier: "23Sec-V1.0-Gemini" as const },
        { key: "opus" as const, modelId: "opus 5.6 max" as const, scoreIdentifier: "23Sec-V1.0-Opus" as const },
        { key: "astra" as const, modelId: "Astra 6.3 max" as const, scoreIdentifier: "23Sec-V1.0-Astra" as const },
      ];

      const bundles = [];
      for (const m of modelDefs) {
        const stats = run.models[m.key];
        const severityCounts = {
          critical: stats.critical,
          high: stats.high,
          medium: stats.medium,
          low: stats.low,
          info: stats.info,
        };
        const computed = compute23SecScore({
          severityCounts,
          domainCoverageScore: stats.coverage,
          averageRigorWeight: avgRigor,
        });

        const payload = {
          runId: run.runId,
          companySlug: company.slug,
          repositoryId: company.repositoryId,
          commitSha: run.commitSha,
          actionVersion: "v1.0.0",
          scoreIdentifier: m.scoreIdentifier,
          modelId: m.modelId,
          score: computed.score,
          maxScore: 950 as const,
          grade: computed.grade,
          severityCounts,
          domainCoverageScore: stats.coverage,
          tokenUsage: {
            inputTokens: stats.inTok,
            outputTokens: stats.outTok,
            totalTokens: stats.inTok + stats.outTok,
          },
          profiles: profObjects.map((p) => ({
            profileId: p.profileId,
            version: p.version,
            promptDigest: p.promptDigest,
          })),
          oidc: {
            issuer: "https://token.actions.githubusercontent.com",
            repositoryId: company.repositoryId,
            sha: run.commitSha,
            jobWorkflowRef: "23Step/23security-actions/.github/workflows/23sec-attest.yml@refs/tags/v1.0.0",
            jobWorkflowSha: "71c9a0e4b8d2f6135a9c0e4b8d2f6135a9c0e4b8",
            runnerEnvironment: "github-hosted" as const,
            jti: `jti_${run.runId}_${m.key}`,
          },
          attestedAt: run.attestedAt,
        };

        const canonical = canonicalJson(payload);
        const payloadBytes = new TextEncoder().encode(canonical);
        const digestHex = bytesToHex(await subtle.digest("SHA-256", payloadBytes));
        const sigBytes = ml_dsa87.sign(payloadBytes, secretKey);

        bundles.push({
          bundleVersion: "23sec.signed-bundle.v1" as const,
          kid,
          alg: "ML-DSA-87" as const,
          payload,
          payloadSha256: `sha256:${digestHex}`,
          signature: bytesToBase64Url(sigBytes),
        });
      }

      signedRuns.push({
        runId: run.runId,
        commitSha: run.commitSha,
        actionVersion: "v1.0.0",
        attestedAt: run.attestedAt,
        scopeStats: {
          filesAnalyzed: run.filesAnalyzed,
          totalBytesAnalyzed: run.totalBytesAnalyzed,
        },
        profiles: profObjects.map((p) => p.profileId),
        bundles,
      });
    }

    const profileJson = {
      slug: company.slug,
      name: company.name,
      tagline: company.tagline,
      description: company.description,
      industry: company.industry,
      headquarters: company.headquarters,
      website: company.website,
      securityContactEmail: company.securityContactEmail,
      securityPolicyUrl: company.securityPolicyUrl,
      githubOrgUrl: company.githubOrgUrl,
      trustCenterLinks: company.trustCenterLinks,
    };

    const ownersJson = {
      slug: company.slug,
      authorizedGitHubUsers: company.owners,
    };

    const attestationsJson = {
      companySlug: company.slug,
      companyName: company.name,
      visibility: company.visibility,
      latestRunId: signedRuns[signedRuns.length - 1]!.runId,
      runs: signedRuns,
    };

    if (company.visibility === "public") {
      const compDir = join(root, "data", "companies", company.slug);
      mkdirSync(compDir, { recursive: true });
      writeFileSync(join(compDir, "profile.json"), `${JSON.stringify(profileJson, null, 2)}\n`);
      writeFileSync(join(compDir, "owners.json"), `${JSON.stringify(ownersJson, null, 2)}\n`);
      writeFileSync(join(compDir, "attestations.json"), `${JSON.stringify(attestationsJson, null, 2)}\n`);

      publicDirectoryEntries.push({
        profile: profileJson,
        attestations: attestationsJson,
      });
    } else {
      // Strictly kept OUT of the public static directory and public leaderboard!
      inviteOnlyRecords[company.slug] = {
        profile: profileJson,
        attestations: attestationsJson,
      };
    }
  }

  writeFileSync(
    join(root, "src", "data", "public-companies.json"),
    `${JSON.stringify(publicDirectoryEntries, null, 2)}\n`,
  );
  writeFileSync(
    join(root, "worker", "data", "public-badges-index.json"),
    `${JSON.stringify(
      publicDirectoryEntries.map((entry) => {
        const att = entry.attestations as {
          companySlug: string;
          companyName: string;
          runs: Array<{ bundles: Array<{ payload: { scoreIdentifier: string; score: number; grade: string } }> }>;
        };
        const latest = att.runs[att.runs.length - 1]!;
        return {
          slug: att.companySlug,
          name: att.companyName,
          scores: latest.bundles.map((b) => ({
            scoreIdentifier: b.payload.scoreIdentifier,
            score: b.payload.score,
            grade: b.payload.grade,
          })),
        };
      }),
      null,
      2,
    )}\n`,
  );
  writeFileSync(
    join(root, "worker", "data", "invite-only-demo.json"),
    `${JSON.stringify(inviteOnlyRecords, null, 2)}\n`,
  );

  console.log(
    `Seeded ${publicDirectoryEntries.length} public companies & ${Object.keys(inviteOnlyRecords).length} Invite-Only company with NIST FIPS 204 ML-DSA-87 signatures (kid=${kid}).`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
