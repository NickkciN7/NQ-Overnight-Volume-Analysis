import assert from "node:assert/strict";
import {
  getOvernightFiveMinMean,
  summarizeOvernight30m,
} from "./overnight.js";
import type {
  DailyAsiaBuckets,
  DailyOvernightBuckets,
  ParsedAsiaDataset,
  VolumeCalculators,
} from "./types.js";
import {
  computeMedian,
  createZeroBuckets,
  createZeroFiveMinBuckets,
  FIVE_MIN_BUCKET_COUNT,
  formatDate,
  formatFiveMinLabel,
  formatGlobexThirtyMinLabel,
  getContractExpiryKey,
  getDstTransitionDays,
  getLondonOffsetHours,
  getUkDstTransitionDays,
  GLOBEX_THIRTY_MIN_COUNT,
  isSeasonComplete,
  isUkBstUtc,
  isUsEasternDstUtc,
  mapUtcToGlobexSession,
  mapUtcToNyBucket,
  OVERNIGHT_FIVE_MIN_COUNT,
  OVERNIGHT_THIRTY_MIN_COUNT,
  sumBucketRange,
} from "./utils.js";

/** Verifies US/UK DST rules, bucket boundaries, Globex session mapping, expiry keys, labels, and averaging math. */
export function runSelfChecks(calcs: VolumeCalculators): void {
  // 1. US & UK DST cross-check vs Intl.DateTimeFormat for 2019..2026
  const tzFmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    timeZoneName: "short",
  });
  const ukFmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    timeZoneName: "short",
  });
  const getTzName = (fmt: Intl.DateTimeFormat, isoUtc: string): string | undefined =>
    fmt.formatToParts(new Date(isoUtc)).find((p) => p.type === "timeZoneName")?.value;

  for (let y = 2019; y <= 2026; y++) {
    const { springDay, fallDay } = getDstTransitionDays(y);
    const marDate = formatDate(y, 3, springDay);
    const novDate = formatDate(y, 11, fallDay);

    assert.equal(
      isUsEasternDstUtc(y, 3, springDay, 6),
      getTzName(tzFmt, `${marDate}T06:30:00Z`) === "EDT",
    );
    assert.equal(
      isUsEasternDstUtc(y, 3, springDay, 7),
      getTzName(tzFmt, `${marDate}T07:30:00Z`) === "EDT",
    );
    assert.equal(
      isUsEasternDstUtc(y, 11, fallDay, 5),
      getTzName(tzFmt, `${novDate}T05:30:00Z`) === "EDT",
    );
    assert.equal(
      isUsEasternDstUtc(y, 11, fallDay, 6),
      getTzName(tzFmt, `${novDate}T06:30:00Z`) === "EDT",
    );

    const uk = getUkDstTransitionDays(y);
    const ukMar = formatDate(y, 3, uk.springDay);
    const ukOct = formatDate(y, 10, uk.fallDay);
    assert.equal(
      isUkBstUtc(y, 3, uk.springDay, 0),
      getTzName(ukFmt, `${ukMar}T00:30:00Z`) === "BST",
    );
    assert.equal(
      isUkBstUtc(y, 3, uk.springDay, 1),
      getTzName(ukFmt, `${ukMar}T01:30:00Z`) === "BST",
    );
    assert.equal(
      isUkBstUtc(y, 10, uk.fallDay, 0),
      getTzName(ukFmt, `${ukOct}T00:30:00Z`) === "BST",
    );
    assert.equal(
      isUkBstUtc(y, 10, uk.fallDay, 1),
      getTzName(ukFmt, `${ukOct}T01:30:00Z`) === "BST",
    );
  }

  // 2. Bucket boundary checks on mapUtcToNyBucket (30-min and 5-min indices)
  assert.deepEqual(mapUtcToNyBucket("2024-11-04T00:00:00.000000000Z"), {
    nyDate: "2024-11-03",
    regime: "EST",
    season: "2024-2025",
    bucketIndex: 0,
    fiveMinIndex: 0,
  });
  assert.equal(mapUtcToNyBucket("2024-11-04T00:04:00.000000000Z")?.fiveMinIndex, 0);
  assert.equal(mapUtcToNyBucket("2024-11-04T00:05:00.000000000Z")?.fiveMinIndex, 1);
  assert.equal(mapUtcToNyBucket("2024-11-04T00:29:00.000000000Z")?.bucketIndex, 0);
  assert.equal(mapUtcToNyBucket("2024-11-04T00:30:00.000000000Z")?.bucketIndex, 1);
  assert.equal(mapUtcToNyBucket("2024-11-04T00:59:00.000000000Z")?.fiveMinIndex, 11);
  assert.equal(mapUtcToNyBucket("2024-11-04T01:00:00.000000000Z")?.fiveMinIndex, 12);
  assert.equal(mapUtcToNyBucket("2024-11-04T02:29:00.000000000Z")?.bucketIndex, 4);
  assert.equal(mapUtcToNyBucket("2024-11-04T02:29:00.000000000Z")?.fiveMinIndex, 29);
  assert.equal(mapUtcToNyBucket("2024-11-04T02:30:00.000000000Z"), null);
  assert.equal(mapUtcToNyBucket("2024-11-03T23:59:00.000000000Z"), null);

  assert.deepEqual(mapUtcToNyBucket("2024-10-31T23:00:00.000000000Z"), {
    nyDate: "2024-10-31",
    regime: "EDT",
    season: "2024",
    bucketIndex: 0,
    fiveMinIndex: 0,
  });
  assert.deepEqual(mapUtcToNyBucket("2024-11-01T01:29:00.000000000Z"), {
    nyDate: "2024-10-31",
    regime: "EDT",
    season: "2024",
    bucketIndex: 4,
    fiveMinIndex: 29,
  });
  assert.equal(mapUtcToNyBucket("2024-11-01T01:30:00.000000000Z"), null);

  // 3. Full Globex session mapping & London offset checks
  assert.deepEqual(mapUtcToGlobexSession("2024-11-03T23:00:00.000000000Z"), {
    halt: false,
    sessionDate: "2024-11-03",
    regime: "EST",
    season: "2024-2025",
    thirtyMinIndex: 0,
    fiveMinIndex: 0,
  });
  assert.equal(mapUtcToGlobexSession("2024-11-04T00:00:00Z").thirtyMinIndex, 2); // 7:00 PM EST
  assert.equal(mapUtcToGlobexSession("2024-11-04T05:00:00Z").thirtyMinIndex, 12); // 12:00 AM EST
  assert.equal(mapUtcToGlobexSession("2024-11-04T05:00:00Z").sessionDate, "2024-11-03");
  assert.equal(mapUtcToGlobexSession("2024-11-04T07:00:00Z").thirtyMinIndex, 16); // 2:00 AM EST
  assert.equal(mapUtcToGlobexSession("2024-11-04T08:00:00Z").thirtyMinIndex, 18); // 3:00 AM EST
  assert.equal(mapUtcToGlobexSession("2024-11-04T14:00:00Z").thirtyMinIndex, 30); // 9:00 AM EST
  assert.equal(mapUtcToGlobexSession("2024-11-04T14:30:00Z").thirtyMinIndex, 31); // 9:30 AM EST
  assert.equal(mapUtcToGlobexSession("2024-11-04T21:59:00Z").thirtyMinIndex, 45); // 4:59 PM EST
  assert.equal(mapUtcToGlobexSession("2024-11-04T22:00:00Z").halt, true); // 5:00 PM EST halt

  assert.equal(getLondonOffsetHours("2024-10-28", "EDT"), 4); // US EDT, UK GMT gap week
  assert.equal(getLondonOffsetHours("2024-10-21", "EDT"), 5); // Both DST
  assert.equal(getLondonOffsetHours("2024-11-04", "EST"), 5); // Both Standard

  // 4. Interval label & median checks
  assert.equal(formatFiveMinLabel(0), "7:00-7:05 PM");
  assert.equal(formatFiveMinLabel(11), "7:55-8:00 PM");
  assert.equal(formatFiveMinLabel(12), "8:00-8:05 PM");
  assert.equal(formatFiveMinLabel(29), "9:25-9:30 PM");
  assert.equal(formatGlobexThirtyMinLabel(0), "6:00-6:30 PM");
  assert.equal(formatGlobexThirtyMinLabel(11), "11:30 PM-12:00 AM");
  assert.equal(formatGlobexThirtyMinLabel(12), "12:00-12:30 AM");
  assert.equal(formatGlobexThirtyMinLabel(18), "3:00-3:30 AM");
  assert.equal(formatGlobexThirtyMinLabel(31), "9:30-10:00 AM");
  assert.equal(computeMedian([10, 2, 8]), 8);
  assert.equal(computeMedian([10, 2, 8, 4]), 6);

  // 5. Contract expiry key (including 2019->2020 decade rollover) & average arithmetic
  assert.equal(getContractExpiryKey("MNQZ9", 2019), 201912);
  assert.equal(getContractExpiryKey("MNQH0", 2019), 202003);
  assert.ok(getContractExpiryKey("MNQZ9", 2019) < getContractExpiryKey("MNQH0", 2019));

  const fiveMinDay1 = createZeroFiveMinBuckets();
  fiveMinDay1[0] = 1;
  fiveMinDay1[6] = 2;
  fiveMinDay1[12] = 4;
  fiveMinDay1[18] = 6;
  fiveMinDay1[24] = 5;

  const fiveMinDay2 = createZeroFiveMinBuckets();
  fiveMinDay2[0] = 3;
  fiveMinDay2[6] = 4;
  fiveMinDay2[12] = 5;
  fiveMinDay2[18] = 7;
  fiveMinDay2[24] = 9;

  const fixture: DailyAsiaBuckets[] = [
    {
      nyDate: "2024-11-03",
      regime: "EST",
      season: "2024-2025",
      symbol: "MNQZ4",
      buckets: [1, 2, 4, 6, 5],
      fiveMinBuckets: fiveMinDay1,
    },
    {
      nyDate: "2024-11-04",
      regime: "EST",
      season: "2024-2025",
      symbol: "MNQZ4",
      buckets: [3, 4, 5, 7, 9],
      fiveMinBuckets: fiveMinDay2,
    },
  ];
  assert.equal(calcs.getAverageVolume7To8(fixture), 5);
  assert.equal(calcs.getAverageVolume8To9(fixture), 11);
  assert.equal(calcs.getAverageVolume7To8_30(fixture), 9.5);
  assert.equal(calcs.getAverageVolume8To9_30(fixture), 18);

  const avg5 = calcs.getFiveMinIntervalVolumes(fixture);
  assert.equal(avg5.length, FIVE_MIN_BUCKET_COUNT);
  assert.equal(avg5[0], 2);
  assert.equal(avg5[6], 3);
  assert.equal(avg5[12], 4.5);
  assert.equal(avg5[18], 6.5);
  assert.equal(avg5[24], 7);

  // 6. Overnight summary arithmetic check on synthetic fixture
  const ovn1Buckets = createZeroBuckets(GLOBEX_THIRTY_MIN_COUNT);
  const ovn2Buckets = createZeroBuckets(GLOBEX_THIRTY_MIN_COUNT);
  ovn1Buckets[0] = 100;
  ovn1Buckets[18] = 300;
  ovn2Buckets[0] = 200;
  ovn2Buckets[18] = 600;
  const ovnFixture: DailyOvernightBuckets[] = [
    {
      sessionDate: "2024-11-03",
      dayOfWeek: 0,
      regime: "EST",
      season: "2024-2025",
      londonOffsetHours: 5,
      symbol: "MNQZ4",
      thirtyMinBuckets: ovn1Buckets,
      fiveMinBuckets: createZeroBuckets(OVERNIGHT_FIVE_MIN_COUNT),
    },
    {
      sessionDate: "2024-11-04",
      dayOfWeek: 1,
      regime: "EST",
      season: "2024-2025",
      londonOffsetHours: 5,
      symbol: "MNQZ4",
      thirtyMinBuckets: ovn2Buckets,
      fiveMinBuckets: createZeroBuckets(OVERNIGHT_FIVE_MIN_COUNT),
    },
  ];
  const ovnSum = summarizeOvernight30m(ovnFixture);
  assert.equal(ovnSum.mean[0], 150);
  assert.equal(ovnSum.median[18], 450);
  assert.ok(Math.abs(ovnSum.avgDayOvernightSharePct[0] - 25) < 1e-9);
  assert.ok(Math.abs(ovnSum.avgDayOvernightSharePct[18] - 75) < 1e-9);
  assert.equal(getOvernightFiveMinMean(ovnFixture).length, OVERNIGHT_FIVE_MIN_COUNT);
}

