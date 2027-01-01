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
import {
  buildDynamicStartMdUrl,
  buildWorkflowYaml,
  generateDynamicAiInstructions,
  sanitizeModels,
  sanitizeProfiles,
  sanitizeRepo,
  sanitizeSlug,
  type AiInstructionFormat,
  type VisibilityMode,
} from "../lib/aiInstructions";
import type { TestingProfileCatalogEntry } from "../types";

const profilesCatalog = profilesCatalogRaw as TestingProfileCatalogEntry[];

function readInitialConfigFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const companySlug = sanitizeSlug(params.get("company"), "acme-corp");
  const repository = sanitizeRepo(params.get("repo"));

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

  return { companySlug, repository, profiles, models, visibility, require23Pass, format };
}

export function StartAuditPage() {
  const initial = useMemo(() => readInitialConfigFromUrl(), []);
  const [companySlug, setCompanySlug] = useState(initial.companySlug);
  const [repository, setRepository] = useState(initial.repository);
  const [selectedProfiles, setSelectedProfiles] = useState<string[]>(initial.profiles);
  const [selectedModels, setSelectedModels] = useState<string[]>(initial.models);
  const [visibility, setVisibility] = useState<VisibilityMode>(initial.visibility);
  const [require23Pass, setRequire23Pass] = useState(initial.require23Pass);
  const [includeBadges, setIncludeBadges] = useState(true);
  const [aiFormat, setAiFormat] = useState<AiInstructionFormat>(initial.format);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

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
          repository,
          profiles: selectedProfiles,
          models: selectedModels,
          visibility,
          require23Pass,
          includeBadges,
          format: aiFormat,
        },
        profilesCatalog,
      ),
    [companySlug, repository, selectedProfiles, selectedModels, visibility, require23Pass, includeBadges, aiFormat],
  );

  const dynamicMdUrl = useMemo(
    () =>
      buildDynamicStartMdUrl(
        {
          companySlug: companySlug || "acme-corp",
          repository,
          profiles: selectedProfiles,
          models: selectedModels,
          visibility,
          require23Pass,
          format: aiFormat,
        },
        "https://23security.io",
      ),
    [companySlug, repository, selectedProfiles, selectedModels, visibility, require23Pass, aiFormat],
  );

  // Keep /start URL query params synced for easy sharing
  useEffect(() => {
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

  return (
    <div className="container" style={{ paddingTop: 32 }}>
      <div style={{ marginBottom: 24 }}>
        <div className="hero-eyebrow">
          <CreditCard size={14} /> Flat $100 USD per Run · BYOK LLM Secrets · Zero Code Access
        </div>
        <h1 style={{ margin: "0 0 8px", fontSize: 30, letterSpacing: "-0.025em" }}>
          End-to-End Zero-Code Attestation Workflow
        </h1>
        <p style={{ margin: 0, color: "var(--text-secondary)", maxWidth: 820, fontSize: 14.5, lineHeight: 1.55 }}>
          Your code never leaves your official GitHub-hosted runner. Configure your organization, approved V1.0 models, and methodology-aligned profiles below to generate both your pinned GitHub Action YAML and live, tailored{" "}
          <strong style={{ color: "var(--text-primary)" }}>AI Coding Agent instructions</strong> (or fetch directly via{" "}
          <code className="mono" style={{ color: "#38bdf8" }}>/start.md</code>).
        </p>
      </div>

      {/* 5-step architecture cards */}
      <div className="principles-strip" style={{ marginTop: 0 }}>
        {[
          [CreditCard, "1. Authorize Run ($100)", "Flat $100 USD Stripe payment mints a single-use cryptographic run token. Decoupled billing layer."],
          [Terminal, "2. Run on GitHub-Hosted VM", "Pinned 23security-actions@v1.0.0 runs read-only with BYOK secrets. Zero source code leaves GitHub."],
          [ShieldCheck, "3. OIDC Verify & Sign", "23Security verifies GitHub OIDC claims and signs independent Gemini, Opus, and Astra 23Sec scores."],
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

      {/* Interactive Configurator + Workflow YAML */}
      <div className="two-col" style={{ alignItems: "start", marginBottom: 20 }}>
        <div className="card" style={{ display: "grid", gap: 16 }}>
          <h3 style={{ margin: 0, fontSize: 16 }}>Configure Your Attestation & AI Instructions</h3>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <div className="field-label">Organization Slug</div>
              <input
                className="input mono"
                value={companySlug}
                onChange={(e) => setCompanySlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                placeholder="acme-corp"
              />
            </div>

            <div>
              <div className="field-label">
                <span>Target GitHub Repo</span>
                <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>optional</span>
              </div>
              <input
                className="input mono"
                value={repository}
                onChange={(e) => setRepository(e.target.value.replace(/[^A-Za-z0-9_./-]/g, ""))}
                placeholder="owner/repo"
              />
            </div>
          </div>

          <div>
            <div className="field-label">Trust Page Visibility Mode</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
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

              {visibility === "invite_only" ? (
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
              ) : (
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
              )}
            </div>
          </div>

          <div>
            <div className="field-label">Approved V1.0 Frontier Models (Independent Scores)</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {["gemini-neon xhard", "opus 5.6 max", "Astra 6.3 max"].map((m) => {
                const active = selectedModels.includes(m);
                return (
                  <button
                    key={m}
                    className="btn btn-sm mono"
                    onClick={() => toggleModel(m)}
                    style={{
                      borderColor: active ? "rgba(56, 189, 248, 0.5)" : "var(--border-subtle)",
                      background: active ? "rgba(56, 189, 248, 0.14)" : "var(--bg-surface-2)",
                    }}
                  >
                    {active ? "✓ " : ""}{m}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="field-label">Select Methodology-Aligned Testing Profiles ({selectedProfiles.length} selected)</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {profilesCatalog.map((p) => {
                const active = selectedProfiles.includes(p.id);
                return (
                  <button
                    key={p.id}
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
              Dynamically tailored to <code className="mono">{sanitizeSlug(companySlug)}</code> with your exact {selectedModels.length} model(s), {selectedProfiles.length} SHA-256 digested profile(s), required BYOK secret names, and anti-tampering OIDC guardrails.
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
          ).map(([id, label]) => {
            const active = aiFormat === id;
            return (
              <button
                key={id}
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
            </span>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <button className="btn btn-sm" onClick={() => void copyText("oneliner", oneLinerAgentPrompt)}>
                {copiedKey === "oneliner" ? <Check size={12} /> : <Copy size={12} />}
                {copiedKey === "oneliner" ? "Copied 1-Liner" : "Copy 1-Line Agent Prompt"}
              </button>
              <button className="btn btn-sm" onClick={() => void copyText("curl", curlCommand)}>
                {copiedKey === "curl" ? <Check size={12} /> : <Copy size={12} />}
                {copiedKey === "curl" ? "Copied curl" : "Copy curl"}
              </button>
              <a className="btn btn-sm" href={dynamicMdUrl} target="_blank" rel="noreferrer">
                Open Raw <ExternalLink size={12} />
              </a>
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
