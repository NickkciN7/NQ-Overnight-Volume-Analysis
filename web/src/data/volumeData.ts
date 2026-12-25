export type SessionZoneId =
  | "globex-open"
  | "asia"
  | "post-asia"
  | "pre-london"
  | "london"
  | "post-london"
  | "pre-ny"
  | "ny-open";

export type YearFilterId = "all" | "2019" | "2020" | "2021" | "2022" | "2023" | "2024" | "2025" | "2026";

export interface SessionZoneMeta {
  id: SessionZoneId;
  label: string;
  shortLabel: string;
  range: string;
  color: string;
}

export interface BucketMeta {
  index: number;
  window: string;
  shortTick?: string;
  zone: SessionZoneId;
  context: string;
}

export interface RegimeSeriesData {
  label: string;
  n: number;
  partial: boolean;
  ovnTotal: number;
  dayTotal: number;
  mean: number[]; // length 32 (0..30 overnight + 31 NY open)
  med: number[];
  pct: number[];
}

export interface YearPreset {
  id: YearFilterId;
  label: string;
  shortLabel: string;
  est: RegimeSeriesData;
  edt: RegimeSeriesData;
}

export interface OvernightBucketRow {
  index: number;
  window: string;
  shortTick?: string;
  zone: SessionZoneId;
  estAvg: number;
  estMed: number;
  estPct: number;
  edtAvg: number;
  edtMed: number;
  edtPct: number;
  context: string;
  highlight?: "peak" | "trough" | "reference";
}

export interface SessionBlockRow {
  zone: SessionZoneId;
  label: string;
  window: string;
  hours: number;
  estPerHr: number;
  estSharePct: number;
  edtPerHr: number;
  edtSharePct: number;
}

export interface SeasonTrendPoint {
  key: string;
  yearId: YearFilterId;
  regime: "est" | "edt";
  label: string;
  shortTick: string;
  n: number;
  complete: boolean;
  asiaHr: number;
  ldnHr: number;
  asiaToLdnRatio: number;
  asiaDayPct: number;
  ldnDayPct: number;
  ovnDayPct: number;
  asiaOvnPct: number;
  ldnOvnPct: number;
}

export interface SundayVsWeekdayRow {
  window: string;
  note?: string;
  estSun: number;
  estMonThu: number;
  edtSun: number;
  edtMonThu: number;
}

export interface LondonDstRow {
  window: string;
  estAligned5h: number;
  edtAligned5h: number;
  edtGap4h: number;
  highlight?: boolean;
}

export const DATASET_META = {
  symbol: "MNQ.FUT (Front-Month Proxy)",
  source: "Databento GLBX.MDP3 ohlcv-1m",
  dateRange: "2019-05-05 to 2026-11-22",
  estCompleteN: 621,
  edtCompleteN: 1183,
  estSunN: 123,
  estMonThuN: 498,
  edtSunN: 237,
  edtMonThuN: 946,
  edtAlignedN: 1061,
  edtGapN: 122,
} as const;

export const YEAR_FILTER_IDS: YearFilterId[] = ["all","2019","2020","2021","2022","2023","2024","2025","2026"];

export const SESSION_ZONES: Record<SessionZoneId, SessionZoneMeta> = {
  "globex-open": { id: "globex-open", label: "Globex Open", shortLabel: "6–7p", range: "6:00–7:00 PM", color: "#f59e0b" },
  asia: { id: "asia", label: "Asia Main", shortLabel: "Asia", range: "7:00–9:30 PM", color: "#3b82f6" },
  "post-asia": { id: "post-asia", label: "Post-Asia", shortLabel: "Post-Asia", range: "9:30 PM–2:00 AM", color: "#64748b" },
  "pre-london": { id: "pre-london", label: "Pre-London", shortLabel: "Pre-LDN", range: "2:00–3:00 AM", color: "#a855f7" },
  london: { id: "london", label: "London Open", shortLabel: "London", range: "3:00–5:00 AM", color: "#10b981" },
  "post-london": { id: "post-london", label: "Post-London", shortLabel: "Post-LDN", range: "5:00–7:00 AM", color: "#14b8a6" },
  "pre-ny": { id: "pre-ny", label: "Pre-NY / Macro", shortLabel: "Pre-NY", range: "7:00–9:30 AM", color: "#ec4899" },
  "ny-open": { id: "ny-open", label: "NY RTH Open", shortLabel: "NY Open", range: "9:30–10:00 AM", color: "#ef4444" },
};

