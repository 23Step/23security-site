import { useMemo, useState } from "react";
import {
  ArrowDownUp,
  BookOpen,
  CheckCircle2,
  EyeOff,
  FileCode2,
  Layers,
  Lock,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import publicCompaniesRaw from "../data/public-companies.json";
import profilesCatalogRaw from "../data/profiles-catalog.json";
import {
  MODEL_META,
  ORDERED_SCORE_IDS,
  type CompanyRecord,
  type ScoreIdentifier,
  type TestingProfileCatalogEntry,
} from "../types";

const companies = publicCompaniesRaw as CompanyRecord[];
const profilesCatalog = profilesCatalogRaw as TestingProfileCatalogEntry[];
const profileNameById = new Map(profilesCatalog.map((p) => [p.id, p.name]));

interface LeaderboardPageProps {
  onOpenCompany: (slug: string) => void;
  onNavigate: (path: string) => void;
}

export function LeaderboardPage({ onOpenCompany, onNavigate }: LeaderboardPageProps) {
  const [sortBy, setSortBy] = useState<ScoreIdentifier>("23Sec-V1.0-Gemini");
  const [sortDesc, setSortDesc] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedProfile, setSelectedProfile] = useState("all");
  const [selectedActionVersion, setSelectedActionVersion] = useState("all");
  const [minScores, setMinScores] = useState<Record<ScoreIdentifier, number>>({
    "23Sec-V1.0-Gemini": 0,
    "23Sec-V1.0-Opus": 0,
    "23Sec-V1.0-Astra": 0,
  });

  const actionVersions = useMemo(() => {
    const set = new Set<string>();
    for (const c of companies) {
      for (const r of c.attestations.runs) {
        set.add(r.actionVersion);
      }
    }
    return Array.from(set).sort();
  }, []);

  const rows = useMemo(() => {
    const mapped = companies.map((company) => {
      const latestRun = company.attestations.runs[company.attestations.runs.length - 1]!;
      const scoresByModel: Record<ScoreIdentifier, { score: number; grade: string }> = {
        "23Sec-V1.0-Gemini": { score: 0, grade: "F" },
        "23Sec-V1.0-Opus": { score: 0, grade: "F" },
        "23Sec-V1.0-Astra": { score: 0, grade: "F" },
      };
      for (const b of latestRun.bundles) {
        scoresByModel[b.payload.scoreIdentifier] = {
          score: b.payload.score,
          grade: b.payload.grade,
        };
      }
      return { company, latestRun, scoresByModel };
    });

    const q = search.trim().toLowerCase();
    return mapped
      .filter(({ company, latestRun, scoresByModel }) => {
        if (q) {
          const hay = `${company.profile.name} ${company.profile.slug} ${company.profile.industry} ${company.profile.headquarters}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (selectedProfile !== "all" && !latestRun.profiles.includes(selectedProfile)) {
          return false;
        }
        if (selectedActionVersion !== "all" && latestRun.actionVersion !== selectedActionVersion) {
          return false;
        }
        for (const sid of ORDERED_SCORE_IDS) {
          if (scoresByModel[sid].score < minScores[sid]) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const diff = a.scoresByModel[sortBy].score - b.scoresByModel[sortBy].score;
        return sortDesc ? -diff : diff;
      });
  }, [search, selectedProfile, selectedActionVersion, minScores, sortBy, sortDesc]);

  const handleSortClick = (sid: ScoreIdentifier) => {
    if (sortBy === sid) {
      setSortDesc((v) => !v);
    } else {
      setSortBy(sid);
      setSortDesc(true);
    }
  };

  const resetFilters = () => {
    setSearch("");
    setSelectedProfile("all");
    setSelectedActionVersion("all");
    setMinScores({
      "23Sec-V1.0-Gemini": 0,
      "23Sec-V1.0-Opus": 0,
      "23Sec-V1.0-Astra": 0,
    });
  };

  return (
    <div className="container">
      <section className="hero">
        <div className="hero-eyebrow">
          <ShieldCheck size={14} /> Zero-Code-Access · GitHub OIDC Verified · Post-Quantum ML-DSA-87 Signed
        </div>
        <h1>
          Cryptographically Verifiable Multi-Model Security Attestations
        </h1>
        <p>
          Audit any repository inside your own official GitHub-hosted runner without ever sharing source code or LLM API keys. Every approved frontier model produces a strictly independent, immutable{" "}
          <strong style={{ color: "var(--text-primary)" }}>23Sec</strong> score (0–950) — never averaged, never editable.
        </p>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 22 }}>
          <button className="btn btn-primary" onClick={() => onNavigate("/start")}>
            Run an Attestation ($100 Flat)
          </button>
          <button className="btn" onClick={() => onNavigate("/stack-coverage")}>
            <Layers size={14} color="#38bdf8" /> App-Stack Heatmap
          </button>
          <button className="btn" onClick={() => onNavigate("/buyer-guide")}>
            <BookOpen size={14} color="#a78bfa" /> Buyer Guide
          </button>
          <button className="btn" onClick={() => onNavigate("/profiles")}>
            Inspect 16 Open-Source Prompt Profiles
          </button>
          <button className="btn" onClick={() => onNavigate("/invite")}>
            <Lock size={14} /> Unlock Invite-Only Trust Page
          </button>
        </div>

        <div className="principles-strip">
          {[
            [Lock, "Zero Code Access", "23Security never clones, receives, or inspects source code or customer BYOK API keys."],
            [EyeOff, "Zero Vulnerability Leakage", "Public Trust Pages show verified scores and severity tallies only — zero paths or exploits."],
            [ShieldCheck, "Immutable Model Scores", "Independent 23Sec-V1.0-Gemini, Opus, and Astra scores cannot be edited or deleted."],
            [FileCode2, "Open-Source Prompts", "All 16 methodology-aligned GitHub Action profiles are strictly versioned and SHA-256 digested."],
            [CheckCircle2, "OIDC Anti-Tampering", "Hard-rejects self-hosted runners, forked workflows, and custom model endpoint overrides."],
          ].map(([Icon, title, desc]) => {
            const IconComp = Icon as typeof Lock;
            return (
              <div key={String(title)} className="principle-pill">
                <div className="principle-pill-title">
                  <IconComp size={14} color="#38bdf8" /> {String(title)}
                </div>
                <div className="principle-pill-desc">{String(desc)}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Independent Multi-Model Filters */}
      <section className="card" style={{ marginBottom: 18 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 14,
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: 14 }}>
            <SlidersHorizontal size={15} color="#38bdf8" /> Independent Model & Methodology Filters
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className="mono" style={{ fontSize: 12, color: "var(--text-secondary)" }}>
              Showing {rows.length} of {companies.length} public organizations
            </span>
            <button className="btn btn-sm" onClick={resetFilters}>
              Reset
            </button>
          </div>
        </div>

        <div className="filter-grid">
          <div>
            <div className="field-label">Search Organization</div>
            <div style={{ position: "relative" }}>
              <Search
                size={14}
                color="#64748b"
                style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)" }}
              />
              <input
                className="input"
                style={{ paddingLeft: 34 }}
                placeholder="Search company, industry, or headquarters..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div>
            <div className="field-label">Testing Profile (16 OSS Methodologies)</div>
            <select
              className="select"
              value={selectedProfile}
              onChange={(e) => setSelectedProfile(e.target.value)}
            >
              <option value="all">All Testing Profiles (16)</option>
              {profilesCatalog.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {p.category}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="field-label">Action Version</div>
            <select
              className="select"
              value={selectedActionVersion}
              onChange={(e) => setSelectedActionVersion(e.target.value)}
            >
              <option value="all">All Versions</option>
              {actionVersions.map((ver) => (
                <option key={ver} value={ver}>
                  {ver}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="slider-grid">
          {ORDERED_SCORE_IDS.map((sid) => {
            const meta = MODEL_META[sid];
            return (
              <div key={sid}>
                <div className="field-label">
                  <span className="mono" style={{ color: meta.color }}>
                    Min {sid}
                  </span>
                  <span className="mono" style={{ color: "var(--text-primary)" }}>
                    {minScores[sid] > 0 ? `≥ ${minScores[sid]}` : "Any"}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={940}
                  step={10}
                  value={minScores[sid]}
                  onChange={(e) =>
                    setMinScores((prev) => ({ ...prev, [sid]: Number(e.target.value) }))
                  }
                  style={{ width: "100%", accentColor: meta.color }}
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* Public Leaderboard Table */}
      <section className="table-wrap">
        <table className="lb-table">
          <thead>
            <tr>
              <th style={{ width: 52 }}>Rank</th>
              <th>Organization</th>
              {ORDERED_SCORE_IDS.map((sid) => {
                const meta = MODEL_META[sid];
                const isActive = sortBy === sid;
                return (
                  <th
                    key={sid}
                    className="sortable"
                    onClick={() => handleSortClick(sid)}
                    style={{ color: isActive ? meta.color : undefined }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span>{sid}</span>
                      <ArrowDownUp size={12} />
                    </div>
                    <div className="mono" style={{ fontSize: 10, textTransform: "none", color: "var(--text-muted)", marginTop: 2 }}>
                      {meta.modelId} {isActive ? (sortDesc ? "↓" : "↑") : ""}
                    </div>
                  </th>
                );
              })}
              <th>Profiles & Version</th>
              <th style={{ textAlign: "right" }}>Attestation</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: "center", padding: 36, color: "var(--text-secondary)" }}>
                  No public companies match the selected independent model thresholds and profile filters.
                </td>
              </tr>
            ) : (
              rows.map(({ company, latestRun, scoresByModel }, idx) => (
                <tr
                  key={company.profile.slug}
                  className="lb-row"
                  onClick={() => onOpenCompany(company.profile.slug)}
                >
                  <td className="mono" style={{ fontWeight: 700, color: "var(--text-muted)" }}>
                    #{idx + 1}
                  </td>
                  <td>
                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>{company.profile.name}</div>
                    <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>
                      {company.profile.industry} · {company.profile.headquarters}
                    </div>
                    <div className="mono" style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
                      commit {latestRun.commitSha.slice(0, 7)} · {latestRun.attestedAt.slice(0, 10)}
                    </div>
                  </td>

                  {ORDERED_SCORE_IDS.map((sid) => {
                    const meta = MODEL_META[sid];
                    const item = scoresByModel[sid];
                    const widthPct = Math.round((item.score / 950) * 100);
                    return (
                      <td key={sid}>
                        <div className="score-cell">
                          <div className="score-cell-top">
                            <span className="score-val" style={{ color: meta.color }}>
                              {item.score}
                            </span>
                            <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                              /950
                            </span>
                            <span className="pill" style={{ marginLeft: "auto", color: meta.color, borderColor: meta.borderSoft }}>
                              {item.grade}
                            </span>
                          </div>
                          <div className="score-bar-track">
                            <div
                              className="score-bar-fill"
                              style={{ width: `${widthPct}%`, background: meta.color }}
                            />
                          </div>
                        </div>
                      </td>
                    );
                  })}

                  <td>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 4, maxWidth: 240 }}>
                      <span className="pill pill-verified">{latestRun.actionVersion}</span>
                      {latestRun.profiles.slice(0, 3).map((pid) => (
                        <span key={pid} className="pill">
                          {profileNameById.get(pid) ?? pid}
                        </span>
                      ))}
                      {latestRun.profiles.length > 3 && (
                        <span className="pill">+{latestRun.profiles.length - 3}</span>
                      )}
                    </div>
                  </td>

                  <td style={{ textAlign: "right" }}>
                    <button
                      className="btn btn-sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenCompany(company.profile.slug);
                      }}
                    >
                      Trust Page →
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
