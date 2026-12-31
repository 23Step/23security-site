import { useState } from "react";
import { Check, Copy, CreditCard, GitMerge, GitPullRequest, ShieldCheck, Terminal } from "lucide-react";
import profilesCatalogRaw from "../data/profiles-catalog.json";
import type { TestingProfileCatalogEntry } from "../types";

const profilesCatalog = profilesCatalogRaw as TestingProfileCatalogEntry[];

export function StartAuditPage() {
  const [companySlug, setCompanySlug] = useState("acme-corp");
  const [selectedProfiles, setSelectedProfiles] = useState<string[]>([
    "crest",
    "soc2-type2",
    "owasp-asvs",
  ]);
  const [selectedModels, setSelectedModels] = useState<string[]>([
    "gemini-neon xhard",
    "opus 5.6 max",
    "Astra 6.3 max",
  ]);
  const [copied, setCopied] = useState(false);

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

  const yaml = `name: 23Security Cryptographic Attestation
on:
  workflow_dispatch:

jobs:
  attest:
    uses: 23Step/23security-actions/.github/workflows/23sec-attest.yml@v1.0.0
    permissions:
      contents: read
      id-token: write
    with:
      company_slug: ${companySlug || "your-company"}
      profiles: "${selectedProfiles.join(",")}"
      models: "${selectedModels.join(",")}"
    secrets:
      RUN_AUTHORIZATION_TOKEN: \${{ secrets.SEC23_RUN_TOKEN }}
      GEMINI_API_KEY: \${{ secrets.GEMINI_API_KEY }}
      OPUS_API_KEY: \${{ secrets.OPUS_API_KEY }}
      ASTRA_API_KEY: \${{ secrets.ASTRA_API_KEY }}`;

  const handleCopy = async () => {
    await navigator.clipboard?.writeText(yaml);
    setCopied(true);
    setTimeout(() => setCopied(false), 1700);
  };

  return (
    <div className="container" style={{ paddingTop: 32 }}>
      <div style={{ marginBottom: 24 }}>
        <div className="hero-eyebrow">
          <CreditCard size={14} /> Flat $100 USD per Run · BYOK LLM Secrets · Zero Code Access
        </div>
        <h1 style={{ margin: "0 0 8px", fontSize: 30, letterSpacing: "-0.025em" }}>
          End-to-End Zero-Code Attestation Workflow
        </h1>
        <p style={{ margin: 0, color: "var(--text-secondary)", maxWidth: 800, fontSize: 14.5, lineHeight: 1.55 }}>
          Your code never leaves your official GitHub-hosted runner. Pay flat $100 USD per attestation run via Stripe, execute the pinned reusable workflow with your own LLM keys, review the full report in your private compliance repo, and merge the PR to publish sanitized scores.
        </p>
      </div>

      {/* 5-step architecture cards */}
      <div className="principles-strip" style={{ marginTop: 0 }}>
        {[
          [CreditCard, "1. Authorize Run ($100)", "Flat $100 USD Stripe payment mints a single-use cryptographic run token. Decoupled billing layer."],
          [Terminal, "2. Run on GitHub-Hosted VM", "Pinned 23security-actions@v1.0.0 runs read-only with BYOK secrets. Zero source code leaves GitHub."],
          [ShieldCheck, "3. OIDC Verify & Sign", "23Security verifies GitHub OIDC claims and signs independent Gemini, Opus, and Astra 23Sec scores."],
          [GitPullRequest, "4. Private Compliance PR", "Full report lands in your private compliance repo (Read + Merge/Close + Invite Viewers only)."],
          [GitMerge, "5. Merge -> Auto-Publish", "Merging the compliance PR auto-merges sanitized scores into 23Security.com.au (or Invite-Only)."],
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

      {/* Interactive Workflow YAML Generator */}
      <div className="two-col" style={{ alignItems: "start" }}>
        <div className="card" style={{ display: "grid", gap: 16 }}>
          <h3 style={{ margin: 0, fontSize: 16 }}>Configure Your Pinned Workflow</h3>

          <div>
            <div className="field-label">Organization Slug</div>
            <input
              className="input mono"
              value={companySlug}
              onChange={(e) => setCompanySlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
            />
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
            <button className="btn btn-sm btn-primary" onClick={handleCopy}>
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? "Copied YAML" : "Copy Workflow"}
            </button>
          </div>
          <pre className="code-block">{yaml}</pre>
          <div style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.5 }}>
            <strong>Anti-Tampering Reminder:</strong> Do not fork or copy the reusable workflow into your own repo, and do not switch to a self-hosted runner — 23Security's OIDC gate cryptographically verifies both <code className="mono">runner_environment === "github-hosted"</code> and the exact pinned <code className="mono">23Step/23security-actions</code> workflow ref.
          </div>
        </div>
      </div>
    </div>
  );
}
