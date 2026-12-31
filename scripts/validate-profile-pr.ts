import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";

const SafeHttpsUrl = z
  .string()
  .url()
  .refine((u) => u.startsWith("https://"), { message: "Only https:// URLs are permitted." });

/**
 * Strict schema for customer-editable profile.json.
 * Forbids ANY score, attestation, grade, or OIDC fields.
 */
export const CompanyProfileSchema = z
  .object({
    slug: z.string().regex(/^[a-z0-9][a-z0-9-]{1,62}$/),
    name: z.string().min(2).max(120),
    tagline: z.string().min(4).max(180),
    description: z.string().min(10).max(2000),
    industry: z.string().min(2).max(80),
    headquarters: z.string().min(2).max(100),
    website: SafeHttpsUrl,
    logoPath: z
      .string()
      .regex(/^\/logos\/[a-z0-9-]+\.(?:svg|png)$/)
      .optional(),
    securityContactEmail: z.string().email(),
    securityPolicyUrl: SafeHttpsUrl.optional(),
    trustCenterLinks: z
      .array(
        z
          .object({
            label: z.string().min(2).max(60),
            url: SafeHttpsUrl,
          })
          .strict(),
      )
      .max(8)
      .default([]),
    githubOrgUrl: SafeHttpsUrl.optional(),
  })
  .strict();

export const CompanyOwnersSchema = z
  .object({
    slug: z.string().regex(/^[a-z0-9][a-z0-9-]{1,62}$/),
    authorizedGitHubUsers: z.array(z.string().min(1).max(64)).min(1),
  })
  .strict();

export interface ProfilePrGateInput {
  prAuthor: string;
  changedFiles: readonly string[];
  repoRoot: string;
  platformBotLogins?: readonly string[];
}

export interface ProfilePrGateResult {
  allowed: boolean;
  targetCompanySlug?: string;
  isPlatformBot?: boolean;
  errors: string[];
}

const FORBIDDEN_SVG_PATTERNS: readonly RegExp[] = [
  /<script\b/i,
  /\bon[a-z]+\s*=/i,
  /javascript:/i,
  /<foreignObject\b/i,
  /<iframe\b/i,
];

/**
 * Enforces Section 6 (Company Page Customization — Gated PRs):
 * - Customer PRs may ONLY modify `data/companies/<slug>/profile.json` and optionally `public/logos/<slug>.(svg|png)`.
 * - PR author MUST be listed in `data/companies/<slug>/owners.json`.
 * - Any touch to `attestations.json`, `jwks.json`, another company's files, leaderboard logic,
 *   site layout/code, workflows, or scripts is automatically REJECTED.
 */
export function evaluateProfilePrGate(input: ProfilePrGateInput): ProfilePrGateResult {
  const errors: string[] = [];
  const bots = new Set(
    (input.platformBotLogins ?? ["23security-bot[bot]", "23security-platform[bot]"]).map((b) =>
      b.toLowerCase(),
    ),
  );

  if (bots.has(input.prAuthor.toLowerCase())) {
    return { allowed: true, isPlatformBot: true, errors: [] };
  }

  if (input.changedFiles.length === 0) {
    return { allowed: false, errors: ["PR contains no changed files."] };
  }

  const touchedSlugs = new Set<string>();

  for (const rawPath of input.changedFiles) {
    const filePath = rawPath.replace(/\\/g, "/").replace(/^\.\//, "");

    const profileMatch = /^data\/companies\/([a-z0-9][a-z0-9-]{1,62})\/profile\.json$/.exec(filePath);
    const logoMatch = /^public\/logos\/([a-z0-9][a-z0-9-]{1,62})\.(svg|png)$/.exec(filePath);

    if (profileMatch) {
      touchedSlugs.add(profileMatch[1]!);
      continue;
    }

    if (logoMatch) {
      touchedSlugs.add(logoMatch[1]!);
      continue;
    }

    errors.push(
      `Disallowed path modified: "${filePath}". Customer PRs may ONLY modify data/companies/<slug>/profile.json or public/logos/<slug>.(svg|png). Attested scores, cryptographic bundles, other companies, and site code are strictly locked.`,
    );
  }

  if (touchedSlugs.size > 1) {
    errors.push(
      `Cross-company modification blocked: PR touched multiple companies (${Array.from(touchedSlugs).join(", ")}).`,
    );
  }

  const targetSlug = touchedSlugs.size === 1 ? Array.from(touchedSlugs)[0]! : undefined;

  if (targetSlug) {
    const ownersPath = join(input.repoRoot, "data", "companies", targetSlug, "owners.json");
    if (!existsSync(ownersPath)) {
      errors.push(`No authorized owners registry found at data/companies/${targetSlug}/owners.json.`);
    } else {
      try {
        const owners = CompanyOwnersSchema.parse(JSON.parse(readFileSync(ownersPath, "utf8")));
        const allowedAuthors = new Set(owners.authorizedGitHubUsers.map((u) => u.toLowerCase()));
        if (!allowedAuthors.has(input.prAuthor.toLowerCase())) {
          errors.push(
            `Unauthorized PR author "@${input.prAuthor}" for company "${targetSlug}".`,
          );
        }
      } catch (err) {
        errors.push(`Invalid owners.json for "${targetSlug}": ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    // Validate profile.json schema & slug binding if modified
    const profileRel = `data/companies/${targetSlug}/profile.json`;
    if (input.changedFiles.map((f) => f.replace(/\\/g, "/")).includes(profileRel)) {
      const absProfile = join(input.repoRoot, profileRel);
      if (!existsSync(absProfile)) {
        errors.push(`Deleting ${profileRel} is not permitted via customer PR.`);
      } else {
        try {
          const parsed = CompanyProfileSchema.parse(JSON.parse(readFileSync(absProfile, "utf8")));
          if (parsed.slug !== targetSlug) {
            errors.push(`Profile slug "${parsed.slug}" does not match directory slug "${targetSlug}".`);
          }
          if (parsed.logoPath && !parsed.logoPath.startsWith(`/logos/${targetSlug}.`)) {
            errors.push(`logoPath "${parsed.logoPath}" must belong to "/logos/${targetSlug}.(svg|png)".`);
          }
        } catch (err) {
          errors.push(`Schema validation failed for ${profileRel}: ${err instanceof Error ? err.message : String(err)}`);
        }
      }
    }

    // Sanitize SVG logo if modified
    const svgRel = `public/logos/${targetSlug}.svg`;
    if (input.changedFiles.map((f) => f.replace(/\\/g, "/")).includes(svgRel)) {
      const absSvg = join(input.repoRoot, svgRel);
      if (existsSync(absSvg)) {
        const svgContent = readFileSync(absSvg, "utf8");
        for (const pat of FORBIDDEN_SVG_PATTERNS) {
          if (pat.test(svgContent)) {
            errors.push(`Unsafe active content detected in ${svgRel}. Scripts and inline event handlers are forbidden.`);
            break;
          }
        }
      }
    }
  }

  return {
    allowed: errors.length === 0,
    targetCompanySlug: targetSlug,
    errors,
  };
}

// CLI entrypoint for GitHub Actions PR gate
if (process.argv[1] && process.argv[1].endsWith("validate-profile-pr.ts")) {
  const author = process.env.PR_AUTHOR ?? "";
  const changedFiles = (process.env.CHANGED_FILES ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  const result = evaluateProfilePrGate({
    prAuthor: author,
    changedFiles,
    repoRoot: process.cwd(),
  });

  console.log(JSON.stringify(result, null, 2));
  if (!result.allowed) {
    process.exit(1);
  }
}
