import { useEffect, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Building2,
  ExternalLink,
  GitPullRequest,
  Globe,
  Layers,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import jwksData from "../data/jwks.json";
import profilesCatalogRaw from "../data/profiles-catalog.json";
import { ACCREDITATION_GUIDE } from "../data/accreditationGuide";
import { Tooltip } from "../components/Tooltip";
import { verifyAttestationInBrowser } from "../lib/verifier";
import { ScoreGauge } from "../components/ScoreGauge";
import { TrendChart } from "../components/TrendChart";
import { VerificationWidget } from "../components/VerificationWidget";
import { BadgeStudio } from "../components/BadgeStudio";
import type {
  CompanyRecord,
  JwksDocument,
  ScoreIdentifier,
  TestingProfileCatalogEntry,
} from "../types";

const profilesCatalog = profilesCatalogRaw as TestingProfileCatalogEntry[];
const profileById = new Map(profilesCatalog.map((p) => [p.id, p]));

interface CompanyTrustPageProps {
  company: CompanyRecord;
  isInviteOnlySession?: boolean;
  viewerLabel?: string;
  verifiedWith23Pass?: boolean;
  onBack: () => void;
  onOpenProfiles: (profileId?: string) => void;
  onNavigate?: (path: string) => void;
}

export function CompanyTrustPage({
  company,
  isInviteOnlySession = false,
  viewerLabel,
  verifiedWith23Pass = false,
  onBack,
  onOpenProfiles,
  onNavigate,
}: CompanyTrustPageProps) {
  const runs = company.attestations.runs;
  const [selectedRunIdx, setSelectedRunIdx] = useState(runs.length - 1);
  const [selectedBundleIdx, setSelectedBundleIdx] = useState(0);
  const [verifiedMap, setVerifiedMap] = useState<Partial<Record<ScoreIdentifier, boolean>>>({});

  const activeRun = runs[selectedRunIdx] ?? runs[runs.length - 1]!;

  useEffect(() => {
    let cancelled = false;
    setVerifiedMap({});
    Promise.all(
      activeRun.bundles.map(async (bundle) => {
        const res = await verifyAttestationInBrowser(bundle, jwksData as JwksDocument);
        return [bundle.payload.scoreIdentifier, res.valid] as const;
      }),
    ).then((pairs) => {
      if (!cancelled) {
        setVerifiedMap(Object.fromEntries(pairs));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeRun]);

  const { profile } = company;
  const editProfileUrl = `https://github.com/23Step/23security-site/edit/main/data/companies/${profile.slug}/profile.json`;

  return (
    <div className="container" style={{ paddingTop: 28 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18, flexWrap: "wrap", gap: 10 }}>
        <button className="btn btn-sm" onClick={onBack}>
          <ArrowLeft size={14} /> Back to Leaderboard
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          {isInviteOnlySession ? (
            <>
              <span className="pill pill-invite">
                <Lock size={12} /> Invite-Only Trust Page (noindex)
              </span>
              {verifiedWith23Pass && (
                <span className="pill pill-verified">
                  <ShieldCheck size={12} /> 23Pass™ Verified Viewer
                </span>
              )}
              {viewerLabel && <span className="pill">{viewerLabel}</span>}
            </>
          ) : (
            <span className="pill pill-verified">
              <Globe size={12} /> Public Static Trust Page
            </span>
          )}
        </div>
      </div>

      {/* Custom Company Profile Block (maintained via Gated PRs) */}
      <section className="card" style={{ marginBottom: 18 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div style={{ maxWidth: 760 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 11,
                  background: "linear-gradient(135deg, rgba(56,189,248,0.22), rgba(16,185,129,0.22))",
                  border: "1px solid rgba(56,189,248,0.35)",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                <Building2 size={20} color="#38bdf8" />
              </div>
              <div>
                <h1 style={{ margin: 0, fontSize: 26, letterSpacing: "-0.02em" }}>{profile.name}</h1>
                <div style={{ fontSize: 13.5, color: "var(--text-secondary)" }}>{profile.tagline}</div>
              </div>
            </div>

            <p style={{ margin: "14px 0 14px", fontSize: 14, color: "#cbd5e1", lineHeight: 1.6 }}>
              {profile.description}
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <a className="pill" href={profile.website} target="_blank" rel="noreferrer">
                <Globe size={12} /> {profile.website.replace(/^https?:\/\//, "")} <ExternalLink size={11} />
              </a>
              <a className="pill" href={`mailto:${profile.securityContactEmail}`}>
                <Mail size={12} /> {profile.securityContactEmail}
              </a>
              <span className="pill">{profile.industry}</span>
              <span className="pill">{profile.headquarters}</span>
              {profile.trustCenterLinks.map((lnk) => (
                <a key={lnk.url} className="pill" href={lnk.url} target="_blank" rel="noreferrer">
                  {lnk.label} <ExternalLink size={11} />
                </a>
              ))}
            </div>
          </div>

          <div
            style={{
              background: "rgba(5, 8, 16, 0.7)",
              border: "1px solid var(--border-subtle)",
              borderRadius: 10,
              padding: 13,
              maxWidth: 290,
            }}
          >
            <div style={{ fontSize: 11.5, fontWeight: 700, color: "#e2e8f0", display: "flex", alignItems: "center", gap: 6 }}>
              <GitPullRequest size={13} color="#38bdf8" /> Customer-Maintained Section
            </div>
            <p style={{ margin: "6px 0 10px", fontSize: 11.5, color: "var(--text-secondary)", lineHeight: 1.45 }}>
              Only non-attested branding in <code className="mono">profile.json</code> can be updated via Gated PR. Attested 23Sec scores are strictly read-only.
            </p>
            <a className="btn btn-sm" href={editProfileUrl} target="_blank" rel="noreferrer" style={{ width: "100%" }}>
              Edit Profile via Gated PR <ExternalLink size={12} />
            </a>
          </div>
        </div>
      </section>

      {/* Run selector */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
          marginBottom: 14,
        }}
      >
        <h2 style={{ margin: 0, fontSize: 18 }}>Independent 23Sec Model Scores</h2>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>Attested Run:</span>
          <select
            className="select"
            style={{ width: "auto" }}
            value={selectedRunIdx}
            onChange={(e) => {
              setSelectedRunIdx(Number(e.target.value));
              setSelectedBundleIdx(0);
            }}
          >
            {runs.map((r, i) => (
              <option key={r.runId} value={i}>
                {r.attestedAt.slice(0, 10)} · {r.runId} ({r.commitSha.slice(0, 7)})
                {i === runs.length - 1 ? " [Latest]" : ""}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Three Independent 23Sec Score Cards */}
      <section className="score-cards-grid" style={{ marginBottom: 18 }}>
        {activeRun.bundles.map((bundle, idx) => (
          <ScoreGauge
            key={bundle.payload.scoreIdentifier}
            bundle={bundle}
            verified={verifiedMap[bundle.payload.scoreIdentifier] ?? null}
            onInspectBundle={() => {
              setSelectedBundleIdx(idx);
              document.getElementById("cryptographic-verification")?.scrollIntoView({ behavior: "smooth" });
            }}
          />
        ))}
      </section>

      {/* Historical Trend + Run Summary / Prompt Transparency */}
      <section className="two-col" style={{ marginBottom: 18 }}>
        <TrendChart runs={runs} />

        <div className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h3 style={{ margin: 0, fontSize: 15 }}>Run Summary & Prompt Transparency</h3>
          <div style={{ display: "grid", gap: 8, fontSize: 12.5 }}>
            {[
              ["Run ID", activeRun.runId],
              ["Commit SHA", activeRun.commitSha],
              ["GitHub Runner", activeRun.bundles[0]?.payload.oidc.runnerEnvironment ?? "github-hosted"],
              ["Action Version", activeRun.actionVersion],
              ["Pinned Workflow", activeRun.bundles[0]?.payload.oidc.jobWorkflowRef ?? ""],
              ["Read-Only Scope", `${activeRun.scopeStats.filesAnalyzed} files (${Math.round(activeRun.scopeStats.totalBytesAnalyzed / 1024)} KB)`],
              ["Attested Timestamp", activeRun.attestedAt],
            ].map(([k, v]) => (
              <div
                key={k}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 10,
                  paddingBottom: 6,
                  borderBottom: "1px solid rgba(148, 163, 184, 0.08)",
                }}
              >
                <span style={{ color: "var(--text-muted)", flexShrink: 0 }}>{k}</span>
                <span className="mono" style={{ color: "#e2e8f0", textAlign: "right", overflowWrap: "anywhere", fontSize: 11.5 }}>
                  {v}
                </span>
              </div>
            ))}
          </div>

          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 8 }}>
              Exact Versioned Open-Source Testing Profiles Used:
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {activeRun.profiles.map((pid) => {
                const prof = profileById.get(pid);
                const guide = ACCREDITATION_GUIDE[pid];
                return (
                  <Tooltip
                    key={pid}
                    align="left"
                    maxWidth={290}
                    content={
                      <>
                        <span className="tip-title">
                          {prof?.name ?? pid} {guide ? `· ${guide.jurisdiction}` : ""}
                        </span>
                        {guide?.shortSubtitle ?? prof?.focusArea ?? "Methodology-aligned testing profile"}
                        <span className="tip-meta">Click to inspect verbatim OSS prompt</span>
                      </>
                    }
                  >
                    <button
                      className="pill"
                      style={{ cursor: "pointer", color: "#38bdf8", borderColor: "rgba(56, 189, 248, 0.3)" }}
                      onClick={() => onOpenProfiles(pid)}
                    >
                      {prof?.name ?? pid} (v{prof?.version ?? "1.0.0"}) →
                    </button>
                  </Tooltip>
                );
              })}
            </div>

            {onNavigate && (
              <div
                style={{
                  marginTop: 12,
                  paddingTop: 10,
                  borderTop: "1px solid rgba(148, 163, 184, 0.1)",
                  display: "flex",
                  gap: 8,
                  flexWrap: "wrap",
                }}
              >
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() =>
                    onNavigate(
                      isInviteOnlySession
                        ? `/buyer-guide?profiles=${encodeURIComponent(activeRun.profiles.join(","))}`
                        : `/buyer-guide?company=${encodeURIComponent(profile.slug)}`,
                    )
                  }
                >
                  <BookOpen size={12} color="#a78bfa" /> Read Buyer Executive Summary →
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() =>
                    onNavigate(
                      `/stack-coverage?profiles=${encodeURIComponent(activeRun.profiles.join(","))}`,
                    )
                  }
                >
                  <Layers size={12} color="#38bdf8" /> View App-Stack Heatmap →
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Client-Side Cryptographic Verification Widget */}
      <section style={{ marginBottom: 18 }}>
        <VerificationWidget
          bundles={activeRun.bundles}
          selectedIndex={selectedBundleIdx}
          onSelectIndex={setSelectedBundleIdx}
        />
      </section>

      {/* Embeddable SVG Trust Badges (Public companies only) */}
      {!isInviteOnlySession && (
        <section>
          <BadgeStudio
            companySlug={profile.slug}
            companyName={profile.name}
            bundles={activeRun.bundles}
          />
        </section>
      )}
    </div>
  );
}
