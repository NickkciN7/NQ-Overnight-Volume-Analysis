import fs from "node:fs";
import readline from "node:readline";
import { runPostParseChecks, runSelfChecks } from "./checks.js";
import { printOvernightAnalysis } from "./overnight.js";
import type {
  DailyAsiaBuckets,
  DailyOvernightBuckets,
  FiveMinBuckets,
  ParsedAsiaDataset,
  RawGlobexSessionAccumulator,
  RawGlobexSymbolBuckets,
  ThirtyMinBuckets,
  VolumeCalculators,
  ZeroOvernightDay,
} from "./types.js";
import {
  createZeroBuckets,
  createZeroFiveMinBuckets,
  FIVE_MIN_BUCKET_COUNT,
  fmtInt,
  fmtPct,
  formatIntervalLabel,
  getContractExpiryKey,
  getLondonOffsetHours,
  getNextUtcDate,
  GLOBEX_THIRTY_MIN_COUNT,
  isSeasonComplete,
  mapUtcToGlobexSession,
  OVERNIGHT_FIVE_MIN_COUNT,
  OVERNIGHT_THIRTY_MIN_COUNT,
  sumBucketRange,
  sumBuckets,
} from "./utils.js";

// USA's time change in fall brings confusion about what time Asia session starts for trading nq futures.
// During summer etc it is 8 pm new york time that lines up with 9 am tokyo time. But in fall USA goes back 1 hour,
// So now 7 pm new york time syncs with 9 am tokyo time. Some believe it should still be 8 pm because of "ICT killzones"
// This script aims to determine what time frame actually has more volume traded on mnq.
// We shall compare 7-8 vs 8-9. And compare 7-8:30 vs 8-9:30 (as for example many trade 1.5 hours in new york),
// plus examine the full overnight session (6:00 PM - 9:30 AM ET) across Asia, Post-Asia, London, and Pre-NY.

const CSV_PATH =
  "/Users/nickd/Documents/Trading/databento/GLBX-20261124-4LBPW74B7H/glbx-mdp3-20161122-20261122.ohlcv-1m.csv";

// ============================================================================
// Entry Point
// ============================================================================

/** Entry point: runs self-checks, parses the CSV, validates invariants, and prints reports. */
async function main(): Promise<void> {
  const calcs: VolumeCalculators = {
    getAverageVolume7To8,
    getAverageVolume8To9,
    getAverageVolume7To8_30,
    getAverageVolume8To9_30,
    getAverageBucketVolumes,
    getFiveMinIntervalVolumes,
  };
  runSelfChecks(calcs);
  const dataset = await parseCsv(CSV_PATH);
  runPostParseChecks(dataset, calcs);
  compareVolumes(dataset);
  printFiveMinIntervals(dataset);
  printTenMinIntervals(dataset);
  printFifteenMinIntervals(dataset);
  printOvernightAnalysis(dataset);
}

// ============================================================================
// Stage 1 — Single-Pass CSV Ingestion
// ============================================================================

/**
 * Streams the Databento OHLCV CSV file in a single pass and aggregates outright
 * MNQ volume across the full 23-hour Globex session (6:00 PM - 5:00 PM ET) so both
 * the Asia window (7:00-9:30 PM ET) and full overnight (6:00 PM - 9:30 AM ET) are
 * built without re-reading the file.
 */
