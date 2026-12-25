import { useMemo, useState } from "react";
import {
  SESSION_ZONES,
  type OvernightBucketRow,
  type SessionZoneId,
  type YearPreset,
} from "../data/volumeData";

type SortKey = "index" | "estAvg" | "estMed" | "estPct" | "edtAvg" | "edtMed" | "edtPct";
type SortDir = "asc" | "desc";

interface OvernightTableProps {
  preset: YearPreset;
  overnightRows: OvernightBucketRow[];
  nyOpenRow: OvernightBucketRow;
  selectedZone: SessionZoneId | "all";
  activeIndex: number | null;
  onSelectZone: (zone: SessionZoneId | "all") => void;
  onHoverIndex: (index: number | null) => void;
}

const FILTER_ZONES: (SessionZoneId | "all")[] = [
  "all",
  "globex-open",
  "asia",
  "post-asia",
  "pre-london",
  "london",
  "post-london",
  "pre-ny",
];

function fmt(n: number): string {
  return n.toLocaleString("en-US");
}

export function OvernightTable({
  preset,
  overnightRows,
  nyOpenRow,
  selectedZone,
  activeIndex,
  onSelectZone,
  onHoverIndex,
}: OvernightTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("index");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [showNyOpen, setShowNyOpen] = useState(true);

  const maxEstAvg = useMemo(
    () => Math.max(1, ...overnightRows.map((r) => r.estAvg)),
    [overnightRows],
  );
  const maxEdtAvg = useMemo(
    () => Math.max(1, ...overnightRows.map((r) => r.edtAvg)),
    [overnightRows],
  );

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "index" ? "asc" : "desc");
    }
  };

  const rows = useMemo(() => {
    const filtered =
      selectedZone === "all"
        ? [...overnightRows]
        : overnightRows.filter((r) => r.zone === selectedZone);

    filtered.sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      return sortDir === "asc" ? diff : -diff;
    });
    return filtered;
  }, [overnightRows, selectedZone, sortKey, sortDir]);

  const sortIndicator = (key: SortKey) => {
    if (sortKey !== key) return "";
    return sortDir === "asc" ? " ↑" : " ↓";
  };

  const renderRow = (row: OvernightBucketRow, isRef = false) => {
    const zoneMeta = SESSION_ZONES[row.zone];
    const estBarPct = isRef ? 100 : (row.estAvg / maxEstAvg) * 100;
    const edtBarPct = isRef ? 100 : (row.edtAvg / maxEdtAvg) * 100;
    const isActive = !isRef && activeIndex === row.index;

    return (
      <tr
        key={row.index}
        className={[
          isActive ? "row-active" : "",
          row.highlight === "trough" ? "row-trough" : "",
          row.highlight === "peak" ? "row-peak" : "",
          isRef ? "row-reference" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        onMouseEnter={() => !isRef && onHoverIndex(row.index)}
        onMouseLeave={() => !isRef && onHoverIndex(null)}
      >
        <td className="col-window">
          <span className="window-label">{row.window}</span>
          {row.highlight === "trough" && <span className="tag tag-trough">Trough</span>}
          {row.highlight === "peak" && <span className="tag tag-peak">Peak</span>}
          {isRef && <span className="tag tag-ref">Scale</span>}
        </td>
        <td>
          <span
            className="zone-pill"
            style={{
              borderColor: `${zoneMeta.color}55`,
              backgroundColor: `${zoneMeta.color}18`,
              color: zoneMeta.color,
            }}
          >
            {zoneMeta.label}
          </span>
        </td>
        <td className="num bar-cell">
          <div
            className="cell-bar"
            style={{
              width: `${estBarPct.toFixed(1)}%`,
              backgroundColor: `${zoneMeta.color}30`,
            }}
          />
          <span className="cell-val">{fmt(row.estAvg)}</span>
        </td>
        <td className="num muted">{fmt(row.estMed)}</td>
        <td className="num muted">{row.estPct.toFixed(2)}%</td>
        <td className="num bar-cell">
          <div
            className="cell-bar"
            style={{
              width: `${edtBarPct.toFixed(1)}%`,
              backgroundColor: `${zoneMeta.color}30`,
            }}
          />
          <span className="cell-val">{fmt(row.edtAvg)}</span>
        </td>
        <td className="num muted">{fmt(row.edtMed)}</td>
        <td className="num muted">{row.edtPct.toFixed(2)}%</td>
        <td className="col-context">{row.context}</td>
      </tr>
    );
  };

  return (
    <section className="card">
      <div className="table-toolbar">
        <div>
          <h2>
            Full Overnight 30-Minute Volume Table —{" "}
            <span className="title-accent">{preset.shortLabel}</span>
          </h2>
          <p className="muted">
            {preset.est.label} (N={preset.est.n}) · {preset.edt.label} (N=
            {preset.edt.n.toLocaleString("en-US")}). Click column headers to sort.
          </p>
        </div>

        <label className="checkbox-toggle">
          <input
            type="checkbox"
            checked={showNyOpen}
            onChange={(e) => setShowNyOpen(e.target.checked)}
          />
          <span>Show 9:30–10:00 AM NY Open reference</span>
        </label>
      </div>

      <div className="filter-pills" role="group" aria-label="Filter by session zone">
        {FILTER_ZONES.map((z) => {
          const active = selectedZone === z;
          const label = z === "all" ? "All (31)" : SESSION_ZONES[z].label;
          const color = z === "all" ? undefined : SESSION_ZONES[z].color;
          return (
            <button
              key={z}
              type="button"
              className={`pill-btn ${active ? "pill-active" : ""}`}
              style={
                active && color
                  ? { backgroundColor: color, borderColor: color, color: "#fff" }
                  : undefined
              }
              onClick={() => onSelectZone(z)}
            >
              {color && !active && (
                <span className="pill-dot" style={{ backgroundColor: color }} />
              )}
              {label}
            </button>
          );
        })}
        {sortKey !== "index" && (
          <button
            type="button"
            className="pill-btn pill-reset"
            onClick={() => {
              setSortKey("index");
              setSortDir("asc");
            }}
          >
            Reset Time Order
          </button>
        )}
      </div>

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th onClick={() => handleSort("index")} className="sortable">
                Window (ET){sortIndicator("index")}
              </th>
              <th>Session</th>
              <th onClick={() => handleSort("estAvg")} className="num sortable">
                EST Avg{sortIndicator("estAvg")}
              </th>
              <th onClick={() => handleSort("estMed")} className="num sortable">
                EST Med{sortIndicator("estMed")}
              </th>
              <th onClick={() => handleSort("estPct")} className="num sortable">
                EST %{sortIndicator("estPct")}
              </th>
              <th onClick={() => handleSort("edtAvg")} className="num sortable">
                EDT Avg{sortIndicator("edtAvg")}
              </th>
              <th onClick={() => handleSort("edtMed")} className="num sortable">
                EDT Med{sortIndicator("edtMed")}
              </th>
              <th onClick={() => handleSort("edtPct")} className="num sortable">
                EDT %{sortIndicator("edtPct")}
              </th>
              <th>Market Context</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => renderRow(row, false))}
            {showNyOpen && selectedZone === "all" && renderRow(nyOpenRow, true)}
          </tbody>
        </table>
      </div>
    </section>
  );
}
