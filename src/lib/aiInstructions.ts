export type AiInstructionFormat = "prompt" | "agents" | "cursor";
export type VisibilityMode = "public" | "invite_only";

export interface DynamicAiConfig {
  companySlug: string;
  repository?: string;
  profiles: string[];
  models: string[];
  visibility: VisibilityMode;
  require23Pass?: boolean;
  includeBadges?: boolean;
  format?: AiInstructionFormat;
}

export interface ProfileDigestInfo {
  id: string;
  name: string;
  category: string;
  version: string;
  promptDigest: string;
}

export const STRIPE_PAYMENT_LINK_URL = "https://buy.stripe.com/9B6bIU2F8aOl4rEazSfjG00";

const APPROVED_MODELS = [
  { id: "gemini-neon xhard", scoreId: "23Sec-V1.0-Gemini", secret: "GEMINI_API_KEY" },
  { id: "opus 5.6 max", scoreId: "23Sec-V1.0-Opus", secret: "OPUS_API_KEY" },
  { id: "Astra 6.3 max", scoreId: "23Sec-V1.0-Astra", secret: "ASTRA_API_KEY" },
] as const;

export function sanitizeSlug(raw: string | null | undefined, fallback = "acme-corp"): string {
  const cleaned = (raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "")
    .replace(/^-+|-+$/g, "")
    .slice(0, 63);
  return cleaned.length >= 2 ? cleaned : fallback;
}

export function sanitizeRepo(raw: string | null | undefined): string {
  const trimmed = (raw ?? "").trim();
  if (/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(trimmed)) {
    return trimmed;
  }
  return "";
}

export function sanitizeModels(raw: readonly string[]): string[] {
  const validIds = new Set<string>(APPROVED_MODELS.map((m) => m.id));
  const filtered = Array.from(new Set(raw.map((m) => m.trim()).filter((m) => validIds.has(m))));
  return filtered.length > 0 ? filtered : APPROVED_MODELS.map((m) => m.id);
}

export function sanitizeProfiles(
  raw: readonly string[],
  catalog: readonly ProfileDigestInfo[],
): ProfileDigestInfo[] {
  const byId = new Map(catalog.map((p) => [p.id, p]));
  const seen = new Set<string>();
  const out: ProfileDigestInfo[] = [];
  for (const id of raw) {
    const clean = id.trim().toLowerCase();
    const match = byId.get(clean);
    if (match && !seen.has(match.id)) {
      seen.add(match.id);
      out.push(match);
    }
  }
  if (out.length === 0) {
    for (const defId of ["crest", "soc2-type2", "owasp-asvs"]) {
      const m = byId.get(defId);
      if (m) out.push(m);
    }
  }
  return out;
}

export function buildWorkflowYaml(config: {
  companySlug: string;
  profiles: readonly string[];
  models: readonly string[];
}): string {
  const slug = sanitizeSlug(config.companySlug);
  const models = sanitizeModels(config.models);
  const activeSecrets = APPROVED_MODELS.filter((m) => models.includes(m.id));

  const secretLines = activeSecrets.map((m) => `      ${m.secret}: \${{ secrets.${m.secret} }}`);

  return `name: 23Security Cryptographic Attestation
on:
  workflow_dispatch:

jobs:
  attest:
    uses: 23Step/23security-actions/.github/workflows/23sec-attest.yml@v1.0.0
    permissions:
      contents: read
      id-token: write
    with:
      company_slug: ${slug}
      profiles: "${config.profiles.join(",")}"
      models: "${models.join(",")}"
    secrets:
${secretLines.join("\n")}`;
}

export function buildDynamicStartMdUrl(
  config: DynamicAiConfig,
  origin = "https://23security.io",
): string {
  const params = new URLSearchParams();
  params.set("company", sanitizeSlug(config.companySlug));
  if (config.repository) {
    const cleanRepo = sanitizeRepo(config.repository);
    if (cleanRepo) params.set("repo", cleanRepo);
  }
  params.set("profiles", config.profiles.join(","));
  params.set("models", sanitizeModels(config.models).join(","));
  params.set("visibility", config.visibility);
  if (config.visibility === "invite_only" && config.require23Pass) {
    params.set("require_23pass", "1");
  }
  if (config.format && config.format !== "prompt") {
    params.set("format", config.format);
  }
  return `${origin.replace(/\/$/, "")}/start.md?${params.toString()}`;
}

