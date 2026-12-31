import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { evaluateProfilePrGate } from "../scripts/validate-profile-pr";

function createFixtureRepo() {
  const root = mkdtempSync(join(tmpdir(), "23sec-site-gate-"));
  mkdirSync(join(root, "data", "companies", "acme"), { recursive: true });
  mkdirSync(join(root, "data", "companies", "other"), { recursive: true });
  mkdirSync(join(root, "public", "logos"), { recursive: true });

  writeFileSync(
    join(root, "data", "companies", "acme", "owners.json"),
    JSON.stringify({ slug: "acme", authorizedGitHubUsers: ["alice-sec"] }),
  );
  writeFileSync(
    join(root, "data", "companies", "acme", "profile.json"),
    JSON.stringify({
      slug: "acme",
      name: "Acme Corp",
      tagline: "Secure cloud systems",
      description: "Enterprise security platform with zero-trust architecture.",
      industry: "Cloud Security",
      headquarters: "Sydney, Australia",
      website: "https://acme.example.com",
      securityContactEmail: "security@acme.example.com",
      trustCenterLinks: [{ label: "Docs", url: "https://acme.example.com/security" }],
    }),
  );
  return root;
}

describe("23security-site Gated Customer Profile PR Validator", () => {
  it("allows an authorized customer owner to edit exclusively their own profile.json", () => {
    const root = createFixtureRepo();
    try {
      const res = evaluateProfilePrGate({
        prAuthor: "alice-sec",
        changedFiles: ["data/companies/acme/profile.json"],
        repoRoot: root,
      });
      expect(res.allowed).toBe(true);
      expect(res.targetCompanySlug).toBe("acme");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("rejects any PR attempting to touch attested 23Sec scores or cryptographic bundles", () => {
    const root = createFixtureRepo();
    try {
      const res = evaluateProfilePrGate({
        prAuthor: "alice-sec",
        changedFiles: [
          "data/companies/acme/profile.json",
          "data/companies/acme/attestations.json",
        ],
        repoRoot: root,
      });
      expect(res.allowed).toBe(false);
      expect(res.errors.join("\n")).toContain("Disallowed path modified");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("rejects cross-company modifications, site code edits, and unauthorized authors", () => {
    const root = createFixtureRepo();
    try {
      const crossCo = evaluateProfilePrGate({
        prAuthor: "alice-sec",
        changedFiles: ["data/companies/acme/profile.json", "data/companies/other/profile.json"],
        repoRoot: root,
      });
      expect(crossCo.allowed).toBe(false);

      const siteCode = evaluateProfilePrGate({
        prAuthor: "alice-sec",
        changedFiles: ["src/pages/LeaderboardPage.tsx"],
        repoRoot: root,
      });
      expect(siteCode.allowed).toBe(false);

      const unauth = evaluateProfilePrGate({
        prAuthor: "mallory",
        changedFiles: ["data/companies/acme/profile.json"],
        repoRoot: root,
      });
      expect(unauth.allowed).toBe(false);
      expect(unauth.errors.join("\n")).toContain("Unauthorized PR author");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("rejects injected score fields inside profile.json and XSS inside SVG logos", () => {
    const root = createFixtureRepo();
    try {
      writeFileSync(
        join(root, "data", "companies", "acme", "profile.json"),
        JSON.stringify({
          slug: "acme",
          name: "Acme Corp",
          tagline: "Secure cloud systems",
          description: "Enterprise security platform with zero-trust architecture.",
          industry: "Cloud Security",
          headquarters: "Sydney, Australia",
          website: "https://acme.example.com",
          securityContactEmail: "security@acme.example.com",
          "23Sec-V1.0-Gemini": 950,
        }),
      );
      const scoreInject = evaluateProfilePrGate({
        prAuthor: "alice-sec",
        changedFiles: ["data/companies/acme/profile.json"],
        repoRoot: root,
      });
      expect(scoreInject.allowed).toBe(false);

      writeFileSync(
        join(root, "public", "logos", "acme.svg"),
        `<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>`,
      );
      const xssSvg = evaluateProfilePrGate({
        prAuthor: "alice-sec",
        changedFiles: ["public/logos/acme.svg"],
        repoRoot: root,
      });
      expect(xssSvg.allowed).toBe(false);
      expect(xssSvg.errors.join("\n")).toContain("Unsafe active content");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
