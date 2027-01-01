import { useMemo, useState } from "react";
import { BookOpen, Check, Copy, ExternalLink, FileCode2, Info, Layers } from "lucide-react";
import profilesCatalogRaw from "../data/profiles-catalog.json";
import { ACCREDITATION_GUIDE } from "../data/accreditationGuide";
import type { TestingProfileCatalogEntry } from "../types";

const profilesCatalog = profilesCatalogRaw as TestingProfileCatalogEntry[];

interface ProfilesPageProps {
  initialProfileId?: string;
  onNavigate?: (path: string) => void;
}

export function ProfilesPage({ initialProfileId, onNavigate }: ProfilesPageProps) {
  const [selectedId, setSelectedId] = useState(
    initialProfileId && profilesCatalog.some((p) => p.id === initialProfileId)
      ? initialProfileId
      : profilesCatalog[0]!.id,
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const grouped = useMemo(() => {
    const map = new Map<string, TestingProfileCatalogEntry[]>();
    for (const p of profilesCatalog) {
      const list = map.get(p.category) ?? [];
      list.push(p);
      map.set(p.category, list);
    }
    return Array.from(map.entries());
  }, []);

  const active = profilesCatalog.find((p) => p.id === selectedId) ?? profilesCatalog[0]!;
  const activeGuide = ACCREDITATION_GUIDE[active.id];
  const githubPromptUrl = `https://github.com/23Step/23security-actions/blob/v1.0.0/${active.githubPromptPath}`;

  const sampleWorkflow = `name: 23Security Attestation (${active.name})
on:
  workflow_dispatch:

jobs:
  attest:
    uses: 23Step/23security-actions/.github/workflows/23sec-attest.yml@v1.0.0
    permissions:
      contents: read
      id-token: write
    with:
      company_slug: your-company
      profiles: ${active.id}
      models: "gemini-neon xhard,opus 5.6 max,Astra 6.3 max"
    secrets:
      RUN_AUTHORIZATION_TOKEN: \${{ secrets.SEC23_RUN_TOKEN }}
      GEMINI_API_KEY: \${{ secrets.GEMINI_API_KEY }}
      OPUS_API_KEY: \${{ secrets.OPUS_API_KEY }}
      ASTRA_API_KEY: \${{ secrets.ASTRA_API_KEY }}`;

  const copyText = async (id: string, text: string) => {
    await navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="container" style={{ paddingTop: 32 }}>
      <div style={{ marginBottom: 22 }}>
        <div className="hero-eyebrow">
          <FileCode2 size={14} /> Open-Source Prompt Transparency · 23security-actions@v1.0.0
        </div>
        <h1 style={{ margin: "0 0 8px", fontSize: 30, letterSpacing: "-0.025em" }}>
          16 Versioned Open-Source Testing Profiles
        </h1>
        <p style={{ margin: 0, color: "var(--text-secondary)", maxWidth: 820, fontSize: 14.5, lineHeight: 1.55 }}>
          Every 23Security GitHub Action and prompt profile is strictly open-source, versioned, and SHA-256 digested inside every signed attestation. Click any profile below to inspect its exact verbatim prompts.
        </p>
      </div>

      <div
        className="card card-tight"
        style={{
          marginBottom: 20,
          borderColor: "rgba(245, 158, 11, 0.3)",
          background: "rgba(245, 158, 11, 0.06)",
          display: "flex",
          gap: 10,
          alignItems: "flex-start",
        }}
      >
        <Info size={16} color="#f59e0b" style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ fontSize: 12.5, color: "#fde68a", lineHeight: 1.5 }}>
          <strong>Compliance Positioning:</strong> All testing profiles are explicitly labeled as{" "}
          <strong>methodology-aligned</strong> (simulating the technical scope and rigor of each standard) rather than claiming legal equivalence to human-accredited certifications where regulators mandate accredited human assessors.
        </div>
      </div>

      <div className="two-col" style={{ gridTemplateColumns: "0.78fr 1.22fr", alignItems: "start" }}>
        {/* Left grouped directory */}
        <div className="card" style={{ display: "grid", gap: 16 }}>
          {grouped.map(([category, list]) => (
            <div key={category}>
              <div
                className="mono"
                style={{
                  fontSize: 11,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: "var(--text-muted)",
                  marginBottom: 8,
                }}
              >
                {category}
              </div>
              <div style={{ display: "grid", gap: 6 }}>
                {list.map((p) => {
                  const isSel = p.id === active.id;
                  return (
                    <button
                      key={p.id}
                      className="btn"
                      onClick={() => setSelectedId(p.id)}
                      style={{
                        justifyContent: "space-between",
                        textAlign: "left",
                        padding: "9px 12px",
                        background: isSel ? "rgba(56, 189, 248, 0.14)" : "rgba(5, 8, 16, 0.65)",
                        borderColor: isSel ? "rgba(56, 189, 248, 0.45)" : "var(--border-subtle)",
                      }}
                    >
                      <span style={{ fontWeight: 600, fontSize: 13 }}>{p.name}</span>
                      <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                        v{p.version}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Right full prompt viewer */}
        <div className="card" style={{ display: "grid", gap: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
            <div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
                <span className="pill">{active.category}</span>
                {activeGuide && <span className="pill">{activeGuide.jurisdiction}</span>}
                {activeGuide && <span className="pill">{activeGuide.governingBody}</span>}
              </div>
              <h2 style={{ margin: "6px 0 4px", fontSize: 22 }}>{active.name}</h2>
              <div style={{ fontSize: 13.5, color: "var(--text-secondary)" }}>
                {activeGuide?.shortSubtitle ?? active.focusArea}
              </div>
            </div>
            <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
              {onNavigate && (
                <>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onNavigate(`/stack-coverage?profiles=${encodeURIComponent(active.id)}`)}
                  >
                    <Layers size={12} color="#38bdf8" /> Stack Heatmap
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onNavigate(`/buyer-guide?profiles=${encodeURIComponent(active.id)}`)}
                  >
                    <BookOpen size={12} color="#a78bfa" /> Buyer Guide
                  </button>
                </>
              )}
              <a className="btn btn-sm" href={githubPromptUrl} target="_blank" rel="noreferrer">
                View on GitHub <ExternalLink size={12} />
              </a>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: 10,
              padding: 12,
              borderRadius: 10,
              background: "rgba(5, 8, 16, 0.7)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <div>
              <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Profile ID & Version</div>
              <div className="mono" style={{ fontSize: 13, fontWeight: 600 }}>
                {active.id}@v{active.version}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Rigor Weight</div>
              <div className="mono" style={{ fontSize: 13, fontWeight: 600 }}>
                {active.rigorWeight}×
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Prompt SHA-256 Digest</div>
              <div className="mono" style={{ fontSize: 11.5, color: "#34d399", whiteSpace: "nowrap" }} title={active.promptDigest}>
                {active.promptDigest.slice(0, 23)}…
              </div>
            </div>
          </div>

          <div>
            <div className="field-label">Control Domains Assessed</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {active.controlDomains.map((d) => (
                <span key={d} className="pill" style={{ fontFamily: "var(--font-sans)", fontSize: 12 }}>
                  {d}
                </span>
              ))}
            </div>
          </div>

          <div>
            <div className="field-label">
              <span>Exact System Prompt (v{active.version})</span>
              <button className="btn btn-sm" onClick={() => copyText("sys", active.systemPrompt)}>
                {copiedId === "sys" ? <Check size={12} /> : <Copy size={12} />} Copy
              </button>
            </div>
            <pre className="code-block" style={{ whiteSpace: "pre-wrap" }}>
              {active.systemPrompt}
            </pre>
          </div>

          <div>
            <div className="field-label">
              <span>Exact Assessment Prompt (v{active.version})</span>
              <button className="btn btn-sm" onClick={() => copyText("assess", active.assessmentPrompt)}>
                {copiedId === "assess" ? <Check size={12} /> : <Copy size={12} />} Copy
              </button>
            </div>
            <pre className="code-block" style={{ whiteSpace: "pre-wrap" }}>
              {active.assessmentPrompt}
            </pre>
          </div>

          <div>
            <div className="field-label">
              <span>Pinned GitHub Reusable Workflow Snippet</span>
              <button className="btn btn-sm" onClick={() => copyText("wf", sampleWorkflow)}>
                {copiedId === "wf" ? <Check size={12} /> : <Copy size={12} />} Copy YAML
              </button>
            </div>
            <pre className="code-block">{sampleWorkflow}</pre>
          </div>
        </div>
      </div>
    </div>
  );
}
