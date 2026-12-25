import type {
  DailyOvernightBuckets,
  ParsedAsiaDataset,
} from "./types.js";
import {
  computeMedian,
  createZeroBuckets,
  fmtInt,
  formatGlobexThirtyMinLabel,
  GLOBEX_THIRTY_MIN_COUNT,
  isSeasonComplete,
  NY_OPEN_BUCKET_INDEX,
  OVERNIGHT_FIVE_MIN_COUNT,
  OVERNIGHT_THIRTY_MIN_COUNT,
  sumBucketRange,
} from "./utils.js";

export interface OvernightThirtyMinSummary {
  n: number;
  mean: number[]; // length 46
  median: number[]; // length 46
  avgDayOvernightSharePct: number[]; // length 46 (each bucket as % of that session's 6:00 PM - 9:30 AM total)
}

interface SessionBlockDef {
  label: string;
  startIdx: number;
  endIdxInclusive: number;
}

const OVERNIGHT_BLOCKS: SessionBlockDef[] = [
  { label: "Globex Open (6:00-7:00 PM)", startIdx: 0, endIdxInclusive: 1 },
  { label: "Asia Main (7:00-9:30 PM)", startIdx: 2, endIdxInclusive: 6 },
  { label: "Post-Asia (9:30 PM-2:00 AM)", startIdx: 7, endIdxInclusive: 15 },
  { label: "Pre-London (2:00-3:00 AM)", startIdx: 16, endIdxInclusive: 17 },
  { label: "London Open (3:00-5:00 AM)", startIdx: 18, endIdxInclusive: 21 },
  { label: "Post-London Lull (5:00-7:00 AM)", startIdx: 22, endIdxInclusive: 25 },
  { label: "Pre-NY / US Macro (7:00-9:30 AM)", startIdx: 26, endIdxInclusive: 30 },
];

// Dividers after these 30-minute bucket indices align with session zone boundaries
const SECTION_BREAK_INDICES = new Set([1, 6, 15, 17, 21, 25, 30]);

// ============================================================================
// Entry Point — Sections 7, 8, and 9
// ============================================================================

/** Prints the full overnight (6:00 PM - 9:30 AM ET) 30-min profile, session blocks, and microstructure breakdowns. */
export function printOvernightAnalysis(dataset: ParsedAsiaDataset): void {
  const { overnightFrontDays, overnightAllOutrightDays, stats } = dataset;

  const estComplete = overnightFrontDays.filter(
    (d) =>
      d.regime === "EST" &&
      isSeasonComplete(d.season, "EST", stats.minUtcMinute, stats.maxUtcMinute),
  );
  const edtComplete = overnightFrontDays.filter(
    (d) =>
      d.regime === "EDT" &&
      isSeasonComplete(d.season, "EDT", stats.minUtcMinute, stats.maxUtcMinute),
  );
  const estAllComplete = overnightAllOutrightDays.filter(
    (d) =>
      d.regime === "EST" &&
      isSeasonComplete(d.season, "EST", stats.minUtcMinute, stats.maxUtcMinute),
  );
  const edtAllComplete = overnightAllOutrightDays.filter(
    (d) =>
      d.regime === "EDT" &&
      isSeasonComplete(d.season, "EDT", stats.minUtcMinute, stats.maxUtcMinute),
  );

  const estSummary = summarizeOvernight30m(estComplete);
  const edtSummary = summarizeOvernight30m(edtComplete);

  printFullOvernightProfile(
    dataset,
    estComplete,
    edtComplete,
    estAllComplete,
    edtAllComplete,
    estSummary,
    edtSummary,
  );
  printSessionBlocksTable(estSummary, edtSummary);
  printMicrostructureBreakdowns(estComplete, edtComplete);
  printSeasonBySeasonTrend(dataset);
}

// ============================================================================
// Section 7 — Full Overnight 30-Minute Volume Profile (6:00 PM - 9:30 AM ET)
// ============================================================================

