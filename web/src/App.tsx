import { useEffect, useMemo, useState } from "react";
import {
  OvernightChart,
  type MetricView,
  type RegimeView,
} from "./components/OvernightChart";
import { OvernightTable } from "./components/OvernightTable";
import { SeasonTrendChart } from "./components/SeasonTrendChart";
import { SummaryTables } from "./components/SummaryTables";
import {
  buildOvernightRows,
  buildSessionBlockRows,
  DATASET_META,
  YEAR_PRESETS,
  type SessionZoneId,
  type YearFilterId,
} from "./data/volumeData";

export function App() {
  const [selectedYear, setSelectedYear] = useState<YearFilterId>("all");
  const [regime, setRegime] = useState<RegimeView>("est");
  const [metric, setMetric] = useState<MetricView>("mean");
  const [selectedZone, setSelectedZone] = useState<SessionZoneId | "all">("all");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const preset = YEAR_PRESETS[selectedYear];
  const { overnightRows, nyOpenRow } = useMemo(
    () => buildOvernightRows(preset),
    [preset],
  );
  const sessionBlocks = useMemo(() => buildSessionBlockRows(preset), [preset]);

  // Dynamic KPI computations for the active year & regime
  const activeSeries = regime === "edt" ? preset.edt : preset.est;
  const asiaBlock = sessionBlocks[1];
  const londonBlock = sessionBlocks[4];
  const preNyBlock = sessionBlocks[6];

  const asiaHr = regime === "edt" ? asiaBlock.edtPerHr : asiaBlock.estPerHr;
  const londonHr = regime === "edt" ? londonBlock.edtPerHr : londonBlock.estPerHr;
  const asiaToLondon = londonHr > 0 ? asiaHr / londonHr : 0;

  let troughIdx = 7;
  for (let i = 8; i <= 15; i++) {
    if (activeSeries.mean[i] < activeSeries.mean[troughIdx]) troughIdx = i;
  }

  let peakAsiaIdx = 2;
  for (let i = 3; i <= 6; i++) {
    if (activeSeries.mean[i] > activeSeries.mean[peakAsiaIdx]) peakAsiaIdx = i;
  }

  let peakLdnIdx = 18;
  for (let i = 19; i <= 21; i++) {
    if (activeSeries.mean[i] > activeSeries.mean[peakLdnIdx]) peakLdnIdx = i;
  }

  const ovnShareOfDay =
    activeSeries.dayTotal > 0
      ? ((activeSeries.ovnTotal / activeSeries.dayTotal) * 100).toFixed(1)
      : "0.0";

  return (
    <div className="page">
      <header className="topbar">
        <div>
          <h1>MNQ Overnight Volume Analysis</h1>
          <p className="muted">
            {DATASET_META.symbol} · {DATASET_META.source} · {DATASET_META.dateRange}
          </p>
        </div>

        <div className="controls">
          <div className="seg-group" role="group" aria-label="Season regime">
            {(
              [
                ["est", "EST (Winter)"],
                ["edt", "EDT (Summer)"],
                ["both", "Compare"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`seg-btn ${regime === val ? "seg-active" : ""}`}
                onClick={() => setRegime(val)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="seg-group" role="group" aria-label="Chart metric">
            {(
              [
                ["mean", "Mean"],
                ["med", "Median"],
                ["pct", "% Ovn"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`seg-btn ${metric === val ? "seg-active" : ""}`}
                onClick={() => setMetric(val)}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="theme-btn"
            onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            aria-label="Toggle color theme"
          >
            {theme === "dark" ? "Light" : "Dark"}
          </button>
        </div>
      </header>

      <section className="kpi-strip">
        <div className="kpi">
          <span className="kpi-label">
            Asia ÷ London Pace ({activeSeries.label})
          </span>
          <strong
            className="kpi-value"
            style={{ color: asiaToLondon >= 1 ? "#3b82f6" : undefined }}
          >
            {asiaToLondon.toFixed(2)}x{" "}
            <span className="kpi-inline-muted">
              ({asiaToLondon >= 1 ? "Asia leads" : "London leads"})
            </span>
          </strong>
          <span className="kpi-sub">
            Asia {asiaHr.toLocaleString("en-US")}/hr vs London{" "}
            {londonHr.toLocaleString("en-US")}/hr
          </span>
        </div>

        <div className="kpi">
          <span className="kpi-label">Peak Asia vs Peak London (30m)</span>
          <strong className="kpi-value">
            {activeSeries.mean[peakAsiaIdx].toLocaleString("en-US")} vs{" "}
            {activeSeries.mean[peakLdnIdx].toLocaleString("en-US")}
          </strong>
          <span className="kpi-sub">
            {overnightRows[peakAsiaIdx].window} vs {overnightRows[peakLdnIdx].window}
          </span>
        </div>

        <div className="kpi">
          <span className="kpi-label">Post-Asia 24h Trough</span>
          <strong className="kpi-value">
            {overnightRows[troughIdx].window} ·{" "}
            {activeSeries.mean[troughIdx].toLocaleString("en-US")}
          </strong>
          <span className="kpi-sub">
            {activeSeries.pct[troughIdx].toFixed(2)}% of overnight (HK/Shanghai lunch)
          </span>
        </div>

        <div className="kpi">
          <span className="kpi-label">Overnight &amp; Pre-NY Share</span>
          <strong className="kpi-value">
            {ovnShareOfDay}% of 23h Day
          </strong>
          <span className="kpi-sub">
            Pre-NY (7–9:30a):{" "}
            {(regime === "edt" ? preNyBlock.edtSharePct : preNyBlock.estSharePct).toFixed(1)}% of
            overnight
          </span>
        </div>
      </section>

      <main className="content">
        <OvernightChart
          preset={preset}
          rows={overnightRows}
          regime={regime}
          metric={metric}
          activeIndex={activeIndex}
          selectedZone={selectedZone}
          onSelectYear={setSelectedYear}
          onHoverIndex={setActiveIndex}
          onSelectZone={setSelectedZone}
        />

        <SeasonTrendChart
          selectedYear={selectedYear}
          selectedRegime={regime}
          onSelectSeason={(year, reg) => {
            setSelectedYear(year);
            setRegime(reg);
          }}
        />

        <OvernightTable
          preset={preset}
          overnightRows={overnightRows}
          nyOpenRow={nyOpenRow}
          selectedZone={selectedZone}
          activeIndex={activeIndex}
          onSelectZone={setSelectedZone}
          onHoverIndex={setActiveIndex}
        />

        <SummaryTables preset={preset} sessionBlocks={sessionBlocks} />
      </main>
    </div>
  );
}
