import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  FileCode2,
  Globe,
  Layers,
  Rocket,
  Sparkles,
} from "lucide-react";
import profilesCatalogRaw from "../data/profiles-catalog.json";
import {
  ACCREDITATION_GUIDE,
  INTENSITY_LABELS,
  STACK_LAYERS,
  STARTER_PACKS,
  computeCombinedStackCoverage,
  type AccreditationGuideEntry,
  type StackIntensity,
  type StackLayerId,
} from "../data/accreditationGuide";
import { Tooltip } from "../components/Tooltip";
import type { TestingProfileCatalogEntry } from "../types";

const profilesCatalog = profilesCatalogRaw as TestingProfileCatalogEntry[];
const profileById = new Map(profilesCatalog.map((p) => [p.id, p]));
const CATEGORIES = Array.from(new Set(profilesCatalog.map((p) => p.category)));

type CountryFilterId = "all" | AccreditationGuideEntry["jurisdiction"];

const COUNTRY_FILTERS: readonly {
  id: CountryFilterId;
  label: string;
  code: string;
  slug: string;
}[] = [
  { id: "all", label: "All Countries", code: "ALL", slug: "all" },
  { id: "United States", label: "United States", code: "US", slug: "us" },
  { id: "European Union", label: "European Union", code: "EU", slug: "eu" },
  { id: "United Kingdom", label: "United Kingdom", code: "UK", slug: "uk" },
  { id: "Hong Kong / APAC", label: "Hong Kong / APAC", code: "HK", slug: "apac" },
  { id: "Global", label: "Global Standards", code: "GLB", slug: "global" },
] as const;

interface StackCoveragePageProps {
  onNavigate: (path: string) => void;
  onOpenProfiles: (profileId?: string) => void;
}