export const BUCKET_META: BucketMeta[] = [
  {
    "index": 0,
    "window": "6:00–6:30 PM",
    "shortTick": "6p",
    "zone": "globex-open",
    "context": "Globex open (Sunday ~2x Mon–Thu; 6:00–6:05 burst)"
  },
  {
    "index": 1,
    "window": "6:30–7:00 PM",
    "zone": "globex-open",
    "context": "Post-open lull before Tokyo"
  },
  {
    "index": 2,
    "window": "7:00–7:30 PM",
    "shortTick": "7p",
    "zone": "asia",
    "context": "Tokyo 9:00 AM cash open (EST)"
  },
  {
    "index": 3,
    "window": "7:30–8:00 PM",
    "zone": "asia",
    "context": "Post-Tokyo lull (EST) / pre-Tokyo (EDT)"
  },
  {
    "index": 4,
    "window": "8:00–8:30 PM",
    "shortTick": "8p",
    "zone": "asia",
    "context": "Asia peak — 8:00 mark + HK fut (EST) / Tokyo 9 AM (EDT)"
  },
  {
    "index": 5,
    "window": "8:30–9:00 PM",
    "zone": "asia",
    "context": "HK & Shanghai 9:30 AM cash open (EST)"
  },
  {
    "index": 6,
    "window": "9:00–9:30 PM",
    "zone": "asia",
    "context": "Post-open fade (EST) / HK futures 9:15 (EDT)"
  },
  {
    "index": 7,
    "window": "9:30–10:00 PM",
    "shortTick": "9:30p",
    "zone": "post-asia",
    "context": "Tokyo lunch (EST) / HK & Shanghai 9:30 AM open (EDT)"
  },
  {
    "index": 8,
    "window": "10:00–10:30 PM",
    "zone": "post-asia",
    "context": "Post-Asia slowdown"
  },
  {
    "index": 9,
    "window": "10:30–11:00 PM",
    "zone": "post-asia",
    "context": "Tokyo lunch (EDT) / pre-HK lunch (EST)"
  },
  {
    "index": 10,
    "window": "11:00–11:30 PM",
    "zone": "post-asia",
    "context": "HK & Shanghai midday lunch begins (EST)"
  },
  {
    "index": 11,
    "window": "11:30 PM–12:00 AM",
    "zone": "post-asia",
    "context": "EST 24h trough — HK & Shanghai midday lunch"
  },
  {
    "index": 12,
    "window": "12:00–12:30 AM",
    "shortTick": "12a",
    "zone": "post-asia",
    "context": "HK/Shanghai 1 PM reopen (EST) / lunch starts (EDT)"
  },
  {
    "index": 13,
    "window": "12:30–1:00 AM",
    "zone": "post-asia",
    "context": "EDT 24h trough — HK & Shanghai midday lunch"
  },
  {
    "index": 14,
    "window": "1:00–1:30 AM",
    "zone": "post-asia",
    "context": "Tokyo close (EST) / HK/Shanghai 1 PM reopen (EDT)"
  },
  {
    "index": 15,
    "window": "1:30–2:00 AM",
    "zone": "post-asia",
    "context": "Late Asia / pre-Europe transition"
  },
  {
    "index": 16,
    "window": "2:00–2:30 AM",
    "shortTick": "2a",
    "zone": "pre-london",
    "context": "Pre-London step-up (8 AM CET / 7 AM UK desks)"
  },
  {
    "index": 17,
    "window": "2:30–3:00 AM",
    "zone": "pre-london",
    "context": "Brief calm before London cash bell"
  },
  {
    "index": 18,
    "window": "3:00–3:30 AM",
    "shortTick": "3a",
    "zone": "london",
    "context": "London 8:00 AM / Frankfurt 9:00 AM cash open"
  },
  {
    "index": 19,
    "window": "3:30–4:00 AM",
    "zone": "london",
    "context": "London open follow-through"
  },
  {
    "index": 20,
    "window": "4:00–4:30 AM",
    "shortTick": "4a",
    "zone": "london",
    "context": "US 4:00 AM equity pre-market (+ London in DST gap)"
  },
  {
    "index": 21,
    "window": "4:30–5:00 AM",
    "zone": "london",
    "context": "London open cooling"
  },
  {
    "index": 22,
    "window": "5:00–5:30 AM",
    "shortTick": "5a",
    "zone": "post-london",
    "context": "Post-London European mid-morning"
  },
  {
    "index": 23,
    "window": "5:30–6:00 AM",
    "zone": "post-london",
    "context": "Post-London lull trough"
  },
  {
    "index": 24,
    "window": "6:00–6:30 AM",
    "shortTick": "6a",
    "zone": "post-london",
    "context": "Early US desk arrivals begin"
  },
  {
    "index": 25,
    "window": "6:30–7:00 AM",
    "zone": "post-london",
    "context": "US pre-market build-up"
  },
  {
    "index": 26,
    "window": "7:00–7:30 AM",
    "shortTick": "7a",
    "zone": "pre-ny",
    "context": "Pre-NY ramp (US desks & corporate earnings)"
  },
  {
    "index": 27,
    "window": "7:30–8:00 AM",
    "zone": "pre-ny",
    "context": "Steady pre-NY build"
  },
  {
    "index": 28,
    "window": "8:00–8:30 AM",
    "shortTick": "8a",
    "zone": "pre-ny",
    "context": "NY pre-market liquidity surge"
  },
  {
    "index": 29,
    "window": "8:30–9:00 AM",
    "zone": "pre-ny",
    "context": "8:30 AM US Tier-1 macro data (CPI/NFP/GDP)"
  },
  {
    "index": 30,
    "window": "9:00–9:30 AM",
    "shortTick": "9a",
    "zone": "pre-ny",
    "context": "Final 30m into NY cash bell"
  },
  {
    "index": 31,
    "window": "9:30–10:00 AM",
    "zone": "ny-open",
    "context": "NY RTH cash open (shown for scale)"
  }
];