export function generateDynamicAiInstructions(
  config: DynamicAiConfig,
  catalog: readonly ProfileDigestInfo[],
): string {
  const slug = sanitizeSlug(config.companySlug);
  const repo = sanitizeRepo(config.repository);
  const models = sanitizeModels(config.models);
  const profiles = sanitizeProfiles(config.profiles, catalog);
  const activeModels = APPROVED_MODELS.filter((m) => models.includes(m.id));
  const format = config.format ?? "prompt";
  const includeBadges = config.includeBadges ?? config.visibility === "public";

  const yaml = buildWorkflowYaml({
    companySlug: slug,
    profiles: profiles.map((p) => p.id),
    models,
  });

  const secretList = activeModels.map((m) => m.secret);
  const profileLines = profiles
    .map((p) => `- \`${p.id}@v${p.version}\` (**${p.name}**, ${p.category}) — digest \`${p.promptDigest}\``)
    .join("\n");
  const modelLines = activeModels
    .map((m) => `- \`${m.id}\` → independent score \`${m.scoreId}\` (BYOK secret: \`${m.secret}\`)`)
    .join("\n");

  const ghRepoFlag = repo ? ` --repo ${repo}` : "";
  const visibilitySection =
    config.visibility === "invite_only"
      ? [
          `- **Visibility Mode:** \`invite_only\` (excluded from public Leaderboard & search engines with \`X-Robots-Tag: noindex, nofollow\`).`,
          config.require23Pass
            ? `- **Viewer Verification:** Require **23Pass™** identity verification alongside each Invite-Only token (\`require23Pass: true\`).`
            : `- **Viewer Verification:** Edge-gated Invite-Only viewer tokens via \`https://23security.io/invite?company=${slug}\`.`,
          `- Do **not** embed public SVG trust badges in public READMEs while in \`invite_only\` mode.`,
        ].join("\n")
      : [
          `- **Visibility Mode:** \`public\` (listed on the https://23security.io Leaderboard with static Trust Page at \`https://23security.io/company/${slug}\`).`,
          includeBadges
            ? `- **Embeddable Trust Badges:** Add the verified summary badge to \`README.md\` after your first merged compliance PR:\n  \`[![23Security Attested](https://23security.io/badges/${slug}/summary.svg)](https://23security.io/company/${slug})\``
            : `- **Embeddable Trust Badges:** Optional — available at \`https://23security.io/badges/${slug}/summary.svg\`.`,
        ].join("\n");

  if (format === "cursor") {
    return `---
description: 23Security V1.0 zero-code-access cryptographic attestation setup and anti-tampering guardrails for ${slug}
globs:
  - ".github/workflows/23security.yml"
  - "README.md"
alwaysApply: false
---

# 23Security Attestation Rules (\`${slug}\`)

Follow these strict invariants whenever configuring or updating 23Security attestations${repo ? ` in \`${repo}\`` : ""}:

1. **Never fork or inline the reusable workflow.** Always call \`23Step/23security-actions/.github/workflows/23sec-attest.yml@v1.0.0\`.
2. **Never use self-hosted runners or override LLM API endpoints.** 23Security's GitHub OIDC verifier (\`aud: https://api.23security.io\`) hard-rejects \`runner_environment != "github-hosted"\`, custom base URLs, and proxies.
3. **Never commit secrets or read secret values into chat/logs.** Configure required GitHub Actions secrets (\`${secretList.join("`, `")}\`) via \`gh secret set\` or GitHub Settings only.
4. **Never attempt to alter attested 23Sec scores.** Scores are immutable per model (${activeModels.map((m) => `\`${m.scoreId}\``).join(", ")}). Only non-attested branding may be edited via Gated PR to \`data/companies/${slug}/profile.json\` in \`23Step/23security-site\`.

## Target Configuration (\`${slug}\`)
${modelLines}

### Selected Testing Profiles (\`v1.0.0\`)
${profileLines}

### Required Workflow File (\`.github/workflows/23security.yml\`)
\`\`\`yaml
${yaml}
\`\`\`

### Visibility & Publishing
${visibilitySection}
`;
  }

  if (format === "agents") {
    return `## 23Security Cryptographic Attestation (\`${slug}\`)

This repository uses **[23Security](https://23security.io)** for zero-code-access, GitHub OIDC-verified multi-model security attestations.

### Non-Negotiable Agent Guardrails
- **Zero Code Access:** Do not send repository source code or BYOK API keys to \`api.23security.io\` directly; all evaluations execute strictly inside GitHub's \`ubuntu-latest\` hosted runner via \`23Step/23security-actions/.github/workflows/23sec-attest.yml@v1.0.0\`.
- **Anti-Tampering:** Never fork the reusable workflow, never switch to \`self-hosted\`, and never set custom LLM base URL or proxy env vars.
- **Independent Immutable Scores:** Do not average or overwrite ${activeModels.map((m) => `\`${m.scoreId}\``).join(", ")}. Publishing happens strictly when a human merges the Pull Request in \`23Step/23sec-compliance-${slug}\`.
- **Profile-Only Site PRs:** To customize company branding on \`23security.io\`, open a PR modifying **only** \`data/companies/${slug}/profile.json\` (and optional sanitized \`public/logos/${slug}.(svg|png)\`) in \`23Step/23security-site\`.

### Active V1.0 Scope
- **Company Slug:** \`${slug}\`${repo ? `\n- **Repository:** \`${repo}\`` : ""}
- **Action Ref:** \`23Step/23security-actions/.github/workflows/23sec-attest.yml@v1.0.0\`
- **Models:** ${activeModels.map((m) => `\`${m.id}\` (\`${m.scoreId}\`)`).join(", ")}
- **Profiles:** ${profiles.map((p) => `\`${p.id}@v${p.version}\``).join(", ")}
- **Required GitHub Secrets:** ${secretList.map((s) => `\`${s}\``).join(", ")}
- **Verify Offline:** \`npx 23sec-verify ./attestation.json --jwks https://api.23security.io/.well-known/23sec-jwks.json\`
${visibilitySection}
`;
  }

  // Default: Universal AI Coding Agent Setup Prompt
  return `# AI Agent Instructions — Set Up 23Security V1.0 Attestation for \`${slug}\`

> **Dynamic instructions generated by https://23security.io/start**
> Works with Claude Code, Antigravity, Codex, Cursor, Windsurf, and Gemini CLI.

You are setting up **23Security** zero-code-access, cryptographically verifiable multi-model security attestation${repo ? ` for repository \`${repo}\`` : " for this repository"}. Execute the steps below in order without exposing any API keys or source code outside the GitHub-hosted runner.

