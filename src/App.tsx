import { useEffect, useState } from "react";
import { BookOpen, FileCode2, Layers, Lock, Rocket, ShieldCheck, Trophy } from "lucide-react";
import publicCompaniesRaw from "./data/public-companies.json";
import { LeaderboardPage } from "./pages/LeaderboardPage";
import { CompanyTrustPage } from "./pages/CompanyTrustPage";
import { ProfilesPage } from "./pages/ProfilesPage";
import { StackCoveragePage } from "./pages/StackCoveragePage";
import { BuyerGuidePage } from "./pages/BuyerGuidePage";
import { VerifyPage } from "./pages/VerifyPage";
import { InvitePortalPage } from "./pages/InvitePortalPage";
import { StartAuditPage } from "./pages/StartAuditPage";
import type { CompanyRecord } from "./types";

const publicCompanies = publicCompaniesRaw as CompanyRecord[];
const companyBySlug = new Map(publicCompanies.map((c) => [c.profile.slug, c]));

export function App() {
  const [locationState, setLocationState] = useState(() => ({
    pathname: window.location.pathname || "/",
    search: window.location.search || "",
  }));
  const [focusedProfileId, setFocusedProfileId] = useState<string | undefined>(undefined);

  useEffect(() => {
    const onPop = () =>
      setLocationState({
        pathname: window.location.pathname || "/",
        search: window.location.search || "",
      });
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigate = (nextPath: string, profileId?: string) => {
    setFocusedProfileId(profileId);
    const parsed = new URL(nextPath, window.location.origin);
    const nextPathname = parsed.pathname || "/";
    const nextSearch = parsed.search || "";
    const fullNext = `${nextPathname}${nextSearch}`;
    const fullCurrent = `${locationState.pathname}${locationState.search}`;
    if (fullNext !== fullCurrent) {
      window.history.pushState({}, "", fullNext);
      setLocationState({ pathname: nextPathname, search: nextSearch });
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const { pathname, search } = locationState;
  const companyMatch = /^\/company\/([a-z0-9-]+)\/?$/.exec(pathname);
  const activeCompany = companyMatch ? companyBySlug.get(companyMatch[1]!) : undefined;

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header className="topbar">
        <div className="container topbar-inner">
          <div className="brand" onClick={() => navigate("/")}>
            <div className="brand-mark">23S</div>
            <div>
              <div className="brand-title">
                23Security <span className="pill pill-verified" style={{ fontSize: 10 }}>V1.0</span>
              </div>
              <div className="brand-sub">23Security.io</div>
            </div>
          </div>

          <nav className="nav-links" aria-label="Primary">
            <button
              className={`nav-btn ${pathname === "/" || Boolean(companyMatch) ? "active" : ""}`}
              onClick={() => navigate("/")}
            >
              <Trophy size={14} /> Leaderboard
            </button>
            <button
              className={`nav-btn ${pathname === "/profiles" ? "active" : ""}`}
              onClick={() => navigate("/profiles")}
            >
              <FileCode2 size={14} /> Profiles
            </button>
            <button
              className={`nav-btn ${pathname === "/stack-coverage" ? "active" : ""}`}
              onClick={() => navigate("/stack-coverage")}
            >
              <Layers size={14} /> Stack Heatmap
            </button>
            <button
              className={`nav-btn ${pathname === "/buyer-guide" ? "active" : ""}`}
              onClick={() => navigate("/buyer-guide")}
            >
              <BookOpen size={14} /> Buyer Guide
            </button>
            <button
              className={`nav-btn ${pathname === "/verify" ? "active" : ""}`}
              onClick={() => navigate("/verify")}
            >
              <ShieldCheck size={14} /> Verify
            </button>
            <button
              className={`nav-btn ${pathname === "/invite" ? "active" : ""}`}
              onClick={() => navigate("/invite")}
            >
              <Lock size={14} /> Invite-Only
            </button>
            <button
              className="btn btn-primary btn-sm"
              style={{ marginLeft: 6 }}
              onClick={() => navigate("/start")}
            >
              <Rocket size={13} /> Run Audit ($100)
            </button>
          </nav>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        {companyMatch && activeCompany ? (
          <CompanyTrustPage
            company={activeCompany}
            onBack={() => navigate("/")}
            onOpenProfiles={(pid) => navigate("/profiles", pid)}
            onNavigate={(path) => navigate(path)}
          />
        ) : pathname === "/profiles" ? (
          <ProfilesPage
            initialProfileId={focusedProfileId}
            onNavigate={(path) => navigate(path)}
          />
        ) : pathname === "/stack-coverage" ? (
          <StackCoveragePage
            key={`stack-${search}`}
            onNavigate={(path) => navigate(path)}
            onOpenProfiles={(pid) => navigate("/profiles", pid)}
          />
        ) : pathname === "/buyer-guide" ? (
          <BuyerGuidePage
            key={`buyer-${search}`}
            onNavigate={(path) => navigate(path)}
            onOpenCompany={(slug) => navigate(`/company/${slug}`)}
            onOpenProfiles={(pid) => navigate("/profiles", pid)}
          />
        ) : pathname === "/verify" ? (
          <VerifyPage />
        ) : pathname === "/invite" ? (
          <InvitePortalPage
            onBack={() => navigate("/")}
            onOpenProfiles={(pid) => navigate("/profiles", pid)}
            onNavigate={(path) => navigate(path)}
          />
        ) : pathname === "/start" ? (
          <StartAuditPage
            key={`start-${search}`}
            onNavigate={(path) => navigate(path)}
          />
        ) : (
          <LeaderboardPage
            onOpenCompany={(slug) => navigate(`/company/${slug}`)}
            onNavigate={(path) => navigate(path)}
          />
        )}
      </main>

      <footer className="footer">
        <div
          className="container"
          style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 14 }}
        >
          <div>
            <strong style={{ color: "#e2e8f0" }}>23Security (23Security.io)</strong> — Zero-Code-Access, Cryptographically Verifiable Multi-Model Security Attestation Platform.
          </div>
          <div className="mono" style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            <a
              href="/stack-coverage"
              onClick={(e) => {
                e.preventDefault();
                navigate("/stack-coverage");
              }}
            >
              Stack Heatmap
            </a>
            <a
              href="/buyer-guide"
              onClick={(e) => {
                e.preventDefault();
                navigate("/buyer-guide");
              }}
            >
              Buyer Guide
            </a>
            <a href="/start.md" target="_blank" rel="noreferrer">
              AI Instructions (/start.md)
            </a>
            <a href="/llms.txt" target="_blank" rel="noreferrer">
              llms.txt
            </a>
            <a href="/.well-known/23sec-jwks.json" target="_blank" rel="noreferrer">
              JWKS Public Key
            </a>
            <a href="https://github.com/23Step/23security-actions" target="_blank" rel="noreferrer">
              23security-actions (OSS)
            </a>
            <a href="https://github.com/23Step/23security-site" target="_blank" rel="noreferrer">
              23security-site (Gated PRs)
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
