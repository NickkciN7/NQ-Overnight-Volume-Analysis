import {
  DATASET_META,
  LONDON_DST_ROWS,
  SESSION_ZONES,
  SUNDAY_VS_WEEKDAY_ROWS,
  type SessionBlockRow,
  type YearPreset,
} from "../data/volumeData";

interface SummaryTablesProps {
  preset: YearPreset;
  sessionBlocks: SessionBlockRow[];
}

function fmt(n: number): string {
  return n.toLocaleString("en-US");
}

export function SummaryTables({ preset, sessionBlocks }: SummaryTablesProps) {
  const estOvnPctOfDay =
    preset.est.dayTotal > 0
      ? ((preset.est.ovnTotal / preset.est.dayTotal) * 100).toFixed(1)
      : "0.0";
  const edtOvnPctOfDay =
    preset.edt.dayTotal > 0
      ? ((preset.edt.ovnTotal / preset.edt.dayTotal) * 100).toFixed(1)
      : "0.0";

  return (
    <div className="summary-grid">
      {/* Dynamic Session Blocks Table (reflects selected year) */}
      <section className="card span-full">
        <div className="section-head">
          <h2>
            Overnight Session Blocks —{" "}
            <span className="title-accent">{preset.shortLabel}</span>
          </h2>
          <p className="muted">
            Overnight (6:00 PM – 9:30 AM) = <strong>{estOvnPctOfDay}%</strong> of 23h day (EST,{" "}
            {fmt(preset.est.ovnTotal)} contracts) / <strong>{edtOvnPctOfDay}%</strong> (EDT,{" "}
            {fmt(preset.edt.ovnTotal)} contracts).
          </p>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Session Block (ET)</th>
                <th>Window</th>
                <th className="num">Hours</th>
                <th className="num">EST Avg/Hr</th>
                <th className="num">EST % Ovn</th>
                <th className="num">EDT Avg/Hr</th>
                <th className="num">EDT % Ovn</th>
              </tr>
            </thead>
            <tbody>
              {sessionBlocks.map((row) => {
                const meta = SESSION_ZONES[row.zone];
                return (
                  <tr key={row.zone}>
                    <td>
                      <span className="zone-inline">
                        <span
                          className="pill-dot"
                          style={{ backgroundColor: meta.color }}
                        />
                        <strong>{row.label}</strong>
                      </span>
                    </td>
                    <td className="muted">{row.window}</td>
                    <td className="num muted">{row.hours.toFixed(1)}</td>
                    <td className="num">
                      <strong>{fmt(row.estPerHr)}</strong>
                    </td>
                    <td className="num">{row.estSharePct.toFixed(1)}%</td>
                    <td className="num">
                      <strong>{fmt(row.edtPerHr)}</strong>
                    </td>
                    <td className="num">{row.edtSharePct.toFixed(1)}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Sunday vs Weekday (all complete seasons) */}
      <section className="card">
        <div className="section-head">
          <h2>Sunday Open vs. Mon–Thu Reopen (All Complete)</h2>
          <p className="muted">
            EST Sun N={DATASET_META.estSunN} vs M–T N={DATASET_META.estMonThuN} · EDT Sun N=
            {DATASET_META.edtSunN} vs M–T N={DATASET_META.edtMonThuN}
          </p>
        </div>

        <div className="table-scroll">
          <table className="data-table compact">
            <thead>
              <tr>
                <th>Window (ET)</th>
                <th className="num">EST Sun</th>
                <th className="num">EST M–T</th>
                <th className="num">Ratio</th>
                <th className="num">EDT Sun</th>
                <th className="num">EDT M–T</th>
                <th className="num">Ratio</th>
              </tr>
            </thead>
            <tbody>
              {SUNDAY_VS_WEEKDAY_ROWS.map((row) => {
                const rEst = row.estSun / row.estMonThu;
                const rEdt = row.edtSun / row.edtMonThu;
                return (
                  <tr key={row.window}>
                    <td>
                      <div>
                        <strong>{row.window}</strong>
                      </div>
                      {row.note && <div className="sub-note">{row.note}</div>}
                    </td>
                    <td className="num">{fmt(row.estSun)}</td>
                    <td className="num muted">{fmt(row.estMonThu)}</td>
                    <td className="num">
                      <span className={rEst >= 1.5 ? "ratio-hot" : "muted"}>
                        {rEst.toFixed(2)}x
                      </span>
                    </td>
                    <td className="num">{fmt(row.edtSun)}</td>
                    <td className="num muted">{fmt(row.edtMonThu)}</td>
                    <td className="num">
                      <span className={rEdt >= 1.5 ? "ratio-hot" : "muted"}>
                        {rEdt.toFixed(2)}x
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* London / US DST Alignment (all complete seasons) */}
      <section className="card">
        <div className="section-head">
          <h2>London Open &amp; 4:00 AM US Pre-Market (All Complete)</h2>
          <p className="muted">
            Aligned 5h offset (EST N={DATASET_META.estCompleteN}, EDT N=
            {DATASET_META.edtAlignedN.toLocaleString("en-US")}) vs 4h US/UK gap (N=
            {DATASET_META.edtGapN})
          </p>
        </div>

        <div className="table-scroll">
          <table className="data-table compact">
            <thead>
              <tr>
                <th>Window (ET)</th>
                <th className="num">EST (5h)</th>
                <th className="num">EDT (5h)</th>
                <th className="num">EDT Gap (4h)</th>
              </tr>
            </thead>
            <tbody>
              {LONDON_DST_ROWS.map((row) => (
                <tr key={row.window} className={row.highlight ? "row-peak" : ""}>
                  <td>
                    <strong>{row.window}</strong>
                  </td>
                  <td className="num">{fmt(row.estAligned5h)}</td>
                  <td className="num">{fmt(row.edtAligned5h)}</td>
                  <td className="num">
                    <strong>{fmt(row.edtGap4h)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
