import { useEffect, useMemo, useState } from "react";
import {
  Bot,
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
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";
import profilesCatalogRaw from "../data/profiles-catalog.json";
import { ACCREDITATION_GUIDE } from "../data/accreditationGuide";
import { AccreditationAdvisor } from "../components/AccreditationAdvisor";
import { InfoTip, Tooltip } from "../components/Tooltip";
import {
  STRIPE_PAYMENT_LINK_URL,
  buildDynamicStartMdUrl,
  buildWorkflowYaml,
  generateDynamicAiInstructions,
  sanitizeModels,
  sanitizeProfiles,
  sanitizeSlug,
  type AiInstructionFormat,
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
  const require23Pass = params.get("require_23pass") === "1";

  const rawFmt = params.get("format");
  const format: AiInstructionFormat =
    rawFmt === "agents" || rawFmt === "cursor" ? rawFmt : "prompt";

  return { companySlug, profiles, models, visibility, require23Pass, format };
}

interface StartAuditPageProps {
  onNavigate?: (path: string) => void;
}

export function StartAuditPage({ onNavigate }: StartAuditPageProps) {
  const initial = useMemo(() => readInitialConfigFromUrl(), []);
  const [companySlug, setCompanySlug] = useState(initial.companySlug);
  const [selectedProfiles, setSelectedProfiles] = useState<string[]>(initial.profiles);
  const [selectedModels, setSelectedModels] = useState<string[]>(initial.models);
  const [visibility, setVisibility] = useState<VisibilityMode>(initial.visibility);
  const [require23Pass, setRequire23Pass] = useState(initial.require23Pass);
  const [includeBadges, setIncludeBadges] = useState(true);
  const [aiFormat, setAiFormat] = useState<AiInstructionFormat>(initial.format);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<{
    state: "idle" | "checking" | "credited" | "pending";
    githubRepository?: string;
    creditsAdded?: number;
    remainingCredits?: number;
  }>({ state: "idle" });

  // Detect return from Stripe Payment Link (?paid=1&session_id=cs_...) and confirm OIDC repo credit
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("paid") !== "1") return;
    const sessionId = params.get("session_id");
    if (!sessionId) {
      setPaymentStatus({ state: "credited" });
      return;
    }
    let cancelled = false;
    setPaymentStatus({ state: "checking" });
    fetch(`https://api.23security.io/api/v1/billing/credits/status?session_id=${encodeURIComponent(sessionId)}`)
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
            if (data.companySlug) {
              setCompanySlug(data.companySlug);
            }
          } else {
            setPaymentStatus({ state: "pending" });
          }
        },
      )
      .catch(() => {
        if (!cancelled) setPaymentStatus({ state: "pending" });
      });
    return () => {
      cancelled = true;
    };
  }, []);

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
      }),
    [companySlug, selectedProfiles, selectedModels],
  );

  const dynamicInstructions = useMemo(
    () =>
      generateDynamicAiInstructions(
        {
          companySlug: companySlug || "acme-corp",
          profiles: selectedProfiles,
          models: selectedModels,
          visibility,
          require23Pass,
          includeBadges,
          format: aiFormat,
        },
        profilesCatalog,
      ),
    [companySlug, selectedProfiles, selectedModels, visibility, require23Pass, includeBadges, aiFormat],
  );

  const dynamicMdUrl = useMemo(
    () =>
      buildDynamicStartMdUrl(
        {
          companySlug: companySlug || "acme-corp",
          profiles: selectedProfiles,
          models: selectedModels,
          visibility,
          require23Pass,
          format: aiFormat,
        },
        "https://23security.io",
      ),
    [companySlug, selectedProfiles, selectedModels, visibility, require23Pass, aiFormat],
  );

  // Keep /start URL query params synced for easy sharing (preserve paid/session_id return params if present)
  useEffect(() => {
    const current = new URLSearchParams(window.location.search);
    if (current.get("paid") === "1") return;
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
            <CreditCard size={14} /> Flat $100 USD per Run · Zero Run-Token Rotation · BYOK LLM Secrets
          </div>
          <h1 style={{ margin: "0 0 8px", fontSize: 30, letterSpacing: "-0.025em" }}>
            End-to-End Zero-Code Attestation Workflow
          </h1>
          <p style={{ margin: 0, color: "var(--text-secondary)", maxWidth: 760, fontSize: 14.5, lineHeight: 1.55 }}>
            Pay flat $100 USD per run credit via Stripe, bind it automatically to your repository's GitHub OIDC identity (no run token secret to copy or rotate), and execute the pinned reusable workflow inside your own official GitHub-hosted runner.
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
                    <code className="mono">{paymentStatus.githubRepository}</code> ({paymentStatus.remainingCredits ?? 1} remaining). No{" "}
                    <code className="mono">SEC23_RUN_TOKEN</code> secret needed — just run your workflow!
                  </>
                ) : (
                  <>Your OIDC repository credit is ready — trigger your GitHub Actions workflow below.</>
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
          [Terminal, "2. Run on GitHub-Hosted VM", "Pinned 23security-actions@v1.0.0 runs read-only with BYOK secrets. Zero run-token secrets to rotate."],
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
            <strong>Anti-Tampering Reminder:</strong> Do not fork or copy the reusable workflow into your own repo, and do not switch to a self-hosted runner — 23Security's OIDC gate cryptographically verifies both <code className="mono">runner_environment === "github-hosted"</code> and the exact pinned <code className="mono">23Step/23security-actions</code> workflow ref.
          </div>
        </div>
      </div>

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
