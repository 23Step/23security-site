import { useState } from "react";
import { MODEL_META, ORDERED_SCORE_IDS, type CompanyRunRecord, type ScoreIdentifier } from "../types";

interface TrendChartProps {
  runs: CompanyRunRecord[];
}

export function TrendChart({ runs }: TrendChartProps) {
  const [visibleModels, setVisibleModels] = useState<Record<ScoreIdentifier, boolean>>({
    "23Sec-V1.0-Gemini": true,
    "23Sec-V1.0-Opus": true,
    "23Sec-V1.0-Astra": true,
  });

  const sortedRuns = [...runs].sort((a, b) => a.attestedAt.localeCompare(b.attestedAt));
  const width = 680;
  const height = 224;
  const padL = 68;
  const padR = 68;
  const padT = 18;
  const padB = 34;

  const minScore = 700;
  const maxScore = 950;

  const xFor = (idx: number) => {
    if (sortedRuns.length <= 1) return padL + (width - padL - padR) / 2;
    return padL + (idx / (sortedRuns.length - 1)) * (width - padL - padR);
  };
  const yFor = (score: number) => {
    const clamped = Math.max(minScore, Math.min(maxScore, score));
    const ratio = (clamped - minScore) / (maxScore - minScore);
    return height - padB - ratio * (height - padT - padB);
  };

  return (
    <div className="card">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
          marginBottom: 14,
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: 15 }}>Independent Historical Trend Across Merged Runs</h3>
          <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 2 }}>
            Each model maintains an independent immutable trajectory — never averaged or blended.
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {ORDERED_SCORE_IDS.map((sid) => {
            const meta = MODEL_META[sid];
            const active = visibleModels[sid];
            return (
              <button
                key={sid}
                className="btn btn-sm"
                onClick={() => setVisibleModels((prev) => ({ ...prev, [sid]: !prev[sid] }))}
                style={{
                  opacity: active ? 1 : 0.45,
                  borderColor: active ? meta.borderSoft : "var(--border-subtle)",
                  color: active ? meta.color : "var(--text-muted)",
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: meta.color,
                    display: "inline-block",
                  }}
                />
                {sid}
              </button>
            );
          })}
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height: "auto", display: "block" }}>
        {[700, 750, 800, 850, 900, 950].map((tick) => {
          const y = yFor(tick);
          return (
            <g key={tick}>
              <line
                x1={padL}
                x2={width - padR}
                y1={y}
                y2={y}
                stroke="rgba(148, 163, 184, 0.12)"
                strokeDasharray="3 4"
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fill="#64748b"
                fontSize="10"
                fontFamily="var(--font-mono)"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {sortedRuns.map((run, idx) => (
          <text
            key={run.runId}
            x={xFor(idx)}
            y={height - 10}
            textAnchor="middle"
            fill="#94a3b8"
            fontSize="10.5"
            fontFamily="var(--font-mono)"
          >
            {run.attestedAt.slice(0, 10)} ({run.commitSha.slice(0, 6)})
          </text>
        ))}

        {ORDERED_SCORE_IDS.filter((sid) => visibleModels[sid]).map((sid) => {
          const meta = MODEL_META[sid];
          const points = sortedRuns
            .map((run, idx) => {
              const bundle = run.bundles.find((b) => b.payload.scoreIdentifier === sid);
              if (!bundle) return null;
              return { x: xFor(idx), y: yFor(bundle.payload.score), score: bundle.payload.score, runId: run.runId };
            })
            .filter((p): p is NonNullable<typeof p> => p !== null);

          if (points.length === 0) return null;
          const polyline = points.map((p) => `${p.x},${p.y}`).join(" ");

          return (
            <g key={sid}>
              {points.length > 1 && (
                <polyline
                  fill="none"
                  stroke={meta.color}
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  points={polyline}
                />
              )}
              {points.map((pt) => (
                <g key={`${sid}-${pt.runId}`}>
                  <circle cx={pt.x} cy={pt.y} r="5" fill="#050810" stroke={meta.color} strokeWidth="2.5" />
                  <title>{`${sid}: ${pt.score}/950 (${pt.runId})`}</title>
                </g>
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
