export type ScoreIdentifier =
  | "23Sec-V1.0-Gemini"
  | "23Sec-V1.0-Opus"
  | "23Sec-V1.0-Astra";

export type ApprovedModelId =
  | "gemini-neon xhard"
  | "opus 5.6 max"
  | "Astra 6.3 max";

export type SecGrade = "A+" | "A" | "B" | "C" | "D" | "F";

export interface SeverityCounts {
  critical: number;
  high: number;
  medium: number;
  low: number;
  info: number;
}

export type BundleSigningAlg = "ML-DSA-87" | "EdDSA";

export interface SignedAttestationBundle {
  bundleVersion: "23sec.signed-bundle.v1";
  kid: string;
  alg: BundleSigningAlg;
  payload: {
    runId: string;
    companySlug: string;
    repositoryId: string;
    commitSha: string;
    actionVersion: string;
    scoreIdentifier: ScoreIdentifier;
    modelId: ApprovedModelId;
    score: number;
    maxScore: 950;
    grade: SecGrade;
    severityCounts: SeverityCounts;
    domainCoverageScore: number;
    tokenUsage: {
      inputTokens: number;
      outputTokens: number;
      totalTokens: number;
    };
    profiles: Array<{
      profileId: string;
      version: string;
      promptDigest: string;
    }>;
    oidc: {
      issuer: string;
      repositoryId: string;
      sha: string;
      jobWorkflowRef: string;
      jobWorkflowSha: string;
      runnerEnvironment: "github-hosted";
      jti: string;
    };
    attestedAt: string;
  };
  payloadSha256: string;
  signature: string;
}

export interface CompanyRunRecord {
  runId: string;
  commitSha: string;
  actionVersion: string;
  attestedAt: string;
  scopeStats: {
    filesAnalyzed: number;
    totalBytesAnalyzed: number;
  };
  profiles: string[];
  bundles: SignedAttestationBundle[];
}

export interface CompanyProfile {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  industry: string;
  headquarters: string;
  website: string;
  logoPath?: string;
  securityContactEmail: string;
  securityPolicyUrl?: string;
  githubOrgUrl?: string;
  trustCenterLinks: Array<{ label: string; url: string }>;
}

export interface CompanyAttestations {
  companySlug: string;
  companyName: string;
  visibility: "public" | "invite_only";
  latestRunId: string;
  runs: CompanyRunRecord[];
}

export interface CompanyRecord {
  profile: CompanyProfile;
  attestations: CompanyAttestations;
}

export interface TestingProfileCatalogEntry {
  id: string;
  name: string;
  category: string;
  version: string;
  focusArea: string;
  methodologyDisclaimer: string;
  rigorWeight: number;
  controlDomains: string[];
  systemPrompt: string;
  assessmentPrompt: string;
  githubPromptPath: string;
  promptDigest: string;
}

export interface MlDsa87PublicJwk {
  kty: "AKP";
  alg: "ML-DSA-87";
  pub: string;
  kid: string;
  use?: "sig";
}

export interface LegacyEd25519PublicJwk {
  kty: "OKP";
  crv: "Ed25519";
  x: string;
  kid: string;
  use?: "sig";
  alg?: "EdDSA";
}

export type SigningPublicJwk = MlDsa87PublicJwk | LegacyEd25519PublicJwk;

export interface JwksDocument {
  keys: SigningPublicJwk[];
}

export const MODEL_META: Readonly<
  Record<
    ScoreIdentifier,
    {
      scoreIdentifier: ScoreIdentifier;
      modelId: ApprovedModelId;
      shortName: string;
      color: string;
      bgSoft: string;
      borderSoft: string;
    }
  >
> = {
  "23Sec-V1.0-Gemini": {
    scoreIdentifier: "23Sec-V1.0-Gemini",
    modelId: "gemini-neon xhard",
    shortName: "Gemini",
    color: "#38bdf8",
    bgSoft: "rgba(56, 189, 248, 0.10)",
    borderSoft: "rgba(56, 189, 248, 0.30)",
  },
  "23Sec-V1.0-Opus": {
    scoreIdentifier: "23Sec-V1.0-Opus",
    modelId: "opus 5.6 max",
    shortName: "Opus",
    color: "#f59e0b",
    bgSoft: "rgba(245, 158, 11, 0.10)",
    borderSoft: "rgba(245, 158, 11, 0.30)",
  },
  "23Sec-V1.0-Astra": {
    scoreIdentifier: "23Sec-V1.0-Astra",
    modelId: "Astra 6.3 max",
    shortName: "Astra",
    color: "#a78bfa",
    bgSoft: "rgba(167, 139, 250, 0.10)",
    borderSoft: "rgba(167, 139, 250, 0.30)",
  },
};

export const ORDERED_SCORE_IDS: readonly ScoreIdentifier[] = [
  "23Sec-V1.0-Gemini",
  "23Sec-V1.0-Opus",
  "23Sec-V1.0-Astra",
];
