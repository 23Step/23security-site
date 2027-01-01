import { describe, expect, it } from "vitest";
import profilesCatalogRaw from "../src/data/profiles-catalog.json";
import {
  ACCREDITATION_GUIDE,
  STACK_LAYERS,
  STARTER_PACKS,
  WIZARD_COUNTRIES,
  WIZARD_OPTIONS,
  computeCombinedStackCoverage,
  matchWizardCountry,
  recommendAccreditations,
  resolveCountryRegulatoryTag,
} from "../src/data/accreditationGuide";
import type { TestingProfileCatalogEntry } from "../src/types";

const profilesCatalog = profilesCatalogRaw as TestingProfileCatalogEntry[];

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

  it("supports specific countries, aliases, multi-country mixes, and custom countries in wizard recommendations", () => {
    expect(WIZARD_COUNTRIES.length).toBeGreaterThanOrEqual(30);
    expect(matchWizardCountry("UK")?.code).toBe("GB");
    expect(matchWizardCountry("USA")?.code).toBe("US");
    expect(matchWizardCountry("Germany")?.region).toBe("eu");
    expect(resolveCountryRegulatoryTag("Taiwan").code).toBe("INTL");

    // Specific EU countries trigger EU DORA / NIS2 and cite the country
    const deFintech = recommendAccreditations({
      industry: "fintech",
      region: "global",
      countries: ["Germany", "France"],
      goal: "regulatory",
    });
    expect(deFintech.items.map((i) => i.profileId)).toContain("dora-tlpt");
    expect(deFintech.summary).toContain("Germany & France");

    // Hong Kong triggers HKMA iCAST; Australia does NOT force Hong Kong's iCAST
    const hkFintech = recommendAccreditations({
      industry: "fintech",
      region: "global",
      countries: ["Hong Kong"],
      goal: "adversarial",
    });
    expect(hkFintech.items.map((i) => i.profileId)).toContain("icast");

    const auFintech = recommendAccreditations({
      industry: "fintech",
      region: "global",
      countries: ["Australia", "Singapore"],
      goal: "enterprise_deals",
    });
    expect(auFintech.items.map((i) => i.profileId)).not.toContain("icast");
    expect(auFintech.items.map((i) => i.profileId)).toContain("iso-27001");
    expect(auFintech.summary).toContain("Australia & Singapore");

    // Multi-country US + UK + Germany combines all 3 regulatory contexts
    const multiCountry = recommendAccreditations({
      industry: "govtech",
      region: "global",
      countries: ["United States", "United Kingdom", "Germany"],
      goal: "regulatory",
    });
    const multiIds = multiCountry.items.map((i) => i.profileId);
    expect(multiIds).toContain("fedramp-3pao");
    expect(multiIds).toContain("ncsc-check");
    expect(multiIds).toContain("nis2");

    // Custom typed country works cleanly without crashing
    const customCountry = recommendAccreditations({
      industry: "saas",
      region: "global",
      countries: ["South Africa"],
      goal: "enterprise_deals",
    });
    expect(customCountry.items.length).toBeGreaterThanOrEqual(3);
    expect(customCountry.summary).toContain("South Africa");
  });
});
