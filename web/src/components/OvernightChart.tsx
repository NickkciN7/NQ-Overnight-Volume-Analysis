import {
  SESSION_ZONES,
  YEAR_FILTER_IDS,
  type OvernightBucketRow,
  type SessionZoneId,
  type YearFilterId,
  type YearPreset,
} from "../data/volumeData";

export type RegimeView = "est" | "edt" | "both";
export type MetricView = "mean" | "med" | "pct";

interface OvernightChartProps {
  preset: YearPreset;
  rows: OvernightBucketRow[];
  regime: RegimeView;
  metric: MetricView;
  activeIndex: number | null;
  selectedZone: SessionZoneId | "all";
  onSelectYear: (year: YearFilterId) => void;
  onHoverIndex: (index: number | null) => void;
  onSelectZone: (zone: SessionZoneId | "all") => void;
}

const CHART_ZONES: { id: SessionZoneId; from: number; to: number }[] = [
  { id: "globex-open", from: 0, to: 1 },
  { id: "asia", from: 2, to: 6 },
  { id: "post-asia", from: 7, to: 15 },
  { id: "pre-london", from: 16, to: 17 },
  { id: "london", from: 18, to: 21 },
  { id: "post-london", from: 22, to: 25 },
  { id: "pre-ny", from: 26, to: 30 },
];

function getMetricValue(
  row: OvernightBucketRow,
  regime: "est" | "edt",
  metric: MetricView,
): number {
  if (regime === "est") {
    return metric === "mean"
      ? row.estAvg
      : metric === "med"
        ? row.estMed
        : row.estPct;
  }
  return metric === "mean"
    ? row.edtAvg
    : metric === "med"
      ? row.edtMed
      : row.edtPct;
}

function getNiceStep(maxRaw: number, metric: MetricView): number {
  if (metric === "pct") return 2;
  if (maxRaw > 70000) return 20000;
  if (maxRaw > 35000) return 10000;
  if (maxRaw > 15000) return 5000;
  if (maxRaw > 6000) return 2000;
  return 1000;
}

function formatAxisTick(value: number, metric: MetricView): string {
  if (metric === "pct") return `${value.toFixed(0)}%`;
  if (value === 0) return "0";
  return `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`;
}