function printFullOvernightProfile(
  dataset: ParsedAsiaDataset,
  estComplete: DailyOvernightBuckets[],
  edtComplete: DailyOvernightBuckets[],
  estAllComplete: DailyOvernightBuckets[],
  edtAllComplete: DailyOvernightBuckets[],
  estSummary: OvernightThirtyMinSummary,
  edtSummary: OvernightThirtyMinSummary,
): void {
  const { overnightFrontDays, stats } = dataset;

  const estFrontOvnVol = estComplete.reduce(
    (acc, d) => acc + sumBucketRange(d.thirtyMinBuckets, 0, OVERNIGHT_THIRTY_MIN_COUNT),
    0,
  );
  const estAllOvnVol = estAllComplete.reduce(
    (acc, d) => acc + sumBucketRange(d.thirtyMinBuckets, 0, OVERNIGHT_THIRTY_MIN_COUNT),
    0,
  );
  const edtFrontOvnVol = edtComplete.reduce(
    (acc, d) => acc + sumBucketRange(d.thirtyMinBuckets, 0, OVERNIGHT_THIRTY_MIN_COUNT),
    0,
  );
  const edtAllOvnVol = edtAllComplete.reduce(
    (acc, d) => acc + sumBucketRange(d.thirtyMinBuckets, 0, OVERNIGHT_THIRTY_MIN_COUNT),
    0,
  );

  const estFrontShare = estAllOvnVol > 0 ? (estFrontOvnVol / estAllOvnVol) * 100 : 0;
  const edtFrontShare = edtAllOvnVol > 0 ? (edtFrontOvnVol / edtAllOvnVol) * 100 : 0;

  const estOvnMeanTotal = sumBucketRange(estSummary.mean, 0, OVERNIGHT_THIRTY_MIN_COUNT);
  const estDayMeanTotal = sumBucketRange(estSummary.mean, 0, GLOBEX_THIRTY_MIN_COUNT);
  const edtOvnMeanTotal = sumBucketRange(edtSummary.mean, 0, OVERNIGHT_THIRTY_MIN_COUNT);
  const edtDayMeanTotal = sumBucketRange(edtSummary.mean, 0, GLOBEX_THIRTY_MIN_COUNT);

  console.log(
    "\n==========================================================================",
  );
  console.log(
    "7. FULL OVERNIGHT 30-MINUTE PROFILE (6:00 PM - 9:30 AM ET, COMPLETE SEASONS)",
  );
  console.log(
    "==========================================================================",
  );
  console.log(
    `  Clean Overnight Sessions : ${overnightFrontDays.length} total (${estComplete.length} EST complete, ${edtComplete.length} EDT complete)`,
  );
  console.log(
    `  Overnight Front-Month %  : EST ${estFrontShare.toFixed(2)}% | EDT ${edtFrontShare.toFixed(2)}% of all outrights`,
  );
  console.log(
    `  Overnight / 23h Day Vol  : EST ${fmtInt(estOvnMeanTotal)} / ${fmtInt(estDayMeanTotal)} (${((estOvnMeanTotal / estDayMeanTotal) * 100).toFixed(1)}%) | EDT ${fmtInt(edtOvnMeanTotal)} / ${fmtInt(edtDayMeanTotal)} (${((edtOvnMeanTotal / edtDayMeanTotal) * 100).toFixed(1)}%)`,
  );
  console.log(
    `  Truncated Overnight Days : ${stats.overnight.truncatedEdgeDays.length === 0 ? "None" : stats.overnight.truncatedEdgeDays.join(", ")}`,
  );
  console.log(
    `  Zero-Bucket Outage Days  : ${
      stats.overnight.zeroBucketDays.length === 0
        ? "None"
        : stats.overnight.zeroBucketDays
            .map(
              (d) =>
                `${d.sessionDate} (${d.regime}, ${d.symbol}, ${d.zeroBucketIndices.length} zero buckets)`,
            )
            .join("; ")
    }`,
  );
  console.log(
    `  5-6 PM Halt Rows Skipped : ${stats.overnight.haltRowsSkipped.toLocaleString("en-US")}`,
  );

  const divider =
    "  --------------------+----------+---------+---------+----------+---------+---------";
  console.log(
    `\n  ${"Window (ET)".padEnd(19)} | ${"EST Avg".padStart(8)} | ${"EST Med".padStart(7)} | ${"EST %".padStart(7)} | ${"EDT Avg".padStart(8)} | ${"EDT Med".padStart(7)} | ${"EDT %".padStart(7)}`,
  );
  console.log(divider);

  for (let i = 0; i <= NY_OPEN_BUCKET_INDEX; i++) {
    const rawLabel = formatGlobexThirtyMinLabel(i);
    const label =
      i === NY_OPEN_BUCKET_INDEX ? `${rawLabel} *` : rawLabel;
    console.log(
      `  ${label.padEnd(19)} | ${fmtInt(estSummary.mean[i]).padStart(8)} | ${fmtInt(estSummary.median[i]).padStart(7)} | ${(estSummary.avgDayOvernightSharePct[i].toFixed(2) + "%").padStart(7)} | ${fmtInt(edtSummary.mean[i]).padStart(8)} | ${fmtInt(edtSummary.median[i]).padStart(7)} | ${(edtSummary.avgDayOvernightSharePct[i].toFixed(2) + "%").padStart(7)}`,
    );
    if (SECTION_BREAK_INDICES.has(i)) {
      console.log(divider);
    }
  }
  console.log(
    "  * 9:30-10:00 AM is NY RTH cash open (shown for scale; % is relative to 6:00 PM-9:30 AM total).",
  );
}

