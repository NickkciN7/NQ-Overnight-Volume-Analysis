import { useState } from "react";
import {
  SEASON_TREND_POINTS,
  SESSION_ZONES,
  type YearFilterId,
} from "../data/volumeData";
import type { RegimeView } from "./OvernightChart";

type TrendMode = "dayPct" | "ratio" | "perHr";

interface SeasonTrendChartProps {
  selectedYear: YearFilterId;
  selectedRegime: RegimeView;
  onSelectSeason: (year: YearFilterId, regime: "est" | "edt") => void;
}

export function SeasonTrendChart({
  selectedYear,
  selectedRegime,
  onSelectSeason,
}: SeasonTrendChartProps) {
  const [mode, setMode] = useState<TrendMode>("dayPct");
  const [hoveredIdx, setHoveredIdx] = useState<number>(SEASON_TREND_POINTS.length - 2); // default EDT 2026

  const width = 900;
  const height = 225;
  const padL = 50;
  const padR = 26;
  const padT = 18;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const n = SEASON_TREND_POINTS.length;
  const step = plotW / (n - 1);
  const xPos = (i: number) => padL + i * step;

  let yMax: number;
  let yStep: number;
  let fmtY: (v: number) => string;

  if (mode === "dayPct") {
    yMax = 8;
    yStep = 2;
    fmtY = (v) => `${v}%`;
  } else if (mode === "ratio") {
    yMax = 1.8;
    yStep = 0.4;
    fmtY = (v) => `${v.toFixed(1)}x`;
  } else {
    yMax = 120000;
    yStep = 30000;
    fmtY = (v) => (v === 0 ? "0" : `${v / 1000}k`);
  }

  const yPos = (v: number) => padT + plotH - (v / yMax) * plotH;

  const yTicks: number[] = [];
  for (let v = 0; v <= yMax + 1e-6; v += yStep) yTicks.push(v);

  const makePath = (getter: (p: (typeof SEASON_TREND_POINTS)[number]) => number) =>
    SEASON_TREND_POINTS.map(
      (p, i) => `${i === 0 ? "M" : "L"}${xPos(i).toFixed(1)},${yPos(getter(p)).toFixed(1)}`,
    ).join(" ");

  const activePoint = SEASON_TREND_POINTS[hoveredIdx];
  const crossoverX = xPos(13) - step * 0.4;

  return (
    <section className="card">
      <div className="chart-header">
        <div>
          <h2>Asia vs. London Regime Shift (2019 → Nov 2026)</h2>
          <p className="muted">
            London stayed flat at ~3.5–3.8% of the 23h day while Asia tripled from 2.0% (2023) to
            6.1–7.3% (2026). Click any point to jump the graph &amp; table to that season.
          </p>
        </div>

        <div className="seg-group" role="group" aria-label="Trend view">
          {(
            [
              ["dayPct", "% of 23h Day"],
              ["ratio", "Asia ÷ London"],
              ["perHr", "Vol / Hour"],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              className={`seg-btn ${mode === val ? "seg-active" : ""}`}
              onClick={() => setMode(val)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="trend-legend-row">
        <div className="trend-legend">
          <span className="zone-inline">
            <span className="pill-dot" style={{ backgroundColor: SESSION_ZONES.asia.color }} />
            <span>Asia Main (7–9:30 PM)</span>
          </span>
          {mode !== "ratio" && (
            <span className="zone-inline">
              <span className="pill-dot" style={{ backgroundColor: SESSION_ZONES.london.color }} />
              <span>London Open (3–5 AM)</span>
            </span>
          )}
        </div>

        <div className="chart-readout">
          <span className="readout-time">
            {activePoint.label} (N={activePoint.n})
          </span>
          <span className="readout-vals">
            Asia ÷ London:{" "}
            <strong style={{ color: SESSION_ZONES.asia.color }}>
              {activePoint.asiaToLdnRatio.toFixed(2)}x
            </strong>{" "}
            · Asia: <strong>{activePoint.asiaHr.toLocaleString("en-US")}/hr</strong> (
            {activePoint.asiaDayPct.toFixed(1)}% day) · London:{" "}
            <strong>{activePoint.ldnHr.toLocaleString("en-US")}/hr</strong> (
            {activePoint.ldnDayPct.toFixed(1)}% day)
          </span>
        </div>
      </div>

      <div className="chart-scroll">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="chart-svg"
          role="img"
          aria-label="Season by season Asia versus London volume trend from 2019 to November 2026"
        >
          {/* 2026 crossover band */}
          <rect
            x={crossoverX}
            y={padT}
            width={width - padR - crossoverX + 10}
            height={plotH}
            fill={SESSION_ZONES.asia.color}
            fillOpacity={0.07}
            rx={4}
          />
          <text
            x={xPos(14.5)}
            y={padT + 14}
            textAnchor="middle"
            fontSize="12"
            fontWeight={600}
            fill={SESSION_ZONES.asia.color}
          >
            2026 Crossover
          </text>

          {/* Horizontal gridlines */}
          {yTicks.map((t) => {
            const y = yPos(t);
            return (
              <g key={t}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="var(--border)"
                  strokeWidth="1"
                />
                <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="12" fill="var(--muted)">
                  {fmtY(t)}
                </text>
              </g>
            );
          })}

          {/* 1.0x parity line in ratio mode */}
          {mode === "ratio" && (
            <>
              <line
                x1={padL}
                y1={yPos(1.0)}
                x2={width - padR}
                y2={yPos(1.0)}
                stroke="var(--muted)"
                strokeWidth="1.25"
                strokeDasharray="4 3"
              />
              <text x={padL + 8} y={yPos(1.0) - 6} fontSize="12" fill="var(--muted)">
                1.0x parity (Asia = London)
              </text>
            </>
          )}

          {/* Hover vertical guide */}
          <line
            x1={xPos(hoveredIdx)}
            y1={padT}
            x2={xPos(hoveredIdx)}
            y2={padT + plotH}
            stroke="var(--text)"
            strokeOpacity={0.18}
            strokeWidth="1"
          />

          {/* Trend lines */}
          {mode === "ratio" ? (
            <path
              d={makePath((p) => p.asiaToLdnRatio)}
              fill="none"
              stroke={SESSION_ZONES.asia.color}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
          ) : (
            <>
              <path
                d={makePath((p) => (mode === "dayPct" ? p.ldnDayPct : p.ldnHr))}
                fill="none"
                stroke={SESSION_ZONES.london.color}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d={makePath((p) => (mode === "dayPct" ? p.asiaDayPct : p.asiaHr))}
                fill="none"
                stroke={SESSION_ZONES.asia.color}
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
            </>
          )}

          {/* Data dots, x ticks, click targets */}
          {SEASON_TREND_POINTS.map((p, i) => {
            const isSelected =
              selectedYear === p.yearId &&
              (selectedRegime === "both" || selectedRegime === p.regime);
            const isHovered = hoveredIdx === i;
            const radius = isHovered ? 5.5 : isSelected ? 5 : 3.5;

            return (
              <g key={p.key}>
                {mode === "ratio" ? (
                  <circle
                    cx={xPos(i)}
                    cy={yPos(p.asiaToLdnRatio)}
                    r={radius}
                    fill={SESSION_ZONES.asia.color}
                    stroke={isSelected ? "var(--text)" : "none"}
                    strokeWidth={isSelected ? 1.5 : 0}
                  />
                ) : (
                  <>
                    <circle
                      cx={xPos(i)}
                      cy={yPos(mode === "dayPct" ? p.ldnDayPct : p.ldnHr)}
                      r={radius}
                      fill={SESSION_ZONES.london.color}
                    />
                    <circle
                      cx={xPos(i)}
                      cy={yPos(mode === "dayPct" ? p.asiaDayPct : p.asiaHr)}
                      r={radius}
                      fill={SESSION_ZONES.asia.color}
                      stroke={isSelected ? "var(--text)" : "none"}
                      strokeWidth={isSelected ? 1.5 : 0}
                    />
                  </>
                )}

                {p.shortTick && (
                  <text
                    x={xPos(i)}
                    y={height - 8}
                    textAnchor="middle"
                    fontSize="12"
                    fill={isSelected ? "var(--text)" : "var(--muted)"}
                    fontWeight={isSelected ? 700 : 400}
                  >
                    {p.shortTick}
                  </text>
                )}

                <rect
                  x={xPos(i) - step / 2}
                  y={padT}
                  width={step}
                  height={plotH}
                  fill="transparent"
                  style={{ cursor: "pointer" }}
                  onMouseEnter={() => setHoveredIdx(i)}
                  onClick={() => {
                    setHoveredIdx(i);
                    onSelectSeason(p.yearId, p.regime);
                  }}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