export function OvernightChart({
  preset,
  rows,
  regime,
  metric,
  activeIndex,
  selectedZone,
  onSelectYear,
  onHoverIndex,
  onSelectZone,
}: OvernightChartProps) {
  const width = 900;
  const height = 260;
  const padL = 48;
  const padR = 14;
  const padT = 28;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const step = plotW / rows.length;

  const estValues = rows.map((r) => getMetricValue(r, "est", metric));
  const edtValues = rows.map((r) => getMetricValue(r, "edt", metric));

  const maxRaw = Math.max(
    1,
    regime === "both"
      ? Math.max(...estValues, ...edtValues)
      : Math.max(...(regime === "est" ? estValues : edtValues)),
  );

  const niceStep = getNiceStep(maxRaw, metric);
  const yMax = Math.ceil(maxRaw / niceStep) * niceStep;
  const yScale = (v: number) => padT + plotH - (v / yMax) * plotH;

  const yTicks: number[] = [];
  for (let v = 0; v <= yMax; v += niceStep) yTicks.push(v);

  const asiaPeakVal = regime === "edt" ? edtValues[4] : estValues[4];
  const asiaPeakY = yScale(asiaPeakVal);

  const hoveredRow =
    activeIndex !== null && activeIndex < rows.length ? rows[activeIndex] : null;

  const currentYearIdx = YEAR_FILTER_IDS.indexOf(preset.id);
  const canPrev = currentYearIdx > 0;
  const canNext = currentYearIdx < YEAR_FILTER_IDS.length - 1;

  return (
    <section className="card chart-card">
      <div className="chart-header">
        <div>
          <h2>
            30-Minute Overnight Profile —{" "}
            <span className="title-accent">{preset.label}</span>
          </h2>
          <p className="muted">
            {preset.est.label} (N={preset.est.n}) · {preset.edt.label} (N={preset.edt.n}) · Click a
            year below to step through 2019–2026.
          </p>
        </div>

        {hoveredRow && (
          <div className="chart-readout">
            <span className="readout-time">{hoveredRow.window} ET</span>
            <span className="readout-vals">
              EST:{" "}
              <strong>
                {metric === "pct"
                  ? `${hoveredRow.estPct.toFixed(2)}%`
                  : getMetricValue(hoveredRow, "est", metric).toLocaleString("en-US")}
              </strong>{" "}
              · EDT:{" "}
              <strong>
                {metric === "pct"
                  ? `${hoveredRow.edtPct.toFixed(2)}%`
                  : getMetricValue(hoveredRow, "edt", metric).toLocaleString("en-US")}
              </strong>
            </span>
          </div>
        )}
      </div>

      {/* Year-by-year selector directly on the chart */}
      <div className="year-bar" role="group" aria-label="Filter by year">
        <span className="year-bar-label">Year:</span>
        <div className="year-pills">
          {YEAR_FILTER_IDS.map((yr) => (
            <button
              key={yr}
              type="button"
              className={`year-btn ${preset.id === yr ? "year-btn-active" : ""}`}
              onClick={() => onSelectYear(yr)}
            >
              {yr === "all" ? "All (19–26)" : yr}
            </button>
          ))}
        </div>
        <div className="year-steppers">
          <button
            type="button"
            className="step-btn"
            disabled={!canPrev}
            onClick={() => canPrev && onSelectYear(YEAR_FILTER_IDS[currentYearIdx - 1])}
            title="Previous year"
          >
            ‹ Prev
          </button>
          <button
            type="button"
            className="step-btn"
            disabled={!canNext}
            onClick={() => canNext && onSelectYear(YEAR_FILTER_IDS[currentYearIdx + 1])}
            title="Next year"
          >
            Next ›
          </button>
        </div>
      </div>

      <div className="chart-scroll">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="chart-svg"
          role="img"
          aria-label="MNQ 30-minute overnight volume bar chart from 6:00 PM to 9:30 AM ET"
          onMouseLeave={() => onHoverIndex(null)}
        >
          {/* Zone backgrounds & clickable headers */}
          {CHART_ZONES.map((z, idx) => {
            const meta = SESSION_ZONES[z.id];
            const x1 = padL + z.from * step;
            const w = (z.to - z.from + 1) * step;
            const isZoneSelected = selectedZone === z.id;
            return (
              <g key={z.id}>
                {(idx % 2 === 1 || isZoneSelected) && (
                  <rect
                    x={x1}
                    y={padT}
                    width={w}
                    height={plotH}
                    fill={isZoneSelected ? meta.color : "var(--text)"}
                    fillOpacity={isZoneSelected ? 0.1 : 0.035}
                  />
                )}
                <text
                  x={x1 + w / 2}
                  y={16}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight={isZoneSelected ? 700 : 600}
                  fill={meta.color}
                  style={{ cursor: "pointer" }}
                  onClick={() => onSelectZone(selectedZone === z.id ? "all" : z.id)}
                >
                  {meta.shortLabel}
                </text>
              </g>
            );
          })}

          {/* Horizontal gridlines */}
          {yTicks.map((tick) => {
            const y = yScale(tick);
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="var(--border)"
                  strokeWidth="1"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="12"
                  fill="var(--muted)"
                >
                  {formatAxisTick(tick, metric)}
                </text>
              </g>
            );
          })}

          {/* Asia peak dashed reference line */}
          <line
            x1={padL}
            y1={asiaPeakY}
            x2={width - padR}
            y2={asiaPeakY}
            stroke={SESSION_ZONES.asia.color}
            strokeWidth="1.25"
            strokeDasharray="4 3"
            strokeOpacity="0.85"
          />
          <text
            x={padL + 11.5 * step}
            y={Math.max(padT + 14, asiaPeakY - 6)}
            textAnchor="middle"
            fontSize="12"
            fill={SESSION_ZONES.asia.color}
          >
            {regime === "edt" ? "EDT" : "EST"} Asia peak (8:00p)
          </text>

          {/* Compare legend */}
          {regime === "both" && (
            <g transform={`translate(${padL + 8 * step}, ${padT + 8})`}>
              <rect width="10" height="10" rx="2" fill="#3b82f6" />
              <text x="15" y="9" fontSize="12" fill="var(--text)">
                EST (N={preset.est.n})
              </text>
              <rect x="96" width="10" height="10" rx="2" fill="#10b981" />
              <text x="111" y="9" fontSize="12" fill="var(--text)">
                EDT (N={preset.edt.n})
              </text>
            </g>
          )}

          {/* Bars */}
          {rows.map((row, i) => {
            const xCell = padL + i * step;
            const zoneColor = SESSION_ZONES[row.zone].color;
            const isHovered = activeIndex === i;
            const isDimmed = selectedZone !== "all" && row.zone !== selectedZone;
            const opacity = isDimmed ? 0.25 : isHovered ? 1 : 0.85;

            return (
              <g key={row.index}>
                {isHovered && (
                  <rect
                    x={xCell}
                    y={padT}
                    width={step}
                    height={plotH}
                    fill="var(--accent-soft)"
                    rx="2"
                  />
                )}

                {regime === "both" ? (
                  <>
                    <rect
                      x={xCell + 2}
                      y={yScale(estValues[i])}
                      width={Math.max(4, (step - 5) / 2)}
                      height={padT + plotH - yScale(estValues[i])}
                      rx="1.5"
                      fill="#3b82f6"
                      fillOpacity={opacity}
                    />
                    <rect
                      x={xCell + 3 + Math.max(4, (step - 5) / 2)}
                      y={yScale(edtValues[i])}
                      width={Math.max(4, (step - 5) / 2)}
                      height={padT + plotH - yScale(edtValues[i])}
                      rx="1.5"
                      fill="#10b981"
                      fillOpacity={opacity}
                    />
                  </>
                ) : (
                  <rect
                    x={xCell + 2.5}
                    y={yScale(regime === "est" ? estValues[i] : edtValues[i])}
                    width={step - 5}
                    height={
                      padT +
                      plotH -
                      yScale(regime === "est" ? estValues[i] : edtValues[i])
                    }
                    rx="2"
                    fill={zoneColor}
                    fillOpacity={opacity}
                  />
                )}

                {row.shortTick && (
                  <text
                    x={xCell + step / 2}
                    y={height - 8}
                    textAnchor="middle"
                    fontSize="12"
                    fill="var(--muted)"
                  >
                    {row.shortTick}
                  </text>
                )}

                <rect
                  x={xCell}
                  y={padT}
                  width={step}
                  height={plotH}
                  fill="transparent"
                  style={{ cursor: "pointer" }}
                  onMouseEnter={() => onHoverIndex(i)}
                  onClick={() => onHoverIndex(isHovered ? null : i)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