// ============================================================================
// Section 8 — Overnight Session Blocks (Hourly Pace & Share of Overnight)
// ============================================================================

function printSessionBlocksTable(
  estSummary: OvernightThirtyMinSummary,
  edtSummary: OvernightThirtyMinSummary,
): void {
  const estOvnTotal = sumBucketRange(estSummary.mean, 0, OVERNIGHT_THIRTY_MIN_COUNT);
  const edtOvnTotal = sumBucketRange(edtSummary.mean, 0, OVERNIGHT_THIRTY_MIN_COUNT);

  console.log(
    "\n==========================================================================",
  );
  console.log(
    "8. OVERNIGHT SESSION BLOCKS (VOLUME PER HOUR & SHARE OF OVERNIGHT)",
  );
  console.log(
    "==========================================================================",
  );
  console.log(
    `  ${"Session Block (ET)".padEnd(32)} | ${"Hrs".padStart(4)} | ${"EST/Hr".padStart(8)} | ${"EST %".padStart(6)} | ${"EDT/Hr".padStart(8)} | ${"EDT %".padStart(6)}`,
  );
  console.log(
    "  ---------------------------------+------+----------+--------+----------+-------",
  );

  for (const block of OVERNIGHT_BLOCKS) {
    const count = block.endIdxInclusive - block.startIdx + 1;
    const hours = count * 0.5;
    const estVol = sumBucketRange(estSummary.mean, block.startIdx, block.endIdxInclusive + 1);
    const edtVol = sumBucketRange(edtSummary.mean, block.startIdx, block.endIdxInclusive + 1);
    const estShare = estOvnTotal > 0 ? (estVol / estOvnTotal) * 100 : 0;
    const edtShare = edtOvnTotal > 0 ? (edtVol / edtOvnTotal) * 100 : 0;

    console.log(
      `  ${block.label.padEnd(32)} | ${hours.toFixed(1).padStart(4)} | ${fmtInt(estVol / hours).padStart(8)} | ${(estShare.toFixed(1) + "%").padStart(6)} | ${fmtInt(edtVol / hours).padStart(8)} | ${(edtShare.toFixed(1) + "%").padStart(6)}`,
    );
  }
}

// ============================================================================
// Section 9 — Key Microstructure Breakdowns (Sunday vs Mon-Thu, London DST)
// ============================================================================

