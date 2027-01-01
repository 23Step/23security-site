import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Layers,
  PackageCheck,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import profilesCatalogRaw from "../data/profiles-catalog.json";
import {
  ACCREDITATION_GUIDE,
  STARTER_PACKS,
  WIZARD_OPTIONS,
  recommendAccreditations,
  type WizardGoal,
  type WizardIndustry,
  type WizardRegion,
} from "../data/accreditationGuide";
import type { TestingProfileCatalogEntry } from "../types";

const profilesCatalog = profilesCatalogRaw as TestingProfileCatalogEntry[];
const profileById = new Map(profilesCatalog.map((p) => [p.id, p]));

type WizardStep = 1 | 2 | 3 | 4;

const STEP_LABELS: readonly { step: WizardStep; label: string }[] = [
  { step: 1, label: "1. Product" },
  { step: 2, label: "2. Country / Region" },
  { step: 3, label: "3. Security Goal" },
  { step: 4, label: "4. Recommendations" },
];

interface AccreditationAdvisorProps {
  selectedProfiles: readonly string[];
  onApplyProfiles: (profileIds: string[]) => void;
  onToggleProfile: (profileId: string) => void;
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
  const [wizardOpen, setWizardOpen] = useState(false);
  const [step, setStep] = useState<WizardStep>(1);
  const [industry, setIndustry] = useState<WizardIndustry>("saas");
  const [region, setRegion] = useState<WizardRegion>("global");
  const [goal, setGoal] = useState<WizardGoal>("enterprise_deals");
  const [draftSelection, setDraftSelection] = useState<string[]>([]);
  const [wizardAppliedSummary, setWizardAppliedSummary] = useState<string | null>(null);

  const recommendation = useMemo(
    () => recommendAccreditations({ industry, region, goal }),
    [industry, region, goal],
  );

  const recommendedIds = useMemo(
    () => recommendation.items.map((item) => item.profileId),
    [recommendation],
  );

  // Sync draft selection whenever user enters Step 4 or changes recommendation
  useEffect(() => {
    setDraftSelection(recommendedIds);
  }, [recommendedIds]);

