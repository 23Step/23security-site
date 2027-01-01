import { useEffect, useState } from "react";
import { Check, Copy, Download, ShieldAlert, ShieldCheck, Terminal, Wrench } from "lucide-react";
import jwksData from "../data/jwks.json";
import { verifyAttestationInBrowser, type BrowserVerificationReport } from "../lib/verifier";
import { MODEL_META, type JwksDocument, type SignedAttestationBundle } from "../types";

interface VerificationWidgetProps {
  bundles: SignedAttestationBundle[];
  selectedIndex: number;
  onSelectIndex: (idx: number) => void;
}

export function VerificationWidget({
  bundles,
  selectedIndex,
  onSelectIndex,
}: VerificationWidgetProps) {
  const [simulateTamper, setSimulateTamper] = useState(false);
  const [report, setReport] = useState<BrowserVerificationReport | null>(null);
  const [copiedCli, setCopiedCli] = useState(false);

  const activeBundle = bundles[selectedIndex] ?? bundles[0];

  useEffect(() => {
    setSimulateTamper(false);
  }, [selectedIndex, activeBundle?.payload.runId]);

  useEffect(() => {
    if (!activeBundle) return;
    let cancelled = false;
    const bundleToCheck: SignedAttestationBundle = simulateTamper
      ? {
          ...activeBundle,
          payload: {
            ...activeBundle.payload,
            score: Math.min(950, activeBundle.payload.score + 1),
          },
        }
      : activeBundle;

    verifyAttestationInBrowser(bundleToCheck, jwksData as JwksDocument).then((res) => {
      if (!cancelled) setReport(res);
    });
    return () => {
      cancelled = true;
    };
  }, [activeBundle, simulateTamper]);

  if (!activeBundle) return null;

  const cliCommand = `npx 23sec-verify ./${activeBundle.payload.companySlug}-${activeBundle.payload.scoreIdentifier}.json --jwks https://23security.io/.well-known/23sec-jwks.json`;

  const handleDownload = () => {
    const blob = new Blob([JSON.stringify(activeBundle, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeBundle.payload.companySlug}-${activeBundle.payload.scoreIdentifier}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyCli = async () => {
    await navigator.clipboard?.writeText(cliCommand);
    setCopiedCli(true);
    setTimeout(() => setCopiedCli(false), 1800);
  };

  return (
    <div className="card" id="cryptographic-verification">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: 16, display: "flex", alignItems: "center", gap: 8 }}>
            {report?.valid ? (
              <ShieldCheck size={18} color="#10b981" />
            ) : (
              <ShieldAlert size={18} color="#f43f5e" />
            )}
            Client-Side Post-Quantum Attestation Verifier (NIST FIPS 204 ML-DSA-87)
          </h3>
          <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 4 }}>
            Executes live <code className="mono">ML-DSA-87</code> (FIPS 204 Category 5) verification in your browser against 23Security's published RFC 9964 AKP JWKS.
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            className={`btn btn-sm ${simulateTamper ? "btn-danger" : ""}`}
            onClick={() => setSimulateTamper((v) => !v)}
          >
            <Wrench size={13} />
            {simulateTamper ? "Restore Original Signed Bundle" : "Simulate +1 Score Tamper"}
          </button>
          <button className="btn btn-sm" onClick={handleDownload}>
            <Download size={13} /> Download Attestation JSON
          </button>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        {bundles.map((b, idx) => {
          const meta = MODEL_META[b.payload.scoreIdentifier];
          const active = idx === selectedIndex;
          return (
            <button
              key={b.payload.scoreIdentifier}
              className="btn btn-sm"
              onClick={() => onSelectIndex(idx)}
              style={{
                borderColor: active ? meta.borderSoft : "var(--border-subtle)",
                background: active ? meta.bgSoft : "var(--bg-surface-2)",
                color: active ? meta.color : "var(--text-secondary)",
              }}
            >
              {b.payload.scoreIdentifier} ({b.payload.score})
            </button>
          );
        })}
      </div>

      {report && (
        <>
          <div
            style={{
              padding: "12px 14px",
              borderRadius: 10,
              marginBottom: 14,
              border: `1px solid ${report.valid ? "rgba(16, 185, 129, 0.35)" : "rgba(244, 63, 94, 0.5)"}`,
              background: report.valid ? "rgba(16, 185, 129, 0.08)" : "rgba(244, 63, 94, 0.12)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <div style={{ fontWeight: 700, fontSize: 13.5, color: report.valid ? "#34d399" : "#fda4af" }}>
              {report.valid
                ? `CRYPTOGRAPHICALLY VERIFIED — ${activeBundle.payload.scoreIdentifier} = ${activeBundle.payload.score}/950 (${activeBundle.payload.grade})`
                : `VERIFICATION FAILED — Tampering detected (+1 score point injected in memory)`}
            </div>
            <span className="mono" style={{ fontSize: 11, color: "var(--text-secondary)" }}>
              kid: {activeBundle.kid} · alg: {activeBundle.alg}
            </span>
          </div>

          <div className="check-list" style={{ marginBottom: 16 }}>
            {[
              [
                report.isPostQuantum ? "Published RFC 9964 AKP JWKS Key Found" : "Published JWKS Key Found",
                report.checks.keyFound,
                activeBundle.kid,
              ],
              ["Canonical Payload SHA-256 Digest Matches", report.checks.digestMatches, report.computedSha256.slice(0, 28) + "..."],
              [
                report.isPostQuantum
                  ? "Post-Quantum ML-DSA-87 Signature Valid"
                  : `Legacy ${report.algorithm} Signature Valid`,
                report.checks.signatureValid,
                activeBundle.signature.slice(0, 24) + "...",
              ],
              ["GitHub OIDC Runner Environment === github-hosted", report.checks.githubHostedRunner, activeBundle.payload.oidc.runnerEnvironment],
              ["Pinned Unmodified 23Security Workflow Ref/SHA", report.checks.pinnedOfficialWorkflow, activeBundle.payload.oidc.jobWorkflowRef.split("@")[1] ?? ""],
              ["Approved V1.0 Model <-> Score Identifier Binding", report.checks.approvedModelBinding, `${activeBundle.payload.modelId} -> ${activeBundle.payload.scoreIdentifier}`],
            ].map(([label, ok, detail]) => (
              <div key={String(label)} className={`check-item ${ok ? "pass" : "fail"}`}>
                <span style={{ fontWeight: 600, color: ok ? "#e2e8f0" : "#fecdd3" }}>
                  {ok ? "✓" : "✕"} {String(label)}
                </span>
                <span className="mono" style={{ fontSize: 11, color: "var(--text-secondary)" }}>
                  {String(detail)}
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      <div style={{ display: "grid", gap: 8 }}>
        <div className="field-label">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <Terminal size={13} /> Offline CLI Verification Command
          </span>
          <button className="btn btn-sm" onClick={handleCopyCli}>
            {copiedCli ? <Check size={12} /> : <Copy size={12} />}
            {copiedCli ? "Copied" : "Copy CLI"}
          </button>
        </div>
        <pre className="code-block">{cliCommand}</pre>
      </div>
    </div>
  );
}
