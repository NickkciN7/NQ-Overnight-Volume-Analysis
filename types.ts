export type TimeRegime = "EST" | "EDT";

/** [19:00-19:30, 19:30-20:00, 20:00-20:30, 20:30-21:00, 21:00-21:30] in America/New_York */
export type ThirtyMinBuckets = [number, number, number, number, number];

/** 30 five-minute buckets covering [19:00-19:05, 19:05-19:10, ..., 21:25-21:30] in America/New_York */
export type FiveMinBuckets = number[];

export interface NyBucketMatch {
  nyDate: string; // "YYYY-MM-DD" in America/New_York
  regime: TimeRegime; // "EST" or "EDT"
  season: string; // e.g. "2019-2020" for EST, "2020" for EDT
  bucketIndex: number; // 0..4 (30-minute bucket index)
  fiveMinIndex: number; // 0..29 (5-minute bucket index)
}

export interface GlobexSessionMatch {
  halt: boolean; // true during CME daily maintenance halt (17:00-17:59 ET)
  sessionDate: string; // "YYYY-MM-DD" of the 6:00 PM ET session open evening
  regime: TimeRegime; // "EST" or "EDT"
  season: string; // e.g. "2019-2020" for EST, "2020" for EDT
  thirtyMinIndex: number; // 0..45 (0 = 6:00-6:30 PM, 30 = 9:00-9:30 AM, 31 = 9:30-10:00 AM, 45 = 4:30-5:00 PM)
  fiveMinIndex: number; // 0..275 (five-minute bucket within 23h Globex day)
}

export interface RawSymbolBuckets {
  thirtyMin: ThirtyMinBuckets;
  fiveMin: FiveMinBuckets;
}

export interface RawEveningAccumulator {
  regime: TimeRegime;
  season: string;
  bySymbol: Map<string, RawSymbolBuckets>;
}

export interface RawGlobexSymbolBuckets {
  thirtyMin: number[]; // length 46 (18:00 -> 17:00 next day ET)
  fiveMin: number[]; // length 186 (18:00 -> 09:30 next day ET overnight 5m buckets)
}

export interface RawGlobexSessionAccumulator {
  regime: TimeRegime;
  season: string;
  bySymbol: Map<string, RawGlobexSymbolBuckets>;
}

export interface DailyAsiaBuckets {
  nyDate: string; // "YYYY-MM-DD" in America/New_York
  regime: TimeRegime; // "EST" (fall/winter) or "EDT" (spring/summer)
  season: string; // e.g. "2019-2020" for EST, "2020" for EDT
  symbol: string; // e.g. "MNQZ6" for frontMonthDays, or "ALL_OUTRIGHTS" for allOutrightDays
  buckets: ThirtyMinBuckets;
  fiveMinBuckets: FiveMinBuckets; // length 30
}

export interface DailyOvernightBuckets {
  sessionDate: string; // "YYYY-MM-DD" of the 6:00 PM ET evening open
  dayOfWeek: number; // 0 = Sun, 1 = Mon, 2 = Tue, 3 = Wed, 4 = Thu
  regime: TimeRegime;
  season: string;
  londonOffsetHours: number; // 5 normally (8 AM London = 3 AM ET), 4 during US/UK DST gap (8 AM London = 4 AM ET)
  symbol: string;
  thirtyMinBuckets: number[]; // length 46 (0..30 = 6:00 PM - 9:30 AM overnight, 31 = 9:30-10:00 AM NY open, 31..45 = RTH+post)
  fiveMinBuckets: number[]; // length 186 (6:00 PM - 9:30 AM ET overnight in 5m bars)
}

export interface ZeroOvernightDay {
  sessionDate: string;
  regime: TimeRegime;
  symbol: string;
  zeroBucketIndices: number[];
}

export interface OvernightStats {
  truncatedEdgeDays: string[];
  zeroBucketDays: ZeroOvernightDay[];
  haltRowsSkipped: number;
}

export interface ParseStats {
  totalRows: number;
  windowOutrightRows: number;
  spreadRowsSkipped: number;
  minUtcMinute: string; // "YYYY-MM-DDTHH:MM"
  maxUtcMinute: string; // "YYYY-MM-DDTHH:MM"
  truncatedEdgeDays: string[];
  zeroBucketDays: DailyAsiaBuckets[];
  overnight: OvernightStats;
}

export interface ParsedAsiaDataset {
  frontMonthDays: DailyAsiaBuckets[]; // Primary: monotonic volume-selected front-month proxy (7:00-9:30 PM)
  allOutrightDays: DailyAsiaBuckets[]; // Cross-check: sum of all outright quarterly contracts (7:00-9:30 PM)
  overnightFrontDays: DailyOvernightBuckets[]; // Full overnight (6:00 PM - 9:30 AM + 23h context), front-month proxy
  overnightAllOutrightDays: DailyOvernightBuckets[]; // Full overnight, sum of all outright contracts
  stats: ParseStats;
}

export interface VolumeCalculators {
  getAverageVolume7To8: (days: DailyAsiaBuckets[]) => number;
  getAverageVolume8To9: (days: DailyAsiaBuckets[]) => number;
  getAverageVolume7To8_30: (days: DailyAsiaBuckets[]) => number;
  getAverageVolume8To9_30: (days: DailyAsiaBuckets[]) => number;
  getAverageBucketVolumes: (days: DailyAsiaBuckets[]) => ThirtyMinBuckets;
  getFiveMinIntervalVolumes: (days: DailyAsiaBuckets[]) => FiveMinBuckets;
}