  // Escape key & scroll lock while pop-up modal is open
  useEffect(() => {
    if (!wizardOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setWizardOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [wizardOpen]);

  const openWizard = () => {
    setStep(1);
    setWizardOpen(true);
  };

  const toggleDraftProfile = (id: string) => {
    setDraftSelection((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((x) => x !== id)
          : prev
        : [...prev, id],
    );
  };

  const applyDraftAndClose = (merge: boolean) => {
    const chosen = draftSelection.length > 0 ? draftSelection : recommendedIds;
    const next = merge ? Array.from(new Set([...selectedProfiles, ...chosen])) : chosen;
    onApplyProfiles(next);
    setWizardAppliedSummary(recommendation.summary);
    setWizardOpen(false);
  };

  const indLabel = WIZARD_OPTIONS.industries.find((x) => x.id === industry)?.label ?? industry;
  const regLabel = WIZARD_OPTIONS.regions.find((x) => x.id === region)?.label ?? region;
  const goalLabel = WIZARD_OPTIONS.goals.find((x) => x.id === goal)?.label ?? goal;

  const profilesParam = encodeURIComponent(selectedProfiles.join(","));

  return (
    <>
      <section
        className="card"
        style={{
          marginBottom: 20,
          borderColor: "rgba(16, 185, 129, 0.28)",
          background:
            "linear-gradient(180deg, rgba(16, 185, 129, 0.06) 0%, rgba(11, 17, 32, 0.94) 28%)",
          display: "grid",
          gap: 16,
        }}
      >
        {/* Header */}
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
              <Compass size={13} /> COMPLIANCE STARTER PACKS · OPTIONAL WIZARD
            </div>
            <h2 style={{ margin: 0, fontSize: 20, letterSpacing: "-0.015em" }}>
              Pick a Starter Pack — or Let the Wizard Recommend Accreditations
            </h2>
            <p style={{ margin: "5px 0 0", fontSize: 13.5, color: "var(--text-secondary)", maxWidth: 740, lineHeight: 1.5 }}>
              Click any pre-bundled <strong style={{ color: "var(--text-primary)" }}>Starter Pack</strong> below to pre-select profiles instantly, or open the optional 3-step wizard if you want guided recommendations.
            </p>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-sm"
              style={{
                borderColor: "rgba(167, 139, 250, 0.55)",
                background: "rgba(167, 139, 250, 0.16)",
                color: "#ddd6fe",
              }}
              onClick={openWizard}
            >
              <Sparkles size={13} color="#a78bfa" /> Help Me Choose (3-Step Wizard)
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onNavigate?.(`/stack-coverage?profiles=${profilesParam}`)}
            >
              <Layers size={13} color="#38bdf8" /> View Stack Heatmap <ArrowRight size={12} />
            </button>
          </div>
        </div>

        {wizardAppliedSummary && (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 8,
              padding: "9px 12px",
              borderRadius: 9,
              background: "rgba(167, 139, 250, 0.1)",
              border: "1px solid rgba(167, 139, 250, 0.32)",
              fontSize: 12.5,
            }}
          >
            <span style={{ color: "#e9d5ff", display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Sparkles size={13} color="#a78bfa" />
              <strong>Wizard Applied:</strong> {wizardAppliedSummary}
            </span>
            <button type="button" className="btn btn-sm" onClick={openWizard}>
              Re-open Wizard
            </button>
          </div>
        )}

        {/* Option 8: One-Click Compliance Starter Packs */}
        <div style={{ display: "grid", gap: 10 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 8,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 7, fontWeight: 700, fontSize: 14 }}>
              <PackageCheck size={15} color="#38bdf8" /> 1-Click Compliance Starter Packs
            </div>
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
              Pre-bundled accreditation sets covering all 16 profiles
            </span>
          </div>

          <div className="starter-packs-grid">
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
                    <span style={{ fontWeight: 700, fontSize: 14, color: "var(--text-primary)" }}>
                      {pack.name}
                    </span>
                    <span
                      className="pill"
                      style={{
                        color: pack.accentColor,
                        borderColor: `${pack.accentColor}55`,
                        background: `${pack.accentColor}16`,
                        fontSize: 10.5,
                      }}
                    >
                      {pack.badge}
                    </span>
                  </div>

                  <p style={{ margin: 0, fontSize: 12.5, color: "#cbd5e1", lineHeight: 1.48 }}>
                    {pack.tagline}
                  </p>

                  <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                    <strong style={{ color: "var(--text-secondary)" }}>Best for:</strong> {pack.idealFor}
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                    {pack.profiles.map((pid) => (
                      <span key={pid} className="pill" style={{ fontSize: 10.5 }}>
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
                      onClick={() => {
                        setWizardAppliedSummary(null);
                        onApplyProfiles([...pack.profiles]);
                      }}
                    >
                      {isExactActive ? (
                        <>
                          <Check size={13} /> Active Starter Pack
                        </>
                      ) : (
                        <>Apply Pack ({pack.profiles.length} Profiles)</>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Option 7: Optional Multi-Step Pop-up Modal Wizard */}
      {wizardOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={() => setWizardOpen(false)}
        >
          <div
            className="modal-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="accreditation-wizard-title"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="modal-header">
              <div>
                <div
                  className="mono"
                  style={{
                    fontSize: 11,
                    color: "#a78bfa",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    marginBottom: 4,
                  }}
                >
                  <Sparkles size={12} /> OPTIONAL ACCREDITATION WIZARD · STEP {step} OF 4
                </div>
                <h3 id="accreditation-wizard-title" style={{ margin: 0, fontSize: 19 }}>
                  {step === 1
                    ? "What are you building?"
                    : step === 2
                      ? "Where do your customers operate?"
                      : step === 3
                        ? "What is your primary security goal?"
                        : "Recommended Accreditations"}
                </h3>
              </div>

              <button
                type="button"
                className="btn btn-sm"
                aria-label="Close wizard"
                onClick={() => setWizardOpen(false)}
                style={{ padding: "6px 8px" }}
              >
                <X size={15} />
              </button>
            </div>

            {/* Step Progress Stepper */}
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

            {/* Modal Body */}
            <div className="modal-body">
              {step === 1 && (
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

              {step === 2 && (
                <div style={{ display: "grid", gap: 12 }}>
                  <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)" }}>
                    Pick the primary country or regulatory jurisdiction where your buyers or regulators sit.
                  </p>
                  <div className="wizard-modal-grid">
                    {WIZARD_OPTIONS.regions.map((opt) => {
                      const active = region === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          className={`wizard-choice wizard-choice-lg ${active ? "active" : ""}`}
                          onClick={() => setRegion(opt.id)}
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

              {step === 3 && (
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

              {step === 4 && (
                <div style={{ display: "grid", gap: 14 }}>
                  {/* Selected answers recap chips */}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
                    <button type="button" className="pill" style={{ cursor: "pointer" }} onClick={() => setStep(1)}>
                      Product: <strong style={{ color: "#e2e8f0" }}>{indLabel}</strong>
                    </button>
                    <button type="button" className="pill" style={{ cursor: "pointer" }} onClick={() => setStep(2)}>
                      Region: <strong style={{ color: "#e2e8f0" }}>{regLabel}</strong>
                    </button>
                    <button type="button" className="pill" style={{ cursor: "pointer" }} onClick={() => setStep(3)}>
                      Goal: <strong style={{ color: "#e2e8f0" }}>{goalLabel}</strong>
                    </button>
                  </div>

                  <div style={{ fontSize: 13.5, color: "#cbd5e1", lineHeight: 1.5 }}>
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
                    onClick={() => setWizardOpen(false)}
                  >
                    Skip Wizard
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
            </div>
          </div>
        </div>
      )}
    </>
  );
}
