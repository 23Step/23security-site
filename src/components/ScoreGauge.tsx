import { CheckCircle2, ShieldAlert } from "lucide-react";
import { MODEL_META, type SignedAttestationBundle } from "../types";

interface ScoreGaugeProps {
  bundle: SignedAttestationBundle;
  verified: boolean | null;
  onInspectBundle?: () => void;
}

export function ScoreGauge({ bundle, verified, onInspectBundle }: ScoreGaugeProps) {
  const { payload } = bundle;
  const meta = MODEL_META[payload.scoreIdentifier];
  const pct = Math.max(0, Math.min(1, payload.score / payload.maxScore));
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - pct);

  return (
    <div
      className="card"
      style={{
        borderColor: meta.borderSoft,
        background: `linear-gradient(180deg, ${meta.bgSoft} 0%, rgba(11, 17, 32, 0.94) 44%)`,
        display: "flex",
        flexDirection: "column",
        gap: 14,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
        <div>
          <div className="mono" style={{ fontSize: 13, fontWeight: 700, color: meta.color }}>
            {payload.scoreIdentifier}
          </div>
          <div className="mono" style={{ fontSize: 11.5, color: "var(--text-secondary)", marginTop: 2 }}>
            Model: {payload.modelId}
          </div>
        </div>
        <span className={`pill ${verified === false ? "pill-danger" : "pill-verified"}`}>
          {verified === false ? <ShieldAlert size={12} /> : <CheckCircle2 size={12} />}
          {verified === null
            ? "Verifying..."
            : verified
              ? bundle.alg === "ML-DSA-87"
                ? "ML-DSA-87 Verified"
                : "Legacy Ed25519"
              : "Tamper Alert"}
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <svg width="108" height="108" viewBox="0 0 108 108" style={{ flexShrink: 0 }}>
          <circle
            cx="54"
            cy="54"
            r={radius}
            fill="none"
            stroke="rgba(148, 163, 184, 0.16)"
            strokeWidth="9"
          />
          <circle
            cx="54"
            cy="54"
            r={radius}
            fill="none"
            stroke={meta.color}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            transform="rotate(-90 54 54)"
          />
          <text
            x="54"
            y="51"
            textAnchor="middle"
            fill="#f8fafc"
            fontSize="24"
            fontWeight="800"
            fontFamily="var(--font-mono)"
          >
            {payload.score}
          </text>
          <text
            x="54"
            y="69"
            textAnchor="middle"
            fill="#94a3b8"
            fontSize="11"
            fontFamily="var(--font-mono)"
          >
            / 950 · {payload.grade}
          </text>
        </svg>

        <div style={{ flex: 1, display: "grid", gap: 8 }}>
          <div style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>
            High-Level Severity Tallies <span style={{ color: "var(--text-muted)" }}>(0 vuln details exposed)</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 6 }}>
            {(
              [
                ["CRIT", payload.severityCounts.critical, "#f43f5e"],
                ["HIGH", payload.severityCounts.high, "#fb923c"],
                ["MED", payload.severityCounts.medium, "#facc15"],
                ["LOW", payload.severityCounts.low, "#38bdf8"],
                ["INFO", payload.severityCounts.info, "#94a3b8"],
              ] as const
            ).map(([label, count, color]) => (
              <div
                key={label}
                style={{
                  textAlign: "center",
                  padding: "6px 4px",
                  borderRadius: 7,
                  background: "rgba(5, 8, 16, 0.7)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <div className="mono" style={{ fontSize: 14, fontWeight: 700, color: count > 0 ? color : "#64748b" }}>
                  {count}
                </div>
                <div className="mono" style={{ fontSize: 9.5, color: "var(--text-muted)" }}>
                  {label}
                </div>
              </div>
            ))}
          </div>
          <div className="mono" style={{ fontSize: 11, color: "var(--text-muted)", display: "flex", justifyContent: "space-between" }}>
            <span>Coverage: {payload.domainCoverageScore}%</span>
            <span>{payload.tokenUsage.totalTokens.toLocaleString()} tokens</span>
          </div>
        </div>
      </div>

      {onInspectBundle && (
        <button className="btn btn-sm" onClick={onInspectBundle} style={{ width: "100%" }}>
          Inspect Cryptographic Attestation Bundle
        </button>
      )}
    </div>
  );
}