function printMicrostructureBreakdowns(
  estComplete: DailyOvernightBuckets[],
  edtComplete: DailyOvernightBuckets[],
): void {
  const estSun = estComplete.filter((d) => d.dayOfWeek === 0);
  const estMonThu = estComplete.filter((d) => d.dayOfWeek >= 1 && d.dayOfWeek <= 4);
  const edtSun = edtComplete.filter((d) => d.dayOfWeek === 0);
  const edtMonThu = edtComplete.filter((d) => d.dayOfWeek >= 1 && d.dayOfWeek <= 4);

  const estSun30 = summarizeOvernight30m(estSun);
  const estMT30 = summarizeOvernight30m(estMonThu);
  const edtSun30 = summarizeOvernight30m(edtSun);
  const edtMT30 = summarizeOvernight30m(edtMonThu);

  const estAll5 = getOvernightFiveMinMean(estComplete);
  const edtAll5 = getOvernightFiveMinMean(edtComplete);
  const estSun5 = getOvernightFiveMinMean(estSun);
  const estMT5 = getOvernightFiveMinMean(estMonThu);
  const edtSun5 = getOvernightFiveMinMean(edtSun);
  const edtMT5 = getOvernightFiveMinMean(edtMonThu);

  console.log(
    "\n==========================================================================",
  );
  console.log(
    "9. OVERNIGHT MICROSTRUCTURE BREAKDOWNS (COMPLETE SEASONS)",
  );
  console.log(
    "==========================================================================",
  );

  console.log(
    `\n9a. Sunday Open vs. Mon-Thu Reopen (EST: Sun N=${estSun.length}, M-T N=${estMonThu.length} | EDT: Sun N=${edtSun.length}, M-T N=${edtMonThu.length})`,
  );
  console.log(
    "  Window (ET)         | EST Sun | EST M-T | Ratio | EDT Sun | EDT M-T | Ratio",
  );
  console.log(
    "  --------------------+---------+---------+-------+---------+---------+------",
  );
  for (const idx of [0, 1, 2, 4, 29]) {
    const label = formatGlobexThirtyMinLabel(idx);
    const rEst = estMT30.mean[idx] > 0 ? estSun30.mean[idx] / estMT30.mean[idx] : 0;
    const rEdt = edtMT30.mean[idx] > 0 ? edtSun30.mean[idx] / edtMT30.mean[idx] : 0;
    console.log(
      `  ${label.padEnd(19)} | ${fmtInt(estSun30.mean[idx]).padStart(7)} | ${fmtInt(estMT30.mean[idx]).padStart(7)} | ${(rEst.toFixed(2) + "x").padStart(5)} | ${fmtInt(edtSun30.mean[idx]).padStart(7)} | ${fmtInt(edtMT30.mean[idx]).padStart(7)} | ${(rEdt.toFixed(2) + "x").padStart(5)}`,
    );
  }
  console.log(
    `  6:00-6:05 PM burst  : EST All ${fmtInt(estAll5[0])} (Sun ${fmtInt(estSun5[0])}, M-T ${fmtInt(estMT5[0])}) | EDT All ${fmtInt(edtAll5[0])} (Sun ${fmtInt(edtSun5[0])}, M-T ${fmtInt(edtMT5[0])})`,
  );
  console.log(
    "  Note: 8:30-9:00 AM Sun-evening row corresponds to Monday mornings (few US 8:30 AM macro releases).",
  );

  const edtAligned = edtComplete.filter((d) => d.londonOffsetHours === 5);
  const edtGap = edtComplete.filter((d) => d.londonOffsetHours === 4);
  const est30 = summarizeOvernight30m(estComplete);
  const edtAligned30 = summarizeOvernight30m(edtAligned);
  const edtGap30 = summarizeOvernight30m(edtGap);

  console.log(
    `\n9b. London Open & US 4:00 AM Pre-Market — US/UK DST Alignment (EST 5h N=${estComplete.length}, EDT 5h N=${edtAligned.length}, EDT 4h Gap N=${edtGap.length})`,
  );
  console.log(
    "  Window (ET)         | EST (5h) | EDT (5h) | EDT Gap (4h)",
  );
  console.log(
    "  --------------------+----------+----------+-------------",
  );
  for (let i = 16; i <= 23; i++) {
    const label = formatGlobexThirtyMinLabel(i);
    console.log(
      `  ${label.padEnd(19)} | ${fmtInt(est30.mean[i]).padStart(8)} | ${fmtInt(edtAligned30.mean[i]).padStart(8)} | ${fmtInt(edtGap30.mean[i]).padStart(12)}`,
    );
  }
  // 5-min spike indices: 2:00-2:05 AM = 96, 3:00-3:05 AM = 108, 4:00-4:05 AM = 120
  console.log(
    `  Opening 5m spikes   : 2:00-2:05 AM (${fmtInt(estAll5[96])} EST / ${fmtInt(edtAll5[96])} EDT) | 3:00-3:05 AM (${fmtInt(estAll5[108])} EST / ${fmtInt(edtAll5[108])} EDT) | 4:00-4:05 AM (${fmtInt(estAll5[120])} EST / ${fmtInt(edtAll5[120])} EDT)`,
  );
}

// ============================================================================
// Section 10 — Season-by-Season Asia vs. London Regime Trend (2019 -> Present)
// ============================================================================