export const YEAR_PRESETS: Record<YearFilterId, YearPreset> = {
  "2019": {
    "id": "2019",
    "label": "2019 (EST 2019–20 / EDT 2019*)",
    "shortLabel": "2019",
    "est": {
      "label": "EST 2019–2020",
      "n": 88,
      "partial": false,
      "ovnTotal": 96733,
      "dayTotal": 290950,
      "mean": [3027, 2827, 3342, 2762, 3468, 3477, 2865, 2695, 2252, 1906, 1531, 1344, 1656, 1627, 1983, 1603, 3059, 2635, 4715, 4262, 4023, 3269, 3097, 2891, 3103, 2932, 3449, 3847, 4587, 5936, 6565, 32657],
      "med": [1729, 1253, 2101, 1530, 2104, 2165, 1721, 1068, 1036, 843, 662, 713, 867, 954, 1093, 855, 1782, 1363, 3089, 2335, 2174, 1640, 1588, 1408, 1664, 1397, 1899, 1810, 2473, 3676, 4320, 26610],
      "pct": [3.3, 2.78, 3.67, 2.91, 3.68, 3.92, 2.87, 2.62, 2.16, 1.65, 1.33, 1.26, 1.6, 1.77, 2.09, 1.64, 3.35, 2.8, 5.4, 4.27, 4.04, 3.06, 3.11, 2.87, 3.18, 2.81, 3.44, 3.63, 4.77, 6.8, 7.22, 44.9]
    },
    "edt": {
      "label": "EDT 2019 (May–Nov)*",
      "n": 129,
      "partial": true,
      "ovnTotal": 44248,
      "dayTotal": 196253,
      "mean": [1044, 542, 469, 740, 1514, 1026, 1357, 1490, 993, 844, 684, 570, 534, 523, 630, 685, 1282, 1062, 2367, 1743, 1834, 1578, 1762, 1679, 1616, 1477, 1714, 2120, 2685, 3548, 4135, 24907],
      "med": [726, 370, 348, 566, 1199, 772, 909, 1252, 837, 661, 489, 441, 328, 374, 515, 527, 999, 826, 1915, 1526, 1512, 1148, 1228, 1150, 1243, 1132, 1266, 1433, 1956, 2745, 3356, 23342],
      "pct": [2.56, 1.23, 1.16, 1.71, 3.54, 2.4, 2.92, 3.46, 2.35, 1.94, 1.63, 1.27, 1.1, 1.12, 1.45, 1.58, 2.92, 2.35, 5.29, 3.89, 4.17, 3.48, 3.8, 3.56, 3.43, 3.17, 3.66, 4.37, 6.04, 8.64, 9.81, 65.54]
    }
  },
  "2020": {
    "id": "2020",
    "label": "2020 (EST 2020–21 / EDT 2020)",
    "shortLabel": "2020",
    "est": {
      "label": "EST 2020–2021",
      "n": 93,
      "partial": false,
      "ovnTotal": 250543,
      "dayTotal": 913259,
      "mean": [6574, 5373, 7634, 6134, 8133, 7895, 6720, 6315, 6069, 5823, 4948, 4596, 5407, 5375, 5359, 5094, 7233, 6983, 11842, 9717, 9076, 7952, 7517, 7665, 7982, 8581, 10294, 9679, 12259, 17267, 19049, 109814],
      "med": [5575, 4140, 6038, 5152, 6052, 5884, 5143, 4531, 4428, 3296, 2853, 2959, 3818, 4059, 4193, 3192, 4919, 4613, 9217, 7077, 7345, 6012, 4719, 5526, 5762, 6013, 8146, 7313, 9608, 13468, 15566, 108081],
      "pct": [3.07, 2.32, 3.34, 2.59, 3.31, 3.28, 2.7, 2.44, 2.39, 2.16, 1.85, 1.66, 2.15, 2.16, 2.08, 1.92, 2.82, 2.66, 4.87, 3.89, 3.54, 3.08, 2.8, 2.92, 3.19, 3.25, 3.99, 3.82, 4.97, 6.81, 7.97, 55.72]
    },
    "edt": {
      "label": "EDT 2020",
      "n": 166,
      "partial": false,
      "ovnTotal": 228983,
      "dayTotal": 709089,
      "mean": [5061, 3798, 3954, 4434, 7853, 6552, 8092, 7910, 6366, 5582, 4966, 4427, 3987, 4080, 5475, 5855, 7917, 6064, 11758, 9631, 10122, 8294, 7769, 7559, 7744, 7448, 8439, 9036, 10711, 13824, 14275, 68192],
      "med": [4193, 3263, 3379, 3766, 7399, 5695, 7261, 7099, 5518, 4635, 4254, 3716, 3541, 3247, 4716, 5077, 7241, 5474, 11669, 8546, 8954, 7138, 6925, 6918, 7293, 6489, 7572, 7643, 9417, 12143, 12815, 64858],
      "pct": [2.34, 1.75, 1.79, 2.01, 3.56, 2.91, 3.58, 3.52, 2.79, 2.4, 2.14, 1.89, 1.7, 1.73, 2.3, 2.46, 3.44, 2.62, 5.23, 4.2, 4.4, 3.61, 3.39, 3.27, 3.34, 3.21, 3.6, 3.89, 4.68, 6, 6.27, 31.5]
    }
  },
  "2021": {
    "id": "2021",
    "label": "2021 (EST 2021–22 / EDT 2021)",
    "shortLabel": "2021",
    "est": {
      "label": "EST 2021–2022",
      "n": 89,
      "partial": false,
      "ovnTotal": 366725,
      "dayTotal": 1357520,
      "mean": [9879, 7302, 9632, 8580, 10950, 11082, 8618, 7969, 7222, 7527, 6613, 5401, 6948, 7075, 7805, 7343, 11811, 9841, 21924, 16358, 15738, 12787, 12125, 11192, 11780, 11874, 13989, 14592, 18316, 28856, 25598, 160839],
      "med": [6322, 4871, 6941, 5570, 8300, 9991, 7274, 6070, 5391, 5631, 4853, 4281, 5410, 5457, 6528, 6007, 9670, 8534, 18781, 14073, 14196, 10935, 9933, 9398, 9887, 10317, 12636, 11462, 15094, 24219, 23253, 160387],
      "pct": [2.8, 2.01, 2.74, 2.23, 2.91, 3.02, 2.32, 2.11, 1.85, 1.86, 1.67, 1.42, 1.86, 1.96, 2.17, 1.98, 3.06, 2.59, 5.83, 4.32, 4.28, 3.43, 3.26, 3, 3.24, 3.28, 3.86, 3.93, 5.16, 8.24, 7.61, 53.15]
    },
    "edt": {
      "label": "EDT 2021",
      "n": 170,
      "partial": false,
      "ovnTotal": 191744,
      "dayTotal": 843521,
      "mean": [3565, 2336, 2622, 3183, 5977, 4574, 5461, 6208, 4688, 3760, 3437, 2725, 2222, 2373, 4052, 3836, 5757, 4930, 10713, 8029, 8504, 6025, 5976, 5642, 6009, 6254, 8079, 8128, 11554, 18568, 16557, 117467],
      "med": [3053, 2001, 2139, 2732, 5110, 3740, 4262, 5362, 3725, 3173, 2640, 2046, 1704, 1794, 2937, 3300, 5043, 4084, 9232, 6507, 7144, 4966, 5160, 4929, 5056, 5406, 7091, 6791, 9978, 14850, 14796, 114326],
      "pct": [1.96, 1.24, 1.37, 1.72, 3.23, 2.32, 2.75, 3.23, 2.44, 1.92, 1.74, 1.34, 1.09, 1.17, 2.04, 2.01, 2.9, 2.52, 5.63, 4.05, 4.44, 3.07, 3.1, 2.98, 3.14, 3.36, 4.22, 4.21, 6.14, 9.81, 8.86, 66.05]
    }
  },
  "2022": {
    "id": "2022",
    "label": "2022 (EST 2022–23 / EDT 2022)",
    "shortLabel": "2022",
    "est": {
      "label": "EST 2022–2023",
      "n": 88,
      "partial": false,
      "ovnTotal": 271044,
      "dayTotal": 1069430,
      "mean": [6568, 4058, 5490, 4770, 5885, 6145, 4638, 4615, 4349, 3581, 3214, 2828, 3795, 4073, 4012, 4035, 6939, 6289, 13392, 10641, 11611, 9521, 8630, 8124, 8680, 9079, 11605, 11505, 16717, 39785, 26469, 132128],
      "med": [5226, 3517, 4937, 4064, 5043, 5186, 3737, 3469, 3398, 3047, 2633, 2258, 3212, 3299, 3362, 3753, 6568, 5552, 12925, 10181, 10619, 8450, 7887, 7356, 7797, 7934, 10649, 11031, 15652, 24366, 21638, 138537],
      "pct": [2.54, 1.55, 2.1, 1.81, 2.25, 2.3, 1.72, 1.69, 1.56, 1.32, 1.18, 1.04, 1.38, 1.5, 1.49, 1.52, 2.61, 2.32, 5.11, 4.06, 4.41, 3.63, 3.25, 3.06, 3.26, 3.4, 4.38, 4.34, 6.2, 13.6, 9.43, 49.77]
    },
    "edt": {
      "label": "EDT 2022",
      "n": 169,
      "partial": false,
      "ovnTotal": 354208,
      "dayTotal": 1364742,
      "mean": [7373, 4618, 4768, 5892, 9697, 8077, 8498, 9214, 7523, 6496, 5908, 5386, 4748, 4818, 6913, 7594, 11045, 9476, 20229, 15883, 16274, 12717, 12151, 11515, 12090, 12090, 14426, 15264, 19374, 35334, 28816, 160550],
      "med": [5680, 3841, 4008, 5071, 8471, 7441, 7635, 8339, 6768, 5858, 5508, 4642, 3913, 4068, 6290, 6968, 10180, 8868, 18815, 14933, 15570, 11737, 11251, 10682, 11036, 10673, 12993, 13796, 18337, 26664, 25933, 159216],
      "pct": [2.1, 1.3, 1.35, 1.66, 2.75, 2.3, 2.4, 2.6, 2.11, 1.84, 1.67, 1.5, 1.31, 1.35, 1.96, 2.14, 3.11, 2.66, 5.72, 4.46, 4.66, 3.6, 3.44, 3.28, 3.44, 3.44, 4.12, 4.34, 5.54, 9.7, 8.14, 47.62]
    }
  },
  "2023": {
    "id": "2023",
    "label": "2023 (EST 2023–24 / EDT 2023)",
    "shortLabel": "2023",
    "est": {
      "label": "EST 2023–2024",
      "n": 88,
      "partial": false,
      "ovnTotal": 230997,
      "dayTotal": 1049183,
      "mean": [6147, 3802, 5124, 4417, 5237, 4895, 3799, 3132, 2903, 2775, 2365, 2078, 2732, 3228, 3864, 3929, 5978, 5223, 10422, 8579, 10270, 7430, 7070, 6492, 7171, 7989, 10625, 9811, 14311, 34383, 24817, 135910],
      "med": [5198, 3373, 4457, 3553, 4224, 3797, 3230, 2716, 2632, 2433, 2024, 1905, 2544, 3017, 3271, 3245, 5354, 4941, 9574, 8343, 9945, 6824, 6195, 6210, 6176, 7174, 10016, 9565, 14363, 25734, 23411, 137475],
      "pct": [2.81, 1.71, 2.27, 1.91, 2.29, 2.12, 1.64, 1.39, 1.29, 1.22, 1.03, 0.93, 1.21, 1.42, 1.69, 1.72, 2.65, 2.29, 4.51, 3.77, 4.44, 3.19, 3.05, 2.83, 3.11, 3.44, 4.66, 4.32, 6.33, 14.06, 10.67, 60.25]
    },
    "edt": {
      "label": "EDT 2023",
      "n": 170,
      "partial": false,
      "ovnTotal": 229969,
      "dayTotal": 1044743,
      "mean": [5307, 2928, 3042, 3211, 5783, 4366, 4900, 5631, 4308, 3389, 3147, 3177, 2775, 2734, 3734, 4352, 6233, 5097, 11087, 9452, 10882, 8086, 7715, 7362, 7548, 7556, 9783, 10021, 13871, 29744, 22746, 129135],
      "med": [3719, 2240, 2425, 2919, 5004, 3721, 4284, 5037, 3789, 3100, 2727, 2531, 2236, 2374, 3503, 3894, 5837, 4668, 9894, 8085, 10051, 7117, 6541, 6339, 6814, 6817, 8802, 8924, 12656, 22336, 20531, 131767],
      "pct": [2.37, 1.26, 1.33, 1.44, 2.58, 1.91, 2.18, 2.5, 1.89, 1.49, 1.37, 1.37, 1.21, 1.2, 1.67, 1.92, 2.77, 2.24, 4.95, 4.11, 4.72, 3.52, 3.34, 3.18, 3.29, 3.29, 4.24, 4.38, 6.03, 12.43, 9.81, 57.75]
    }
  },
  "2024": {
    "id": "2024",
    "label": "2024 (EST 2024–25 / EDT 2024)",
    "shortLabel": "2024",
    "est": {
      "label": "EST 2024–2025",
      "n": 88,
      "partial": false,
      "ovnTotal": 358579,
      "dayTotal": 1439102,
      "mean": [12353, 8777, 10263, 9386, 10408, 9739, 8102, 6801, 6949, 5991, 5253, 4730, 6450, 5727, 6429, 6594, 9526, 8741, 15366, 12205, 14230, 9979, 10069, 9392, 10524, 11257, 16033, 15059, 18372, 36944, 36931, 182454],
      "med": [9183, 6860, 8322, 7371, 7684, 7270, 6690, 5647, 5786, 4588, 4273, 4267, 4802, 4899, 5218, 5271, 8119, 7210, 13100, 9748, 12216, 8518, 8138, 7488, 8842, 9478, 13630, 12204, 15551, 27246, 32939, 177057],
      "pct": [3.53, 2.43, 2.83, 2.54, 2.87, 2.65, 2.23, 1.84, 1.88, 1.64, 1.45, 1.34, 1.72, 1.57, 1.8, 1.79, 2.62, 2.43, 4.25, 3.36, 3.97, 2.77, 2.81, 2.54, 2.95, 3.13, 4.41, 4.15, 5.13, 10.5, 10.85, 54.53]
    },
    "edt": {
      "label": "EDT 2024",
      "n": 169,
      "partial": false,
      "ovnTotal": 298515,
      "dayTotal": 1331188,
      "mean": [7646, 4776, 5572, 5589, 8575, 7017, 7414, 7577, 6403, 5153, 4858, 4753, 3984, 4226, 5409, 6576, 8970, 7482, 12858, 10616, 13060, 9826, 9277, 8268, 8699, 9311, 11802, 11792, 16099, 36426, 28500, 162390],
      "med": [5603, 3616, 4293, 4493, 7111, 5575, 5663, 5766, 5097, 3878, 3840, 3568, 2871, 3029, 4146, 4982, 6542, 6130, 10989, 9340, 11662, 8858, 8233, 7110, 7882, 8049, 10665, 10507, 14119, 27447, 25270, 154775],
      "pct": [2.65, 1.64, 1.9, 1.89, 2.81, 2.29, 2.35, 2.41, 2.02, 1.66, 1.59, 1.53, 1.27, 1.33, 1.72, 1.99, 2.86, 2.46, 4.38, 3.58, 4.47, 3.37, 3.17, 2.79, 2.95, 3.15, 4.07, 4.01, 5.52, 12.23, 9.95, 58.6]
    }
  },
  "2025": {
    "id": "2025",
    "label": "2025 (EST 2025–26 / EDT 2025)",
    "shortLabel": "2025",
    "est": {
      "label": "EST 2025–2026",
      "n": 87,
      "partial": false,
      "ovnTotal": 487222,
      "dayTotal": 1866654,
      "mean": [18371, 13236, 17526, 13939, 17738, 15584, 14075, 11990, 11713, 11065, 10131, 8151, 9487, 9492, 11164, 10263, 12418, 10627, 19252, 14911, 16978, 14678, 13773, 12372, 13821, 14237, 18710, 19260, 21822, 37014, 43425, 229330],
      "med": [15397, 10522, 16378, 12187, 14297, 12120, 12394, 9808, 8405, 9074, 7730, 6622, 7471, 7607, 8723, 8993, 10400, 9032, 17853, 12143, 15134, 11822, 10871, 10341, 12254, 11536, 15771, 15619, 18898, 29785, 39007, 232942],
      "pct": [3.87, 2.74, 3.6, 2.86, 3.6, 3.15, 2.85, 2.46, 2.37, 2.22, 2.03, 1.66, 1.93, 1.93, 2.31, 2.09, 2.53, 2.18, 3.95, 3.07, 3.44, 2.91, 2.76, 2.52, 2.78, 2.85, 3.8, 3.81, 4.45, 7.83, 9.44, 51.31]
    },
    "edt": {
      "label": "EDT 2025",
      "n": 169,
      "partial": false,
      "ovnTotal": 375781,
      "dayTotal": 1509161,
      "mean": [14645, 9199, 10591, 9340, 14205, 11136, 10918, 9936, 8670, 7158, 7230, 6210, 6556, 5712, 7283, 7758, 9868, 9332, 15718, 12822, 15366, 11320, 10228, 9243, 11525, 12106, 15356, 15424, 19015, 30057, 31854, 172094],
      "med": [10290, 7187, 8571, 7330, 11354, 9160, 8644, 8116, 7484, 6270, 5698, 5111, 4874, 4424, 5860, 5996, 8617, 8002, 12936, 10126, 13155, 9523, 8903, 7514, 9012, 9240, 12247, 12464, 14690, 21961, 28170, 168873],
      "pct": [3.94, 2.44, 2.73, 2.46, 3.77, 2.9, 2.88, 2.64, 2.32, 1.93, 1.9, 1.63, 1.67, 1.47, 1.93, 2.02, 2.65, 2.55, 4.14, 3.41, 4.18, 3.05, 2.77, 2.49, 2.93, 3.09, 3.95, 4.02, 5.1, 8.21, 8.84, 50.54]
    }
  },
  "2026": {
    "id": "2026",
    "label": "2026 (EST Nov '26* / EDT 2026)",
    "shortLabel": "2026",
    "est": {
      "label": "EST Nov 1–22, 2026*",
      "n": 15,
      "partial": true,
      "ovnTotal": 1322957,
      "dayTotal": 3989283,
      "mean": [58443, 48447, 53441, 50930, 76840, 58378, 52840, 43936, 41579, 39027, 34749, 30434, 35589, 31914, 30737, 26849, 32884, 31962, 40062, 29406, 41984, 29378, 27360, 24254, 26549, 28220, 44477, 44102, 51649, 82973, 73567, 412508],
      "med": [52842, 51653, 49030, 44827, 72074, 59074, 55352, 46368, 38532, 38934, 37499, 28855, 34229, 30552, 28159, 26651, 32776, 28529, 37074, 27025, 38500, 28203, 26617, 22764, 24916, 24089, 38458, 42618, 47423, 85322, 69637, 409231],
      "pct": [4.45, 3.66, 3.97, 3.76, 5.71, 4.37, 3.95, 3.26, 3.1, 2.96, 2.63, 2.26, 2.6, 2.42, 2.35, 2.07, 2.52, 2.45, 3.04, 2.26, 3.25, 2.2, 2.06, 1.81, 2.01, 2.15, 3.29, 3.3, 3.92, 6.62, 5.62, 32.01]
    },
    "edt": {
      "label": "EDT 2026 (Mar–Nov)",
      "n": 170,
      "partial": false,
      "ovnTotal": 753276,
      "dayTotal": 2415092,
      "mean": [25486, 17814, 19637, 22619, 42030, 30495, 31952, 28179, 24178, 20235, 18403, 17647, 15960, 14634, 18403, 18958, 21621, 18321, 23511, 18564, 27537, 20321, 18951, 17157, 18336, 18740, 25991, 25356, 32773, 46390, 53077, 288744],
      "med": [21232, 15822, 16921, 18864, 39781, 28338, 30866, 25784, 22985, 18351, 17161, 15943, 14585, 13294, 17040, 17254, 20902, 16417, 22190, 17439, 26048, 17727, 17401, 15663, 17201, 16795, 24149, 23574, 30685, 38660, 51051, 299651],
      "pct": [3.45, 2.36, 2.55, 2.93, 5.53, 3.95, 4.17, 3.65, 3.12, 2.64, 2.38, 2.28, 2.05, 1.89, 2.4, 2.45, 2.83, 2.41, 3.15, 2.51, 3.66, 2.69, 2.55, 2.31, 2.5, 2.53, 3.5, 3.42, 4.52, 6.36, 7.27, 39.18]
    }
  },
  "all": {
    "id": "all",
    "label": "All Complete (2019–2026)",
    "shortLabel": "All",
    "est": {
      "label": "EST Complete (2019–2026)",
      "n": 621,
      "partial": false,
      "ovnTotal": 294001,
      "dayTotal": 1138219,
      "mean": [8955, 6464, 8411, 7124, 8815, 8391, 6963, 6211, 5916, 5520, 4860, 4160, 5208, 5225, 5793, 5543, 8129, 7188, 13833, 10946, 11680, 9359, 8884, 8297, 8997, 9411, 12079, 11939, 15168, 28493, 26036, 140090],
      "med": [6515, 4387, 5956, 4935, 6125, 6041, 5060, 4562, 4205, 3640, 3151, 2867, 3818, 3865, 4309, 4232, 6705, 5769, 11611, 9210, 10227, 7630, 7208, 6958, 7463, 7672, 10552, 10015, 14083, 20473, 23252, 139863],
      "pct": [3.13, 2.22, 2.94, 2.41, 2.99, 2.93, 2.33, 2.08, 1.93, 1.73, 1.51, 1.33, 1.7, 1.76, 1.95, 1.81, 2.81, 2.47, 4.85, 3.82, 4.01, 3.15, 3, 2.82, 3.1, 3.17, 4.07, 4, 5.29, 9.67, 9.02, 52.83]
    },
    "edt": {
      "label": "EDT Complete (2020–2026)",
      "n": 1183,
      "partial": false,
      "ovnTotal": 347909,
      "dayTotal": 1318630,
      "mean": [9885, 6505, 7181, 7766, 13471, 10334, 11049, 10679, 8888, 7405, 6858, 6341, 5755, 5517, 7332, 7855, 10210, 8680, 15133, 12148, 14549, 10949, 10303, 9541, 10286, 10509, 13427, 13588, 17650, 30094, 28017, 157218],
      "med": [6125, 3985, 4272, 4661, 8128, 6309, 7044, 7200, 5949, 4865, 4640, 4031, 3586, 3545, 5052, 5533, 7782, 6636, 12944, 10357, 12107, 9176, 8760, 7981, 8539, 8585, 10873, 11083, 14586, 22311, 23165, 144499],
      "pct": [2.69, 1.71, 1.86, 2.02, 3.46, 2.65, 2.9, 2.93, 2.38, 1.98, 1.83, 1.65, 1.47, 1.45, 2, 2.14, 2.94, 2.5, 4.74, 3.76, 4.36, 3.27, 3.11, 2.9, 3.08, 3.15, 3.96, 4.04, 5.36, 9.26, 8.45, 50.23]
    }
  }
};

