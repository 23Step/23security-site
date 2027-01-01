import { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  Compass,
  Layers,
  PackageCheck,
  Plus,
  Sparkles,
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
  onToggleProfile,
  onNavigate,
}: AccreditationAdvisorProps) {
  const [industry, setIndustry] = useState<WizardIndustry>("saas");
  const [region, setRegion] = useState<WizardRegion>("global");
  const [goal, setGoal] = useState<WizardGoal>("enterprise_deals");

  const recommendation = useMemo(
    () => recommendAccreditations({ industry, region, goal }),
    [industry, region, goal],
  );

  const recommendedIds = useMemo(
    () => recommendation.items.map((item) => item.profileId),
    [recommendation],
  );

  const allRecommendedSelected = useMemo(
    () => recommendedIds.every((id) => selectedProfiles.includes(id)),
    [recommendedIds, selectedProfiles],
  );

  const exactRecommendationApplied = useMemo(
    () => setsEqual(selectedProfiles, recommendedIds),
    [selectedProfiles, recommendedIds],
  );

  const profilesParam = encodeURIComponent(selectedProfiles.join(","));

  return (
    <section
      className="card"
      style={{
        marginBottom: 20,
        borderColor: "rgba(16, 185, 129, 0.28)",
        background:
          "linear-gradient(180deg, rgba(16, 185, 129, 0.06) 0%, rgba(11, 17, 32, 0.94) 24%)",
        display: "grid",
        gap: 20,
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
            <Compass size={13} /> ACCREDITATION ADVISOR · STARTER PACKS + 3-QUESTION WIZARD
          </div>
          <h2 style={{ margin: 0, fontSize: 20, letterSpacing: "-0.015em" }}>
            Which Accreditations Should You Run?
          </h2>
          <p style={{ margin: "5px 0 0", fontSize: 13.5, color: "var(--text-secondary)", maxWidth: 760, lineHeight: 1.5 }}>
            Pick a curated <strong style={{ color: "var(--text-primary)" }}>Starter Pack</strong> for instant 1-click setup, or answer 3 quick questions below to get tailored recommendations with plain-English explanations. Every selection syncs live to your Workflow YAML and AI instructions.
          </p>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onNavigate?.(`/stack-coverage?profiles=${profilesParam}`)}
          >
            <Layers size={13} color="#38bdf8" /> View Stack Heatmap <ArrowRight size={12} />
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onNavigate?.(`/buyer-guide?profiles=${profilesParam}`)}
          >
            <BookOpen size={13} color="#a78bfa" /> Buyer Guide <ArrowRight size={12} />
          </button>
        </div>
      </div>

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
            const isWizardClosest = recommendation.closestPackId === pack.id;
            return (
              <div
                key={pack.id}
                className="starter-pack-card"
                style={{
                  borderColor: isExactActive
                    ? "rgba(16, 185, 129, 0.55)"
                    : isWizardClosest
                      ? "rgba(56, 189, 248, 0.34)"
                      : undefined,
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
                    onClick={() => onApplyProfiles([...pack.profiles])}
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

      {/* Divider */}
      <div style={{ borderTop: "1px solid var(--border-subtle)" }} />

      {/* Option 7: 3-Question Selector Wizard */}
      <div style={{ display: "grid", gap: 14 }}>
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
            <Sparkles size={15} color="#a78bfa" /> 3-Question Accreditation Selector Wizard
          </div>
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
            Answer 3 questions to see which accreditations apply and why
          </span>
        </div>

        <div className="wizard-questions-grid">
          {/* Q1: Industry */}
          <div className="wizard-col">
            <div className="wizard-step-title">
              <span className="wizard-step-num">1</span> What are you building?
            </div>
            <div style={{ display: "grid", gap: 6 }}>
              {WIZARD_OPTIONS.industries.map((opt) => {
                const active = industry === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`wizard-choice ${active ? "active" : ""}`}
                    onClick={() => setIndustry(opt.id)}
                  >
                    <span className="wizard-choice-label">{opt.label}</span>
                    <span className="wizard-choice-hint">{opt.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Q2: Market / Region */}
          <div className="wizard-col">
            <div className="wizard-step-title">
              <span className="wizard-step-num">2</span> Where do customers operate?
            </div>
            <div style={{ display: "grid", gap: 6 }}>
              {WIZARD_OPTIONS.regions.map((opt) => {
                const active = region === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`wizard-choice ${active ? "active" : ""}`}
                    onClick={() => setRegion(opt.id)}
                  >
                    <span className="wizard-choice-label">{opt.label}</span>
                    <span className="wizard-choice-hint">{opt.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Q3: Goal */}
          <div className="wizard-col">
            <div className="wizard-step-title">
              <span className="wizard-step-num">3</span> Primary security goal?
            </div>
            <div style={{ display: "grid", gap: 6 }}>
              {WIZARD_OPTIONS.goals.map((opt) => {
                const active = goal === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`wizard-choice ${active ? "active" : ""}`}
                    onClick={() => setGoal(opt.id)}
                  >
                    <span className="wizard-choice-label">{opt.label}</span>
                    <span className="wizard-choice-hint">{opt.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Tailored Recommendation Output */}
        <div
          style={{
            padding: 15,
            borderRadius: 12,
            background: "rgba(5, 8, 16, 0.8)",
            border: "1px solid rgba(167, 139, 250, 0.28)",
            display: "grid",
            gap: 12,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <div>
              <div className="mono" style={{ fontSize: 11, color: "#a78bfa", textTransform: "uppercase" }}>
                Recommended Set ({recommendation.items.length} Accreditations)
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--text-primary)", marginTop: 2 }}>
                {recommendation.summary}
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => onApplyProfiles(recommendedIds)}
              >
                {exactRecommendationApplied ? (
                  <>
                    <Check size={13} /> Exact Set Applied
                  </>
                ) : (
                  <>Apply All {recommendedIds.length} Recommended</>
                )}
              </button>
              {!allRecommendedSelected && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() =>
                    onApplyProfiles(Array.from(new Set([...selectedProfiles, ...recommendedIds])))
                  }
                >
                  <Plus size={13} /> Merge with Current
                </button>
              )}
            </div>
          </div>

          <div style={{ display: "grid", gap: 8 }}>
            {recommendation.items.map((item) => {
              const prof = profileById.get(item.profileId);
              const guide = ACCREDITATION_GUIDE[item.profileId];
              const isSelected = selectedProfiles.includes(item.profileId);
              return (
                <div
                  key={item.profileId}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: 12,
                    padding: "10px 12px",
                    borderRadius: 9,
                    background: isSelected ? "rgba(16, 185, 129, 0.08)" : "rgba(11, 17, 32, 0.8)",
                    border: isSelected
                      ? "1px solid rgba(16, 185, 129, 0.35)"
                      : "1px solid var(--border-subtle)",
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ flex: 1, minWidth: 240 }}>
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
                      borderColor: isSelected ? "rgba(16, 185, 129, 0.45)" : undefined,
                      color: isSelected ? "#34d399" : undefined,
                    }}
                    onClick={() => onToggleProfile(item.profileId)}
                  >
                    {isSelected ? (
                      <>
                        <Check size={12} /> Selected
                      </>
                    ) : (
                      <>
                        <Plus size={12} /> Add
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