function printSeasonBySeasonTrend(dataset: ParsedAsiaDataset): void {
  const { overnightFrontDays, stats } = dataset;

  const grouped = new Map<string, DailyOvernightBuckets[]>();
  for (const d of overnightFrontDays) {
    const key = `${d.regime}_${d.season}`;
    let arr = grouped.get(key);
    if (!arr) {
      arr = [];
      grouped.set(key, arr);
    }
    arr.push(d);
  }

  const sortedKeys = Array.from(grouped.keys()).sort((a, b) => {
    const [regA, seasA] = a.split("_");
    const [regB, seasB] = b.split("_");
    const ya = Number(seasA.split("-")[0]) + (regA === "EST" ? 0.8 : 0.2);
    const yb = Number(seasB.split("-")[0]) + (regB === "EST" ? 0.8 : 0.2);
    return ya - yb;
  });

  console.log(
    "\n==========================================================================",
  );
  console.log(
    "10. SEASON-BY-SEASON ASIA vs. LONDON REGIME TREND (2019 -> PRESENT)",
  );
  console.log(
    "==========================================================================",
  );
  console.log(
    "  Season          |  N  | Asia/Hr |  Ldn/Hr | Asia/Ldn | Asia%Day | Ldn%Day | Ovn%Day",
  );
  console.log(
    "  ----------------+-----+---------+---------+----------+----------+---------+--------",
  );

  for (const key of sortedKeys) {
    const days = grouped.get(key)!;
    const regime = days[0].regime;
    const season = days[0].season;
    const complete = isSeasonComplete(
      season,
      regime,
      stats.minUtcMinute,
      stats.maxUtcMinute,
    );
    const summary = summarizeOvernight30m(days);
    const ovnTotal = sumBucketRange(summary.mean, 0, OVERNIGHT_THIRTY_MIN_COUNT);
    const dayTotal = sumBucketRange(summary.mean, 0, GLOBEX_THIRTY_MIN_COUNT);
    const asiaVol = sumBucketRange(summary.mean, 2, 7); // 7:00-9:30 PM (2.5h)
    const ldnVol = sumBucketRange(summary.mean, 18, 22); // 3:00-5:00 AM (2.0h)
    const asiaHr = asiaVol / 2.5;
    const ldnHr = ldnVol / 2.0;
    const ratio = ldnHr > 0 ? asiaHr / ldnHr : 0;

    const label = `${regime} ${season}${complete ? "" : "*"}`;
    console.log(
      `  ${label.padEnd(15)} | ${String(days.length).padStart(3)} | ${fmtInt(asiaHr).padStart(7)} | ${fmtInt(ldnHr).padStart(7)} | ${(ratio.toFixed(2) + "x").padStart(8)} | ${(((asiaVol / dayTotal) * 100).toFixed(1) + "%").padStart(8)} | ${(((ldnVol / dayTotal) * 100).toFixed(1) + "%").padStart(7)} | ${(((ovnTotal / dayTotal) * 100).toFixed(1) + "%").padStart(7)}`,
    );
  }
  console.log("  * Partial season at dataset boundary.");
}

// ============================================================================
// Pure Calculation Helpers
// ============================================================================

/** Computes per-bucket mean, median, and average per-session % of overnight across 46 Globex 30-min buckets. */
export function summarizeOvernight30m(
  days: DailyOvernightBuckets[],
): OvernightThirtyMinSummary {
  const n = days.length;
  const mean = createZeroBuckets(GLOBEX_THIRTY_MIN_COUNT);
  const median = createZeroBuckets(GLOBEX_THIRTY_MIN_COUNT);
  const avgDayOvernightSharePct = createZeroBuckets(GLOBEX_THIRTY_MIN_COUNT);

  if (n === 0) {
    return { n, mean, median, avgDayOvernightSharePct };
  }

  for (let b = 0; b < GLOBEX_THIRTY_MIN_COUNT; b++) {
    let sum = 0;
    const vals = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      const v = days[i].thirtyMinBuckets[b];
      sum += v;
      vals[i] = v;
    }
    mean[b] = sum / n;
    median[b] = computeMedian(vals);
  }

  for (let i = 0; i < n; i++) {
    const ovnTotal = sumBucketRange(
      days[i].thirtyMinBuckets,
      0,
      OVERNIGHT_THIRTY_MIN_COUNT,
    );
    if (ovnTotal <= 0) continue;
    for (let b = 0; b < GLOBEX_THIRTY_MIN_COUNT; b++) {
      avgDayOvernightSharePct[b] +=
        (days[i].thirtyMinBuckets[b] / ovnTotal) * 100;
    }
  }
  for (let b = 0; b < GLOBEX_THIRTY_MIN_COUNT; b++) {
    avgDayOvernightSharePct[b] /= n;
  }

  return { n, mean, median, avgDayOvernightSharePct };
}

/** Computes the mean volume for each of the 186 five-minute overnight intervals (6:00 PM - 9:30 AM ET). */
export function getOvernightFiveMinMean(
  days: DailyOvernightBuckets[],
): number[] {
  const sums = createZeroBuckets(OVERNIGHT_FIVE_MIN_COUNT);
  if (days.length === 0) return sums;
  for (const d of days) {
    for (let i = 0; i < OVERNIGHT_FIVE_MIN_COUNT; i++) {
      sums[i] += d.fiveMinBuckets[i];
    }
  }
  return sums.map((s) => s / days.length);
}