async function parseCsv(filePath: string): Promise<ParsedAsiaDataset> {
  const stream = fs.createReadStream(filePath, { encoding: "utf8" });
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

  const rawBySession = new Map<string, RawGlobexSessionAccumulator>();
  let isHeader = true;
  let totalRows = 0;
  let windowOutrightRows = 0;
  let spreadRowsSkipped = 0;
  let haltRowsSkipped = 0;
  let minUtcMinute = "";
  let maxUtcMinute = "";

  for await (const line of rl) {
    if (!line) continue;
    if (isHeader) {
      isHeader = false;
      continue;
    }

    totalRows++;
    const utcMinuteKey = line.slice(0, 16);
    if (!minUtcMinute || utcMinuteKey < minUtcMinute)
      minUtcMinute = utcMinuteKey;
    if (!maxUtcMinute || utcMinuteKey > maxUtcMinute)
      maxUtcMinute = utcMinuteKey;

    const parts = line.split(",");
    const symbol = parts[9].trim();
    const match = mapUtcToGlobexSession(line);
    const inAsiaWindow =
      !match.halt && match.thirtyMinIndex >= 2 && match.thirtyMinIndex <= 6;

    if (symbol.includes("-")) {
      if (inAsiaWindow) spreadRowsSkipped++;
      continue;
    }

    const volume = Number(parts[8]);
    if (!Number.isFinite(volume) || volume <= 0) continue;

    if (match.halt) {
      haltRowsSkipped++;
      continue;
    }

    if (inAsiaWindow) windowOutrightRows++;

    let dayAcc = rawBySession.get(match.sessionDate);
    if (!dayAcc) {
      dayAcc = {
        regime: match.regime,
        season: match.season,
        bySymbol: new Map<string, RawGlobexSymbolBuckets>(),
      };
      rawBySession.set(match.sessionDate, dayAcc);
    }

    let symBuckets = dayAcc.bySymbol.get(symbol);
    if (!symBuckets) {
      symBuckets = {
        thirtyMin: createZeroBuckets(GLOBEX_THIRTY_MIN_COUNT),
        fiveMin: createZeroBuckets(OVERNIGHT_FIVE_MIN_COUNT),
      };
      dayAcc.bySymbol.set(symbol, symBuckets);
    }
    symBuckets.thirtyMin[match.thirtyMinIndex] += volume;
    if (match.fiveMinIndex < OVERNIGHT_FIVE_MIN_COUNT) {
      symBuckets.fiveMin[match.fiveMinIndex] += volume;
    }
  }

  const sortedDates = Array.from(rawBySession.keys()).sort();

  // --- Build Asia (7:00-9:30 PM ET) dataset (exact parity with original window rules) ---
  const frontMonthDays: DailyAsiaBuckets[] = [];
  const allOutrightDays: DailyAsiaBuckets[] = [];
  const truncatedEdgeDays: string[] = [];
  const zeroBucketDays: DailyAsiaBuckets[] = [];

  let lastAsiaFrontExpiryKey = -1;

  for (const nyDate of sortedDates) {
    const dayAcc = rawBySession.get(nyDate)!;
    const nextDate = getNextUtcDate(nyDate);

    // Check if any outright volume exists inside [19:00, 21:30) ET (indices 2..6)
    let hasAsiaActivity = false;
    for (const symBuckets of dayAcc.bySymbol.values()) {
      if (sumBucketRange(symBuckets.thirtyMin, 2, 7) > 0) {
        hasAsiaActivity = true;
        break;
      }
    }
    if (!hasAsiaActivity) continue;

    // Guard against truncated file-edge evenings
    const windowStartUtc =
      dayAcc.regime === "EST" ? `${nextDate}T00:00` : `${nyDate}T23:00`;
    const windowEndUtc =
      dayAcc.regime === "EST" ? `${nextDate}T02:29` : `${nextDate}T01:29`;
    if (minUtcMinute > windowStartUtc || maxUtcMinute < windowEndUtc) {
      truncatedEdgeDays.push(nyDate);
      continue;
    }

    const nyYear = Number(nyDate.slice(0, 4));
    const allBuckets: ThirtyMinBuckets = [0, 0, 0, 0, 0];
    const allFiveMinBuckets: FiveMinBuckets = createZeroFiveMinBuckets();

    let bestSymbol = "";
    let bestBuckets: RawGlobexSymbolBuckets | null = null;
    let bestTotal = -1;
    let bestExpiryKey = -1;

    for (const [symbol, symBuckets] of dayAcc.bySymbol) {
      const symAsiaTotal = sumBucketRange(symBuckets.thirtyMin, 2, 7);
      if (symAsiaTotal <= 0) continue;

      for (let i = 0; i < 5; i++) {
        allBuckets[i] += symBuckets.thirtyMin[i + 2];
      }
      for (let i = 0; i < FIVE_MIN_BUCKET_COUNT; i++) {
        allFiveMinBuckets[i] += symBuckets.fiveMin[i + 12];
      }

      const expiryKey = getContractExpiryKey(symbol, nyYear);
      if (expiryKey < lastAsiaFrontExpiryKey) continue;

      if (
        symAsiaTotal > bestTotal ||
        (symAsiaTotal === bestTotal && expiryKey > bestExpiryKey)
      ) {
        bestTotal = symAsiaTotal;
        bestSymbol = symbol;
        bestBuckets = symBuckets;
        bestExpiryKey = expiryKey;
      }
    }

    if (!bestBuckets) {
      for (const [symbol, symBuckets] of dayAcc.bySymbol) {
        const symAsiaTotal = sumBucketRange(symBuckets.thirtyMin, 2, 7);
        if (symAsiaTotal <= 0) continue;
        const expiryKey = getContractExpiryKey(symbol, nyYear);
        if (symAsiaTotal > bestTotal) {
          bestTotal = symAsiaTotal;
          bestSymbol = symbol;
          bestBuckets = symBuckets;
          bestExpiryKey = expiryKey;
        }
      }
    }

    if (!bestBuckets || bestTotal <= 0) continue;
    lastAsiaFrontExpiryKey = Math.max(lastAsiaFrontExpiryKey, bestExpiryKey);

    const frontRecord: DailyAsiaBuckets = {
      nyDate,
      regime: dayAcc.regime,
      season: dayAcc.season,
      symbol: bestSymbol,
      buckets: [
        bestBuckets.thirtyMin[2],
        bestBuckets.thirtyMin[3],
        bestBuckets.thirtyMin[4],
        bestBuckets.thirtyMin[5],
        bestBuckets.thirtyMin[6],
      ],
      fiveMinBuckets: bestBuckets.fiveMin.slice(12, 12 + FIVE_MIN_BUCKET_COUNT),
    };

    // Guard against partial-outage evenings strictly on the 30-min buckets (not 5-min)
    if (frontRecord.buckets.some((v) => v === 0)) {
      zeroBucketDays.push(frontRecord);
      continue;
    }

    frontMonthDays.push(frontRecord);
    allOutrightDays.push({
      nyDate,
      regime: dayAcc.regime,
      season: dayAcc.season,
      symbol: "ALL_OUTRIGHTS",
      buckets: allBuckets,
      fiveMinBuckets: allFiveMinBuckets,
    });
  }

  // --- Build Full Overnight (6:00 PM - 9:30 AM ET + 23h context) dataset ---
  const overnightFrontDays: DailyOvernightBuckets[] = [];
  const overnightAllOutrightDays: DailyOvernightBuckets[] = [];
  const overnightTruncatedDays: string[] = [];
  const overnightZeroDays: ZeroOvernightDay[] = [];

  let lastOvernightFrontExpiryKey = -1;

  for (const sessionDate of sortedDates) {
    const dayAcc = rawBySession.get(sessionDate)!;
    const nextDate = getNextUtcDate(sessionDate);
    const dayOfWeek = new Date(`${sessionDate}T12:00:00Z`).getUTCDay();

    // Guard against truncated file-edge overnight sessions [18:00 ET, 09:30 ET)
    const ovnStartUtc =
      dayAcc.regime === "EST" ? `${sessionDate}T23:00` : `${sessionDate}T22:00`;
    const ovnEndUtc =
      dayAcc.regime === "EST" ? `${nextDate}T14:29` : `${nextDate}T13:29`;
    if (minUtcMinute > ovnStartUtc || maxUtcMinute < ovnEndUtc) {
      overnightTruncatedDays.push(sessionDate);
      continue;
    }

    const nyYear = Number(sessionDate.slice(0, 4));
    const all30 = createZeroBuckets(GLOBEX_THIRTY_MIN_COUNT);
    const all5 = createZeroBuckets(OVERNIGHT_FIVE_MIN_COUNT);

    let bestSymbol = "";
    let bestBuckets: RawGlobexSymbolBuckets | null = null;
    let bestOvnTotal = -1;
    let bestExpiryKey = -1;

    for (const [symbol, symBuckets] of dayAcc.bySymbol) {
      for (let i = 0; i < GLOBEX_THIRTY_MIN_COUNT; i++) {
        all30[i] += symBuckets.thirtyMin[i];
      }
      for (let i = 0; i < OVERNIGHT_FIVE_MIN_COUNT; i++) {
        all5[i] += symBuckets.fiveMin[i];
      }

      const expiryKey = getContractExpiryKey(symbol, nyYear);
      if (expiryKey < lastOvernightFrontExpiryKey) continue;

      const ovnTotal = sumBucketRange(
        symBuckets.thirtyMin,
        0,
        OVERNIGHT_THIRTY_MIN_COUNT,
      );
      if (
        ovnTotal > bestOvnTotal ||
        (ovnTotal === bestOvnTotal && expiryKey > bestExpiryKey)
      ) {
        bestOvnTotal = ovnTotal;
        bestSymbol = symbol;
        bestBuckets = symBuckets;
        bestExpiryKey = expiryKey;
      }
    }

    if (!bestBuckets) {
      for (const [symbol, symBuckets] of dayAcc.bySymbol) {
        const ovnTotal = sumBucketRange(
          symBuckets.thirtyMin,
          0,
          OVERNIGHT_THIRTY_MIN_COUNT,
        );
        const expiryKey = getContractExpiryKey(symbol, nyYear);
        if (ovnTotal > bestOvnTotal) {
          bestOvnTotal = ovnTotal;
          bestSymbol = symbol;
          bestBuckets = symBuckets;
          bestExpiryKey = expiryKey;
        }
      }
    }

    if (!bestBuckets || bestOvnTotal <= 0) continue;
    lastOvernightFrontExpiryKey = Math.max(
      lastOvernightFrontExpiryKey,
      bestExpiryKey,
    );

    if (dayOfWeek === 5 || dayOfWeek === 6) continue;

    // Guard against partial-outage / circuit-breaker freeze nights strictly on 30-min overnight buckets (0..30)
    const zeroBucketIndices: number[] = [];
    for (let i = 0; i < OVERNIGHT_THIRTY_MIN_COUNT; i++) {
      if (bestBuckets.thirtyMin[i] === 0) zeroBucketIndices.push(i);
    }
    if (zeroBucketIndices.length > 0) {
      overnightZeroDays.push({
        sessionDate,
        regime: dayAcc.regime,
        symbol: bestSymbol,
        zeroBucketIndices,
      });
      continue;
    }

    const londonOffsetHours = getLondonOffsetHours(sessionDate, dayAcc.regime);

    overnightFrontDays.push({
      sessionDate,
      dayOfWeek,
      regime: dayAcc.regime,
      season: dayAcc.season,
      londonOffsetHours,
      symbol: bestSymbol,
      thirtyMinBuckets: [...bestBuckets.thirtyMin],
      fiveMinBuckets: [...bestBuckets.fiveMin],
    });
    overnightAllOutrightDays.push({
      sessionDate,
      dayOfWeek,
      regime: dayAcc.regime,
      season: dayAcc.season,
      londonOffsetHours,
      symbol: "ALL_OUTRIGHTS",
      thirtyMinBuckets: all30,
      fiveMinBuckets: all5,
    });
  }

  return {
    frontMonthDays,
    allOutrightDays,
    overnightFrontDays,
    overnightAllOutrightDays,
    stats: {
      totalRows,
      windowOutrightRows,
      spreadRowsSkipped,
      minUtcMinute,
      maxUtcMinute,
      truncatedEdgeDays,
      zeroBucketDays,
      overnight: {
        truncatedEdgeDays: overnightTruncatedDays,
        zeroBucketDays: overnightZeroDays,
        haltRowsSkipped,
      },
    },
  };
}

