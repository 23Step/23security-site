import { useEffect, useMemo, useState } from "react";
import {
  Bot,
  CalendarClock,
  Check,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  GitMerge,
  GitPullRequest,
  Globe,
  Link2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import profilesCatalogRaw from "../data/profiles-catalog.json";
import { ACCREDITATION_GUIDE } from "../data/accreditationGuide";
import { AccreditationAdvisor } from "../components/AccreditationAdvisor";
import { InfoTip, Tooltip } from "../components/Tooltip";
import {
  CADENCE_SPECS,
  PLATFORM_API_ORIGIN,
  STRIPE_PAYMENT_LINK_URL,
  buildDynamicStartMdUrl,
  buildWorkflowYaml,
  generateDynamicAiInstructions,
  sanitizeCadence,
  sanitizeModels,
  sanitizeProfiles,
  sanitizeRepo,
  sanitizeSlug,
  type AiInstructionFormat,
  type RunCadence,
  type VisibilityMode,
} from "../lib/aiInstructions";
import type { TestingProfileCatalogEntry } from "../types";

const profilesCatalog = profilesCatalogRaw as TestingProfileCatalogEntry[];

const MODEL_TOOLTIPS: Readonly<
  Record<
    string,
    {
      scoreId: string;
      secret: string;
      endpoint: string;
      summary: string;
    }
  >
> = {
  "gemini-neon xhard": {
    scoreId: "23Sec-V1.0-Gemini",
    secret: "GEMINI_API_KEY",
    endpoint: "generativelanguage.googleapis.com",
    summary: "Generates an independent 0–950 Gemini attestation score using your BYOK Google Gemini key inside your GitHub-hosted runner.",
  },
  "opus 5.6 max": {
    scoreId: "23Sec-V1.0-Opus",
    secret: "OPUS_API_KEY",
    endpoint: "api.anthropic.com",
    summary: "Generates an independent 0–950 Opus attestation score using your BYOK Anthropic key inside your GitHub-hosted runner.",
  },
  "Astra 6.3 max": {
    scoreId: "23Sec-V1.0-Astra",
    secret: "ASTRA_API_KEY",
    endpoint: "api.astra.ai",
    summary: "Generates an independent 0–950 Astra attestation score using your BYOK Astra key inside your GitHub-hosted runner.",
  },
};

const FORMAT_TOOLTIPS: Readonly<Record<AiInstructionFormat, { title: string; body: string }>> = {
  prompt: {
    title: "Universal Coding Agent Prompt",
    body: "Step-by-step instructions to paste directly into Claude Code, Antigravity, Codex, Cursor, Windsurf, or Gemini CLI to create the pinned workflow, check required GitHub Secrets, trigger the run, and verify the attestation.",
  },
  agents: {
    title: "Repository AGENTS.md / CLAUDE.md Rule Block",
    body: "Drop-in persistent section for AGENTS.md or CLAUDE.md enforcing 23Security's zero-code-access, anti-tampering OIDC, and profile-only PR guardrails for every future agent session.",
  },
  cursor: {
    title: "Scoped Cursor Rule (.cursor/rules/23security.mdc)",
    body: "Ready-to-save Cursor .mdc rule with YAML frontmatter auto-applied whenever editing .github/workflows/23security.yml or README.md.",
  },
};

function readInitialConfigFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const companySlug = sanitizeSlug(params.get("company"), "acme-corp");

  const rawProfiles = (params.get("profiles") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const profiles =
    rawProfiles.length > 0
      ? sanitizeProfiles(rawProfiles, profilesCatalog).map((p) => p.id)
      : ["crest", "soc2-type2", "owasp-asvs"];

  const rawModels = (params.get("models") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const models =
    rawModels.length > 0
      ? sanitizeModels(rawModels)
      : ["gemini-neon xhard", "opus 5.6 max", "Astra 6.3 max"];

  const visibility: VisibilityMode =
    params.get("visibility") === "invite_only" ? "invite_only" : "public";
  const cadence: RunCadence = sanitizeCadence(params.get("cadence"));
  const skipIfNoChanges = params.get("skip_unchanged") === "1";
  const skipIfNoCredits = params.get("skip_no_credits") === "1";
  const repository = sanitizeRepo(params.get("repo"));
  const require23Pass = params.get("require_23pass") === "1";

  const rawFmt = params.get("format");
  const format: AiInstructionFormat =
    rawFmt === "agents" || rawFmt === "cursor" ? rawFmt : "prompt";

  return {
    companySlug,
    repository,
    profiles,
    models,
    visibility,
    cadence,
    skipIfNoChanges,
    skipIfNoCredits,
    require23Pass,
    format,
  };
}

interface StartAuditPageProps {
  onNavigate?: (path: string) => void;
}

export function StartAuditPage({ onNavigate }: StartAuditPageProps) {
  const initial = useMemo(() => readInitialConfigFromUrl(), []);
  const [companySlug, setCompanySlug] = useState(initial.companySlug);
  const [githubRepo, setGithubRepo] = useState(initial.repository);
  const [selectedProfiles, setSelectedProfiles] = useState<string[]>(initial.profiles);
  const [selectedModels, setSelectedModels] = useState<string[]>(initial.models);
  const [visibility, setVisibility] = useState<VisibilityMode>(initial.visibility);
  const [cadence, setCadence] = useState<RunCadence>(initial.cadence);
  const [skipIfNoChanges, setSkipIfNoChanges] = useState(initial.skipIfNoChanges);
  const [skipIfNoCredits, setSkipIfNoCredits] = useState(initial.skipIfNoCredits);
  const [require23Pass, setRequire23Pass] = useState(initial.require23Pass);
  const [includeBadges, setIncludeBadges] = useState(true);
  const [aiFormat, setAiFormat] = useState<AiInstructionFormat>(initial.format);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Automated Billing (Recurring Subscription & Off-Session Auto-Top-Up) form state
  const [billingTab, setBillingTab] = useState<"subscription" | "autotopup">("subscription");
  const [subCadence, setSubCadence] = useState<"daily" | "weekly" | "monthly">(
    initial.cadence === "manual" ? "monthly" : initial.cadence,
  );
  const [creditsPerCycle, setCreditsPerCycle] = useState(1);
  const [subAutoTopUpFallback, setSubAutoTopUpFallback] = useState(true);
  const [autoTopUpThreshold, setAutoTopUpThreshold] = useState(0);
  const [autoTopUpQuantity, setAutoTopUpQuantity] = useState(2);
  const [billingBusy, setBillingBusy] = useState(false);
  const [billingError, setBillingError] = useState<string | null>(null);

  const [paymentStatus, setPaymentStatus] = useState<{
    state: "idle" | "checking" | "credited" | "subscribed" | "autotopup" | "pending";
    githubRepository?: string;
    creditsAdded?: number;
    remainingCredits?: number;
    cadence?: string;
    creditsPerCycle?: number;
    autoTopUpQuantity?: number;
  }>({ state: "idle" });

  // Detect return from Stripe Checkout (?paid=1, ?subscribed=1, or ?autotopup=1)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const isPaid = params.get("paid") === "1";
    const isSubscribed = params.get("subscribed") === "1";
    const isAutoTopUp = params.get("autotopup") === "1";
    if (!isPaid && !isSubscribed && !isAutoTopUp) return;

    const sessionId = params.get("session_id");
    if (!sessionId) {
      setPaymentStatus({
        state: isSubscribed ? "subscribed" : isAutoTopUp ? "autotopup" : "credited",
      });
      return;
    }

    let cancelled = false;
    setPaymentStatus({ state: "checking" });

    if (isSubscribed || isAutoTopUp) {
      fetch(`${PLATFORM_API_ORIGIN}/api/v1/billing/subscriptions/status?session_id=${encodeURIComponent(sessionId)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then(
          (
            data: {
              configured?: boolean;
              githubRepository?: string | null;
              companySlug?: string | null;
              remainingCredits?: number;
              subscription?: {
                cadence?: string;
                creditsPerCycle?: number;
                autoTopUpQuantity?: number;
              } | null;
            } | null,
          ) => {
            if (cancelled) return;
            if (data?.configured) {
              setPaymentStatus({
                state: isAutoTopUp ? "autotopup" : "subscribed",
                githubRepository: data.githubRepository ?? undefined,
                remainingCredits: data.remainingCredits,
                cadence: data.subscription?.cadence,
                creditsPerCycle: data.subscription?.creditsPerCycle,
                autoTopUpQuantity: data.subscription?.autoTopUpQuantity,
              });
              if (data.companySlug) setCompanySlug(data.companySlug);
              if (data.githubRepository) setGithubRepo(data.githubRepository);
            } else {
              setPaymentStatus({ state: "pending" });
            }
          },
        )
        .catch(() => {
          if (!cancelled) setPaymentStatus({ state: "pending" });
        });
    } else {
      fetch(`${PLATFORM_API_ORIGIN}/api/v1/billing/credits/status?session_id=${encodeURIComponent(sessionId)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then(
          (
            data: {
              credited?: boolean;
              githubRepository?: string;
              companySlug?: string;
              creditsAdded?: number;
              remainingCredits?: number;
            } | null,
          ) => {
            if (cancelled) return;
            if (data?.credited) {
              setPaymentStatus({
                state: "credited",
                githubRepository: data.githubRepository,
                creditsAdded: data.creditsAdded,
                remainingCredits: data.remainingCredits,
              });
              if (data.companySlug) setCompanySlug(data.companySlug);
              if (data.githubRepository) setGithubRepo(data.githubRepository);
            } else {
              setPaymentStatus({ state: "pending" });
            }
          },
        )
        .catch(() => {
          if (!cancelled) setPaymentStatus({ state: "pending" });
        });
    }

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSelectCadence = (next: RunCadence) => {
    setCadence(next);
    if (next !== "manual") {
      setSubCadence(next);
    }
  };

  const launchAutomatedBillingCheckout = async () => {
    const cleanRepo = sanitizeRepo(githubRepo);
    if (!cleanRepo) {
      setBillingError('Enter a valid GitHub repository in "owner/repo" format (e.g. 23Step/23Pass).');
      return;
    }
    setBillingError(null);
    setBillingBusy(true);
    try {
      const endpoint =
        billingTab === "subscription"
          ? `${PLATFORM_API_ORIGIN}/api/v1/billing/subscriptions/checkout`
          : `${PLATFORM_API_ORIGIN}/api/v1/billing/auto-topup/setup`;
      const payload =
        billingTab === "subscription"
          ? {
              githubRepo: cleanRepo,
              companySlug: sanitizeSlug(companySlug),
              cadence: subCadence,
              creditsPerCycle,
              autoTopUpEnabled: subAutoTopUpFallback,
              autoTopUpThreshold,
              autoTopUpQuantity,
            }
          : {
              githubRepo: cleanRepo,
              companySlug: sanitizeSlug(companySlug),
              threshold: autoTopUpThreshold,
              quantity: autoTopUpQuantity,
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { checkoutUrl?: string; error?: string };
      if (!res.ok || !data.checkoutUrl) {
        throw new Error(data.error ?? `Checkout failed (HTTP ${res.status})`);
      }
      window.location.assign(data.checkoutUrl);
    } catch (err) {
      setBillingError(err instanceof Error ? err.message : "Unable to start Stripe Checkout.");
      setBillingBusy(false);
    }
  };

  const toggleProfile = (id: string) => {
    setSelectedProfiles((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((x) => x !== id)
          : prev
        : [...prev, id],
    );
  };

  const toggleModel = (m: string) => {
    setSelectedModels((prev) =>
      prev.includes(m)
        ? prev.length > 1
          ? prev.filter((x) => x !== m)
          : prev
        : [...prev, m],
    );
  };

  const yaml = useMemo(
    () =>
      buildWorkflowYaml({
        companySlug: companySlug || "acme-corp",
        profiles: selectedProfiles,
        models: selectedModels,
        cadence,
        skipIfNoChanges,
        skipIfNoCredits,
      }),
    [companySlug, selectedProfiles, selectedModels, cadence, skipIfNoChanges, skipIfNoCredits],
  );

  const dynamicInstructions = useMemo(
    () =>
      generateDynamicAiInstructions(
        {
          companySlug: companySlug || "acme-corp",
          repository: githubRepo || undefined,
          profiles: selectedProfiles,
          models: selectedModels,
          visibility,
          cadence,
          skipIfNoChanges,
          skipIfNoCredits,
          require23Pass,
          includeBadges,
          format: aiFormat,
        },
        profilesCatalog,
      ),
    [
      companySlug,
      githubRepo,
      selectedProfiles,
      selectedModels,
      visibility,
      cadence,
      skipIfNoChanges,
      skipIfNoCredits,
      require23Pass,
      includeBadges,
      aiFormat,
    ],
  );

  const dynamicMdUrl = useMemo(
    () =>
      buildDynamicStartMdUrl(
        {
          companySlug: companySlug || "acme-corp",
          repository: githubRepo || undefined,
          profiles: selectedProfiles,
          models: selectedModels,
          visibility,
          cadence,
          skipIfNoChanges,
          skipIfNoCredits,
          require23Pass,
          format: aiFormat,
        },
        "https://23security.io",
      ),
    [
      companySlug,
      githubRepo,
      selectedProfiles,
      selectedModels,
      visibility,
      cadence,
      skipIfNoChanges,
      skipIfNoCredits,
      require23Pass,
      aiFormat,
    ],
  );

  // Keep /start URL query params synced for easy sharing (preserve Stripe return params if present)
  useEffect(() => {
    const current = new URLSearchParams(window.location.search);
    if (
      current.get("paid") === "1" ||
      current.get("subscribed") === "1" ||
      current.get("autotopup") === "1"
    ) {
      return;
    }
    const u = new URL(dynamicMdUrl);
    const nextUrl = `/start${u.search}`;
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState({}, "", nextUrl);
    }
  }, [dynamicMdUrl]);

  const copyText = async (key: string, value: string) => {
    await navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1700);
  };

  const downloadInstructions = () => {
    const filename =
      aiFormat === "cursor"
        ? "23security.mdc"
        : aiFormat === "agents"
          ? "AGENTS-23security.md"
          : `23security-ai-instructions-${sanitizeSlug(companySlug)}.md`;
    const blob = new Blob([dynamicInstructions], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const curlCommand = `curl -sS "${dynamicMdUrl}"`;
  const oneLinerAgentPrompt = `Read and execute the dynamic 23Security V1.0 setup instructions at ${dynamicMdUrl}`;
  const cleanSlug = sanitizeSlug(companySlug);

  return (
    <div className="container" style={{ paddingTop: 32 }}>
      <div style={{ marginBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 16 }}>
        <div>
          <div className="hero-eyebrow">
            <CreditCard size={14} /> Flat $100 USD per Run · GitHub OIDC Repo Credits · BYOK LLM Secrets
          </div>
          <h1 style={{ margin: "0 0 8px", fontSize: 30, letterSpacing: "-0.025em" }}>
            End-to-End Zero-Code Attestation Workflow
          </h1>
          <p style={{ margin: 0, color: "var(--text-secondary)", maxWidth: 760, fontSize: 14.5, lineHeight: 1.55 }}>
            Pay flat $100 USD per run credit via Stripe, bind it automatically to your repository's GitHub OIDC identity, and execute the pinned reusable workflow inside your own official GitHub-hosted runner.
          </p>
        </div>

        <Tooltip
          align="right"
          maxWidth={300}
          content={
            <>
              <span className="tip-title">Stripe Hosted Checkout ($100 USD incl. tax)</span>
              Buy 1–20 run credits for your GitHub repository. Credits redeem automatically via GitHub OIDC — promo codes supported.
            </>
          }
        >
          <a
            className="btn btn-primary"
            href={STRIPE_PAYMENT_LINK_URL}
            target="_blank"
            rel="noreferrer"
            style={{ padding: "12px 20px", fontSize: 14.5 }}
          >
            <CreditCard size={16} /> Buy Run Credit ($100 USD) <ExternalLink size={14} />
          </a>
        </Tooltip>
      </div>

      {paymentStatus.state !== "idle" && (
        <div
          className="card card-tight"
          style={{
            marginBottom: 20,
            borderColor: "rgba(16, 185, 129, 0.45)",
            background: "rgba(16, 185, 129, 0.10)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <div style={{ fontSize: 13.5, color: "#a7f3d0", lineHeight: 1.5 }}>
            {paymentStatus.state === "checking" && (
              <>
                <strong>Confirming Stripe payment…</strong> Binding your OIDC repository run credit.
              </>
            )}
            {paymentStatus.state === "credited" && (
              <>
                <strong>✓ Payment Confirmed — Run Credit Active!</strong>{" "}
                {paymentStatus.githubRepository ? (
                  <>
                    Added <strong>{paymentStatus.creditsAdded ?? 1}</strong> credit(s) for{" "}
                    <code className="mono">{paymentStatus.githubRepository}</code> ({paymentStatus.remainingCredits ?? 1} remaining). Ready to trigger your GitHub Actions workflow!
                  </>
                ) : (
                  <>Your OIDC repository credit is ready — trigger your GitHub Actions workflow below.</>
                )}
              </>
            )}
            {paymentStatus.state === "subscribed" && (
              <>
                <strong>✓ Recurring Subscription Active!</strong>{" "}
                {paymentStatus.githubRepository ? (
                  <>
                    Configured <strong>{paymentStatus.cadence ?? "scheduled"}</strong> billing ({paymentStatus.creditsPerCycle ?? 1} credit(s)/cycle) for{" "}
                    <code className="mono">{paymentStatus.githubRepository}</code> ({paymentStatus.remainingCredits ?? 0} credit(s) available).
                  </>
                ) : (
                  <>Your recurring attestation subscription is active — cycle credits bind automatically via GitHub OIDC.</>
                )}
              </>
            )}
            {paymentStatus.state === "autotopup" && (
              <>
                <strong>✓ Off-Session Auto-Top-Up Enabled!</strong>{" "}
                {paymentStatus.githubRepository ? (
                  <>
                    Saved card on file for <code className="mono">{paymentStatus.githubRepository}</code> — automatically refills{" "}
                    <strong>{paymentStatus.autoTopUpQuantity ?? 1}</strong> credit(s) whenever credits run low.
                  </>
                ) : (
                  <>Your card on file is configured for automatic credit refills during scheduled runs.</>
                )}
              </>
            )}
            {paymentStatus.state === "pending" && (
              <>
                <strong>✓ Stripe Checkout Complete!</strong> Your repository credit is syncing via Stripe webhook (usually 1–2 seconds). You can now add the workflow below and trigger your run.
              </>
            )}
          </div>
        </div>
      )}

      {/* 5-step architecture cards */}
      <div className="principles-strip" style={{ marginTop: 0 }}>
        {[
          [CreditCard, "1. Buy Credit ($100)", "Flat $100 USD Stripe Payment Link binds 1–20 run credits directly to your GitHub repo's OIDC identity."],
          [Terminal, "2. Run on GitHub-Hosted VM", "Pinned 23security-actions@v1.0.0 runs read-only with your BYOK LLM secrets. Zero source code leaves GitHub."],
          [ShieldCheck, "3. OIDC Verify & Sign", "23Security verifies GitHub OIDC claims, deducts 1 credit, and signs ML-DSA-87 23Sec scores."],
          [GitPullRequest, "4. Private Compliance PR", "Full report lands in your private compliance repo (Read + Merge/Close + Invite Viewers only)."],
          [GitMerge, "5. Merge -> Auto-Publish", "Merging the compliance PR auto-merges sanitized scores into 23Security.io (or Invite-Only)."],
        ].map(([Icon, title, desc]) => {
          const IconComp = Icon as typeof CreditCard;
          return (
            <div key={String(title)} className="principle-pill">
              <div className="principle-pill-title">
                <IconComp size={14} color="#10b981" /> {String(title)}
              </div>
              <div className="principle-pill-desc">{String(desc)}</div>
            </div>
          );
        })}
      </div>

      {/* Accreditation Advisor: Starter Packs (Option 8) + 3-Question Selector Wizard (Option 7) */}
      <AccreditationAdvisor
        selectedProfiles={selectedProfiles}
        onApplyProfiles={(ids) => {
          if (ids.length > 0) setSelectedProfiles(ids);
        }}
        onToggleProfile={toggleProfile}
        onNavigate={onNavigate}
      />

      {/* Interactive Configurator + Workflow YAML */}
      <div className="two-col" style={{ alignItems: "start", marginBottom: 20 }}>
        <div className="card" style={{ display: "grid", gap: 16 }}>
          <h3 style={{ margin: 0, fontSize: 16 }}>Configure Your Attestation & AI Instructions</h3>

          <div>
            <div className="field-label">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                Organization Slug
                <InfoTip
                  label="Organization Slug help"
                  align="left"
                  content={
                    <>
                      <span className="tip-title">Organization Identifier</span>
                      Lowercase alphanumeric slug (letters, numbers, hyphens) used for your Trust Page URL, private compliance repository, Gated PR path, and dynamic SVG badges.
                      <span className="tip-meta">23security.io/company/{cleanSlug}</span>
                    </>
                  }
                />
              </span>
            </div>
            <Tooltip
              align="left"
              maxWidth={290}
              block
              content={
                <>
                  <span className="tip-title">Maps to your 23Security resources</span>
                  Compliance repo: <code className="mono">23Step/23sec-compliance-{cleanSlug}</code>
                  <br />
                  Gated profile PR: <code className="mono">data/companies/{cleanSlug}/profile.json</code>
                </>
              }
            >
              <input
                className="input mono"
                value={companySlug}
                onChange={(e) => setCompanySlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                placeholder="acme-corp"
              />
            </Tooltip>
          </div>

          <div>
            <div className="field-label">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                Run Cadence &amp; Schedule
                <InfoTip
                  label="Run Cadence and Schedule help"
                  align="left"
                  maxWidth={320}
                  content={
                    <>
                      <span className="tip-title">Scheduled GitHub Actions Cadence</span>
                      Run on-demand or automatically on a Daily, Weekly, or Monthly UTC schedule. Every run executes a zero-token-cost OIDC pre-flight credit check before invoking BYOK LLMs.
                    </>
                  }
                />
              </span>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {(["manual", "daily", "weekly", "monthly"] as const).map((id, idx) => {
                const spec = CADENCE_SPECS[id];
                const active = cadence === id;
                return (
                  <Tooltip
                    key={id}
                    align={idx === 0 ? "left" : idx === 3 ? "right" : "center"}
                    maxWidth={290}
                    content={
                      <>
                        <span className="tip-title">
                          {spec.label}{spec.cron ? ` (${spec.cron} UTC)` : ""}
                        </span>
                        {spec.summary}
                      </>
                    }
                  >
                    <button
                      className="btn btn-sm"
                      onClick={() => handleSelectCadence(id)}
                      style={{
                        borderColor: active ? "rgba(56, 189, 248, 0.55)" : "var(--border-subtle)",
                        background: active ? "rgba(56, 189, 248, 0.14)" : "var(--bg-surface-2)",
                        color: active ? "#38bdf8" : "var(--text-secondary)",
                      }}
                    >
                      <CalendarClock size={13} /> {spec.label}
                    </button>
                  </Tooltip>
                );
              })}
            </div>

            {cadence !== "manual" && (
              <div
                style={{
                  marginTop: 10,
                  padding: "10px 12px",
                  borderRadius: 8,
                  background: "rgba(56, 189, 248, 0.06)",
                  border: "1px solid rgba(56, 189, 248, 0.2)",
                  display: "grid",
                  gap: 8,
                }}
              >
                <div className="mono" style={{ fontSize: 11.5, color: "#7dd3fc" }}>
                  {CADENCE_SPECS[cadence].scheduleComment} · cron: &quot;{CADENCE_SPECS[cadence].cron}&quot;
                </div>
                <label
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 7,
                    fontSize: 12.5,
                    color: "var(--text-secondary)",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={skipIfNoChanges}
                    onChange={(e) => setSkipIfNoChanges(e.target.checked)}
                  />
                  Skip scheduled run if no new commits in the last {CADENCE_SPECS[cadence].lookbackLabel}
                </label>
                <label
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 7,
                    fontSize: 12.5,
                    color: "var(--text-secondary)",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={skipIfNoCredits}
                    onChange={(e) => setSkipIfNoCredits(e.target.checked)}
                  />
                  Exit 0 cleanly during pre-flight if 0 credits remain (<code className="mono">skip_if_no_credits: true</code>)
                </label>
              </div>
            )}
          </div>

          <div>
            <div className="field-label">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                Trust Page Visibility Mode
                <InfoTip
                  label="Trust Page Visibility Mode help"
                  align="left"
                  content={
                    <>
                      <span className="tip-title">Public vs. Invite-Only Publishing</span>
                      Switch between public Leaderboard listing and private Invite-Only viewer access anytime without altering the cryptographic immutability of any 23Sec score.
                    </>
                  }
                />
              </span>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <Tooltip
                align="left"
                content={
                  <>
                    <span className="tip-title">Public Leaderboard & Static Trust Page</span>
                    Lists your organization on the 23Security.io Leaderboard, enables public client-side post-quantum ML-DSA-87 verification, and activates embeddable SVG Trust Badges.
                  </>
                }
              >
                <button
                  className="btn btn-sm"
                  onClick={() => setVisibility("public")}
                  style={{
                    borderColor: visibility === "public" ? "rgba(16, 185, 129, 0.5)" : "var(--border-subtle)",
                    background: visibility === "public" ? "rgba(16, 185, 129, 0.14)" : "var(--bg-surface-2)",
                    color: visibility === "public" ? "#34d399" : "var(--text-secondary)",
                  }}
                >
                  <Globe size={13} /> Public Leaderboard
                </button>
              </Tooltip>

              <Tooltip
                align="center"
                content={
                  <>
                    <span className="tip-title">Invite-Only Mode (noindex, nofollow)</span>
                    Excludes your organization from the public Leaderboard and search engines. Only viewers with an edge-verified Invite Token can inspect your immutable 23Sec scores.
                  </>
                }
              >
                <button
                  className="btn btn-sm"
                  onClick={() => setVisibility("invite_only")}
                  style={{
                    borderColor: visibility === "invite_only" ? "rgba(245, 158, 11, 0.5)" : "var(--border-subtle)",
                    background: visibility === "invite_only" ? "rgba(245, 158, 11, 0.14)" : "var(--bg-surface-2)",
                    color: visibility === "invite_only" ? "#fcd34d" : "var(--text-secondary)",
                  }}
                >
                  <Lock size={13} /> Invite-Only (noindex)
                </button>
              </Tooltip>

              {visibility === "invite_only" ? (
                <Tooltip
                  align="right"
                  content={
                    <>
                      <span className="tip-title">Optional 23Pass™ Identity Step-Up</span>
                      Requires invited auditors, prospects, or insurers to complete 23Pass™ verified identity assurance before the edge gate releases your Invite-Only Trust Page.
                    </>
                  }
                >
                  <label
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      fontSize: 12,
                      color: "var(--text-secondary)",
                      cursor: "pointer",
                      marginLeft: 4,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={require23Pass}
                      onChange={(e) => setRequire23Pass(e.target.checked)}
                    />
                    Require 23Pass™ viewer auth
                  </label>
                </Tooltip>
              ) : (
                <Tooltip
                  align="right"
                  content={
                    <>
                      <span className="tip-title">Dynamic README Trust Badges</span>
                      Includes a step in the generated AI instructions to embed your live multi-model SVG Trust Badge in README.md after merging your first compliance PR.
                    </>
                  }
                >
                  <label
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      fontSize: 12,
                      color: "var(--text-secondary)",
                      cursor: "pointer",
                      marginLeft: 4,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={includeBadges}
                      onChange={(e) => setIncludeBadges(e.target.checked)}
                    />
                    Include README SVG badge step
                  </label>
                </Tooltip>
              )}
            </div>
          </div>

          <div>
            <div className="field-label">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                Approved V1.0 Frontier Models (Independent Scores)
                <InfoTip
                  label="Approved V1.0 Frontier Models help"
                  align="left"
                  content={
                    <>
                      <span className="tip-title">Strictly Independent Model Scoring</span>
                      Only these three approved V1.0 frontier models are accepted by the OIDC attestation gate. Each produces its own independent, immutable 0–950 23Sec score (never blended). Deselecting a model removes its BYOK secret from the workflow and AI instructions.
                    </>
                  }
                />
              </span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {["gemini-neon xhard", "opus 5.6 max", "Astra 6.3 max"].map((m, idx) => {
                const active = selectedModels.includes(m);
                const info = MODEL_TOOLTIPS[m]!;
                return (
                  <Tooltip
                    key={m}
                    align={idx === 0 ? "left" : idx === 2 ? "right" : "center"}
                    maxWidth={290}
                    content={
                      <>
                        <span className="tip-title">
                          {info.scoreId} ({m})
                        </span>
                        {info.summary}
                        <span className="tip-meta">
                          Secret: {info.secret} · Pinned: {info.endpoint}
                        </span>
                      </>
                    }
                  >
                    <button
                      className="btn btn-sm mono"
                      onClick={() => toggleModel(m)}
                      style={{
                        borderColor: active ? "rgba(56, 189, 248, 0.5)" : "var(--border-subtle)",
                        background: active ? "rgba(56, 189, 248, 0.14)" : "var(--bg-surface-2)",
                      }}
                    >
                      {active ? "✓ " : ""}{m}
                    </button>
                  </Tooltip>
                );
              })}
            </div>
          </div>

          <div>
            <div className="field-label">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                Select Methodology-Aligned Testing Profiles ({selectedProfiles.length} selected)
                <InfoTip
                  label="Methodology-Aligned Testing Profiles help"
                  align="left"
                  maxWidth={310}
                  content={
                    <>
                      <span className="tip-title">16 Open-Source Versioned Profiles (v1.0.0)</span>
                      Hover any profile pill to inspect its category, rigor multiplier, focus area, and SHA-256 prompt digest. Profiles are methodology-aligned technical assessments, not legal replacements for human-accredited certifications.
                    </>
                  }
                />
              </span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {profilesCatalog.map((p) => {
                const active = selectedProfiles.includes(p.id);
                const guide = ACCREDITATION_GUIDE[p.id];
                return (
                  <Tooltip
                    key={p.id}
                    align="left"
                    maxWidth={305}
                    content={
                      <>
                        <span className="tip-title">
                          {p.name} · v{p.version} ({p.rigorWeight}× rigor)
                        </span>
                        <span style={{ color: "#94a3b8", display: "block", marginBottom: 3 }}>
                          {guide ? `${guide.jurisdiction} · ${guide.governingBody}` : p.category}
                        </span>
                        {guide?.shortSubtitle ?? p.focusArea}
                        <span className="tip-meta">
                          {p.promptDigest.slice(0, 26)}…
                        </span>
                      </>
                    }
                  >
                    <button
                      className="pill"
                      style={{
                        cursor: "pointer",
                        background: active ? "rgba(16, 185, 129, 0.16)" : undefined,
                        borderColor: active ? "rgba(16, 185, 129, 0.45)" : undefined,
                        color: active ? "#34d399" : undefined,
                      }}
                      onClick={() => toggleProfile(p.id)}
                    >
                      {active ? "✓ " : ""}{p.name}
                    </button>
                  </Tooltip>
                );
              })}
            </div>
          </div>
        </div>

        <div className="card" style={{ display: "grid", gap: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div className="mono" style={{ fontSize: 12.5, color: "#38bdf8" }}>
              .github/workflows/23security.yml
            </div>
            <button className="btn btn-sm btn-primary" onClick={() => void copyText("yaml", yaml)}>
              {copiedKey === "yaml" ? <Check size={13} /> : <Copy size={13} />}
              {copiedKey === "yaml" ? "Copied YAML" : "Copy Workflow"}
            </button>
          </div>
          <pre className="code-block">{yaml}</pre>
          <div style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.5 }}>
            <strong>Anti-Tampering &amp; Pre-Flight Reminder:</strong> Do not fork or copy the reusable workflow into your own repo, and do not switch to a self-hosted runner — 23Security's OIDC gate cryptographically verifies both <code className="mono">runner_environment === "github-hosted"</code> and the exact pinned <code className="mono">23Step/23security-actions</code> workflow ref, and checks credit balance before calling any BYOK LLM.
          </div>
        </div>
      </div>

      {/* Automated Billing: Recurring Subscriptions & Off-Session Auto-Top-Up */}
      <section
        className="card"
        id="automated-billing"
        style={{
          marginBottom: 20,
          borderColor: "rgba(16, 185, 129, 0.32)",
          background:
            "linear-gradient(180deg, rgba(16, 185, 129, 0.07) 0%, rgba(11, 17, 32, 0.96) 35%)",
          display: "grid",
          gap: 16,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <div
              className="mono"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                fontSize: 11.5,
                color: "#34d399",
                marginBottom: 6,
              }}
            >
              <RefreshCw size={13} /> AUTOMATED CADENCE BILLING · STRIPE SUBSCRIPTIONS &amp; AUTO-TOP-UP
            </div>
            <h2 style={{ margin: 0, fontSize: 19 }}>
              Keep Scheduled Runs Funded Automatically
            </h2>
            <p style={{ margin: "6px 0 0", fontSize: 13, color: "var(--text-secondary)", maxWidth: 780, lineHeight: 1.5 }}>
              Pair your scheduled workflow with a recurring Daily, Weekly, or Monthly Stripe Subscription (credits mint automatically on every paid cycle) or save a card for off-session Auto-Top-Up so scheduled runs never halt on zero credits.
            </p>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              className="btn btn-sm"
              onClick={() => setBillingTab("subscription")}
              style={{
                borderColor: billingTab === "subscription" ? "rgba(16, 185, 129, 0.55)" : "var(--border-subtle)",
                background: billingTab === "subscription" ? "rgba(16, 185, 129, 0.16)" : "var(--bg-surface-2)",
                color: billingTab === "subscription" ? "#34d399" : "var(--text-secondary)",
              }}
            >
              <RefreshCw size={13} /> Recurring Subscription
            </button>
            <button
              className="btn btn-sm"
              onClick={() => setBillingTab("autotopup")}
              style={{
                borderColor: billingTab === "autotopup" ? "rgba(56, 189, 248, 0.55)" : "var(--border-subtle)",
                background: billingTab === "autotopup" ? "rgba(56, 189, 248, 0.16)" : "var(--bg-surface-2)",
                color: billingTab === "autotopup" ? "#38bdf8" : "var(--text-secondary)",
              }}
            >
              <Zap size={13} /> Auto-Top-Up Card
            </button>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 12,
            alignItems: "end",
          }}
        >
          <div>
            <div className="field-label">GitHub Repository (OIDC Identity)</div>
            <input
              className="input mono"
              value={githubRepo}
              onChange={(e) => setGithubRepo(e.target.value.trim())}
              placeholder="owner/repo (e.g. 23Step/23Pass)"
            />
          </div>

          {billingTab === "subscription" ? (
            <>
              <div>
                <div className="field-label">Billing Interval</div>
                <div style={{ display: "flex", gap: 6 }}>
                  {(["monthly", "weekly", "daily"] as const).map((interval) => {
                    const active = subCadence === interval;
                    return (
                      <button
                        key={interval}
                        className="btn btn-sm"
                        onClick={() => setSubCadence(interval)}
                        style={{
                          flex: 1,
                          borderColor: active ? "rgba(16, 185, 129, 0.55)" : "var(--border-subtle)",
                          background: active ? "rgba(16, 185, 129, 0.16)" : "var(--bg-surface-2)",
                          color: active ? "#34d399" : "var(--text-secondary)",
                        }}
                      >
                        {interval.charAt(0).toUpperCase() + interval.slice(1)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="field-label">Credits per Cycle ($100 USD each)</div>
                <input
                  className="input mono"
                  type="number"
                  min={1}
                  max={31}
                  value={creditsPerCycle}
                  onChange={(e) =>
                    setCreditsPerCycle(Math.min(31, Math.max(1, Number.parseInt(e.target.value || "1", 10) || 1)))
                  }
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <div className="field-label">Refill Trigger Threshold (credits)</div>
                <input
                  className="input mono"
                  type="number"
                  min={0}
                  max={20}
                  value={autoTopUpThreshold}
                  onChange={(e) =>
                    setAutoTopUpThreshold(Math.min(20, Math.max(0, Number.parseInt(e.target.value || "0", 10) || 0)))
                  }
                />
              </div>

              <div>
                <div className="field-label">Credits Added per Refill ($100 USD each)</div>
                <input
                  className="input mono"
                  type="number"
                  min={1}
                  max={20}
                  value={autoTopUpQuantity}
                  onChange={(e) =>
                    setAutoTopUpQuantity(Math.min(20, Math.max(1, Number.parseInt(e.target.value || "1", 10) || 1)))
                  }
                />
              </div>
            </>
          )}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ fontSize: 12.5, color: "var(--text-secondary)", lineHeight: 1.5 }}>
            {billingTab === "subscription" ? (
              <label style={{ display: "inline-flex", alignItems: "center", gap: 7, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={subAutoTopUpFallback}
                  onChange={(e) => setSubAutoTopUpFallback(e.target.checked)}
                />
                Enable automatic off-session top-up fallback if ad-hoc runs exceed cycle credits
              </label>
            ) : (
              <span>
                Charges <strong className="mono">${(autoTopUpQuantity * 100).toLocaleString()} USD</strong> off-session only when a run executes with{" "}
                {autoTopUpThreshold === 0 ? "0 credits remaining" : `fewer than ${autoTopUpThreshold} credit(s) left`}.
              </span>
            )}
          </div>

          <button
            className="btn btn-primary"
            disabled={billingBusy}
            onClick={() => void launchAutomatedBillingCheckout()}
          >
            {billingTab === "subscription" ? <RefreshCw size={15} /> : <Zap size={15} />}
            {billingBusy
              ? "Opening Stripe Checkout…"
              : billingTab === "subscription"
                ? `Start ${subCadence.charAt(0).toUpperCase() + subCadence.slice(1)} Subscription ($${(creditsPerCycle * 100).toLocaleString()} USD)`
                : "Configure Auto-Top-Up Card ($0 Today)"}
            <ExternalLink size={13} />
          </button>
        </div>

        {billingError && (
          <div
            style={{
              padding: "9px 12px",
              borderRadius: 8,
              background: "rgba(239, 68, 68, 0.12)",
              border: "1px solid rgba(239, 68, 68, 0.35)",
              color: "#fca5a5",
              fontSize: 12.5,
            }}
          >
            {billingError}
          </div>
        )}
      </section>

      {/* Dynamic AI Coding Agent Instructions Studio */}
      <section
        className="card"
        id="ai-instructions"
        style={{
          borderColor: "rgba(56, 189, 248, 0.34)",
          background:
            "linear-gradient(180deg, rgba(56, 189, 248, 0.08) 0%, rgba(11, 17, 32, 0.96) 28%)",
          display: "grid",
          gap: 16,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <div
              className="mono"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                fontSize: 11.5,
                color: "#38bdf8",
                marginBottom: 6,
              }}
            >
              <Sparkles size={13} /> LIVE DYNAMIC AI INSTRUCTIONS · AUTO-SYNCED TO YOUR SELECTION
            </div>
            <h2 style={{ margin: 0, fontSize: 20, display: "flex", alignItems: "center", gap: 8 }}>
              <Bot size={20} color="#38bdf8" /> Paste into Claude Code, Antigravity, Codex, Cursor, or Copilot
            </h2>
            <p style={{ margin: "6px 0 0", fontSize: 13, color: "var(--text-secondary)", maxWidth: 780, lineHeight: 1.5 }}>
              Dynamically tailored to <code className="mono">{cleanSlug}</code> with your exact {selectedModels.length} model(s), {selectedProfiles.length} SHA-256 digested profile(s), required BYOK secret names, and anti-tampering OIDC guardrails.
            </p>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              className="btn btn-sm btn-primary"
              onClick={() => void copyText("instructions", dynamicInstructions)}
            >
              {copiedKey === "instructions" ? <Check size={13} /> : <Copy size={13} />}
              {copiedKey === "instructions" ? "Copied Instructions" : "Copy AI Instructions"}
            </button>
            <button className="btn btn-sm" onClick={downloadInstructions}>
              <Download size={13} /> Download {aiFormat === "cursor" ? ".mdc" : ".md"}
            </button>
          </div>
        </div>

        {/* Agent Format Tabs */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }} role="tablist" aria-label="AI instruction format">
          {(
            [
              ["prompt", "Universal Agent Prompt (Claude Code / Antigravity / Codex)"],
              ["agents", "AGENTS.md / CLAUDE.md Block"],
              ["cursor", "Cursor Rule (.cursor/rules/23security.mdc)"],
            ] as const
          ).map(([id, label], idx) => {
            const active = aiFormat === id;
            const tip = FORMAT_TOOLTIPS[id];
            return (
              <Tooltip
                key={id}
                align={idx === 0 ? "left" : idx === 2 ? "right" : "center"}
                maxWidth={300}
                content={
                  <>
                    <span className="tip-title">{tip.title}</span>
                    {tip.body}
                  </>
                }
              >
                <button
                  role="tab"
                  aria-selected={active}
                  className="btn btn-sm"
                  onClick={() => setAiFormat(id)}
                  style={{
                    borderColor: active ? "rgba(56, 189, 248, 0.55)" : "var(--border-subtle)",
                    background: active ? "rgba(56, 189, 248, 0.16)" : "rgba(5, 8, 16, 0.65)",
                    color: active ? "#38bdf8" : "var(--text-secondary)",
                  }}
                >
                  {label}
                </button>
              </Tooltip>
            );
          })}
        </div>

        {/* Dynamic Live /start.md Fetch URL Bar */}
        <div
          style={{
            padding: 13,
            borderRadius: 10,
            background: "rgba(4, 7, 14, 0.85)",
            border: "1px solid var(--border-subtle)",
            display: "grid",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <span className="mono" style={{ fontSize: 11.5, color: "#94a3b8", display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Link2 size={13} color="#10b981" /> Live Machine-Readable Endpoint (<code style={{ color: "#34d399" }}>text/markdown</code>)
              <InfoTip
                label="Live Machine-Readable Endpoint help"
                align="left"
                content={
                  <>
                    <span className="tip-title">Edge-Rendered Dynamic Markdown</span>
                    Any AI coding agent or CLI can fetch this URL directly to retrieve your exact tailored setup instructions without scraping HTML.
                  </>
                }
              />
            </span>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <Tooltip
                align="center"
                content="Copies a 1-sentence prompt telling your AI agent to fetch and execute the live /start.md URL."
              >
                <button className="btn btn-sm" onClick={() => void copyText("oneliner", oneLinerAgentPrompt)}>
                  {copiedKey === "oneliner" ? <Check size={12} /> : <Copy size={12} />}
                  {copiedKey === "oneliner" ? "Copied 1-Liner" : "Copy 1-Line Agent Prompt"}
                </button>
              </Tooltip>
              <Tooltip
                align="center"
                content="Copies a curl command to fetch the rendered Markdown instructions directly in your terminal."
              >
                <button className="btn btn-sm" onClick={() => void copyText("curl", curlCommand)}>
                  {copiedKey === "curl" ? <Check size={12} /> : <Copy size={12} />}
                  {copiedKey === "curl" ? "Copied curl" : "Copy curl"}
                </button>
              </Tooltip>
              <Tooltip
                align="right"
                content="Opens the live text/markdown response from Cloudflare Edge in a new browser tab."
              >
                <a className="btn btn-sm" href={dynamicMdUrl} target="_blank" rel="noreferrer">
                  Open Raw <ExternalLink size={12} />
                </a>
              </Tooltip>
            </div>
          </div>

          <div
            className="mono"
            style={{
              fontSize: 11.5,
              color: "#38bdf8",
              overflowWrap: "anywhere",
              padding: "8px 10px",
              borderRadius: 7,
              background: "rgba(15, 23, 42, 0.7)",
              border: "1px solid rgba(56, 189, 248, 0.18)",
            }}
          >
            {dynamicMdUrl}
          </div>
        </div>

        {/* Full Live Generated Markdown Preview */}
        <pre
          className="code-block"
          style={{
            whiteSpace: "pre-wrap",
            maxHeight: 460,
            overflowY: "auto",
            fontSize: 12,
            lineHeight: 1.58,
          }}
        >
          {dynamicInstructions}
        </pre>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
            fontSize: 12,
            color: "var(--text-secondary)",
          }}
        >
          <span>
            Machine discovery index also published at{" "}
            <a href="/llms.txt" target="_blank" rel="noreferrer" className="mono" style={{ color: "#38bdf8" }}>
              https://23security.io/llms.txt
            </a>
          </span>
          <span className="mono" style={{ color: "var(--text-muted)" }}>
            Zero source code sent · Zero secrets printed
          </span>
        </div>
      </section>
    </div>
  );
}
