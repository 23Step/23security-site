import { describe, expect, it } from "vitest";
import profilesCatalogRaw from "../src/data/profiles-catalog.json";
import publicCompaniesRaw from "../src/data/public-companies.json";
import {
  ACCREDITATION_GUIDE,
  STACK_LAYERS,
  STARTER_PACKS,
  WIZARD_OPTIONS,
  buildBuyerExecutiveBriefText,
  computeCombinedStackCoverage,
  recommendAccreditations,
} from "../src/data/accreditationGuide";
import type { CompanyRecord, TestingProfileCatalogEntry } from "../src/types";

const profilesCatalog = profilesCatalogRaw as TestingProfileCatalogEntry[];
const publicCompanies = publicCompaniesRaw as CompanyRecord[];

describe("23security-site accreditation guide, starter packs, wizard & stack coverage", () => {
  it("provides complete buyer-facing and 5-layer stack coverage metadata for all 16 profiles", () => {
    expect(profilesCatalog).toHaveLength(16);

    for (const prof of profilesCatalog) {
      const entry = ACCREDITATION_GUIDE[prof.id];
      expect(entry, `Missing guide entry for ${prof.id}`).toBeDefined();
      expect(entry!.fullName.length).toBeGreaterThan(8);
      expect(entry!.shortSubtitle.length).toBeGreaterThan(10);
      expect(entry!.governingBody.length).toBeGreaterThan(2);
      expect(entry!.buyerSummary.length).toBeGreaterThan(25);
      expect(entry!.riskPrevented.length).toBeGreaterThan(20);
      expect(entry!.whoAsksForIt.length).toBeGreaterThanOrEqual(3);
      expect(entry!.codeVerifiedScope.length).toBeGreaterThanOrEqual(3);
      expect(entry!.humanAssessorScope.length).toBeGreaterThanOrEqual(2);

      for (const layer of STACK_LAYERS) {
        const cov = entry!.stackCoverage[layer.id];
        expect(cov).toBeDefined();
        expect([0, 1, 2, 3]).toContain(cov.intensity);
        expect(cov.checks.length).toBeGreaterThan(10);
      }

      for (const pair of entry!.pairsWellWith) {
        expect(ACCREDITATION_GUIDE[pair.id], `Invalid pair ${pair.id} on ${prof.id}`).toBeDefined();
      }
    }
  });

  it("defines valid compliance starter packs that collectively cover all 16 accreditations", () => {
    const validIds = new Set(profilesCatalog.map((p) => p.id));
    const coveredByPacks = new Set<string>();

    expect(STARTER_PACKS.length).toBeGreaterThanOrEqual(5);
    for (const pack of STARTER_PACKS) {
      expect(pack.profiles.length).toBeGreaterThanOrEqual(3);
      for (const pid of pack.profiles) {
        expect(validIds.has(pid), `Unknown profile "${pid}" in starter pack "${pack.id}"`).toBe(true);
        coveredByPacks.add(pid);
      }
    }

    for (const id of validIds) {
      expect(coveredByPacks.has(id), `Profile "${id}" is not covered by any starter pack`).toBe(true);
    }
  });

  it("recommends accurate profiles and tailored reasons across all wizard combinations", () => {
    const validIds = new Set(profilesCatalog.map((p) => p.id));

    for (const ind of WIZARD_OPTIONS.industries) {
      for (const reg of WIZARD_OPTIONS.regions) {
        for (const goal of WIZARD_OPTIONS.goals) {
          const rec = recommendAccreditations({
            industry: ind.id,
            region: reg.id,
            goal: goal.id,
          });
          expect(rec.items.length).toBeGreaterThanOrEqual(2);
          expect(rec.items.length).toBeLessThanOrEqual(5);
          expect(rec.summary.length).toBeGreaterThan(15);
          for (const item of rec.items) {
            expect(validIds.has(item.profileId)).toBe(true);
            expect(item.reason.length).toBeGreaterThan(12);
          }
        }
      }
    }

    // Spot-check key domain mappings
    const euFintech = recommendAccreditations({
      industry: "fintech",
      region: "eu",
      goal: "regulatory",
    });
    expect(euFintech.items.map((i) => i.profileId)).toContain("dora-tlpt");
    expect(euFintech.items.map((i) => i.profileId)).toContain("pci-dss-qsa");

    const usHealth = recommendAccreditations({
      industry: "healthcare",
      region: "us",
      goal: "payments_data",
    });
    expect(usHealth.items.map((i) => i.profileId)).toContain("hipaa");
    expect(usHealth.items.map((i) => i.profileId)).toContain("soc2-type2");

    const aiGlobal = recommendAccreditations({
      industry: "ai",
      region: "global",
      goal: "appsec_launch",
    });
    expect(aiGlobal.items.map((i) => i.profileId)).toContain("owasp-llm-agentic");
    expect(aiGlobal.items.map((i) => i.profileId)).toContain("owasp-asvs");

    const ukGov = recommendAccreditations({
      industry: "govtech",
      region: "uk",
      goal: "regulatory",
    });
    expect(ukGov.items.map((i) => i.profileId)).toContain("ncsc-check");

    const apacFintech = recommendAccreditations({
      industry: "fintech",
      region: "apac",
      goal: "adversarial",
    });
    expect(apacFintech.items.map((i) => i.profileId)).toContain("icast");
  });

  it("computes combined 5-layer stack coverage accurately", () => {
    const aiStack = computeCombinedStackCoverage(["owasp-llm-agentic", "owasp-asvs"]);
    expect(aiStack.logicAi.maxIntensity).toBe(3);
    expect(aiStack.client.maxIntensity).toBe(3);
    expect(aiStack.supplyChain.maxIntensity).toBe(3);

    const empty = computeCombinedStackCoverage([]);
    expect(empty.client.maxIntensity).toBe(0);
    expect(empty.apiAuth.coveredByCount).toBe(0);
  });

  it("builds a buyer executive summary preserving independent model scores and compliance disclaimer", () => {
    const sample = publicCompanies[0]!;
    const brief = buildBuyerExecutiveBriefText(sample);

    expect(brief).toContain(sample.profile.name);
    expect(brief).toContain("23Sec-V1.0-Gemini");
    expect(brief).toContain("23Sec-V1.0-Opus");
    expect(brief).toContain("23Sec-V1.0-Astra");
    expect(brief).toContain("never averaged or editable");
    expect(brief).toContain("do not legally replace human-accredited certifications");
  });
});
