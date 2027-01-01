import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Globe,
  Layers,
  PackageCheck,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import profilesCatalogRaw from "../data/profiles-catalog.json";
import {
  ACCREDITATION_GUIDE,
  POPULAR_WIZARD_COUNTRY_CODES,
  STARTER_PACKS,
  WIZARD_COUNTRIES,
  WIZARD_OPTIONS,
  matchWizardCountry,
  recommendAccreditations,
  resolveCountryRegulatoryTag,
  type WizardGoal,
  type WizardIndustry,
  type WizardRegion,
} from "../data/accreditationGuide";
import type { TestingProfileCatalogEntry } from "../types";

const profilesCatalog = profilesCatalogRaw as TestingProfileCatalogEntry[];
const profileById = new Map(profilesCatalog.map((p) => [p.id, p]));
const popularCountries = POPULAR_WIZARD_COUNTRY_CODES.map((code) =>
  WIZARD_COUNTRIES.find((c) => c.code === code)!,
).filter(Boolean);

type ModalMode = "packs" | "wizard";
type WizardStep = 1 | 2 | 3 | 4;

const STEP_LABELS: readonly { step: WizardStep; label: string }[] = [
  { step: 1, label: "1. Product" },
  { step: 2, label: "2. Countries" },
  { step: 3, label: "3. Goal" },
  { step: 4, label: "4. Results" },
];

interface AccreditationAdvisorProps {
  selectedProfiles: readonly string[];
  onApplyProfiles: (profileIds: string[]) => void;
  onToggleProfile?: (profileId: string) => void;
  onNavigate?: (path: string) => void;
}

function setsEqual(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  return b.every((item) => setA.has(item));
}

