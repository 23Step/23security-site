import { useState } from "react";
import { ShieldAlert, ShieldCheck, Upload } from "lucide-react";
import jwksData from "../data/jwks.json";
import publicCompaniesRaw from "../data/public-companies.json";
import { verifyAttestationInBrowser, type BrowserVerificationReport } from "../lib/verifier";
import type { CompanyRecord, JwksDocument, SignedAttestationBundle } from "../types";

const sampleBundle = (publicCompaniesRaw as CompanyRecord[])[0]!.attestations.runs[0]!.bundles[0]!;

export function VerifyPage() {
  const [rawInput, setRawInput] = useState(JSON.stringify(sampleBundle, null, 2));
  const [report, setReport] = useState<BrowserVerificationReport | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  const runVerification = async (jsonStr = rawInput) => {
    setParseError(null);
    try {
      const parsed = JSON.parse(jsonStr) as SignedAttestationBundle;
      const res = await verifyAttestationInBrowser(parsed, jwksData as JwksDocument);
      setReport(res);
    } catch (err) {
      setReport(null);
      setParseError(err instanceof Error ? err.message : "Invalid JSON bundle");
    }
  };

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    setRawInput(text);
    await runVerification(text);
  };

  return (
    <div className="container" style={{ paddingTop: 32 }}>
      <div style={{ marginBottom: 20 }}>
        <div className="hero-eyebrow">
          <ShieldCheck size={14} /> Zero-Trust Browser Verification · Post-Quantum ML-DSA-87 (FIPS 204) + GitHub OIDC
        </div>
        <h1 style={{ margin: "0 0 8px", fontSize: 30, letterSpacing: "-0.025em" }}>
          Standalone Offline Attestation Verifier
        </h1>
        <p style={{ margin: 0, color: "var(--text-secondary)", maxWidth: 760, fontSize: 14.5 }}>
          Paste or upload any downloaded <code className="mono">attestation.json</code> bundle to verify its post-quantum{" "}
          <code className="mono">ML-DSA-87</code> (NIST FIPS 204) signature, SHA-256 payload digest, GitHub-hosted runner OIDC claims, and pinned workflow ref locally in your browser.
        </p>
      </div>

      <div className="two-col" style={{ alignItems: "start" }}>
        <div className="card" style={{ display: "grid", gap: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <span className="field-label" style={{ marginBottom: 0 }}>
              Signed Attestation JSON Bundle
            </span>
            <div style={{ display: "flex", gap: 8 }}>
              <label className="btn btn-sm" style={{ cursor: "pointer" }}>
                <Upload size={13} /> Upload JSON
                <input
                  type="file"
                  accept="application/json,.json"
                  style={{ display: "none" }}
                  onChange={(e) => void handleFileUpload(e.target.files?.[0])}
                />
              </label>
              <button className="btn btn-sm btn-primary" onClick={() => void runVerification()}>
                Verify Cryptographically
              </button>
            </div>
          </div>

          <textarea
            className="textarea mono"
            rows={19}
            style={{ fontSize: 11.5, lineHeight: 1.5 }}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
          />
        </div>

        <div className="card" style={{ display: "grid", gap: 14 }}>
          <h3 style={{ margin: 0, fontSize: 16 }}>Verification Verdict</h3>

          {parseError && (
            <div className="check-item fail">
              <span style={{ color: "#fda4af" }}>Parse error: {parseError}</span>
            </div>
          )}

          {!report && !parseError && (
            <div style={{ color: "var(--text-secondary)", fontSize: 13.5, lineHeight: 1.5 }}>
              Click <strong>Verify Cryptographically</strong> to run live client-side NIST FIPS 204{" "}
              <code className="mono">ML-DSA-87</code> post-quantum signature verification against 23Security's RFC 9964 AKP JWKS. Try editing the <code className="mono">score</code> field in the JSON on the left to test tamper detection!
            </div>
          )}

          {report && (
            <>
              <div
                style={{
                  padding: 14,
                  borderRadius: 10,
                  border: `1px solid ${report.valid ? "rgba(16, 185, 129, 0.4)" : "rgba(244, 63, 94, 0.45)"}`,
                  background: report.valid ? "rgba(16, 185, 129, 0.1)" : "rgba(244, 63, 94, 0.12)",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  fontWeight: 700,
                  color: report.valid ? "#34d399" : "#fda4af",
                }}
              >
                {report.valid ? <ShieldCheck size={20} /> : <ShieldAlert size={20} />}
                {report.valid
                  ? report.isPostQuantum
                    ? "AUTHENTIC POST-QUANTUM 23SECURITY ATTESTATION (ML-DSA-87)"
                    : "AUTHENTIC LEGACY 23SECURITY ATTESTATION (ED25519)"
                  : "VERIFICATION FAILED — INVALID OR TAMPERED BUNDLE"}
              </div>

              {report.legacyWarning && (
                <div
                  style={{
                    padding: "10px 12px",
                    borderRadius: 8,
                    border: "1px solid rgba(245, 158, 11, 0.4)",
                    background: "rgba(245, 158, 11, 0.1)",
                    color: "#fcd34d",
                    fontSize: 12,
                    lineHeight: 1.45,
                  }}
                >
                  {report.legacyWarning}
                </div>
              )}

              <div className="check-list">
                {[
                  [
                    report.isPostQuantum ? "RFC 9964 AKP JWKS Key Found" : "JWKS Signing Key Found",
                    report.checks.keyFound,
                  ],
                  ["Canonical SHA-256 Digest Matches", report.checks.digestMatches],
                  [
                    report.isPostQuantum
                      ? "Post-Quantum ML-DSA-87 Signature Valid"
                      : `Signature Valid (${report.algorithm})`,
                    report.checks.signatureValid,
                  ],
                  ["Official github-hosted Runner", report.checks.githubHostedRunner],
                  ["Pinned Official 23Security Workflow", report.checks.pinnedOfficialWorkflow],
                  ["Approved V1.0 Model Binding", report.checks.approvedModelBinding],
                ].map(([label, ok]) => (
                  <div key={String(label)} className={`check-item ${ok ? "pass" : "fail"}`}>
                    <span>
                      {ok ? "✓" : "✕"} {String(label)}
                    </span>
                    <span className="mono" style={{ fontSize: 11 }}>
                      {ok ? "PASS" : "FAIL"}
                    </span>
                  </div>
                ))}
              </div>

              {report.errors.length > 0 && (
                <div style={{ fontSize: 12, color: "#fda4af", display: "grid", gap: 4 }}>
                  {report.errors.map((e) => (
                    <div key={e}>• {e}</div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
