import { useState } from "react";
import { KeyRound, Lock, ShieldCheck } from "lucide-react";
import inviteOnlyDemoRaw from "../../worker/data/invite-only-demo.json";
import { CompanyTrustPage } from "./CompanyTrustPage";
import type { CompanyRecord } from "../types";

interface InvitePortalPageProps {
  onBack: () => void;
  onOpenProfiles: (profileId?: string) => void;
  onNavigate?: (path: string) => void;
}

export function InvitePortalPage({ onBack, onOpenProfiles, onNavigate }: InvitePortalPageProps) {
  const [companySlug, setCompanySlug] = useState("meridian-defense");
  const [inviteToken, setInviteToken] = useState("");
  const [needs23Pass, setNeeds23Pass] = useState(false);
  const [pass23Verified, setPass23Verified] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [unlocked, setUnlocked] = useState<{
    company: CompanyRecord;
    viewerLabel: string;
    verifiedWith23Pass: boolean;
  } | null>(null);

  const attemptUnlock = async (withPass23 = pass23Verified, tokenOverride?: string) => {
    setLoading(true);
    setError(null);
    const activeToken = (tokenOverride ?? inviteToken).trim();

    try {
      const res = await fetch("/api/invite/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companySlug: companySlug.trim(),
          inviteToken: activeToken,
          pass23Verified: withPass23,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          company: CompanyRecord;
          viewerLabel: string;
          verifiedWith23Pass: boolean;
        };
        setUnlocked(data);
        setLoading(false);
        return;
      }

      if (res.status === 401) {
        const data = (await res.json()) as { error?: string; require23Pass?: boolean };
        if (data.require23Pass) {
          setNeeds23Pass(true);
          setError(data.error ?? "23Pass™ identity verification required.");
          setLoading(false);
          return;
        }
      }

      if (res.status === 404) {
        // Local Vite dev server fallback (outside wrangler dev) for the demo Invite-Only record
        if (activeToken === "23sec_inv_demo_meridian_auditor_2026") {
          if (!withPass23) {
            setNeeds23Pass(true);
            setError("This Invite-Only Trust Page requires 23Pass™ identity verification.");
            setLoading(false);
            return;
          }
          const rec = (inviteOnlyDemoRaw as Record<string, CompanyRecord>)["meridian-defense"];
          if (rec) {
            setUnlocked({
              company: rec,
              viewerLabel: "Sovereign Defense Procurement Auditor",
              verifiedWith23Pass: true,
            });
            setLoading(false);
            return;
          }
        }
        if (activeToken === "23sec_inv_demo_meridian_buyer_2026") {
          const rec = (inviteOnlyDemoRaw as Record<string, CompanyRecord>)["meridian-defense"];
          if (rec) {
            setUnlocked({
              company: rec,
              viewerLabel: "Enterprise Buyer Read-Only Link",
              verifiedWith23Pass: false,
            });
            setLoading(false);
            return;
          }
        }
      }

      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      setError(errData.error ?? "Invalid or expired Invite-Only access token.");
    } catch {
      setError("Unable to contact edge invite gate.");
    } finally {
      setLoading(false);
    }
  };

  if (unlocked) {
    return (
      <CompanyTrustPage
        company={unlocked.company}
        isInviteOnlySession
        viewerLabel={unlocked.viewerLabel}
        verifiedWith23Pass={unlocked.verifiedWith23Pass}
        onBack={() => setUnlocked(null)}
        onOpenProfiles={onOpenProfiles}
        onNavigate={onNavigate}
      />
    );
  }

  return (
    <div className="container" style={{ paddingTop: 40, maxWidth: 740 }}>
      <div className="card" style={{ display: "grid", gap: 18 }}>
        <div>
          <span className="pill pill-invite" style={{ marginBottom: 10 }}>
            <Lock size={12} /> Edge-Gated Invite-Only Mode · X-Robots-Tag: noindex
          </span>
          <h1 style={{ margin: "6px 0 8px", fontSize: 26 }}>Unlock an Invite-Only Trust Page</h1>
          <p style={{ margin: 0, fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.55 }}>
            Organizations in Invite-Only mode are removed from the public Leaderboard and search engines while preserving full cryptographic immutability of every{" "}
            <strong style={{ color: "var(--text-primary)" }}>23Sec</strong> score.
          </p>
        </div>

        <div style={{ display: "grid", gap: 12 }}>
          <div>
            <div className="field-label">Organization Slug</div>
            <input
              className="input mono"
              value={companySlug}
              onChange={(e) => setCompanySlug(e.target.value)}
              placeholder="e.g. meridian-defense"
            />
          </div>

          <div>
            <div className="field-label">Invite Viewer Token</div>
            <input
              className="input mono"
              value={inviteToken}
              onChange={(e) => {
                setInviteToken(e.target.value);
                setNeeds23Pass(false);
                setPass23Verified(false);
              }}
              placeholder="23sec_inv_..."
            />
          </div>
        </div>

        {needs23Pass && (
          <div
            style={{
              padding: 14,
              borderRadius: 10,
              border: "1px solid rgba(56, 189, 248, 0.35)",
              background: "rgba(56, 189, 248, 0.08)",
              display: "grid",
              gap: 10,
            }}
          >
            <div style={{ fontWeight: 700, fontSize: 13.5, display: "flex", alignItems: "center", gap: 8 }}>
              <ShieldCheck size={16} color="#38bdf8" /> Optional 23Pass™ Viewer Identity Verification Required
            </div>
            <div style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
              This organization configured its Invite-Only token to require verified 23Pass™ identity assurance before releasing sanitized 23Sec attestations.
            </div>
            <button
              className="btn btn-primary"
              onClick={() => {
                setPass23Verified(true);
                void attemptUnlock(true);
              }}
            >
              Verify Identity with 23Pass™ & Unlock Trust Page
            </button>
          </div>
        )}

        {error && !needs23Pass && (
          <div className="check-item fail">
            <span style={{ color: "#fda4af" }}>{error}</span>
          </div>
        )}

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            className="btn btn-primary"
            disabled={loading || !inviteToken.trim()}
            onClick={() => void attemptUnlock()}
          >
            <KeyRound size={14} /> {loading ? "Verifying..." : "Unlock Trust Page"}
          </button>
          <button
            className="btn"
            onClick={() => {
              const demoTok = "23sec_inv_demo_meridian_auditor_2026";
              setCompanySlug("meridian-defense");
              setInviteToken(demoTok);
              setNeeds23Pass(false);
              setPass23Verified(false);
              void attemptUnlock(false, demoTok);
            }}
          >
            Try Demo Invite (meridian-defense + 23Pass™)
          </button>
          <button className="btn" onClick={onBack}>
            Back
          </button>
        </div>
      </div>
    </div>
  );
}
