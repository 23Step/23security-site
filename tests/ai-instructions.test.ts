import { describe, expect, it } from "vitest";
import profilesCatalog from "../src/data/profiles-catalog.json";
import {
  buildDynamicStartMdUrl,
  generateDynamicAiInstructions,
  generateLlmsTxt,
  type ProfileDigestInfo,
} from "../src/lib/aiInstructions";

const catalog = profilesCatalog as ProfileDigestInfo[];

describe("23security-site dynamic AI instructions generator", () => {
  it("generates tailored agent instructions with exact models, BYOK secrets, and SHA-256 profile digests", () => {
    const md = generateDynamicAiInstructions(
      {
        companySlug: "aegis-pay",
        repository: "AegisPay/core-ledger",
        profiles: ["pci-dss-qsa", "tiber-eu", "owasp-llm-agentic"],
        models: ["gemini-neon xhard", "Astra 6.3 max"],
        visibility: "public",
        format: "prompt",
      },
      catalog,
    );

    expect(md).toContain("company_slug: aegis-pay");
    expect(md).toContain("AegisPay/core-ledger");
    expect(md).toContain('profiles: "pci-dss-qsa,tiber-eu,owasp-llm-agentic"');
    expect(md).toContain('models: "gemini-neon xhard,Astra 6.3 max"');
    expect(md).toContain("GEMINI_API_KEY");
    expect(md).toContain("ASTRA_API_KEY");
    expect(md).not.toContain("OPUS_API_KEY");
    expect(md).toContain("sha256:");
    expect(md).toContain("https://23security.io/badges/aegis-pay/summary.svg");
    expect(md).toContain("https://buy.stripe.com/9B6bIU2F8aOl4rEazSfjG00");
    expect(md).not.toContain("SEC23_RUN_TOKEN");
    expect(md).not.toContain("RUN_AUTHORIZATION_TOKEN");
    expect(md).toContain("23Step/23security-actions/.github/workflows/23sec-attest.yml@v1.0.0");
  });

  it("supports Invite-Only + 23Pass mode without recommending public badges", () => {
    const md = generateDynamicAiInstructions(
      {
        companySlug: "meridian-defense",
        profiles: ["fedramp-3pao", "ncsc-check"],
        models: ["opus 5.6 max"],
        visibility: "invite_only",
        require23Pass: true,
        format: "prompt",
      },
      catalog,
    );

    expect(md).toContain("invite_only");
    expect(md).toContain("23Pass™");
    expect(md).toContain("Do **not** embed public SVG trust badges");
    expect(md).toContain("OPUS_API_KEY");
    expect(md).not.toContain("GEMINI_API_KEY");
  });

  it("renders Cursor .mdc rules, AGENTS.md blocks, safe query URLs, and llms.txt", () => {
    const cursorRule = generateDynamicAiInstructions(
      {
        companySlug: "My Org!!",
        profiles: ["crest", "invalid-profile-ignored"],
        models: ["gemini-neon xhard", "unapproved-model"],
        visibility: "public",
        format: "cursor",
      },
      catalog,
    );
    expect(cursorRule).toContain("---\ndescription:");
    expect(cursorRule).toContain("company_slug: myorg");
    expect(cursorRule).not.toContain("unapproved-model");
    expect(cursorRule).not.toContain("invalid-profile-ignored");

    const agentsBlock = generateDynamicAiInstructions(
      {
        companySlug: "23pass",
        profiles: ["crest"],
        models: ["gemini-neon xhard"],
        visibility: "public",
        format: "agents",
      },
      catalog,
    );
    expect(agentsBlock).toContain("## 23Security Cryptographic Attestation (`23pass`)");
    expect(agentsBlock).toContain("23Step/23sec-compliance-23pass");

    const url = buildDynamicStartMdUrl({
      companySlug: "23pass",
      repository: "23Step/23Pass",
      profiles: ["crest", "soc2-type2"],
      models: ["gemini-neon xhard", "opus 5.6 max"],
      visibility: "invite_only",
      require23Pass: true,
      format: "cursor",
    });
    expect(url).toContain("https://23security.io/start.md?");
    expect(url).toContain("company=23pass");
    expect(url).toContain("visibility=invite_only");
    expect(url).toContain("require_23pass=1");
    expect(url).toContain("format=cursor");

    const llms = generateLlmsTxt(catalog);
    expect(llms).toContain("https://23security.io/start.md");
    expect(llms).toContain("owasp-llm-agentic");
    expect(llms).toContain("/api/v1/attestations/preflight");
    expect(llms).toContain("/api/v1/billing/subscriptions/checkout");
    expect(llms).toContain("/api/v1/billing/auto-topup/setup");
  });

  it("generates scheduled daily/weekly/monthly workflows with safe commit-change guard and skip_if_no_credits", () => {
    const weeklyWithGuard = generateDynamicAiInstructions(
      {
        companySlug: "23pass",
        repository: "23Step/23Pass",
        profiles: ["crest", "soc2-type2"],
        models: ["gemini-neon xhard", "opus 5.6 max"],
        visibility: "public",
        cadence: "weekly",
        skipIfNoChanges: true,
        skipIfNoCredits: true,
        format: "prompt",
      },
      catalog,
    );

    expect(weeklyWithGuard).toContain('cron: "17 3 * * 1"');
    expect(weeklyWithGuard).toContain("check_changes:");
    expect(weeklyWithGuard).toContain("needs: check_changes");
    expect(weeklyWithGuard).toContain("if: needs.check_changes.outputs.should_run == 'true'");
    expect(weeklyWithGuard).toContain("git log --since='7 days ago' --oneline -n 1");
    expect(weeklyWithGuard).toContain("skip_if_no_credits: true");
    // Ensure safe env var usage (no expression injection inside bash run block)
    expect(weeklyWithGuard).toContain('"${GITHUB_EVENT_NAME}"');
    expect(weeklyWithGuard).not.toContain('"${{ github.event_name }}"');

    const dailyUrl = buildDynamicStartMdUrl({
      companySlug: "23pass",
      profiles: ["crest"],
      models: ["gemini-neon xhard"],
      visibility: "public",
      cadence: "daily",
      skipIfNoChanges: true,
      skipIfNoCredits: true,
    });
    expect(dailyUrl).toContain("cadence=daily");
    expect(dailyUrl).toContain("skip_unchanged=1");
    expect(dailyUrl).toContain("skip_no_credits=1");

    const monthlyMd = generateDynamicAiInstructions(
      {
        companySlug: "23pass",
        profiles: ["crest"],
        models: ["gemini-neon xhard"],
        visibility: "public",
        cadence: "monthly",
        skipIfNoChanges: false,
        format: "agents",
      },
      catalog,
    );
    expect(monthlyMd).toContain("17 3 1 * *");
    expect(monthlyMd).not.toContain("check_changes:");
  });
});