// ============================================================================
// Stage 2 — Comparison Report & 30-Minute Window Calculations
// ============================================================================

/** Prints the complete EST, per-season, rollover cross-check, and EDT control report. */
function compareVolumes(dataset: ParsedAsiaDataset): void {
  const { frontMonthDays, allOutrightDays, stats } = dataset;

  const estFrontAll = frontMonthDays.filter((d) => d.regime === "EST");
  const estFrontComplete = estFrontAll.filter((d) =>
    isSeasonComplete(d.season, "EST", stats.minUtcMinute, stats.maxUtcMinute),
  );
  const estOutrightsAll = allOutrightDays.filter((d) => d.regime === "EST");
  const estOutrightsComplete = estOutrightsAll.filter((d) =>
    isSeasonComplete(d.season, "EST", stats.minUtcMinute, stats.maxUtcMinute),
  );

  const edtFrontAll = frontMonthDays.filter((d) => d.regime === "EDT");
  const edtFrontComplete = edtFrontAll.filter((d) =>
    isSeasonComplete(d.season, "EDT", stats.minUtcMinute, stats.maxUtcMinute),
  );

  const totalEstFrontVol = estFrontAll.reduce(
    (acc, d) => acc + sumBuckets(d.buckets),
    0,
  );
  const totalEstAllOutrightVol = estOutrightsAll.reduce(
    (acc, d) => acc + sumBuckets(d.buckets),
    0,
  );
  const frontSharePct =
    totalEstAllOutrightVol > 0
      ? (totalEstFrontVol / totalEstAllOutrightVol) * 100
      : 0;

  console.log(
    "==========================================================================",
  );
  console.log(
    "MNQ ASIA SESSION VOLUME ANALYSIS (7:00-9:30 PM AMERICA/NEW_YORK)",
  );
  console.log(
    "==========================================================================",
  );
  console.log("1. DATASET SUMMARY");
  console.log(
    `  UTC Range              : ${stats.minUtcMinute}Z -> ${stats.maxUtcMinute}Z`,
  );
  console.log(
    `  Total CSV Rows Scanned : ${stats.totalRows.toLocaleString("en-US")}`,
  );
  console.log(
    `  Outright Rows in Window: ${stats.windowOutrightRows.toLocaleString("en-US")}`,
  );
  console.log(
    `  Calendar Spreads Skipped: ${stats.spreadRowsSkipped.toLocaleString("en-US")}`,
  );
  console.log(
    `  Clean Active Evenings  : ${frontMonthDays.length} total (${estFrontAll.length} EST, ${edtFrontAll.length} EDT)`,
  );
  console.log(
    `  Truncated Edge Days    : ${stats.truncatedEdgeDays.length === 0 ? "None" : stats.truncatedEdgeDays.join(", ")}`,
  );
  console.log(
    `  Zero-Bucket Outage Days: ${
      stats.zeroBucketDays.length === 0
        ? "None"
        : stats.zeroBucketDays
            .map(
              (d) =>
                `${d.nyDate} (${d.regime}, ${d.symbol}: [${d.buckets.join(", ")}])`,
            )
            .join("; ")
    }`,
  );
  console.log(
    `  EST Front-Month Share  : ${frontSharePct.toFixed(2)}% of total EST outright volume`,
  );

  console.log(
    "\n==========================================================================",
  );
  console.log(
    "2. PRIMARY RESULTS — EST (FALL/WINTER: 7:00 PM NY = 9:00 AM TOKYO)",
  );
  console.log(
    "==========================================================================",
  );

  printComparisonBlock(
    "EST Front-Month Proxy — Complete Seasons Only",
    estFrontComplete,
  );
  printComparisonBlock(
    "EST Front-Month Proxy — All EST Days (incl. partial seasons)",
    estFrontAll,
  );
  printComparisonBlock(
    "EST All-Outrights Cross-Check — Complete Seasons Only",
    estOutrightsComplete,
  );

  // Per-season breakdown
  const estSeasonMap = new Map<string, DailyAsiaBuckets[]>();
  for (const d of estFrontAll) {
    let arr = estSeasonMap.get(d.season);
    if (!arr) {
      arr = [];
      estSeasonMap.set(d.season, arr);
    }
    arr.push(d);
  }

  console.log("\nPer-Season EST Breakdown (Front-Month Proxy):");
  console.log(
    "  Season     | Status   | Days |   Avg 7-8 |   Avg 8-9 | Win (1h) |  Diff % | Avg 7-8:30 | Avg 8-9:30 | Win (1.5h) |  Diff %",
  );
  console.log(
    "  -----------+----------+------+-----------+-----------+----------+---------+------------+------------+------------+--------",
  );

  let completeSeasonsCount = 0;
  let wins7_8Complete = 0;
  let wins7_830Complete = 0;

  for (const season of Array.from(estSeasonMap.keys()).sort()) {
    const sDays = estSeasonMap.get(season)!;
    const complete = isSeasonComplete(
      season,
      "EST",
      stats.minUtcMinute,
      stats.maxUtcMinute,
    );
    const a7_8 = getAverageVolume7To8(sDays);
    const a8_9 = getAverageVolume8To9(sDays);
    const a7_830 = getAverageVolume7To8_30(sDays);
    const a8_930 = getAverageVolume8To9_30(sDays);

    const p1 = a8_9 > 0 ? ((a7_8 - a8_9) / a8_9) * 100 : 0;
    const p15 = a8_930 > 0 ? ((a7_830 - a8_930) / a8_930) * 100 : 0;
    const w1 = a7_8 >= a8_9 ? "7-8" : "8-9";
    const w15 = a7_830 >= a8_930 ? "7-8:30" : "8-9:30";

    if (complete) {
      completeSeasonsCount++;
      if (a7_8 >= a8_9) wins7_8Complete++;
      if (a7_830 >= a8_930) wins7_830Complete++;
    }

    console.log(
      `  ${season.padEnd(10)} | ${(complete ? "Complete" : "PARTIAL").padEnd(8)} | ${String(sDays.length).padStart(4)} | ${fmtInt(a7_8).padStart(9)} | ${fmtInt(a8_9).padStart(9)} | ${w1.padEnd(8)} | ${fmtPct(p1).padStart(7)} | ${fmtInt(a7_830).padStart(10)} | ${fmtInt(a8_930).padStart(10)} | ${w15.padEnd(10)} | ${fmtPct(p15).padStart(7)}`,
    );
  }

  console.log(
    `\n  Season Consistency (Complete EST Seasons): 7-8 won ${wins7_8Complete}/${completeSeasonsCount} | 7-8:30 won ${wins7_830Complete}/${completeSeasonsCount}`,
  );

  printBucketProfile(
    "EST 30-Minute Bucket Profile (Front-Month Proxy, Complete Seasons)",
    estFrontComplete,
  );

  console.log(
    "\n==========================================================================",
  );
  console.log(
    "3. CONTROL GROUP — EDT (SPRING/SUMMER: 8:00 PM NY = 9:00 AM TOKYO)",
  );
  console.log(
    "==========================================================================",
  );

  printComparisonBlock(
    "EDT Front-Month Proxy — Complete Seasons Only",
    edtFrontComplete,
  );
  printBucketProfile(
    "EDT 30-Minute Bucket Profile (Front-Month Proxy, Complete Seasons)",
    edtFrontComplete,
  );
}