export const SEASON_TREND_POINTS: SeasonTrendPoint[] = [
  {
    "key": "EDT_2019",
    "yearId": "2019",
    "regime": "edt",
    "label": "EDT 2019*",
    "shortTick": "'19",
    "n": 129,
    "complete": false,
    "asiaHr": 2042,
    "ldnHr": 3761,
    "asiaToLdnRatio": 0.54,
    "asiaDayPct": 2.6,
    "ldnDayPct": 3.8,
    "ovnDayPct": 22.5,
    "asiaOvnPct": 11.7,
    "ldnOvnPct": 16.8
  },
  {
    "key": "EST_2019-2020",
    "yearId": "2019",
    "regime": "est",
    "label": "EST 2019-2020",
    "shortTick": "",
    "n": 88,
    "complete": true,
    "asiaHr": 6366,
    "ldnHr": 8134,
    "asiaToLdnRatio": 0.78,
    "asiaDayPct": 5.5,
    "ldnDayPct": 5.6,
    "ovnDayPct": 33.2,
    "asiaOvnPct": 17.1,
    "ldnOvnPct": 16.8
  },
  {
    "key": "EDT_2020",
    "yearId": "2020",
    "regime": "edt",
    "label": "EDT 2020",
    "shortTick": "'20",
    "n": 166,
    "complete": true,
    "asiaHr": 12354,
    "ldnHr": 19902,
    "asiaToLdnRatio": 0.62,
    "asiaDayPct": 4.4,
    "ldnDayPct": 5.6,
    "ovnDayPct": 32.3,
    "asiaOvnPct": 13.9,
    "ldnOvnPct": 17.4
  },
  {
    "key": "EST_2020-2021",
    "yearId": "2020",
    "regime": "est",
    "label": "EST 2020-2021",
    "shortTick": "",
    "n": 93,
    "complete": true,
    "asiaHr": 14606,
    "ldnHr": 19293,
    "asiaToLdnRatio": 0.76,
    "asiaDayPct": 4,
    "ldnDayPct": 4.2,
    "ovnDayPct": 27.4,
    "asiaOvnPct": 15.2,
    "ldnOvnPct": 15.4
  },
  {
    "key": "EDT_2021",
    "yearId": "2021",
    "regime": "edt",
    "label": "EDT 2021",
    "shortTick": "'21",
    "n": 170,
    "complete": true,
    "asiaHr": 8727,
    "ldnHr": 16635,
    "asiaToLdnRatio": 0.52,
    "asiaDayPct": 2.6,
    "ldnDayPct": 3.9,
    "ovnDayPct": 22.7,
    "asiaOvnPct": 11.4,
    "ldnOvnPct": 17.2
  },
  {
    "key": "EST_2021-2022",
    "yearId": "2021",
    "regime": "est",
    "label": "EST 2021-2022",
    "shortTick": "",
    "n": 89,
    "complete": true,
    "asiaHr": 19544,
    "ldnHr": 33404,
    "asiaToLdnRatio": 0.59,
    "asiaDayPct": 3.6,
    "ldnDayPct": 4.9,
    "ovnDayPct": 27,
    "asiaOvnPct": 13.2,
    "ldnOvnPct": 17.9
  },
  {
    "key": "EDT_2022",
    "yearId": "2022",
    "regime": "edt",
    "label": "EDT 2022",
    "shortTick": "'22",
    "n": 169,
    "complete": true,
    "asiaHr": 14773,
    "ldnHr": 32552,
    "asiaToLdnRatio": 0.45,
    "asiaDayPct": 2.7,
    "ldnDayPct": 4.8,
    "ovnDayPct": 26,
    "asiaOvnPct": 10.5,
    "ldnOvnPct": 18.4
  },
  {
    "key": "EST_2022-2023",
    "yearId": "2022",
    "regime": "est",
    "label": "EST 2022-2023",
    "shortTick": "",
    "n": 88,
    "complete": true,
    "asiaHr": 10772,
    "ldnHr": 22582,
    "asiaToLdnRatio": 0.48,
    "asiaDayPct": 2.5,
    "ldnDayPct": 4.2,
    "ovnDayPct": 25.3,
    "asiaOvnPct": 10.2,
    "ldnOvnPct": 17.2
  },
  {
    "key": "EDT_2023",
    "yearId": "2023",
    "regime": "edt",
    "label": "EDT 2023",
    "shortTick": "'23",
    "n": 170,
    "complete": true,
    "asiaHr": 8521,
    "ldnHr": 19754,
    "asiaToLdnRatio": 0.43,
    "asiaDayPct": 2,
    "ldnDayPct": 3.8,
    "ovnDayPct": 22,
    "asiaOvnPct": 9.4,
    "ldnOvnPct": 17.3
  },
  {
    "key": "EST_2023-2024",
    "yearId": "2023",
    "regime": "est",
    "label": "EST 2023-2024",
    "shortTick": "",
    "n": 88,
    "complete": true,
    "asiaHr": 9389,
    "ldnHr": 18350,
    "asiaToLdnRatio": 0.51,
    "asiaDayPct": 2.2,
    "ldnDayPct": 3.5,
    "ovnDayPct": 22,
    "asiaOvnPct": 10.2,
    "ldnOvnPct": 15.9
  },
  {
    "key": "EDT_2024",
    "yearId": "2024",
    "regime": "edt",
    "label": "EDT 2024",
    "shortTick": "'24",
    "n": 169,
    "complete": true,
    "asiaHr": 13667,
    "ldnHr": 23180,
    "asiaToLdnRatio": 0.59,
    "asiaDayPct": 2.6,
    "ldnDayPct": 3.5,
    "ovnDayPct": 22.4,
    "asiaOvnPct": 11.2,
    "ldnOvnPct": 15.8
  },
  {
    "key": "EST_2024-2025",
    "yearId": "2024",
    "regime": "est",
    "label": "EST 2024-2025",
    "shortTick": "",
    "n": 88,
    "complete": true,
    "asiaHr": 19159,
    "ldnHr": 25890,
    "asiaToLdnRatio": 0.74,
    "asiaDayPct": 3.3,
    "ldnDayPct": 3.6,
    "ovnDayPct": 24.9,
    "asiaOvnPct": 13.1,
    "ldnOvnPct": 14.4
  },
  {
    "key": "EDT_2025",
    "yearId": "2025",
    "regime": "edt",
    "label": "EDT 2025",
    "shortTick": "'25",
    "n": 169,
    "complete": true,
    "asiaHr": 22476,
    "ldnHr": 27613,
    "asiaToLdnRatio": 0.81,
    "asiaDayPct": 3.7,
    "ldnDayPct": 3.7,
    "ovnDayPct": 24.9,
    "asiaOvnPct": 14.7,
    "ldnOvnPct": 14.8
  },
  {
    "key": "EST_2025-2026",
    "yearId": "2025",
    "regime": "est",
    "label": "EST 2025-2026",
    "shortTick": "",
    "n": 87,
    "complete": true,
    "asiaHr": 31544,
    "ldnHr": 32909,
    "asiaToLdnRatio": 0.96,
    "asiaDayPct": 4.2,
    "ldnDayPct": 3.5,
    "ovnDayPct": 26.1,
    "asiaOvnPct": 16.1,
    "ldnOvnPct": 13.4
  },
  {
    "key": "EDT_2026",
    "yearId": "2026",
    "regime": "edt",
    "label": "EDT 2026",
    "shortTick": "'26",
    "n": 170,
    "complete": true,
    "asiaHr": 58694,
    "ldnHr": 44966,
    "asiaToLdnRatio": 1.31,
    "asiaDayPct": 6.1,
    "ldnDayPct": 3.7,
    "ovnDayPct": 31.2,
    "asiaOvnPct": 19.1,
    "ldnOvnPct": 12
  },
  {
    "key": "EST_2026-2027",
    "yearId": "2026",
    "regime": "est",
    "label": "EST Nov 2026*",
    "shortTick": "Nov*",
    "n": 15,
    "complete": false,
    "asiaHr": 116972,
    "ldnHr": 70415,
    "asiaToLdnRatio": 1.66,
    "asiaDayPct": 7.3,
    "ldnDayPct": 3.5,
    "ovnDayPct": 33.2,
    "asiaOvnPct": 21.7,
    "ldnOvnPct": 10.8
  }
];

