import { useState } from "react";
import { Check, Copy, Award } from "lucide-react";
import { buildSingleBadgeDataUri, buildSummaryBadgeDataUri } from "../lib/verifier";
import type { SignedAttestationBundle } from "../types";

interface BadgeStudioProps {
  companySlug: string;
  companyName: string;
  bundles: SignedAttestationBundle[];
}

export function BadgeStudio({ companySlug, companyName, bundles }: BadgeStudioProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const entries = bundles.map((b) => ({
    scoreIdentifier: b.payload.scoreIdentifier,
    score: b.payload.score,
    grade: b.payload.grade,
    variant: b.payload.scoreIdentifier.replace("23Sec-V1.0-", "").toLowerCase(),
  }));

  const copySnippet = async (id: string, text: string) => {
    await navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const summaryUrl = `https://23security.com.au/badges/${companySlug}/summary.svg`;
  const summaryMd = `[![23Security Attested](${summaryUrl})](https://23security.com.au/company/${companySlug})`;

  return (
    <div className="card">
      <h3 style={{ margin: "0 0 6px", fontSize: 16, display: "flex", alignItems: "center", gap: 8 }}>
        <Award size={17} color="#38bdf8" /> Embeddable Cryptographic Trust Badges
      </h3>
      <p style={{ margin: "0 0 16px", fontSize: 12.5, color: "var(--text-secondary)" }}>
        Drop dynamic SVG badges into your GitHub README, Trust Center, or security portal. Each model score badge links directly back to its verifiable Ed25519 attestation.
      </p>

      <div style={{ display: "grid", gap: 14 }}>
        <div
          style={{
            padding: 14,
            borderRadius: 10,
            background: "rgba(5, 8, 16, 0.7)",
            border: "1px solid var(--border-subtle)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginBottom: 8 }}>
              Side-by-Side Independent Multi-Model Summary Badge
            </div>
            <img
              src={buildSummaryBadgeDataUri(companyName, entries)}
              alt={`23Security summary badge for ${companyName}`}
              style={{ maxWidth: "100%", height: "auto", display: "block" }}
            />
          </div>
          <button className="btn btn-sm" onClick={() => copySnippet("summary", summaryMd)}>
            {copiedId === "summary" ? <Check size={12} /> : <Copy size={12} />}
            {copiedId === "summary" ? "Copied Markdown" : "Copy Markdown"}
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 10 }}>
          {entries.map((entry) => {
            const url = `https://23security.com.au/badges/${companySlug}/${entry.variant}.svg`;
            const md = `[![${entry.scoreIdentifier}](${url})](https://23security.com.au/company/${companySlug})`;
            return (
              <div
                key={entry.scoreIdentifier}
                style={{
                  padding: 12,
                  borderRadius: 10,
                  background: "rgba(5, 8, 16, 0.7)",
                  border: "1px solid var(--border-subtle)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <img
                  src={buildSingleBadgeDataUri(entry.scoreIdentifier, entry.score, entry.grade)}
                  alt={`${entry.scoreIdentifier} badge`}
                  style={{ width: 244, maxWidth: "100%", height: "auto" }}
                />
                <button className="btn btn-sm" onClick={() => copySnippet(entry.scoreIdentifier, md)}>
                  {copiedId === entry.scoreIdentifier ? <Check size={12} /> : <Copy size={12} />}
                  {copiedId === entry.scoreIdentifier ? "Copied!" : `Copy ${entry.scoreIdentifier} MD`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