/** Prints 1h (7-8 vs 8-9) and 1.5h (7-8:30 vs 8-9:30) volume comparisons for a subset. */
function printComparisonBlock(title: string, days: DailyAsiaBuckets[]): void {
  const avg7_8 = getAverageVolume7To8(days);
  const avg8_9 = getAverageVolume8To9(days);
  const avg7_830 = getAverageVolume7To8_30(days);
  const avg8_930 = getAverageVolume8To9_30(days);

  const diff1h = avg7_8 - avg8_9;
  const pct1h = avg8_9 > 0 ? (diff1h / avg8_9) * 100 : 0;
  const winner1h = avg7_8 >= avg8_9 ? "7:00-8:00" : "8:00-9:00";

  const diff15h = avg7_830 - avg8_930;
  const pct15h = avg8_930 > 0 ? (diff15h / avg8_930) * 100 : 0;
  const winner15h = avg7_830 >= avg8_930 ? "7:00-8:30" : "8:00-9:30";

  console.log(`\n${title} (N = ${days.length} evenings)`);
  console.log(
    `  1.0h | 7:00-8:00: ${fmtInt(avg7_8).padStart(8)} vs 8:00-9:00: ${fmtInt(avg8_9).padStart(8)} | Winner: ${winner1h} (${fmtInt(Math.abs(diff1h))}, ${fmtPct(pct1h)} vs 8-9)`,
  );
  console.log(
    `  1.5h | 7:00-8:30: ${fmtInt(avg7_830).padStart(8)} vs 8:00-9:30: ${fmtInt(avg8_930).padStart(8)} | Winner: ${winner15h} (${fmtInt(Math.abs(diff15h))}, ${fmtPct(pct15h)} vs 8-9:30)`,
  );
}

