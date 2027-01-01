import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  FileCode2,
  Globe,
  Layers,
  Rocket,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import publicCompaniesRaw from "../data/public-companies.json";
import profilesCatalogRaw from "../data/profiles-catalog.json";
import {
  ACCREDITATION_GUIDE,
  buildBuyerExecutiveBriefText,
} from "../data/accreditationGuide";
import {
  MODEL_META,
  ORDERED_SCORE_IDS,
  type CompanyRecord,
  type ScoreIdentifier,
  type TestingProfileCatalogEntry,
} from "../types";

const companies = publicCompaniesRaw as CompanyRecord[];
const companyBySlug = new Map(companies.map((c) => [c.profile.slug, c]));
const profilesCatalog = profilesCatalogRaw as TestingProfileCatalogEntry[];
const profileById = new Map(profilesCatalog.map((p) => [p.id, p]));

const JURISDICTIONS = [
  "all",
  "Global",
  "United States",
  "European Union",
  "United Kingdom",
  "Hong Kong / APAC",
] as const;

const CATEGORIES = Array.from(new Set(profilesCatalog.map((p) => p.category)));

interface BuyerGuidePageProps {
  onNavigate: (path: string) => void;
  onOpenCompany: (slug: string) => void;
  onOpenProfiles: (profileId?: string) => void;
}