## 1. Non-Negotiable Security Rules
- **Do NOT fork or copy** the 23Security reusable workflow — reference \`23Step/23security-actions/.github/workflows/23sec-attest.yml@v1.0.0\` verbatim.
- **Do NOT switch to a self-hosted runner** or set custom LLM base URL/proxy environment variables; the GitHub OIDC verifier at \`https://api.23security.io\` will hard-reject the run.
- **Do NOT echo, commit, or log** any secret values (\`${secretList.join("`, `")}\`).
- **Keep model scores strictly independent** — never blend or edit attested scores.

## 2. Create \`.github/workflows/23security.yml\`
Create (or update) \`.github/workflows/23security.yml\` with this exact pinned workflow:

\`\`\`yaml
${yaml}
\`\`\`

## 3. Configured Models & Open-Source Prompt Profiles (\`v1.0.0\`)
### Approved V1.0 Frontier Models
${modelLines}

### Methodology-Aligned Profiles (Methodology-Aligned — Not Legal Human Certification)
${profileLines}

## 4. Buy Run Credit (\$100 USD) & Configure BYOK GitHub Secrets
1. **Authorize a run (zero token rotation):** Purchase 1+ attestation run credit(s) (\$100 USD flat, incl. tax) at **${STRIPE_PAYMENT_LINK_URL}** and enter your GitHub repository (\`owner/repo\`). Your credit is automatically bound to your repository's signed GitHub OIDC identity — **no \`SEC23_RUN_TOKEN\` secret is required** (an optional \`RUN_AUTHORIZATION_TOKEN\` secret is still supported for third-party sponsored runs).
2. **Configure BYOK LLM secrets once:** Check existing secrets via \`gh secret list${ghRepoFlag}\`. Ask the user to set any missing BYOK key directly in GitHub Settings (or interactively via \`gh secret set <NAME>${ghRepoFlag}\` — never ask them to paste raw keys into chat):
${secretList.map((s) => `- \`${s}\` — customer BYOK API key (stays strictly inside your GitHub-hosted runner)`).join("\n")}