/** Computes average evening volume for 7:00-8:00 PM ET. */
function getAverageVolume7To8(days: DailyAsiaBuckets[]): number {
  if (days.length === 0) return 0;
  let total = 0;
  for (const d of days) {
    total += d.buckets[0] + d.buckets[1];
  }
  return total / days.length;
}

/** Computes average evening volume for 8:00-9:00 PM ET. */
function getAverageVolume8To9(days: DailyAsiaBuckets[]): number {
  if (days.length === 0) return 0;
  let total = 0;
  for (const d of days) {
    total += d.buckets[2] + d.buckets[3];
  }
  return total / days.length;
}

/** Computes average evening volume for 7:00-8:30 PM ET. */
function getAverageVolume7To8_30(days: DailyAsiaBuckets[]): number {
  if (days.length === 0) return 0;
  let total = 0;
  for (const d of days) {
    total += d.buckets[0] + d.buckets[1] + d.buckets[2];
  }
  return total / days.length;
}

/** Computes average evening volume for 8:00-9:30 PM ET. */
function getAverageVolume8To9_30(days: DailyAsiaBuckets[]): number {
  if (days.length === 0) return 0;
  let total = 0;
  for (const d of days) {
    total += d.buckets[2] + d.buckets[3] + d.buckets[4];
  }
  return total / days.length;
}

