export type AiInstructionFormat = "prompt" | "agents" | "cursor";
export type VisibilityMode = "public" | "invite_only";
export type RunCadence = "manual" | "daily" | "weekly" | "monthly";

export interface CadenceSpec {
  readonly id: RunCadence;
  readonly label: string;
  readonly cron: string | null;
  readonly scheduleComment: string | null;
  readonly sinceArg: string | null;
  readonly lookbackLabel: string | null;
  readonly summary: string;
}

export const CADENCE_SPECS: Readonly<Record<RunCadence, CadenceSpec>> = Object.freeze({
  manual: {
    id: "manual",
    label: "Manual",
    cron: null,
    scheduleComment: null,
    sinceArg: null,
    lookbackLabel: null,
    summary: "On-demand only via workflow_dispatch (GitHub UI or gh workflow run).",
  },
  daily: {
    id: "daily",
    label: "Daily",
    cron: "17 3 * * *",
    scheduleComment: "Daily — every day at 03:17 UTC",
    sinceArg: "24 hours ago",
    lookbackLabel: "24 hours",
    summary: "Runs every day at 03:17 UTC on the default branch (non-:00 minute avoids GitHub cron congestion).",
  },
  weekly: {
    id: "weekly",
    label: "Weekly",
    cron: "17 3 * * 1",
    scheduleComment: "Weekly — every Monday at 03:17 UTC",
    sinceArg: "7 days ago",
    lookbackLabel: "7 days",
    summary: "Runs every Monday at 03:17 UTC on the default branch (~4–5 runs/month).",
  },
  monthly: {
    id: "monthly",
    label: "Monthly",
    cron: "17 3 1 * *",
    scheduleComment: "Monthly — 1st of each month at 03:17 UTC",
    sinceArg: "31 days ago",
    lookbackLabel: "31 days",
    summary: "Runs on the 1st of each month at 03:17 UTC on the default branch (1 run/month).",
  },
});

