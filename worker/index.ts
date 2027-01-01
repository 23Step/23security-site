import badgesIndex from "./data/public-badges-index.json";
import inviteOnlyDemo from "./data/invite-only-demo.json";
import profilesCatalog from "../src/data/profiles-catalog.json";
import {
  generateDynamicAiInstructions,
  generateLlmsTxt,
  sanitizeCadence,
  type AiInstructionFormat,
  type ProfileDigestInfo,
  type VisibilityMode,
} from "../src/lib/aiInstructions";

interface SiteSecrets {
  INVITE_SIGNING_SECRET?: string;
  PASS23_IDENTITY_SECRET_KEY?: string;
}

type SiteEnv = Env & SiteSecrets;

interface BadgeEntry {
  scoreIdentifier: string;
  score: number;
  grade: string;
}

const DEMO_INVITE_TOKENS: Readonly<Record<string, { slug: string; require23Pass: boolean; label: string }>> = {
  "23sec_inv_demo_meridian_auditor_2026": {
    slug: "meridian-defense",
    require23Pass: true,
    label: "Sovereign Defense Procurement Auditor",
  },
  "23sec_inv_demo_meridian_buyer_2026": {
    slug: "meridian-defense",
    require23Pass: false,
    label: "Enterprise Buyer Read-Only Link",
  },
};

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function scoreColor(score: number): string {
  if (score >= 900) return "#10b981";
  if (score >= 830) return "#22c55e";
  if (score >= 740) return "#38bdf8";
  if (score >= 620) return "#f59e0b";
  return "#ef4444";
}