/** Prints an ASCII bar chart of average volume across all five 30-minute ET buckets. */
function printBucketProfile(title: string, days: DailyAsiaBuckets[]): void {
  const avgs = getAverageBucketVolumes(days);
  const labels = [
    "7:00-7:30 PM",
    "7:30-8:00 PM",
    "8:00-8:30 PM",
    "8:30-9:00 PM",
    "9:00-9:30 PM",
  ];
  const maxVal = Math.max(...avgs, 1);

  console.log(`\n${title} (N = ${days.length} evenings)`);
  for (let i = 0; i < 5; i++) {
    const barLen = Math.round((avgs[i] / maxVal) * 30);
    const bar = "#".repeat(barLen);
    console.log(`  ${labels[i]} : ${fmtInt(avgs[i]).padStart(8)}  ${bar}`);
  }
}

/** Computes the mean volume for each of the five 30-minute ET buckets across days. */
function getAverageBucketVolumes(days: DailyAsiaBuckets[]): ThirtyMinBuckets {
  if (days.length === 0) return [0, 0, 0, 0, 0];
  const sums: ThirtyMinBuckets = [0, 0, 0, 0, 0];
  for (const d of days) {
    for (let i = 0; i < 5; i++) {
      sums[i] += d.buckets[i];
    }
  }
  return [
    sums[0] / days.length,
    sums[1] / days.length,
    sums[2] / days.length,
    sums[3] / days.length,
    sums[4] / days.length,
  ];
}