const BLOCK_DEFS: { zone: SessionZoneId; label: string; window: string; from: number; to: number }[] = [
  { zone: "globex-open", label: "Globex Open", window: "6:00–7:00 PM", from: 0, to: 1 },
  { zone: "asia", label: "Asia Main", window: "7:00–9:30 PM", from: 2, to: 6 },
  { zone: "post-asia", label: "Post-Asia", window: "9:30 PM–2:00 AM", from: 7, to: 15 },
  { zone: "pre-london", label: "Pre-London", window: "2:00–3:00 AM", from: 16, to: 17 },
  { zone: "london", label: "London Open", window: "3:00–5:00 AM", from: 18, to: 21 },
  { zone: "post-london", label: "Post-London Lull", window: "5:00–7:00 AM", from: 22, to: 25 },
  { zone: "pre-ny", label: "Pre-NY / US Macro", window: "7:00–9:30 AM", from: 26, to: 30 },
];

export function buildOvernightRows(preset: YearPreset): {
  overnightRows: OvernightBucketRow[];
  nyOpenRow: OvernightBucketRow;
} {
  // Identify dynamic overnight troughs (indices 7..15) and peaks for badges
  let estMinIdx = 7;
  let edtMinIdx = 7;
  for (let i = 8; i <= 15; i++) {
    if (preset.est.mean[i] < preset.est.mean[estMinIdx]) estMinIdx = i;
    if (preset.edt.mean[i] < preset.edt.mean[edtMinIdx]) edtMinIdx = i;
  }

  const allRows: OvernightBucketRow[] = BUCKET_META.map((meta) => {
    const i = meta.index;
    let highlight: OvernightBucketRow["highlight"];
    if (i === 31) highlight = "reference";
    else if (i === estMinIdx || i === edtMinIdx) highlight = "trough";
    else if (i === 4 || i === 18 || i === 20 || i === 29 || i === 30) highlight = "peak";

    return {
      index: i,
      window: meta.window,
      shortTick: meta.shortTick,
      zone: meta.zone,
      estAvg: preset.est.mean[i],
      estMed: preset.est.med[i],
      estPct: preset.est.pct[i],
      edtAvg: preset.edt.mean[i],
      edtMed: preset.edt.med[i],
      edtPct: preset.edt.pct[i],
      context: meta.context,
      highlight,
    };
  });

  return {
    overnightRows: allRows.slice(0, 31),
    nyOpenRow: allRows[31],
  };
}