function readInitialUrlState() {
  const params = new URLSearchParams(window.location.search);
  const rawCompany = (params.get("company") ?? "").trim().toLowerCase();
  const initialCompany = companyBySlug.has(rawCompany) ? rawCompany : "";

  const rawProfiles = (params.get("profiles") ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((id) => profileById.has(id));

  return {
    initialCompany,
    initialProfileFilter: Array.from(new Set(rawProfiles)),
  };
}

export function BuyerGuidePage({
  onNavigate,
  onOpenCompany,
  onOpenProfiles,
}: BuyerGuidePageProps) {
  const initial = useMemo(() => readInitialUrlState(), []);
  const [selectedCompanySlug, setSelectedCompanySlug] = useState<string>(initial.initialCompany);
  const [onlyCompanyProfiles, setOnlyCompanyProfiles] = useState<boolean>(Boolean(initial.initialCompany));
  const [explicitProfileFilter, setExplicitProfileFilter] = useState<string[]>(
    initial.initialProfileFilter,
  );
  const [search, setSearch] = useState("");
  const [jurisdiction, setJurisdiction] = useState<string>("all");
  const [category, setCategory] = useState<string>("all");
  const [copiedBrief, setCopiedBrief] = useState(false);

  const selectedCompany = selectedCompanySlug ? companyBySlug.get(selectedCompanySlug) : undefined;
  const latestCompanyRun = selectedCompany
    ? selectedCompany.attestations.runs[selectedCompany.attestations.runs.length - 1]
    : undefined;

  const companyScoresByModel = useMemo(() => {
    if (!latestCompanyRun) return null;
    const map: Partial<Record<ScoreIdentifier, { score: number; grade: string }>> = {};
    for (const b of latestCompanyRun.bundles) {
      map[b.payload.scoreIdentifier] = { score: b.payload.score, grade: b.payload.grade };
    }
    return map;
  }, [latestCompanyRun]);

  const filteredProfiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return profilesCatalog.filter((prof) => {
      const guide = ACCREDITATION_GUIDE[prof.id];
      if (!guide) return false;

      if (selectedCompany && onlyCompanyProfiles && latestCompanyRun) {
        if (!latestCompanyRun.profiles.includes(prof.id)) return false;
      } else if (explicitProfileFilter.length > 0) {
        if (!explicitProfileFilter.includes(prof.id)) return false;
      }

      if (jurisdiction !== "all" && guide.jurisdiction !== jurisdiction) return false;
      if (category !== "all" && prof.category !== category) return false;

      if (q) {
        const hay = [
          prof.name,
          prof.id,
          prof.category,
          guide.fullName,
          guide.shortSubtitle,
          guide.governingBody,
          guide.jurisdiction,
          guide.buyerSummary,
          guide.riskPrevented,
          ...guide.whoAsksForIt,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [selectedCompany, onlyCompanyProfiles, latestCompanyRun, explicitProfileFilter, jurisdiction, category, search]);

  const handleCopyBrief = async () => {
    if (!selectedCompany) return;
    await navigator.clipboard?.writeText(buildBuyerExecutiveBriefText(selectedCompany));
    setCopiedBrief(true);
    setTimeout(() => setCopiedBrief(false), 1800);
  };

  const selectCompany = (slug: string) => {
    setSelectedCompanySlug(slug);
    setOnlyCompanyProfiles(Boolean(slug));
    if (slug) setExplicitProfileFilter([]);
  };

  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedCompanySlug) {
      params.set("company", selectedCompanySlug);
    } else if (explicitProfileFilter.length > 0) {
      params.set("profiles", explicitProfileFilter.join(","));
    }
    const qs = params.toString();
    const nextUrl = qs ? `/buyer-guide?${qs}` : "/buyer-guide";
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState({}, "", nextUrl);
    }
  }, [selectedCompanySlug, explicitProfileFilter]);

  return (
    <div className="container" style={{ paddingTop: 32 }}>
      {/* Hero */}
      <div style={{ marginBottom: 22 }}>
        <div className="hero-eyebrow">
          <BookOpen size={14} /> Buyer & CISO Guide · Plain-English Accreditation Explainers
        </div>
        <h1 style={{ margin: "0 0 8px", fontSize: 30, letterSpacing: "-0.025em" }}>
          What Each Accreditation Means for Your Security Review
        </h1>
        <p style={{ margin: 0, color: "var(--text-secondary)", maxWidth: 850, fontSize: 14.5, lineHeight: 1.55 }}>
          Reviewing a vendor’s 23Security Trust Page or preparing a procurement questionnaire? Translate any company’s attested profiles into an executive summary, or inspect all 16 accreditations—including who asks for each standard, what risks it catches in code, and where human certification is still required.
        </p>
      </div>

      {/* Vendor Executive Briefing Selector (Option 16 Core) */}
      <section
        className="card"
        style={{
          marginBottom: 20,
          borderColor: "rgba(167, 139, 250, 0.34)",
          background:
            "linear-gradient(180deg, rgba(167, 139, 250, 0.08) 0%, rgba(11, 17, 32, 0.96) 28%)",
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
            <div className="mono" style={{ fontSize: 11.5, color: "#a78bfa", display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Building2 size={13} /> VENDOR SECURITY REVIEW BRIEFING
            </div>
            <h2 style={{ margin: "4px 0 4px", fontSize: 19 }}>
              Generate a Plain-English Executive Summary for Any Attested Organization
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)", maxWidth: 720 }}>
              Pick an organization below to translate its latest attested run into a buyer-ready summary for procurement, legal, or CISO review.
            </p>
          </div>

          <div style={{ minWidth: 260 }}>
            <div className="field-label">Select Attested Organization</div>
            <select
              className="select"
              value={selectedCompanySlug}
              onChange={(e) => selectCompany(e.target.value)}
            >
              <option value="">All 16 Accreditations (General Buyer Guide)</option>
              {companies.map((c) => (
                <option key={c.profile.slug} value={c.profile.slug}>
                  {c.profile.name} — {c.profile.industry}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quick vendor pills */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
          <button
            type="button"
            className="btn btn-sm"
            style={{
              borderColor: !selectedCompanySlug ? "rgba(167, 139, 250, 0.55)" : undefined,
              background: !selectedCompanySlug ? "rgba(167, 139, 250, 0.16)" : undefined,
              color: !selectedCompanySlug ? "#c4b5fd" : undefined,
            }}
            onClick={() => selectCompany("")}
          >
            All 16 Accreditations
          </button>
          {companies.map((c) => {
            const active = selectedCompanySlug === c.profile.slug;
            return (
              <button
                key={c.profile.slug}
                type="button"
                className="btn btn-sm"
                style={{
                  borderColor: active ? "rgba(167, 139, 250, 0.55)" : undefined,
                  background: active ? "rgba(167, 139, 250, 0.16)" : undefined,
                  color: active ? "#c4b5fd" : undefined,
                }}
                onClick={() => selectCompany(c.profile.slug)}
              >
                {c.profile.name}
              </button>
            );
          })}
        </div>

        {/* Active Company Executive Summary Card */}
        {selectedCompany && latestCompanyRun && companyScoresByModel && (
          <div
            style={{
              padding: 16,
              borderRadius: 12,
              background: "rgba(5, 8, 16, 0.85)",
              border: "1px solid rgba(56, 189, 248, 0.25)",
              display: "grid",
              gap: 14,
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
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <h3 style={{ margin: 0, fontSize: 18 }}>{selectedCompany.profile.name}</h3>
                  <span className="pill">{selectedCompany.profile.industry}</span>
                  <span className="pill">{selectedCompany.profile.headquarters}</span>
                </div>
                <div className="mono" style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 4 }}>
                  Latest Run {latestCompanyRun.runId} · commit {latestCompanyRun.commitSha.slice(0, 7)} ·{" "}
                  {latestCompanyRun.attestedAt.slice(0, 10)} · {latestCompanyRun.actionVersion}
                </div>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => void handleCopyBrief()}
                >
                  {copiedBrief ? <Check size={13} /> : <Copy size={13} />}
                  {copiedBrief ? "Copied Executive Summary" : "Copy Summary for Procurement / CISO"}
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onOpenCompany(selectedCompany.profile.slug)}
                >
                  Open Full Trust Page <ArrowRight size={12} />
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() =>
                    onNavigate(
                      `/stack-coverage?profiles=${encodeURIComponent(latestCompanyRun.profiles.join(","))}`,
                    )
                  }
                >
                  <Layers size={12} /> View Stack Heatmap
                </button>
              </div>
            </div>

            {/* Independent Model Scores Strip (Never Averaged) */}
            <div className="score-cards-grid" style={{ gap: 10 }}>
              {ORDERED_SCORE_IDS.map((sid) => {
                const meta = MODEL_META[sid];
                const entry = companyScoresByModel[sid];
                return (
                  <div
                    key={sid}
                    style={{
                      padding: "10px 12px",
                      borderRadius: 9,
                      background: meta.bgSoft,
                      border: `1px solid ${meta.borderSoft}`,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <div className="mono" style={{ fontSize: 11, color: meta.color, fontWeight: 700 }}>
                        {sid}
                      </div>
                      <div className="mono" style={{ fontSize: 10.5, color: "var(--text-muted)" }}>
                        {meta.modelId}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <span className="mono" style={{ fontSize: 18, fontWeight: 800, color: meta.color }}>
                        {entry?.score ?? "—"}
                      </span>
                      <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>/950</span>
                      {entry && (
                        <span
                          className="pill"
                          style={{ marginLeft: 7, color: meta.color, borderColor: meta.borderSoft }}
                        >
                          {entry.grade}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Plain-English Attestation Takeaway */}
            <div style={{ fontSize: 13.5, color: "#cbd5e1", lineHeight: 1.6 }}>
              <strong style={{ color: "#f8fafc" }}>What this means for your security review:</strong>{" "}
              {selectedCompany.profile.name}’s repository was audited read-only inside its official GitHub-hosted runner (zero source code accessed by 23Security) independently by Gemini, Opus, and Astra across{" "}
              <strong style={{ color: "#34d399" }}>{latestCompanyRun.profiles.length} methodology-aligned standards</strong>:{" "}
              {latestCompanyRun.profiles.map((pid) => profileById.get(pid)?.name ?? pid).join(", ")}. Every score above is post-quantum ML-DSA-87 signed and verifiable offline or in your browser.
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                Below: detailed breakdown of{" "}
                {onlyCompanyProfiles
                  ? `${selectedCompany.profile.name}’s ${latestCompanyRun.profiles.length} attested accreditations`
                  : "all 16 accreditations"}
                .
              </span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setOnlyCompanyProfiles((v) => !v)}
              >
                {onlyCompanyProfiles
                  ? "Show All 16 Accreditations"
                  : `Filter to ${selectedCompany.profile.name}’s ${latestCompanyRun.profiles.length} Accreditations`}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Search & Filter Controls */}
      <section className="card card-tight" style={{ marginBottom: 18, display: "grid", gap: 12 }}>
        {explicitProfileFilter.length > 0 && !selectedCompany && (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 8,
              padding: "8px 12px",
              borderRadius: 8,
              background: "rgba(56, 189, 248, 0.09)",
              border: "1px solid rgba(56, 189, 248, 0.3)",
              fontSize: 12.5,
            }}
          >
            <span>
              Showing <strong>{explicitProfileFilter.length}</strong> selected accreditation(s):{" "}
              <span className="mono" style={{ color: "#38bdf8" }}>
                {explicitProfileFilter.map((id) => profileById.get(id)?.name ?? id).join(", ")}
              </span>
            </span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setExplicitProfileFilter([])}
            >
              Show All 16
            </button>
          </div>
        )}

        <div className="filter-grid" style={{ marginBottom: 0 }}>
          <div>
            <div className="field-label">Search Accreditations, Stakeholders or Risks</div>
            <div style={{ position: "relative" }}>
              <Search
                size={14}
                color="#64748b"
                style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)" }}
              />
              <input
                className="input"
                style={{ paddingLeft: 34 }}
                placeholder="e.g. HIPAA, payments, EU bank, prompt injection, CISO..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div>
            <div className="field-label">Jurisdiction / Region</div>
            <select
              className="select"
              value={jurisdiction}
              onChange={(e) => setJurisdiction(e.target.value)}
            >
              {JURISDICTIONS.map((j) => (
                <option key={j} value={j}>
                  {j === "all" ? "All Regions & Jurisdictions" : j}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="field-label">Category</div>
            <select
              className="select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="all">All Categories (5)</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, color: "var(--text-muted)" }}>
          <span className="mono">
            Showing {filteredProfiles.length} of {profilesCatalog.length} accreditations
          </span>
          {(search || jurisdiction !== "all" || category !== "all" || explicitProfileFilter.length > 0) && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setSearch("");
                setJurisdiction("all");
                setCategory("all");
                setExplicitProfileFilter([]);
              }}
            >
              Reset Filters
            </button>
          )}
        </div>
      </section>

      {/* Accreditation Buyer Cards */}
      <div style={{ display: "grid", gap: 16 }}>
        {filteredProfiles.length === 0 ? (
          <div className="card" style={{ textAlign: "center", padding: 36, color: "var(--text-secondary)" }}>
            No accreditations match the current filters.
          </div>
        ) : (
          filteredProfiles.map((prof) => {
            const guide = ACCREDITATION_GUIDE[prof.id]!;
            return (
              <article key={prof.id} className="card" style={{ display: "grid", gap: 15 }}>
                {/* Card Header */}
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
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
                      <span className="pill">{prof.category}</span>
                      <span className="pill" style={{ color: "#38bdf8", borderColor: "rgba(56, 189, 248, 0.3)" }}>
                        <Globe size={11} /> {guide.jurisdiction}
                      </span>
                      <span className="pill">{guide.governingBody}</span>
                      <span className="pill pill-verified">
                        {guide.rigorTier} · {prof.rigorWeight}×
                      </span>
                    </div>
                    <h2 style={{ margin: "4px 0 3px", fontSize: 21 }}>{prof.name}</h2>
                    <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>{guide.fullName}</div>
                  </div>

                  <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => onNavigate(`/start?profiles=${encodeURIComponent(prof.id)}`)}
                    >
                      <Rocket size={12} /> Run Audit
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => onNavigate(`/stack-coverage?profiles=${encodeURIComponent(prof.id)}`)}
                    >
                      <Layers size={12} /> Stack Heatmap
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => onOpenProfiles(prof.id)}
                    >
                      <FileCode2 size={12} /> OSS Prompt
                    </button>
                  </div>
                </div>

                {/* Plain-English Summary + Risk Prevented */}
                <div className="two-col" style={{ gridTemplateColumns: "1.15fr 0.85fr", gap: 14 }}>
                  <div
                    style={{
                      padding: 13,
                      borderRadius: 10,
                      background: "rgba(5, 8, 16, 0.72)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <div className="mono" style={{ fontSize: 11, color: "#38bdf8", marginBottom: 5 }}>
                      WHAT IT IS FOR (PLAIN ENGLISH)
                    </div>
                    <p style={{ margin: 0, fontSize: 13.5, color: "#e2e8f0", lineHeight: 1.58 }}>
                      {guide.buyerSummary}
                    </p>
                  </div>

                  <div
                    style={{
                      padding: 13,
                      borderRadius: 10,
                      background: "rgba(5, 8, 16, 0.72)",
                      border: "1px solid var(--border-subtle)",
                      display: "grid",
                      gap: 10,
                    }}
                  >
                    <div>
                      <div className="mono" style={{ fontSize: 11, color: "#f59e0b", marginBottom: 4 }}>
                        KEY RISK CAUGHT IN CODE
                      </div>
                      <div style={{ fontSize: 13, color: "#cbd5e1", lineHeight: 1.5 }}>
                        {guide.riskPrevented}
                      </div>
                    </div>

                    <div>
                      <div
                        className="mono"
                        style={{
                          fontSize: 10.5,
                          color: "var(--text-muted)",
                          marginBottom: 5,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                        }}
                      >
                        <Users size={11} /> WHO ASKS FOR THIS
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                        {guide.whoAsksForIt.map((who) => (
                          <span key={who} className="pill" style={{ fontFamily: "var(--font-sans)", fontSize: 11.5 }}>
                            {who}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Scope Boundary Split: 23Security Code Audit vs. Human Accredited Assessor */}
                <div className="two-col" style={{ gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div
                    style={{
                      padding: 13,
                      borderRadius: 10,
                      background: "rgba(16, 185, 129, 0.06)",
                      border: "1px solid rgba(16, 185, 129, 0.28)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: "#34d399",
                        marginBottom: 8,
                      }}
                    >
                      <CheckCircle2 size={14} /> Verified in Code by 23Security
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 5, fontSize: 12.5, color: "#d1fae5", lineHeight: 1.48 }}>
                      {guide.codeVerifiedScope.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div
                    style={{
                      padding: 13,
                      borderRadius: 10,
                      background: "rgba(245, 158, 11, 0.06)",
                      border: "1px solid rgba(245, 158, 11, 0.28)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: "#fcd34d",
                        marginBottom: 8,
                      }}
                    >
                      <AlertCircle size={14} /> Still Requires Accredited Human Assessment
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 5, fontSize: 12.5, color: "#fef3c7", lineHeight: 1.48 }}>
                      {guide.humanAssessorScope.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Pairs Well With */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 10,
                    paddingTop: 10,
                    borderTop: "1px solid rgba(148, 163, 184, 0.08)",
                    fontSize: 12,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ color: "var(--text-muted)", fontWeight: 600 }}>Pairs well with:</span>
                    {guide.pairsWellWith.map((pair) => {
                      const target = profileById.get(pair.id);
                      return (
                        <button
                          key={pair.id}
                          type="button"
                          className="pill"
                          style={{ cursor: "pointer", fontFamily: "var(--font-sans)", fontSize: 11.5 }}
                          onClick={() =>
                            onNavigate(
                              `/start?profiles=${encodeURIComponent(`${prof.id},${pair.id}`)}`,
                            )
                          }
                          title={`Run ${prof.name} + ${target?.name ?? pair.id} together on /start`}
                        >
                          <ShieldCheck size={11} color="#38bdf8" />
                          <strong style={{ color: "#e2e8f0" }}>{target?.name ?? pair.id}</strong> — {pair.note}
                        </button>
                      );
                    })}
                  </div>
                  <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                    {prof.id}@v{prof.version} · {prof.promptDigest.slice(0, 22)}…
                  </span>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