/** Verifies dataset invariants for both Asia (7:00-9:30 PM) and full overnight (6:00 PM-9:30 AM) datasets. */
export function runPostParseChecks(
  dataset: ParsedAsiaDataset,
  calcs: VolumeCalculators,
): void {
  const {
    frontMonthDays,
    allOutrightDays,
    overnightFrontDays,
    overnightAllOutrightDays,
    stats,
  } = dataset;

  // --- Asia 7:00-9:30 PM invariants ---
  assert.equal(frontMonthDays.length, allOutrightDays.length);

  for (let i = 0; i < frontMonthDays.length; i++) {
    const front = frontMonthDays[i];
    const all = allOutrightDays[i];
    assert.equal(front.nyDate, all.nyDate);
    assert.equal(front.fiveMinBuckets.length, FIVE_MIN_BUCKET_COUNT);
    assert.equal(all.fiveMinBuckets.length, FIVE_MIN_BUCKET_COUNT);

    // No Friday (5) or Saturday (6) NY evenings (CME Globex closed)
    const dow = new Date(`${front.nyDate}T12:00:00Z`).getUTCDay();
    assert.ok(dow !== 5 && dow !== 6, `Unexpected Fri/Sat evening: ${front.nyDate}`);

    for (let b = 0; b < 5; b++) {
      assert.ok(
        front.buckets[b] <= all.buckets[b],
        `Front-month exceeded all-outright on ${front.nyDate} bucket ${b}`,
      );

      // Every group of six 5-minute buckets must sum exactly to its parent 30-minute bucket
      let frontSum5 = 0;
      let allSum5 = 0;
      for (let j = b * 6; j < b * 6 + 6; j++) {
        frontSum5 += front.fiveMinBuckets[j];
        allSum5 += all.fiveMinBuckets[j];
      }
      assert.equal(
        frontSum5,
        front.buckets[b],
        `Front-month 5m sum mismatch on ${front.nyDate} 30m bucket ${b}`,
      );
      assert.equal(
        allSum5,
        all.buckets[b],
        `All-outright 5m sum mismatch on ${all.nyDate} 30m bucket ${b}`,
      );
    }
  }

  // Additive bucket identities on EST days
  const estDays = frontMonthDays.filter((d) => d.regime === "EST");
  const bucketAvgs = calcs.getAverageBucketVolumes(estDays);
  assert.ok(
    Math.abs(
      calcs.getAverageVolume7To8_30(estDays) -
        calcs.getAverageVolume7To8(estDays) -
        bucketAvgs[2],
    ) < 1e-6,
  );
  assert.ok(
    Math.abs(
      calcs.getAverageVolume8To9_30(estDays) -
        calcs.getAverageVolume8To9(estDays) -
        bucketAvgs[4],
    ) < 1e-6,
  );

  // Sum of 30 averaged 5-min buckets matches sum of 5 averaged 30-min buckets for EST & EDT complete
  for (const regime of ["EST", "EDT"] as const) {
    const completeDays = frontMonthDays.filter(
      (d) =>
        d.regime === regime &&
        isSeasonComplete(d.season, regime, stats.minUtcMinute, stats.maxUtcMinute),
    );
    const totalFrom30m = calcs
      .getAverageBucketVolumes(completeDays)
      .reduce((a, b) => a + b, 0);
    const totalFrom5m = calcs
      .getFiveMinIntervalVolumes(completeDays)
      .reduce((a, b) => a + b, 0);
    assert.ok(
      Math.abs(totalFrom5m - totalFrom30m) < 1e-6,
      `5m vs 30m average total mismatch for ${regime}`,
    );
  }

  // --- Full Overnight (6:00 PM - 9:30 AM) invariants ---
  assert.equal(overnightFrontDays.length, overnightAllOutrightDays.length);

  for (let i = 0; i < overnightFrontDays.length; i++) {
    const front = overnightFrontDays[i];
    const all = overnightAllOutrightDays[i];
    assert.equal(front.sessionDate, all.sessionDate);
    assert.equal(front.thirtyMinBuckets.length, GLOBEX_THIRTY_MIN_COUNT);
    assert.equal(all.thirtyMinBuckets.length, GLOBEX_THIRTY_MIN_COUNT);
    assert.equal(front.fiveMinBuckets.length, OVERNIGHT_FIVE_MIN_COUNT);
    assert.equal(all.fiveMinBuckets.length, OVERNIGHT_FIVE_MIN_COUNT);
    assert.ok(
      front.dayOfWeek >= 0 && front.dayOfWeek <= 4,
      `Unexpected Fri/Sat overnight session: ${front.sessionDate}`,
    );

    for (let b = 0; b < GLOBEX_THIRTY_MIN_COUNT; b++) {
      assert.ok(
        front.thirtyMinBuckets[b] <= all.thirtyMinBuckets[b],
        `Overnight front-month exceeded all-outright on ${front.sessionDate} bucket ${b}`,
      );
    }

    for (let b = 0; b < OVERNIGHT_THIRTY_MIN_COUNT; b++) {
      assert.ok(
        front.thirtyMinBuckets[b] > 0,
        `Unexpected zero overnight bucket on ${front.sessionDate} bucket ${b}`,
      );
      let frontSum5 = 0;
      let allSum5 = 0;
      for (let j = b * 6; j < b * 6 + 6; j++) {
        frontSum5 += front.fiveMinBuckets[j];
        allSum5 += all.fiveMinBuckets[j];
      }
      assert.equal(
        frontSum5,
        front.thirtyMinBuckets[b],
        `Overnight front 5m sum mismatch on ${front.sessionDate} bucket ${b}`,
      );
      assert.equal(
        allSum5,
        all.thirtyMinBuckets[b],
        `Overnight all 5m sum mismatch on ${all.sessionDate} bucket ${b}`,
      );
    }
  }

  // Average per-day overnight % share across 31 overnight buckets must sum to 100%
  for (const regime of ["EST", "EDT"] as const) {
    const completeOvn = overnightFrontDays.filter(
      (d) =>
        d.regime === regime &&
        isSeasonComplete(d.season, regime, stats.minUtcMinute, stats.maxUtcMinute),
    );
    const summary = summarizeOvernight30m(completeOvn);
    const pctSum = sumBucketRange(
      summary.avgDayOvernightSharePct,
      0,
      OVERNIGHT_THIRTY_MIN_COUNT,
    );
    assert.ok(
      Math.abs(pctSum - 100) < 1e-6,
      `Overnight share % sum mismatch for ${regime}: ${pctSum}`,
    );
  }
}