export function buildSessionBlockRows(preset: YearPreset): SessionBlockRow[] {
  const estOvn = preset.est.ovnTotal || 1;
  const edtOvn = preset.edt.ovnTotal || 1;
  return BLOCK_DEFS.map((b) => {
    const hours = (b.to - b.from + 1) * 0.5;
    let estVol = 0;
    let edtVol = 0;
    for (let i = b.from; i <= b.to; i++) {
      estVol += preset.est.mean[i];
      edtVol += preset.edt.mean[i];
    }
    return {
      zone: b.zone,
      label: b.label,
      window: b.window,
      hours,
      estPerHr: Math.round(estVol / hours),
      estSharePct: Number(((estVol / estOvn) * 100).toFixed(1)),
      edtPerHr: Math.round(edtVol / hours),
      edtSharePct: Number(((edtVol / edtOvn) * 100).toFixed(1)),
    };
  });
}

export const SUNDAY_VS_WEEKDAY_ROWS: SundayVsWeekdayRow[] = [
  { window: "6:00–6:30 PM", note: "Globex open (6:00–6:05 burst: 4,905 Sun vs 2,183 M–T EST)", estSun: 15074, estMonThu: 7444, edtSun: 15776, edtMonThu: 8409 },
  { window: "6:30–7:00 PM", estSun: 9309, estMonThu: 5761, edtSun: 8731, edtMonThu: 5948 },
  { window: "7:00–7:30 PM", estSun: 11113, estMonThu: 7744, edtSun: 9130, edtMonThu: 6693 },
  { window: "8:00–8:30 PM", estSun: 10573, estMonThu: 8380, edtSun: 15229, edtMonThu: 13031 },
  { window: "8:30–9:00 AM", note: "Monday mornings vs Tue–Fri US macro mornings", estSun: 17980, estMonThu: 31090, edtSun: 18437, edtMonThu: 33015 },
];

export const LONDON_DST_ROWS: LondonDstRow[] = [
  { window: "2:00–2:30 AM", estAligned5h: 8129, edtAligned5h: 10418, edtGap4h: 8399 },
  { window: "2:30–3:00 AM", estAligned5h: 7188, edtAligned5h: 8764, edtGap4h: 7951 },
  { window: "3:00–3:30 AM", estAligned5h: 13833, edtAligned5h: 15528, edtGap4h: 11698, highlight: true },
  { window: "3:30–4:00 AM", estAligned5h: 10946, edtAligned5h: 12327, edtGap4h: 10594 },
  { window: "4:00–4:30 AM", estAligned5h: 11680, edtAligned5h: 14017, edtGap4h: 19177, highlight: true },
  { window: "4:30–5:00 AM", estAligned5h: 9359, edtAligned5h: 10578, edtGap4h: 14179 },
  { window: "5:00–5:30 AM", estAligned5h: 8884, edtAligned5h: 9965, edtGap4h: 13247 },
  { window: "5:30–6:00 AM", estAligned5h: 8297, edtAligned5h: 9257, edtGap4h: 12013 },
];