function renderSingleBadge(entry: BadgeEntry): string {
  const label = escapeXml(entry.scoreIdentifier);
  const val = escapeXml(`${entry.score}/950 (${entry.grade})`);
  const accent = scoreColor(entry.score);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="244" height="24" role="img" aria-label="${label}: ${val}">
  <rect width="244" height="24" rx="4" fill="#0f172a"/>
  <rect x="148" width="96" height="24" rx="4" fill="${accent}"/>
  <rect x="148" width="6" height="24" fill="${accent}"/>
  <g font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="11" font-weight="600" text-anchor="middle">
    <text x="74" y="16" fill="#e2e8f0">${label}</text>
    <text x="196" y="16" fill="#020617">${val}</text>
  </g>
</svg>`;
}

function renderSummaryBadge(name: string, entries: readonly BadgeEntry[]): string {
  const safeName = escapeXml(name.slice(0, 26));
  const colW = 132;
  const headW = 158;
  const totalW = headW + entries.length * colW;
  const cols = entries
    .map((e, i) => {
      const x = headW + i * colW;
      const shortName = e.scoreIdentifier.replace("23Sec-V1.0-", "");
      return `<g transform="translate(${x},0)">
      <rect width="${colW}" height="34" fill="#0f172a" stroke="#1e293b"/>
      <text x="${colW / 2}" y="13" fill="#94a3b8" font-size="9" text-anchor="middle">${escapeXml(shortName)} V1.0</text>
      <text x="${colW / 2}" y="27" fill="${scoreColor(e.score)}" font-size="12" font-weight="700" text-anchor="middle">${e.score} · ${escapeXml(e.grade)}</text>
    </g>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="34" role="img" aria-label="23Security: ${safeName}">
  <rect width="${totalW}" height="34" rx="5" fill="#020617"/>
  <g font-family="ui-monospace,SFMono-Regular,Menlo,monospace">
    <text x="12" y="14" fill="#38bdf8" font-size="9" font-weight="700">23SECURITY ATTESTED</text>
    <text x="12" y="27" fill="#f8fafc" font-size="11" font-weight="600">${safeName}</text>
    ${cols}
  </g>
</svg>`;
}

function withSecurityHeaders(response: Response, extra: Record<string, string> = {}): Response {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("X-Frame-Options", "DENY");
  for (const [k, v] of Object.entries(extra)) {
    headers.set(k, v);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request: Request, env: SiteEnv): Promise<Response> {
    try {
      const url = new URL(request.url);

      // Standard /llms.txt discovery index for AI coding agents & crawlers
      if (url.pathname === "/llms.txt" && request.method === "GET") {
        const body = generateLlmsTxt(profilesCatalog as ProfileDigestInfo[]);
        return withSecurityHeaders(
          new Response(body, {
            status: 200,
            headers: {
              "Content-Type": "text/plain; charset=utf-8",
              "Cache-Control": "public, max-age=300",
            },
          }),
        );
      }

      // Dynamic AI setup instructions endpoint: /start.md?company=...&profiles=...&models=...&visibility=...&format=...
      if (
        (url.pathname === "/start.md" || url.pathname === "/api/ai-instructions") &&
        request.method === "GET"
      ) {
        const params = url.searchParams;
        const companySlug = params.get("company") ?? "acme-corp";
        const repository = params.get("repo") ?? undefined;
        const profiles = (params.get("profiles") ?? "crest,soc2-type2,owasp-asvs")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        const models = (params.get("models") ?? "gemini-neon xhard,opus 5.6 max,Astra 6.3 max")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        const visibility: VisibilityMode =
          params.get("visibility") === "invite_only" ? "invite_only" : "public";
        const cadence = sanitizeCadence(params.get("cadence"));
        const skipIfNoChanges = params.get("skip_unchanged") === "1";
        const skipIfNoCredits = params.get("skip_no_credits") === "1";
        const require23Pass = params.get("require_23pass") === "1";
        const rawFormat = params.get("format");
        const format: AiInstructionFormat =
          rawFormat === "agents" || rawFormat === "cursor" ? rawFormat : "prompt";

        const markdown = generateDynamicAiInstructions(
          {
            companySlug,
            repository,
            profiles,
            models,
            visibility,
            cadence,
            skipIfNoChanges,
            skipIfNoCredits,
            require23Pass,
            format,
          },
          profilesCatalog as ProfileDigestInfo[],
        );

        return withSecurityHeaders(
          new Response(markdown, {
            status: 200,
            headers: {
              "Content-Type": "text/markdown; charset=utf-8",
              "Cache-Control": "public, max-age=60",
            },
          }),
        );
      }

      // Edge-generated SVG Trust Badges for public companies
      const badgeMatch = /^\/badges\/([a-z0-9-]+)\/([a-zA-Z0-9.-]+)\.svg$/.exec(url.pathname);
      if (badgeMatch) {
        const slug = badgeMatch[1]!;
        const variant = badgeMatch[2]!;
        const entry = badgesIndex.find((b) => b.slug === slug);
        if (!entry) {
          return new Response("Not Found", { status: 404 });
        }
        if (variant === "summary") {
          return withSecurityHeaders(
            new Response(renderSummaryBadge(entry.name, entry.scores), {
              headers: {
                "Content-Type": "image/svg+xml; charset=utf-8",
                "Cache-Control": "public, max-age=300",
              },
            }),
          );
        }
        const modelMap: Record<string, string> = {
          gemini: "23Sec-V1.0-Gemini",
          "23Sec-V1.0-Gemini": "23Sec-V1.0-Gemini",
          opus: "23Sec-V1.0-Opus",
          "23Sec-V1.0-Opus": "23Sec-V1.0-Opus",
          astra: "23Sec-V1.0-Astra",
          "23Sec-V1.0-Astra": "23Sec-V1.0-Astra",
        };
        const target = entry.scores.find((s) => s.scoreIdentifier === modelMap[variant]);
        if (!target) {
          return new Response("Not Found", { status: 404 });
        }
        return withSecurityHeaders(
          new Response(renderSingleBadge(target), {
            headers: {
              "Content-Type": "image/svg+xml; charset=utf-8",
              "Cache-Control": "public, max-age=300",
            },
          }),
        );
      }

      // Edge-gated Invite-Only verification endpoint (strictly noindex, no-store)
      if (url.pathname === "/api/invite/unlock" && request.method === "POST") {
        const body = (await request.json()) as {
          companySlug?: string;
          inviteToken?: string;
          pass23Verified?: boolean;
        };
        const token = (body.inviteToken ?? "").trim();
        const demoMeta = DEMO_INVITE_TOKENS[token];

        if (demoMeta && (!body.companySlug || body.companySlug === demoMeta.slug)) {
          if (demoMeta.require23Pass && !body.pass23Verified) {
            return Response.json(
              {
                error: "This Invite-Only Trust Page requires 23Pass™ identity verification.",
                require23Pass: true,
                companySlug: demoMeta.slug,
                viewerLabel: demoMeta.label,
              },
              {
                status: 401,
                headers: {
                  "X-Robots-Tag": "noindex, nofollow",
                  "Cache-Control": "private, no-store",
                },
              },
            );
          }

          const record = (inviteOnlyDemo as Record<string, unknown>)[demoMeta.slug];
          return Response.json(
            {
              unlocked: true,
              viewerLabel: demoMeta.label,
              verifiedWith23Pass: Boolean(body.pass23Verified),
              company: record,
            },
            {
              status: 200,
              headers: {
                "X-Robots-Tag": "noindex, nofollow",
                "Cache-Control": "private, no-store",
              },
            },
          );
        }

        // Delegate non-demo tokens to live 23security-platform API
        if (env.PLATFORM_API_ORIGIN && !env.PLATFORM_API_ORIGIN.includes("localhost")) {
          const upstream = await fetch(`${env.PLATFORM_API_ORIGIN}/api/v1/invites/redeem`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          return withSecurityHeaders(upstream, {
            "X-Robots-Tag": "noindex, nofollow",
            "Cache-Control": "private, no-store",
          });
        }

        return Response.json(
          { error: "Invalid or expired Invite-Only access token." },
          {
            status: 403,
            headers: {
              "X-Robots-Tag": "noindex, nofollow",
              "Cache-Control": "private, no-store",
            },
          },
        );
      }

      // Serve static assets from Workers Static Assets binding
      const assetResponse = await env.ASSETS.fetch(request);
      const extraHeaders: Record<string, string> = {};
      if (url.pathname.startsWith("/invite")) {
        extraHeaders["X-Robots-Tag"] = "noindex, nofollow";
      }
      return withSecurityHeaders(assetResponse, extraHeaders);
    } catch (err) {
      console.error(
        JSON.stringify({
          level: "error",
          message: "site_worker_unhandled_error",
          error: err instanceof Error ? err.message : String(err),
        }),
      );
      return Response.json({ error: "Internal server error" }, { status: 500 });
    }
  },
} satisfies ExportedHandler<SiteEnv>;