// ============================================================================
// Stage 3 — 5-, 10-, and 15-Minute Interval Volume Tables (7:00-9:30 PM ET)
// ============================================================================

/** Prints a side-by-side table of average 5-minute interval volume for complete EST and EDT seasons. */
function printFiveMinIntervals(dataset: ParsedAsiaDataset): void {
  printIntervalTable(4, 5, dataset, getFiveMinIntervalVolumes);
}

/** Computes the mean volume for each of the 30 five-minute intervals (7:00-9:30 PM ET) across days. */
function getFiveMinIntervalVolumes(days: DailyAsiaBuckets[]): FiveMinBuckets {
  if (days.length === 0) return createZeroFiveMinBuckets();
  const sums = createZeroFiveMinBuckets();
  for (const d of days) {
    for (let i = 0; i < FIVE_MIN_BUCKET_COUNT; i++) {
      sums[i] += d.fiveMinBuckets[i];
    }
  }
  return sums.map((s) => s / days.length);
}

/** Prints a side-by-side table of average 10-minute interval volume for complete EST and EDT seasons. */
function printTenMinIntervals(dataset: ParsedAsiaDataset): void {
  printIntervalTable(5, 10, dataset, getTenMinIntervalVolumes);
}

/** Computes the mean volume for each of the 15 ten-minute intervals (7:00-9:30 PM ET) across days. */
function getTenMinIntervalVolumes(days: DailyAsiaBuckets[]): number[] {
  const fiveMin = getFiveMinIntervalVolumes(days);
  const result: number[] = [];
  for (let i = 0; i < FIVE_MIN_BUCKET_COUNT; i += 2) {
    result.push(fiveMin[i] + fiveMin[i + 1]);
  }
  return result;
}