export function AccreditationAdvisor({
  selectedProfiles,
  onApplyProfiles,
  onNavigate,
}: AccreditationAdvisorProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [mode, setMode] = useState<ModalMode>("packs");
  const [step, setStep] = useState<WizardStep>(1);

  const [industry, setIndustry] = useState<WizardIndustry>("saas");
  const [region, setRegion] = useState<WizardRegion>("global");
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [countryQuery, setCountryQuery] = useState("");
  const [goal, setGoal] = useState<WizardGoal>("enterprise_deals");

  const [draftSelection, setDraftSelection] = useState<string[]>([]);
  const [appliedLabel, setAppliedLabel] = useState<string | null>(null);

  const activePack = useMemo(
    () => STARTER_PACKS.find((p) => setsEqual(selectedProfiles, p.profiles)) ?? null,
    [selectedProfiles],
  );

  const recommendation = useMemo(
    () =>
      recommendAccreditations({
        industry,
        region,
        countries: selectedCountries,
        goal,
      }),
    [industry, region, selectedCountries, goal],
  );

  const recommendedIds = useMemo(
    () => recommendation.items.map((item) => item.profileId),
    [recommendation],
  );

  const closestPack = useMemo(
    () => STARTER_PACKS.find((p) => p.id === recommendation.closestPackId) ?? STARTER_PACKS[0]!,
    [recommendation.closestPackId],
  );

  useEffect(() => {
    setDraftSelection(recommendedIds);
  }, [recommendedIds]);

  // Escape key & body scroll lock while modal is open
  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [modalOpen]);

  const openModal = (initialMode: ModalMode = "packs") => {
    setMode(initialMode);
    if (initialMode === "wizard") setStep(1);
    setModalOpen(true);
  };

  const addCountry = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const match = matchWizardCountry(trimmed);
    const canonical = match ? match.name : trimmed;
    setSelectedCountries((prev) =>
      prev.some((c) => c.toLowerCase() === canonical.toLowerCase()) ? prev : [...prev, canonical],
    );
    setCountryQuery("");
  };

  const toggleCountry = (countryName: string) => {
    setSelectedCountries((prev) =>
      prev.some((c) => c.toLowerCase() === countryName.toLowerCase())
        ? prev.filter((c) => c.toLowerCase() !== countryName.toLowerCase())
        : [...prev, countryName],
    );
  };

  const filteredCountries = useMemo(() => {
    const q = countryQuery.trim().toLowerCase();
    if (!q) return popularCountries;
    return WIZARD_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase() === q ||
        Boolean(c.aliases?.some((a) => a.toLowerCase().includes(q))),
    ).slice(0, 12);
  }, [countryQuery]);

  const canAddCustomCountry = useMemo(() => {
    const q = countryQuery.trim();
    if (q.length < 2) return false;
    const exactKnown = matchWizardCountry(q);
    if (exactKnown) return false;
    return !selectedCountries.some((c) => c.toLowerCase() === q.toLowerCase());
  }, [countryQuery, selectedCountries]);

  const toggleDraftProfile = (id: string) => {
    setDraftSelection((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((x) => x !== id)
          : prev
        : [...prev, id],
    );
  };

  const applyPackAndClose = (packId: string) => {
    const pack = STARTER_PACKS.find((p) => p.id === packId);
    if (!pack) return;
    onApplyProfiles([...pack.profiles]);
    setAppliedLabel(`Starter Pack: ${pack.name}`);
    setModalOpen(false);
  };

  const applyDraftAndClose = (merge: boolean) => {
    const chosen = draftSelection.length > 0 ? draftSelection : recommendedIds;
    const next = merge ? Array.from(new Set([...selectedProfiles, ...chosen])) : chosen;
    onApplyProfiles(next);
    setAppliedLabel(recommendation.summary);
    setModalOpen(false);
  };

  const indLabel = WIZARD_OPTIONS.industries.find((x) => x.id === industry)?.label ?? industry;
  const regLabel = WIZARD_OPTIONS.regions.find((x) => x.id === region)?.label ?? region;
  const goalLabel = WIZARD_OPTIONS.goals.find((x) => x.id === goal)?.label ?? goal;
  const marketRecap =
    selectedCountries.length > 0 ? selectedCountries.join(", ") : regLabel;

  const profilesParam = encodeURIComponent(selectedProfiles.join(","));

  return (
    <>
      {/* Sleek, optional single-bar trigger on /start */}
      <section
        className="card card-tight"
        style={{
          marginBottom: 18,
          borderColor: "rgba(167, 139, 250, 0.3)",
          background:
            "linear-gradient(90deg, rgba(16, 185, 129, 0.07) 0%, rgba(11, 17, 32, 0.94) 48%, rgba(167, 139, 250, 0.09) 100%)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 11, flexWrap: "wrap" }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 9,
              background: "rgba(167, 139, 250, 0.14)",
              border: "1px solid rgba(167, 139, 250, 0.35)",
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            <Compass size={17} color="#c4b5fd" />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary)", display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span>Need help choosing accreditations?</span>
              {activePack ? (
                <span className="pill pill-verified" style={{ fontSize: 10.5 }}>
                  <Check size={10} /> {activePack.name}
                </span>
              ) : appliedLabel ? (
                <span
                  className="pill"
                  style={{
                    fontSize: 10.5,
                    color: "#ddd6fe",
                    borderColor: "rgba(167, 139, 250, 0.4)",
                    background: "rgba(167, 139, 250, 0.12)",
                  }}
                >
                  <Sparkles size={10} /> Custom Wizard Applied
                </span>
              ) : (
                <span className="pill" style={{ fontSize: 10.5 }}>
                  Optional
                </span>
              )}
            </div>
            <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 2 }}>
              {appliedLabel
                ? appliedLabel
                : "Pick a 1-click Starter Pack or run the 3-step wizard for your specific countries & stack."}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-sm"
            style={{
              borderColor: "rgba(167, 139, 250, 0.55)",
              background: "rgba(167, 139, 250, 0.16)",
              color: "#ede9fe",
            }}
            onClick={() => openModal("packs")}
          >
            <Sparkles size={13} color="#a78bfa" /> Starter Packs & Wizard
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onNavigate?.(`/stack-coverage?profiles=${profilesParam}`)}
          >
            <Layers size={13} color="#38bdf8" /> Stack Heatmap <ArrowRight size={12} />
          </button>
        </div>
      </section>

      {/* Unified Pop-Up Modal: Starter Packs + Multi-Step Wizard */}
      {modalOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="modal-dialog modal-dialog-wide"
            role="dialog"
            aria-modal="true"
            aria-labelledby="accreditation-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="modal-header">
              <div>
                <div
                  className="mono"
                  style={{
                    fontSize: 11,
                    color: mode === "packs" ? "#34d399" : "#a78bfa",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    marginBottom: 4,
                  }}
                >
                  {mode === "packs" ? (
                    <>
                      <PackageCheck size={12} /> QUICK START · 6 CURATED STARTER PACKS
                    </>
                  ) : (
                    <>
                      <Sparkles size={12} /> GUIDED WIZARD · STEP {step} OF 4
                    </>
                  )}
                </div>
                <h3 id="accreditation-modal-title" style={{ margin: 0, fontSize: 19 }}>
                  {mode === "packs"
                    ? "Choose Your Accreditations"
                    : step === 1
                      ? "What are you building?"
                      : step === 2
                        ? "Which countries or regions do you operate in?"
                        : step === 3
                          ? "What is your primary security goal?"
                          : "Your Recommended Accreditations"}
                </h3>
              </div>

              <button
                type="button"
                className="btn btn-sm"
                aria-label="Close accreditation picker"
                onClick={() => setModalOpen(false)}
                style={{ padding: "6px 8px" }}
              >
                <X size={15} />
              </button>
            </div>

            {/* Unified Mode Bar: Quick Starter Packs vs Guided 3-Step Wizard */}
            <div className="modal-mode-bar" role="tablist" aria-label="Choose picker mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "packs"}
                className={`modal-mode-btn ${mode === "packs" ? "active-packs" : ""}`}
                onClick={() => setMode("packs")}
              >
                <PackageCheck size={14} />
                <span>Quick Starter Packs (6)</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "wizard"}
                className={`modal-mode-btn ${mode === "wizard" ? "active-wizard" : ""}`}
                onClick={() => setMode("wizard")}
              >
                <Sparkles size={14} />
                <span>Guided Wizard (Specific Countries & Goals)</span>
              </button>
            </div>

            {/* Sub-stepper (only shown in Guided Wizard mode) */}
            {mode === "wizard" && (
              <div className="wizard-stepper" role="tablist" aria-label="Wizard steps">
                {STEP_LABELS.map((item) => {
                  const isCurrent = step === item.step;
                  const isCompleted = step > item.step;
                  return (
                    <button
                      key={item.step}
                      type="button"
                      role="tab"
                      aria-selected={isCurrent}
                      className={`wizard-stepper-btn ${isCurrent ? "current" : ""} ${isCompleted ? "completed" : ""}`}
                      onClick={() => setStep(item.step)}
                    >
                      {isCompleted && <Check size={11} />}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Modal Body */}
            <div className="modal-body">
              {/* MODE A: QUICK STARTER PACKS */}
              {mode === "packs" && (
                <div style={{ display: "grid", gap: 14 }}>
                  <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.5 }}>
                    Pick a curated bundle for instant 1-click setup—or switch to the{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setMode("wizard");
                        setStep(1);
                      }}
                      style={{
                        background: "none",
                        border: "none",
                        padding: 0,
                        color: "#c4b5fd",
                        fontWeight: 600,
                        cursor: "pointer",
                        textDecoration: "underline",
                      }}
                    >
                      Guided Wizard
                    </button>{" "}
                    to tailor picks for specific countries and compliance goals.
                  </p>

                  <div className="modal-packs-grid">
                    {STARTER_PACKS.map((pack) => {
                      const isExactActive = setsEqual(selectedProfiles, pack.profiles);
                      return (
                        <div
                          key={pack.id}
                          className="starter-pack-card"
                          style={{
                            borderColor: isExactActive ? "rgba(16, 185, 129, 0.55)" : undefined,
                            background: isExactActive ? "rgba(16, 185, 129, 0.09)" : undefined,
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                            <span style={{ fontWeight: 700, fontSize: 13.5, color: "var(--text-primary)" }}>
                              {pack.name}
                            </span>
                            <span
                              className="pill"
                              style={{
                                color: pack.accentColor,
                                borderColor: `${pack.accentColor}55`,
                                background: `${pack.accentColor}16`,
                                fontSize: 10,
                              }}
                            >
                              {pack.badge}
                            </span>
                          </div>

                          <p style={{ margin: 0, fontSize: 12, color: "#cbd5e1", lineHeight: 1.45 }}>
                            {pack.tagline}
                          </p>

                          <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                            {pack.profiles.map((pid) => (
                              <span key={pid} className="pill" style={{ fontSize: 10 }}>
                                {profileById.get(pid)?.name ?? pid}
                              </span>
                            ))}
                          </div>

                          <div style={{ marginTop: "auto", paddingTop: 4 }}>
                            <button
                              type="button"
                              className={`btn btn-sm ${isExactActive ? "" : "btn-primary"}`}
                              style={{
                                width: "100%",
                                ...(isExactActive
                                  ? {
                                      borderColor: "rgba(16, 185, 129, 0.5)",
                                      background: "rgba(16, 185, 129, 0.16)",
                                      color: "#34d399",
                                    }
                                  : {}),
                              }}
                              onClick={() => applyPackAndClose(pack.id)}
                            >
                              {isExactActive ? (
                                <>
                                  <Check size={13} /> Active Pack
                                </>
                              ) : (
                                <>Apply Pack ({pack.profiles.length})</>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* MODE B: GUIDED WIZARD STEP 1 */}
              {mode === "wizard" && step === 1 && (
                <div style={{ display: "grid", gap: 12 }}>
                  <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)" }}>
                    Select the product type that best describes the repository you are attesting.
                  </p>
                  <div className="wizard-modal-grid">
                    {WIZARD_OPTIONS.industries.map((opt) => {
                      const active = industry === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          className={`wizard-choice wizard-choice-lg ${active ? "active" : ""}`}
                          onClick={() => setIndustry(opt.id)}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                            <span className="wizard-choice-label">{opt.label}</span>
                            {active && <Check size={14} color="#c4b5fd" />}
                          </div>
                          <span className="wizard-choice-hint">{opt.hint}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* MODE B: GUIDED WIZARD STEP 2 — SPECIFIC COUNTRIES + REGIONS */}
              {mode === "wizard" && step === 2 && (
                <div style={{ display: "grid", gap: 14 }}>
                  <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.5 }}>
                    Select one or more <strong style={{ color: "var(--text-primary)" }}>specific countries</strong> (e.g. Germany, Australia, United Kingdom, United States) or choose a broad region below.
                  </p>

                  {/* Specific Country Search & Add */}
                  <div
                    style={{
                      padding: 13,
                      borderRadius: 11,
                      background: "rgba(5, 8, 16, 0.72)",
                      border: "1px solid rgba(56, 189, 248, 0.25)",
                      display: "grid",
                      gap: 10,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                      <span
                        className="mono"
                        style={{
                          fontSize: 11,
                          color: "#38bdf8",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          fontWeight: 700,
                        }}
                      >
                        <Globe size={13} /> SPECIFIC COUNTRIES (MULTI-SELECT)
                      </span>
                      {selectedCountries.length > 0 && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{ padding: "3px 8px", fontSize: 11 }}
                          onClick={() => setSelectedCountries([])}
                        >
                          Clear Countries ({selectedCountries.length})
                        </button>
                      )}
                    </div>

                    {/* Search input */}
                    <div style={{ display: "flex", gap: 8 }}>
                      <div style={{ position: "relative", flex: 1 }}>
                        <Search
                          size={14}
                          color="#64748b"
                          style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)" }}
                        />
                        <input
                          className="input"
                          style={{ paddingLeft: 34 }}
                          placeholder="Type a country name or code (e.g. Germany, Australia, SG, UK, US)..."
                          aria-label="Search or add specific countries"
                          value={countryQuery}
                          onChange={(e) => setCountryQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && countryQuery.trim()) {
                              e.preventDefault();
                              if (filteredCountries.length === 1) {
                                addCountry(filteredCountries[0]!.name);
                              } else {
                                addCountry(countryQuery);
                              }
                            }
                          }}
                        />
                      </div>
                      {canAddCustomCountry && (
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={() => addCountry(countryQuery)}
                        >
                          <Plus size={13} /> Add "{countryQuery.trim()}"
                        </button>
                      )}
                    </div>

                    {/* Active selected country chips */}
                    {selectedCountries.length > 0 && (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {selectedCountries.map((countryName) => {
                          const tag = resolveCountryRegulatoryTag(countryName);
                          return (
                            <span
                              key={countryName}
                              className="pill pill-verified"
                              style={{ padding: "4px 8px", fontSize: 11.5 }}
                            >
                              <span className="mono" style={{ fontSize: 10, opacity: 0.8 }}>
                                {tag.code}
                              </span>
                              <span>{tag.label}</span>
                              <button
                                type="button"
                                aria-label={`Remove ${tag.label}`}
                                onClick={() => toggleCountry(countryName)}
                                style={{
                                  background: "none",
                                  border: "none",
                                  padding: 0,
                                  marginLeft: 2,
                                  color: "inherit",
                                  cursor: "pointer",
                                  display: "inline-flex",
                                }}
                              >
                                <X size={12} />
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {/* Matching or popular country pills */}
                    <div>
                      <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 6 }}>
                        {countryQuery.trim()
                          ? `Matching countries (${filteredCountries.length}):`
                          : "Popular countries (click to toggle):"}
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {filteredCountries.map((c) => {
                          const isSelected = selectedCountries.some(
                            (x) => x.toLowerCase() === c.name.toLowerCase(),
                          );
                          return (
                            <button
                              key={c.code}
                              type="button"
                              className="btn btn-sm"
                              style={{
                                padding: "5px 9px",
                                fontSize: 11.5,
                                borderColor: isSelected
                                  ? "rgba(16, 185, 129, 0.55)"
                                  : undefined,
                                background: isSelected
                                  ? "rgba(16, 185, 129, 0.16)"
                                  : "rgba(11, 17, 32, 0.85)",
                                color: isSelected ? "#34d399" : undefined,
                              }}
                              title={c.regNote}
                              onClick={() => toggleCountry(c.name)}
                            >
                              {isSelected ? <Check size={11} /> : <Plus size={11} />}
                              <span className="mono" style={{ fontSize: 10, opacity: 0.75 }}>
                                {c.code}
                              </span>
                              <span>{c.name}</span>
                            </button>
                          );
                        })}
                        {filteredCountries.length === 0 && !canAddCustomCountry && (
                          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                            Press Enter to add a custom country.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Broad Region Fallback */}
                  <div>
                    <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginBottom: 7 }}>
                      {selectedCountries.length > 0
                        ? "Or clear specific countries above to pick a broad region instead:"
                        : "Or pick a broad region:"}
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {WIZARD_OPTIONS.regions.map((opt) => {
                        const active = selectedCountries.length === 0 && region === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            className="btn btn-sm"
                            style={{
                              borderColor: active ? "rgba(167, 139, 250, 0.6)" : undefined,
                              background: active ? "rgba(167, 139, 250, 0.18)" : undefined,
                              color: active ? "#ede9fe" : undefined,
                            }}
                            onClick={() => {
                              setSelectedCountries([]);
                              setRegion(opt.id);
                            }}
                          >
                            {active && <Check size={12} />} {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* MODE B: GUIDED WIZARD STEP 3 */}
              {mode === "wizard" && step === 3 && (
                <div style={{ display: "grid", gap: 12 }}>
                  <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)" }}>
                    Choose what you want this attestation run to achieve first.
                  </p>
                  <div className="wizard-modal-grid">
                    {WIZARD_OPTIONS.goals.map((opt) => {
                      const active = goal === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          className={`wizard-choice wizard-choice-lg ${active ? "active" : ""}`}
                          onClick={() => setGoal(opt.id)}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                            <span className="wizard-choice-label">{opt.label}</span>
                            {active && <Check size={14} color="#c4b5fd" />}
                          </div>
                          <span className="wizard-choice-hint">{opt.hint}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* MODE B: GUIDED WIZARD STEP 4 (RESULTS + CLOSEST STARTER PACK) */}
              {mode === "wizard" && step === 4 && (
                <div style={{ display: "grid", gap: 13 }}>
                  {/* Selected answers recap chips */}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
                    <button type="button" className="pill" style={{ cursor: "pointer" }} onClick={() => setStep(1)}>
                      Product: <strong style={{ color: "#e2e8f0" }}>{indLabel}</strong>
                    </button>
                    <button type="button" className="pill" style={{ cursor: "pointer" }} onClick={() => setStep(2)}>
                      Market: <strong style={{ color: "#e2e8f0" }}>{marketRecap}</strong>
                    </button>
                    <button type="button" className="pill" style={{ cursor: "pointer" }} onClick={() => setStep(3)}>
                      Goal: <strong style={{ color: "#e2e8f0" }}>{goalLabel}</strong>
                    </button>
                  </div>

                  {/* Closest Matching Starter Pack Shortcut */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 10,
                      padding: "10px 12px",
                      borderRadius: 10,
                      background: "rgba(56, 189, 248, 0.08)",
                      border: "1px solid rgba(56, 189, 248, 0.28)",
                    }}
                  >
                    <div style={{ fontSize: 12.5, color: "#cbd5e1" }}>
                      <span className="mono" style={{ fontSize: 10.5, color: "#38bdf8", marginRight: 6 }}>
                        CLOSEST STARTER PACK
                      </span>
                      <strong style={{ color: "#f8fafc" }}>{closestPack.name}</strong> (
                      {closestPack.profiles.map((pid) => profileById.get(pid)?.name ?? pid).join(", ")})
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => applyPackAndClose(closestPack.id)}
                    >
                      <PackageCheck size={12} color="#38bdf8" /> Use This Pack
                    </button>
                  </div>

                  <div style={{ fontSize: 13, color: "#cbd5e1", lineHeight: 1.5 }}>
                    {recommendation.summary} Toggle any accreditation below before applying.
                  </div>

                  <div style={{ display: "grid", gap: 8 }}>
                    {recommendation.items.map((item) => {
                      const prof = profileById.get(item.profileId);
                      const guide = ACCREDITATION_GUIDE[item.profileId];
                      const isChecked = draftSelection.includes(item.profileId);
                      return (
                        <div
                          key={item.profileId}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "flex-start",
                            gap: 12,
                            padding: "11px 13px",
                            borderRadius: 10,
                            background: isChecked
                              ? "rgba(16, 185, 129, 0.09)"
                              : "rgba(5, 8, 16, 0.72)",
                            border: isChecked
                              ? "1px solid rgba(16, 185, 129, 0.38)"
                              : "1px solid var(--border-subtle)",
                            flexWrap: "wrap",
                          }}
                        >
                          <div style={{ flex: 1, minWidth: 220 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                              <span style={{ fontWeight: 700, fontSize: 13.5, color: "var(--text-primary)" }}>
                                {prof?.name ?? item.profileId}
                              </span>
                              <span
                                className={`pill ${item.priority === "essential" ? "pill-verified" : ""}`}
                                style={{
                                  fontSize: 10,
                                  ...(item.priority === "recommended"
                                    ? {
                                        color: "#38bdf8",
                                        borderColor: "rgba(56, 189, 248, 0.35)",
                                        background: "rgba(56, 189, 248, 0.1)",
                                      }
                                    : {}),
                                }}
                              >
                                {item.priority === "essential" ? "Essential" : "Recommended"}
                              </span>
                              {guide && (
                                <span className="pill" style={{ fontSize: 10 }}>
                                  {guide.jurisdiction}
                                </span>
                              )}
                              {prof && (
                                <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                                  {prof.rigorWeight}× rigor
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 12.5, color: "#cbd5e1", marginTop: 4, lineHeight: 1.45 }}>
                              <strong style={{ color: "#38bdf8" }}>Why we picked this:</strong> {item.reason}
                            </div>
                          </div>

                          <button
                            type="button"
                            className="btn btn-sm"
                            style={{
                              flexShrink: 0,
                              borderColor: isChecked ? "rgba(16, 185, 129, 0.5)" : undefined,
                              color: isChecked ? "#34d399" : undefined,
                            }}
                            onClick={() => toggleDraftProfile(item.profileId)}
                          >
                            {isChecked ? (
                              <>
                                <Check size={12} /> Included
                              </>
                            ) : (
                              <>
                                <Plus size={12} /> Include
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="modal-footer">
              {mode === "packs" ? (
                <>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setModalOpen(false)}
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => {
                      setMode("wizard");
                      setStep(1);
                    }}
                  >
                    <Sparkles size={13} /> Need Specific Countries? Start Wizard <ArrowRight size={13} />
                  </button>
                </>
              ) : (
                <>
                  <div style={{ display: "flex", gap: 8 }}>
                    {step > 1 ? (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setStep((s) => (s > 1 ? ((s - 1) as WizardStep) : 1))}
                      >
                        <ArrowLeft size={13} /> Back
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setMode("packs")}
                      >
                        <ArrowLeft size={13} /> Starter Packs
                      </button>
                    )}

                    {step === 4 && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setStep(1)}
                      >
                        <RotateCcw size={12} /> Start Over
                      </button>
                    )}
                  </div>

                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {step < 4 ? (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => setStep((s) => (s < 4 ? ((s + 1) as WizardStep) : 4))}
                      >
                        {step === 3 ? "See Recommendations" : "Next Step"} <ArrowRight size={13} />
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => applyDraftAndClose(true)}
                        >
                          <Plus size={13} /> Merge with Current
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={() => applyDraftAndClose(false)}
                        >
                          <Check size={13} /> Apply {draftSelection.length} Profiles
                        </button>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