export interface DynamicAiConfig {
  companySlug: string;
  repository?: string;
  profiles: string[];
  models: string[];
  visibility: VisibilityMode;
  cadence?: RunCadence;
  skipIfNoChanges?: boolean;
  skipIfNoCredits?: boolean;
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
export const PLATFORM_API_ORIGIN = "https://api.23security.io";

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

export function sanitizeCadence(raw: string | null | undefined): RunCadence {
  const clean = (raw ?? "").trim().toLowerCase();
  if (clean === "daily" || clean === "weekly" || clean === "monthly") {
    return clean;
  }
  return "manual";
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
  cadence?: RunCadence;
  skipIfNoChanges?: boolean;
  skipIfNoCredits?: boolean;
}): string {
  const slug = sanitizeSlug(config.companySlug);
  const models = sanitizeModels(config.models);
  const cadence = sanitizeCadence(config.cadence);
  const spec = CADENCE_SPECS[cadence];
  const useChangeGuard = cadence !== "manual" && Boolean(config.skipIfNoChanges);
  const skipIfNoCredits = Boolean(config.skipIfNoCredits);
  const activeSecrets = APPROVED_MODELS.filter((m) => models.includes(m.id));

  const secretLines = activeSecrets.map((m) => `      ${m.secret}: \${{ secrets.${m.secret} }}`);
  const triggerLines = [
    "on:",
    "  workflow_dispatch:",
    ...(spec.cron
      ? [
          "  schedule:",
          `    # ${spec.scheduleComment}`,
          `    - cron: "${spec.cron}"`,
        ]
      : []),
  ];

  const withLines = [
    `      company_slug: ${slug}`,
    `      profiles: "${config.profiles.join(",")}"`,
    `      models: "${models.join(",")}"`,
    ...(skipIfNoCredits ? ["      skip_if_no_credits: true"] : []),
  ];

  const changeGuardJob = useChangeGuard
    ? `  check_changes:
    name: Check for New Commits
    runs-on: ubuntu-latest
    permissions:
      contents: read
    outputs:
      should_run: \${{ steps.diff.outputs.should_run }}
    steps:
      - name: Check Recent Commit History
        if: github.event_name == 'schedule'
        uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2
        with:
          persist-credentials: false
          filter: blob:none
          fetch-depth: 0
      - name: Decide Whether to Run Attestation
        id: diff
        shell: bash
        run: |
          if [ "\${GITHUB_EVENT_NAME}" != "schedule" ]; then
            echo "should_run=true" >> "\$GITHUB_OUTPUT"
          elif [ -n "\$(git log --since='${spec.sinceArg}' --oneline -n 1)" ]; then
            echo "should_run=true" >> "\$GITHUB_OUTPUT"
          else
            echo "No new commits in the last ${spec.lookbackLabel} — skipping scheduled attestation."
            echo "should_run=false" >> "\$GITHUB_OUTPUT"
          fi

`
    : "";

  const attestGateLines = useChangeGuard
    ? [
        "    needs: check_changes",
        "    if: needs.check_changes.outputs.should_run == 'true'",
      ]
    : [];

  return `name: 23Security Cryptographic Attestation
${triggerLines.join("\n")}

jobs:
${changeGuardJob}  attest:
${attestGateLines.length > 0 ? `${attestGateLines.join("\n")}\n` : ""}    uses: 23Step/23security-actions/.github/workflows/23sec-attest.yml@v1.0.0
    permissions:
      contents: read
      id-token: write
    with:
${withLines.join("\n")}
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
  const cadence = sanitizeCadence(config.cadence);
  if (cadence !== "manual") {
    params.set("cadence", cadence);
    if (config.skipIfNoChanges) {
      params.set("skip_unchanged", "1");
    }
  }
  if (config.skipIfNoCredits) {
    params.set("skip_no_credits", "1");
  }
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
  const cadence = sanitizeCadence(config.cadence);
  const cadenceSpec = CADENCE_SPECS[cadence];
  const skipIfNoChanges = cadence !== "manual" && Boolean(config.skipIfNoChanges);
  const skipIfNoCredits = Boolean(config.skipIfNoCredits);
  const activeModels = APPROVED_MODELS.filter((m) => models.includes(m.id));
  const format = config.format ?? "prompt";
  const includeBadges = config.includeBadges ?? config.visibility === "public";

  const yaml = buildWorkflowYaml({
    companySlug: slug,
    profiles: profiles.map((p) => p.id),
    models,
    cadence,
    skipIfNoChanges,
    skipIfNoCredits,
  });

  const secretList = activeModels.map((m) => m.secret);
  const profileLines = profiles
    .map((p) => `- \`${p.id}@v${p.version}\` (**${p.name}**, ${p.category}) — digest \`${p.promptDigest}\``)
    .join("\n");
  const modelLines = activeModels
    .map((m) => `- \`${m.id}\` → independent score \`${m.scoreId}\` (BYOK secret: \`${m.secret}\`)`)
    .join("\n");

  const cadenceLine =
    cadence === "manual"
      ? `- **Run Cadence:** Manual (\`workflow_dispatch\`). Pre-flight OIDC credit check always verifies credits before calling BYOK LLMs.`
      : `- **Run Cadence:** **${cadenceSpec.label}** (\`${cadenceSpec.cron}\` UTC on default branch, plus manual \`workflow_dispatch\`).${
          skipIfNoChanges
            ? ` Includes a \`check_changes\` guard skipping scheduled runs when no commits landed in the last ${cadenceSpec.lookbackLabel}.`
            : ""
        }${
          skipIfNoCredits
            ? " Sets `skip_if_no_credits: true` so scheduled runs exit 0 cleanly with zero LLM tokens spent if credits hit 0."
            : " Pre-flight OIDC credit check aborts before calling any BYOK LLM if credits hit 0."
        }`;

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
${cadenceLine}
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
- **Pre-Flight Credit Guard:** The runner verifies OIDC & unused run credits via \`POST https://api.23security.io/api/v1/attestations/preflight\` *before* calling any BYOK LLM so empty balances spend zero LLM tokens.
- **Independent Immutable Scores:** Do not average or overwrite ${activeModels.map((m) => `\`${m.scoreId}\``).join(", ")}. Publishing happens strictly when a human merges the Pull Request in \`23Step/23sec-compliance-${slug}\`.
- **Profile-Only Site PRs:** To customize company branding on \`23security.io\`, open a PR modifying **only** \`data/companies/${slug}/profile.json\` (and optional sanitized \`public/logos/${slug}.(svg|png)\`) in \`23Step/23security-site\`.

### Active V1.0 Scope
- **Company Slug:** \`${slug}\`${repo ? `\n- **Repository:** \`${repo}\`` : ""}
- **Action Ref:** \`23Step/23security-actions/.github/workflows/23sec-attest.yml@v1.0.0\`
${cadenceLine}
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

## 3. Configured Cadence, Models & Open-Source Prompt Profiles (\`v1.0.0\`)
${cadenceLine}

### Approved V1.0 Frontier Models
${modelLines}

### Methodology-Aligned Profiles (Methodology-Aligned — Not Legal Human Certification)
${profileLines}

## 4. Fund Run Credits (\$100 USD/run or Recurring Subscription / Auto-Top-Up) & Configure BYOK Secrets
1. **Fund OIDC repo credits:** Purchase 1–20 one-time run credits (\$100 USD flat, incl. tax) at **${STRIPE_PAYMENT_LINK_URL}**, or configure a **recurring ${cadence !== "manual" ? `${cadenceSpec.label.toLowerCase()} ` : "daily/weekly/monthly "}Stripe subscription** or **off-session auto-top-up** at **https://23security.io/start#automated-billing**. Credits bind directly to your repository's signed GitHub OIDC identity, and the pre-flight check verifies credit availability before spending any BYOK LLM tokens.
2. **Configure BYOK LLM secrets once:** Check existing secrets via \`gh secret list${ghRepoFlag}\`. Ask the user to set any missing BYOK key directly in GitHub Settings (or interactively via \`gh secret set <NAME>${ghRepoFlag}\` — never ask them to paste raw keys into chat):
${secretList.map((s) => `- \`${s}\` — customer BYOK API key (stays strictly inside your GitHub-hosted runner)`).join("\n")}