/** Prints a side-by-side table of average 15-minute interval volume for complete EST and EDT seasons. */
function printFifteenMinIntervals(dataset: ParsedAsiaDataset): void {
  printIntervalTable(6, 15, dataset, getFifteenMinIntervalVolumes);
}

/** Computes the mean volume for each of the 10 fifteen-minute intervals (7:00-9:30 PM ET) across days. */
function getFifteenMinIntervalVolumes(days: DailyAsiaBuckets[]): number[] {
  const fiveMin = getFiveMinIntervalVolumes(days);
  const result: number[] = [];
  for (let i = 0; i < FIVE_MIN_BUCKET_COUNT; i += 3) {
    result.push(fiveMin[i] + fiveMin[i + 1] + fiveMin[i + 2]);
  }
  return result;
}

/** Prints a formatted EST/EDT side-by-side table for any interval size dividing 30 minutes (5, 10, 15). */
function printIntervalTable(
  sectionNum: number,
  intervalMinutes: number,
  dataset: ParsedAsiaDataset,
  getIntervalVolumes: (days: DailyAsiaBuckets[]) => number[],
): void {
  const { frontMonthDays, stats } = dataset;

  const estComplete = frontMonthDays.filter(
    (d) =>
      d.regime === "EST" &&
      isSeasonComplete(d.season, "EST", stats.minUtcMinute, stats.maxUtcMinute),
  );
  const edtComplete = frontMonthDays.filter(
    (d) =>
      d.regime === "EDT" &&
      isSeasonComplete(d.season, "EDT", stats.minUtcMinute, stats.maxUtcMinute),
  );

  const estAvgs = getIntervalVolumes(estComplete);
  const edtAvgs = getIntervalVolumes(edtComplete);
  const rowsPerHalfHour = 30 / intervalMinutes;

  const estHeader = `EST Avg Vol (N=${estComplete.length})`;
  const edtHeader = `EDT Avg Vol (N=${edtComplete.length})`;
  const divider = `  ----------------+${"-".repeat(estHeader.length + 2)}+${"-".repeat(edtHeader.length + 2)}`;

  console.log(
    "\n==========================================================================",
  );
  console.log(
    `${sectionNum}. ${intervalMinutes}-MINUTE INTERVAL VOLUME (7:00-9:30 PM ET, FRONT-MONTH COMPLETE SEASONS)`,
  );
  console.log(
    "==========================================================================",
  );
  console.log(`  ${"Interval (ET)".padEnd(15)} | ${estHeader} | ${edtHeader}`);
  console.log(divider);

  for (let i = 0; i < estAvgs.length; i++) {
    const label = formatIntervalLabel(i, intervalMinutes).padEnd(15);
    const estVal = fmtInt(estAvgs[i]).padStart(estHeader.length);
    const edtVal = fmtInt(edtAvgs[i]).padStart(edtHeader.length);
    console.log(`  ${label} | ${estVal} | ${edtVal}`);

    if ((i + 1) % rowsPerHalfHour === 0 && i < estAvgs.length - 1) {
      console.log(divider);
    }
  }
}

// ============================================================================
// Execution Trigger
// ============================================================================

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