function readInitialUrlState() {
  const params = new URLSearchParams(window.location.search);
  const rawProfiles = (params.get("profiles") ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((id) => profileById.has(id));
  const simProfiles =
    rawProfiles.length > 0 ? Array.from(new Set(rawProfiles)) : ["crest", "soc2-type2", "owasp-asvs"];

  const rawCountry = (params.get("country") ?? "").trim().toLowerCase();
  const matchedCountry = COUNTRY_FILTERS.find(
    (c) => c.slug === rawCountry || c.id.toLowerCase() === rawCountry,
  );
  const country: CountryFilterId = matchedCountry ? matchedCountry.id : "all";
  const includeGlobal = params.get("include_global") === "1";

  return { simProfiles, country, includeGlobal };
}

function IntensityPips({ intensity, color }: { intensity: StackIntensity; color: string }) {
  return (
    <span style={{ display: "inline-flex", gap: 3, alignItems: "center" }} aria-hidden="true">
      {[1, 2, 3].map((step) => (
        <span
          key={step}
          style={{
            width: 7,
            height: 7,
            borderRadius: 99,
            background: intensity >= step ? color : "rgba(148, 163, 184, 0.2)",
          }}
        />
      ))}
    </span>
  );
}

export function StackCoveragePage({ onNavigate, onOpenProfiles }: StackCoveragePageProps) {
  const initial = useMemo(() => readInitialUrlState(), []);
  const [simProfiles, setSimProfiles] = useState<string[]>(initial.simProfiles);
  const [focusedId, setFocusedId] = useState<string>(initial.simProfiles[0] ?? "crest");
  const [selectedCountry, setSelectedCountry] = useState<CountryFilterId>(initial.country);
  const [includeGlobalWithCountry, setIncludeGlobalWithCountry] = useState<boolean>(
    initial.includeGlobal,
  );
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [sortByLayer, setSortByLayer] = useState<StackLayerId | "default">("default");

  const toggleSimProfile = (id: string) => {
    setSimProfiles((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((x) => x !== id)
          : prev
        : [...prev, id],
    );
  };

  const countryCounts = useMemo(() => {
    const counts: Record<CountryFilterId, number> = {
      all: profilesCatalog.length,
      "United States": 0,
      "European Union": 0,
      "United Kingdom": 0,
      "Hong Kong / APAC": 0,
      Global: 0,
    };
    for (const p of profilesCatalog) {
      const jur = ACCREDITATION_GUIDE[p.id]?.jurisdiction;
      if (jur) counts[jur] += 1;
    }
    return counts;
  }, []);

  const combinedCoverage = useMemo(() => computeCombinedStackCoverage(simProfiles), [simProfiles]);

  const countryMatchedProfiles = useMemo(() => {
    if (selectedCountry === "all") return [...profilesCatalog];
    return profilesCatalog.filter((p) => {
      const jur = ACCREDITATION_GUIDE[p.id]?.jurisdiction;
      if (jur === selectedCountry) return true;
      if (includeGlobalWithCountry && selectedCountry !== "Global" && jur === "Global") return true;
      return false;
    });
  }, [selectedCountry, includeGlobalWithCountry]);

  const visibleProfiles = useMemo(() => {
    const filtered =
      selectedCategory === "all"
        ? [...countryMatchedProfiles]
        : countryMatchedProfiles.filter((p) => p.category === selectedCategory);

    if (sortByLayer !== "default") {
      filtered.sort((a, b) => {
        const ia = ACCREDITATION_GUIDE[a.id]?.stackCoverage[sortByLayer].intensity ?? 0;
        const ib = ACCREDITATION_GUIDE[b.id]?.stackCoverage[sortByLayer].intensity ?? 0;
        if (ib !== ia) return ib - ia;
        return b.rigorWeight - a.rigorWeight;
      });
    }
    return filtered;
  }, [countryMatchedProfiles, selectedCategory, sortByLayer]);

  const focusedProfile = profileById.get(focusedId) ?? profilesCatalog[0]!;
  const focusedGuide = ACCREDITATION_GUIDE[focusedProfile.id]!;

  // Suggest a single profile for any layer with light coverage (maxIntensity <= 1)
  const layerSuggestions = useMemo(() => {
    const out: Partial<Record<StackLayerId, string>> = {};
    for (const layer of STACK_LAYERS) {
      if (combinedCoverage[layer.id].maxIntensity <= 1) {
        const best = profilesCatalog
          .filter((p) => !simProfiles.includes(p.id))
          .sort(
            (a, b) =>
              (ACCREDITATION_GUIDE[b.id]?.stackCoverage[layer.id].intensity ?? 0) -
              (ACCREDITATION_GUIDE[a.id]?.stackCoverage[layer.id].intensity ?? 0),
          )[0];
        if (best) out[layer.id] = best.id;
      }
    }
    return out;
  }, [combinedCoverage, simProfiles]);

  const profilesQuery = encodeURIComponent(simProfiles.join(","));
  const isSpecificCountry = selectedCountry !== "all" && selectedCountry !== "Global";

  useEffect(() => {
    const params = new URLSearchParams();
    params.set("profiles", simProfiles.join(","));
    if (selectedCountry !== "all") {
      const slug = COUNTRY_FILTERS.find((c) => c.id === selectedCountry)?.slug ?? "all";
      params.set("country", slug);
      if (includeGlobalWithCountry && selectedCountry !== "Global") {
        params.set("include_global", "1");
      }
    }
    const nextUrl = `/stack-coverage?${params.toString()}`;
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState({}, "", nextUrl);
    }
  }, [simProfiles, selectedCountry, includeGlobalWithCountry]);

  return (
    <div className="container" style={{ paddingTop: 32 }}>
      {/* Hero */}
      <div style={{ marginBottom: 18 }}>
        <div className="hero-eyebrow">
          <Layers size={14} /> Visual App-Stack Heatmap · 5 Architecture Layers × 16 Accreditations
        </div>
        <h1 style={{ margin: "0 0 8px", fontSize: 30, letterSpacing: "-0.025em" }}>
          Where Each Accreditation Audits Your Application Stack
        </h1>
        <p style={{ margin: 0, color: "var(--text-secondary)", maxWidth: 840, fontSize: 14.5, lineHeight: 1.55 }}>
          Different security standards concentrate on very different layers of a codebase. Filter by country or region below to see where each of 23Security’s 16 methodology-aligned testing profiles focuses its scrutiny—and simulate combined stack coverage before running an audit.
        </p>
      </div>

      {/* Prominent Top Country / Region Filter Bar */}
      <section
        className="card card-tight"
        aria-label="Country and region filter"
        style={{
          marginBottom: 18,
          borderColor: "rgba(56, 189, 248, 0.28)",
          background: "rgba(11, 17, 32, 0.94)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span
            className="mono"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: 11.5,
              fontWeight: 700,
              color: "#38bdf8",
              textTransform: "uppercase",
              letterSpacing: "0.04em",
              marginRight: 4,
            }}
          >
            <Globe size={14} /> Country / Region:
          </span>

          {COUNTRY_FILTERS.map((c) => {
            const active = selectedCountry === c.id;
            return (
              <button
                key={c.id}
                type="button"
                className="btn btn-sm"
                aria-pressed={active}
                style={{
                  borderColor: active ? "rgba(56, 189, 248, 0.6)" : undefined,
                  background: active ? "rgba(56, 189, 248, 0.16)" : undefined,
                  color: active ? "#e0f2fe" : undefined,
                }}
                onClick={() => {
                  setSelectedCountry(c.id);
                  if (c.id === "all" || c.id === "Global") {
                    setIncludeGlobalWithCountry(false);
                  }
                }}
              >
                <span className="mono" style={{ fontSize: 10, color: active ? "#38bdf8" : "var(--text-muted)" }}>
                  {c.code}
                </span>
                <span>{c.label}</span>
                <span className="mono" style={{ fontSize: 10.5, color: active ? "#7dd3fc" : "var(--text-muted)" }}>
                  ({countryCounts[c.id]})
                </span>
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          {isSpecificCountry && (
            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                fontSize: 12,
                color: "var(--text-secondary)",
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={includeGlobalWithCountry}
                onChange={(e) => setIncludeGlobalWithCountry(e.target.checked)}
                style={{ accentColor: "#38bdf8", cursor: "pointer" }}
              />
              + Include Global ({countryCounts.Global})
            </label>
          )}

          {selectedCountry !== "all" && visibleProfiles.length > 0 && (
            <button
              type="button"
              className="btn btn-sm"
              style={{
                borderColor: "rgba(16, 185, 129, 0.45)",
                background: "rgba(16, 185, 129, 0.12)",
                color: "#34d399",
              }}
              onClick={() => {
                const ids = visibleProfiles.map((p) => p.id);
                setSimProfiles(ids);
                if (ids[0]) setFocusedId(ids[0]);
              }}
            >
              Simulate Filtered ({visibleProfiles.length})
            </button>
          )}
        </div>
      </section>

      {/* Combined Stack Coverage Simulator */}
      <section
        className="card"
        style={{
          marginBottom: 20,
          borderColor: "rgba(56, 189, 248, 0.3)",
          background:
            "linear-gradient(180deg, rgba(56, 189, 248, 0.07) 0%, rgba(11, 17, 32, 0.95) 30%)",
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
            <div className="mono" style={{ fontSize: 11.5, color: "#38bdf8", display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Sparkles size={13} /> COMBINED STACK COVERAGE SIMULATOR ({simProfiles.length} SELECTED)
            </div>
            <h2 style={{ margin: "4px 0 4px", fontSize: 19 }}>
              Combined Scrutiny Across Your 5-Layer Architecture
            </h2>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
              {simProfiles.map((pid) => (
                <button
                  key={pid}
                  type="button"
                  className="pill pill-verified"
                  style={{ cursor: "pointer" }}
                  onClick={() => setFocusedId(pid)}
                  title="Click to inspect this accreditation below"
                >
                  {profileById.get(pid)?.name ?? pid}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => onNavigate(`/start?profiles=${profilesQuery}`)}
            >
              <Rocket size={13} /> Run Selected on /start <ArrowRight size={12} />
            </button>
          </div>
        </div>

        {/* Starter Pack Quick Loaders */}
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <span style={{ fontSize: 12, color: "var(--text-muted)", marginRight: 4 }}>
            Load Starter Pack:
          </span>
          {STARTER_PACKS.map((pack) => {
            const exact =
              simProfiles.length === pack.profiles.length &&
              pack.profiles.every((id) => simProfiles.includes(id));
            return (
              <button
                key={pack.id}
                type="button"
                className="btn btn-sm"
                style={{
                  borderColor: exact ? "rgba(16, 185, 129, 0.5)" : undefined,
                  background: exact ? "rgba(16, 185, 129, 0.14)" : undefined,
                  color: exact ? "#34d399" : undefined,
                }}
                onClick={() => {
                  setSimProfiles([...pack.profiles]);
                  setFocusedId(pack.profiles[0]!);
                }}
              >
                {exact && <Check size={12} />} {pack.name}
              </button>
            );
          })}
        </div>

        {/* 5-Layer Combined Architecture Bar */}
        <div className="stack-sim-grid">
          {STACK_LAYERS.map((layer) => {
            const stats = combinedCoverage[layer.id];
            const meta = INTENSITY_LABELS[stats.maxIntensity];
            const pct = Math.round((stats.maxIntensity / 3) * 100);
            const suggestionId = layerSuggestions[layer.id];
            return (
              <div
                key={layer.id}
                className="stack-layer-card"
                style={{ borderColor: meta.border, background: meta.bg }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                  <span style={{ fontWeight: 700, fontSize: 12.5, color: "var(--text-primary)" }}>
                    {layer.shortLabel}
                  </span>
                  <span className="mono" style={{ fontSize: 11, fontWeight: 700, color: meta.color }}>
                    {meta.short}
                  </span>
                </div>

                <div className="score-bar-track" style={{ height: 6 }}>
                  <div
                    className="score-bar-fill"
                    style={{ width: `${Math.max(pct, 8)}%`, background: meta.color }}
                  />
                </div>

                <div style={{ fontSize: 11.5, color: "var(--text-secondary)", lineHeight: 1.4 }}>
                  {stats.coveredByCount > 0 ? (
                    <>
                      <strong style={{ color: "#e2e8f0" }}>{stats.coveredByCount}</strong>{" "}
                      selected {stats.coveredByCount === 1 ? "profile" : "profiles"} at High/Primary depth
                    </>
                  ) : (
                    <span style={{ color: "#fcd34d", display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <AlertTriangle size={12} /> Light coverage in this layer
                    </span>
                  )}
                </div>

                {suggestionId && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ marginTop: "auto", fontSize: 11, padding: "4px 8px" }}
                    onClick={() => toggleSimProfile(suggestionId)}
                  >
                    + Add {profileById.get(suggestionId)?.name}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Category Filter & Legend Strip */}
      <div
        className="card card-tight"
        style={{
          marginBottom: 16,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
          <button
            type="button"
            className="btn btn-sm"
            style={{
              borderColor: selectedCategory === "all" ? "rgba(56, 189, 248, 0.5)" : undefined,
              background: selectedCategory === "all" ? "rgba(56, 189, 248, 0.14)" : undefined,
              color: selectedCategory === "all" ? "#38bdf8" : undefined,
            }}
            onClick={() => setSelectedCategory("all")}
          >
            All Categories ({countryMatchedProfiles.length})
          </button>
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                className="btn btn-sm"
                style={{
                  borderColor: active ? "rgba(56, 189, 248, 0.5)" : undefined,
                  background: active ? "rgba(56, 189, 248, 0.14)" : undefined,
                  color: active ? "#38bdf8" : undefined,
                }}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11.5 }}>
            {([3, 2, 1, 0] as const).map((lvl) => {
              const info = INTENSITY_LABELS[lvl];
              return (
                <span key={lvl} style={{ display: "inline-flex", alignItems: "center", gap: 5, color: info.color }}>
                  <IntensityPips intensity={lvl} color={info.color} />
                  <span className="mono">{info.short}</span>
                </span>
              );
            })}
          </div>
          <select
            className="select"
            style={{ width: "auto", padding: "6px 10px", fontSize: 12 }}
            aria-label="Sort by architecture layer"
            value={sortByLayer}
            onChange={(e) => setSortByLayer(e.target.value as StackLayerId | "default")}
          >
            <option value="default">Sort: Category Order</option>
            {STACK_LAYERS.map((l) => (
              <option key={l.id} value={l.id}>
                Sort by: {l.shortLabel} Depth
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Full 16 × 5 Visual Heatmap Matrix */}
      <section className="table-wrap" style={{ marginBottom: 20 }}>
        <table className="lb-table heatmap-table">
          <thead>
            <tr>
              <th style={{ width: 42 }}>Sim</th>
              <th style={{ minWidth: 250 }}>
                Accreditation & Focus{" "}
                <span className="mono" style={{ fontSize: 10, color: "var(--text-muted)", fontWeight: 500 }}>
                  ({visibleProfiles.length}/{profilesCatalog.length})
                </span>
              </th>
              {STACK_LAYERS.map((layer) => {
                const activeSort = sortByLayer === layer.id;
                return (
                  <th
                    key={layer.id}
                    className="sortable"
                    style={{
                      textAlign: "center",
                      color: activeSort ? "#38bdf8" : undefined,
                      minWidth: 112,
                    }}
                    onClick={() => setSortByLayer(activeSort ? "default" : layer.id)}
                  >
                    <div>{layer.shortLabel}</div>
                    <div
                      className="mono"
                      style={{
                        fontSize: 9.5,
                        textTransform: "none",
                        color: "var(--text-muted)",
                        fontWeight: 400,
                        marginTop: 2,
                      }}
                    >
                      {activeSort ? "Sorted ↓" : "Click to sort"}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visibleProfiles.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: "center", padding: 32, color: "var(--text-secondary)" }}>
                  <div style={{ marginBottom: 10 }}>
                    No accreditations match both <strong>{selectedCountry}</strong> and{" "}
                    <strong>{selectedCategory}</strong>.
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      setSelectedCountry("all");
                      setSelectedCategory("all");
                      setIncludeGlobalWithCountry(false);
                    }}
                  >
                    Reset Country & Category Filters
                  </button>
                </td>
              </tr>
            ) : (
              visibleProfiles.map((prof) => {
                const guide = ACCREDITATION_GUIDE[prof.id]!;
                const inSim = simProfiles.includes(prof.id);
                const isFocused = focusedProfile.id === prof.id;
                return (
                  <tr
                    key={prof.id}
                    className="lb-row"
                    style={{
                      background: isFocused ? "rgba(56, 189, 248, 0.08)" : undefined,
                    }}
                    onClick={() => setFocusedId(prof.id)}
                  >
                    <td onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={inSim}
                        aria-label={`Include ${prof.name} in combined stack simulator`}
                        onChange={() => toggleSimProfile(prof.id)}
                        style={{ width: 15, height: 15, cursor: "pointer", accentColor: "#10b981" }}
                      />
                    </td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                        <span style={{ fontWeight: 700, fontSize: 13.5, color: "var(--text-primary)" }}>
                          {prof.name}
                        </span>
                        <span className="pill" style={{ fontSize: 10 }}>
                          {guide.jurisdiction}
                        </span>
                        <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                          {prof.rigorWeight}×
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 3, lineHeight: 1.4 }}>
                        {guide.shortSubtitle}
                      </div>
                    </td>

                    {STACK_LAYERS.map((layer, layerIdx) => {
                      const cov = guide.stackCoverage[layer.id];
                      const meta = INTENSITY_LABELS[cov.intensity];
                      const tipAlign =
                        layerIdx === 0
                          ? "left"
                          : layerIdx === STACK_LAYERS.length - 1
                            ? "right"
                            : "center";
                      return (
                        <td key={layer.id} style={{ textAlign: "center", padding: "10px 8px" }}>
                          <Tooltip
                            align={tipAlign}
                            maxWidth={260}
                            content={
                              <>
                                <span className="tip-title">
                                  {prof.name} · {layer.shortLabel} ({meta.label})
                                </span>
                                {cov.checks}
                              </>
                            }
                          >
                            <div
                              className="heatmap-cell"
                              style={{
                                background: meta.bg,
                                borderColor: meta.border,
                                color: meta.color,
                              }}
                            >
                              <IntensityPips intensity={cov.intensity} color={meta.color} />
                              <span className="mono" style={{ fontSize: 11, fontWeight: 700 }}>
                                {meta.short}
                              </span>
                            </div>
                          </Tooltip>
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </section>

      {/* Focused Profile 5-Layer Architecture Stack Diagram */}
      <section className="card" style={{ display: "grid", gap: 16 }}>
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
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
              <span className="pill">{focusedProfile.category}</span>
              <span className="pill">{focusedGuide.jurisdiction}</span>
              <span className="pill">{focusedGuide.governingBody}</span>
              <span className="pill pill-verified">{focusedProfile.rigorWeight}× rigor</span>
            </div>
            <h2 style={{ margin: "4px 0", fontSize: 22 }}>{focusedProfile.name} — Stack Layer Breakdown</h2>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--text-secondary)", maxWidth: 760 }}>
              {focusedGuide.fullName}. {focusedGuide.buyerSummary}
            </p>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => onNavigate(`/start?profiles=${encodeURIComponent(focusedProfile.id)}`)}
            >
              <Rocket size={13} /> Run {focusedProfile.name}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onOpenProfiles(focusedProfile.id)}
            >
              <FileCode2 size={13} /> View OSS Prompt
            </button>
          </div>
        </div>

        <div style={{ display: "grid", gap: 10 }}>
          {STACK_LAYERS.map((layer, index) => {
            const cov = focusedGuide.stackCoverage[layer.id];
            const meta = INTENSITY_LABELS[cov.intensity];
            const pct = Math.round((cov.intensity / 3) * 100);
            return (
              <div
                key={layer.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "minmax(200px, 0.9fr) minmax(260px, 2fr) 128px",
                  gap: 14,
                  alignItems: "center",
                  padding: "13px 15px",
                  borderRadius: 11,
                  background: "rgba(5, 8, 16, 0.78)",
                  border: `1px solid ${meta.border}`,
                }}
                className="stack-detail-row"
              >
                <div>
                  <div className="mono" style={{ fontSize: 10.5, color: "var(--text-muted)" }}>
                    LAYER {index + 1}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--text-primary)", marginTop: 2 }}>
                    {layer.label}
                  </div>
                  <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 2 }}>
                    {layer.examples}
                  </div>
                </div>

                <div style={{ fontSize: 13, color: "#cbd5e1", lineHeight: 1.5 }}>
                  {cov.checks}
                </div>

                <div style={{ display: "grid", gap: 6, justifyItems: "end" }}>
                  <span
                    className="pill"
                    style={{ color: meta.color, borderColor: meta.border, background: meta.bg }}
                  >
                    <IntensityPips intensity={cov.intensity} color={meta.color} /> {meta.short}
                  </span>
                  <div className="score-bar-track" style={{ width: "100%", height: 5 }}>
                    <div
                      className="score-bar-fill"
                      style={{ width: `${Math.max(pct, 8)}%`, background: meta.color }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div>
          <div className="field-label">Mapped Control Domains in {focusedProfile.name} (v{focusedProfile.version})</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {focusedProfile.controlDomains.map((domain) => (
              <span key={domain} className="pill" style={{ fontFamily: "var(--font-sans)", fontSize: 12 }}>
                {domain}
              </span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