## 5. Commit, Trigger, and Review Private Compliance PR
1. Commit \`.github/workflows/23security.yml\` on a branch, open a PR (or merge to the default branch — required for scheduled \`cron\` triggers), and ensure GitHub Actions has \`id-token: write\` allowed.
2. Trigger the workflow manually for an immediate first run:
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
- [Interactive Setup & Dynamic AI Instructions UI](https://23security.io/start): Configure company slug, run cadence (manual/daily/weekly/monthly + optional skip-if-no-commits guard), approved V1.0 models, 16 testing profiles, visibility mode, recurring subscriptions / auto-top-up, and copy tailored instructions for Claude Code, Antigravity, Codex, Cursor, or \`AGENTS.md\`.
- [Machine-Readable Dynamic Markdown Endpoint](https://23security.io/start.md): Accepts query parameters \`?company=<slug>&profiles=<csv>&models=<csv>&visibility=<public|invite_only>&cadence=<manual|daily|weekly|monthly>&skip_unchanged=<0|1>&skip_no_credits=<0|1>&format=<prompt|agents|cursor>&repo=<owner/repo>\` and returns \`text/markdown\`.

## Automated Cadence, Pre-Flight & Billing APIs
- Pre-flight OIDC + credit check (\`POST https://api.23security.io/api/v1/attestations/preflight\`): Verifies GitHub OIDC claims and unused credits before calling BYOK LLMs (zero LLM tokens wasted if credits hit 0).
- Recurring Subscriptions (\`POST https://api.23security.io/api/v1/billing/subscriptions/checkout\`): Daily, weekly, or monthly Stripe Subscriptions with automatic OIDC repo credit grants on \`invoice.paid\`.
- Off-Session Auto-Top-Up (\`POST https://api.23security.io/api/v1/billing/auto-topup/setup\`): Saves a card via Stripe Setup Checkout to automatically refill credits when balance drops to 0 or below threshold.

## Approved V1.0 Frontier Models (Strictly Independent 0–950 23Sec Scores)
- \`gemini-neon xhard\` → \`23Sec-V1.0-Gemini\`
- \`opus 5.6 max\` → \`23Sec-V1.0-Opus\`
- \`Astra 6.3 max\` → \`23Sec-V1.0-Astra\`

## Cryptographic Verification & Endpoints
- [Public Leaderboard & Directory](https://23security.io/)
- [Open-Source Prompt Profiles Explorer (16 Profiles)](https://23security.io/profiles)
- [Visual App-Stack Coverage Heatmap (5 Layers × 16 Accreditations)](https://23security.io/stack-coverage)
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