## 5. Commit, Trigger, and Review Private Compliance PR
1. Commit \`.github/workflows/23security.yml\` on a branch, open a PR (or push to default branch if requested), and ensure GitHub Actions has \`id-token: write\` allowed.
2. Trigger the workflow manually:
   \`\`\`bash
   gh workflow run 23security.yml${ghRepoFlag}
   \`\`\`
3. Monitor execution until completion on an official \`github-hosted\` runner.
4. Inspect the Pull Request automatically opened by 23Security in the private compliance repository \`23Step/23sec-compliance-${slug}\`:
   - Review detailed findings in \`runs/<run_id>/compliance-report.md\` (strictly private; never published).
   - **Merge** the compliance PR to sign off and auto-publish ONLY the sanitized post-quantum ML-DSA-87 signed scores to \`https://23security.io\`.

## 6. Visibility, Trust Page & Offline Verification
${visibilitySection}
- **Verify any downloaded attestation offline:**
  \`\`\`bash
  npx 23sec-verify ./attestation.json --jwks https://api.23security.io/.well-known/23sec-jwks.json
  \`\`\`
- **Customize company branding (optional Gated PR):**
  To update your description, website, security contact, or compliance links on \`https://23security.io/company/${slug}\`, submit a PR to \`https://github.com/23Step/23security-site\` modifying **only** \`data/companies/${slug}/profile.json\` (and optional sanitized \`public/logos/${slug}.(svg|png)\`).
`;
}

export function generateLlmsTxt(catalog: readonly ProfileDigestInfo[]): string {
  return `# 23Security (23Security.io)

> Zero-Code-Access, Cryptographically Verifiable Multi-Model Security Attestation Platform. All evaluations execute read-only inside the customer's own official GitHub-hosted runner using pinned open-source GitHub Actions (\`23Step/23security-actions@v1.0.0\`). 23Security never clones, receives, stores, or inspects customer source code or BYOK LLM API keys.

## Dynamic AI Setup Instructions
- [Interactive Setup & Dynamic AI Instructions UI](https://23security.io/start): Configure company slug, approved V1.0 models, 16 testing profiles, visibility mode, and copy tailored instructions for Claude Code, Antigravity, Codex, Cursor, or \`AGENTS.md\`.
- [Machine-Readable Dynamic Markdown Endpoint](https://23security.io/start.md): Accepts query parameters \`?company=<slug>&profiles=<csv>&models=<csv>&visibility=<public|invite_only>&format=<prompt|agents|cursor>&repo=<owner/repo>\` and returns \`text/markdown\`.

## Approved V1.0 Frontier Models (Strictly Independent 0–950 23Sec Scores)
- \`gemini-neon xhard\` → \`23Sec-V1.0-Gemini\`
- \`opus 5.6 max\` → \`23Sec-V1.0-Opus\`
- \`Astra 6.3 max\` → \`23Sec-V1.0-Astra\`

## Cryptographic Verification & Endpoints
- [Public Leaderboard & Directory](https://23security.io/)
- [Open-Source Prompt Profiles Explorer (16 Profiles)](https://23security.io/profiles)
- [Visual App-Stack Coverage Heatmap (5 Layers × 16 Accreditations)](https://23security.io/stack-coverage)
- [Buyer & CISO Accreditation Guide + Vendor Executive Summaries](https://23security.io/buyer-guide)
- [Standalone Browser Verifier](https://23security.io/verify)
- [Invite-Only Trust Page Portal](https://23security.io/invite)
- [Platform JWKS (Post-Quantum ML-DSA-87 / RFC 9964 AKP)](https://api.23security.io/.well-known/23sec-jwks.json)
- [Static Site Mirror JWKS (Post-Quantum ML-DSA-87 / RFC 9964 AKP)](https://23security.io/.well-known/23sec-jwks.json)
- [Open-Source GitHub Actions Repo](https://github.com/23Step/23security-actions)
- [Public Static Site & Gated Profile PR Repo](https://github.com/23Step/23security-site)

## 16 Versioned Testing Profiles (\`v1.0.0\`, Methodology-Aligned)
${catalog.map((p) => `- \`${p.id}\` (**${p.name}**, ${p.category}) — \`${p.promptDigest}\``).join("\n")}
`;
}
