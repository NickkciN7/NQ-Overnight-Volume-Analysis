# MNQ Asia & Overnight Volume Analysis (`6:00 PM – 9:30 AM ET`)

Empirical study of **MNQ (Micro E-mini Nasdaq-100)** futures volume across:
1. **Asia Session EST Shift (`7:00–9:30 PM ET`)**: Testing whether **7:00 PM NY** (9:00 AM Tokyo in winter) or **8:00 PM NY** ("ICT killzone") trades higher average volume across 1h, 1.5h, 30m, 15m, 10m, and 5m intervals.
2. **Full Overnight Session (`6:00 PM – 9:30 AM ET`)**: Mapping 30-minute volume from the Globex open (`6:00 PM ET`) through Asia, Post-Asia (`9:30 PM – 2:00 AM`), Pre-London (`2:00–3:00 AM`), London (`3:00–5:00 AM`), Post-London (`5:00–7:00 AM`), and Pre-NY / US Macro (`7:00–9:30 AM`).

**Dataset**: Databento `GLBX.MDP3` `ohlcv-1m` (`MNQ.FUT`, `2019-05-05` to `2026-11-22`, `4,069,140` rows; `1,952` clean Asia evenings and `1,948` clean full-overnight sessions; front-month proxy = `98.11%` of EST Asia outright volume and `97.84%` / `97.29%` of EST / EDT overnight outright volume).

---

## Part 1 — Asia Session EST Shift (`7:00–9:30 PM ET`)

### Key Takeaways (Complete Seasons: `N = 622` EST, `N = 1,185` EDT)

| Comparison | **EST** (Winter: 9 AM Tokyo = 7 PM NY) | **EDT** (Summer: 9 AM Tokyo = 8 PM NY) |
|---|---|---|
| **1.0h (`7–8` vs `8–9`)** | **`8–9` wins** (`17,192` vs `15,530`, `7–8` is **-9.67%**) — won **7/7** winters | **`8–9` wins** (`23,790` vs `14,939`, `+59.25%` over `7–8`) |
| **1.5h (`7–8:30` vs `8–9:30`)** | **Dead heat** (`24,339` vs `24,146`, **+0.80%**) — `7–8:30` won last **3/3** full winters | **`8–9:30` wins** (`34,833` vs `28,402`, `+22.64%` over `7–8:30`) |

- **Why `8–9 PM EST` still wins the 1-hour window**: Tokyo's 9:00 AM open *does* pull volume earlier in winter (`8–9`'s lead drops from **+59.3%** in EDT to **+10.7%** in EST), but `7:30–8:00` dips while `8:00–9:00` captures both the `8:00` top-of-hour peak and the Hong Kong / Shanghai opens (`8:15–8:30 PM EST`).
- **Granular peak windows in EST**: Across 5m, 10m, and 15m intervals, volume clusters around three opens—**`8:00–8:15`** (#1), **`8:30–8:45`** (#2, HK/Shanghai cash open), and **`7:00–7:15`** (#3, Tokyo cash open)—with **`8:00–8:05 PM`** as the single highest 5-minute bar in both EST (`1,799`) and EDT (`2,992`).
- **Practical takeaway**: For a **1h** winter session, **`8:00–9:00 PM ET`** has consistently more volume. For a **1.5h** winter session, **`7:00–8:30`** and **`8:00–9:30`** are nearly equal (with `7:00–8:30` slightly stronger in `2023–2026`).

### 30-Minute Volume Profile (Complete Seasons)

| Window (ET) | EST Avg (`N=622`) | EDT Avg (`N=1,185`) | Market Context (EST) |
|---|---:|---:|---|
| **7:00–7:30 PM** | `8,410` | `7,176` | Tokyo 9:00 AM cash open |
| **7:30–8:00 PM** | `7,120` | `7,763` | Post-open lull |
| **8:00–8:30 PM** | **`8,809`** | **`13,463`** | **Peak bucket** (8:00 mark + 8:15 HK futures open) |
| **8:30–9:00 PM** | `8,384` | `10,327` | HK / Shanghai 9:30 AM cash open |
| **9:00–9:30 PM** | `6,954` | `11,044` | Quietest EST bucket (9:15 HK futures in EDT) |

### 15-Minute Interval Volume (Complete Seasons)

| Interval (ET) | EST Avg (`N=622`) | EDT Avg (`N=1,185`) |
|---|---:|---:|
| **7:00–7:15 PM** | `4,495` | `3,751` |
| **7:15–7:30 PM** | `3,915` | `3,425` |
| **7:30–7:45 PM** | `3,517` | `3,629` |
| **7:45–8:00 PM** | `3,604` | `4,134` |
| **8:00–8:15 PM** | **`4,695`** | **`7,498`** |
| **8:15–8:30 PM** | `4,114` | `5,965` |
| **8:30–8:45 PM** | `4,535` | `5,321` |
| **8:45–9:00 PM** | `3,849` | `5,006` |
| **9:00–9:15 PM** | `3,674` | `5,747` |
| **9:15–9:30 PM** | `3,280` | `5,296` |

<details>
<summary><strong>10-Minute Interval Table (15 rows)</strong></summary>

| Interval (ET) | EST Avg (`N=622`) | EDT Avg (`N=1,185`) |
|---|---:|---:|
| 7:00–7:10 PM | `3,212` | `2,616` |
| 7:10–7:20 PM | `2,725` | `2,282` |
| 7:20–7:30 PM | `2,474` | `2,278` |
| 7:30–7:40 PM | `2,441` | `2,459` |
| 7:40–7:50 PM | `2,273` | `2,679` |
| 7:50–8:00 PM | `2,407` | `2,625` |
| **8:00–8:10 PM** | **`3,312`** | **`5,360`** |
| 8:10–8:20 PM | `2,903` | `4,442` |
| 8:20–8:30 PM | `2,594` | `3,661` |
| 8:30–8:40 PM | `3,191` | `3,644` |
| 8:40–8:50 PM | `2,673` | `3,458` |
| 8:50–9:00 PM | `2,519` | `3,224` |
| 9:00–9:10 PM | `2,541` | `4,014` |
| 9:10–9:20 PM | `2,294` | `3,654` |
| 9:20–9:30 PM | `2,119` | `3,376` |

</details>

<details>
<summary><strong>5-Minute Interval Table (30 rows)</strong></summary>

| Interval (ET) | EST Avg (`N=622`) | EDT Avg (`N=1,185`) |
|---|---:|---:|
| 7:00–7:05 PM | `1,781` | `1,398` |
| 7:05–7:10 PM | `1,431` | `1,218` |
| 7:10–7:15 PM | `1,283` | `1,135` |
| 7:15–7:20 PM | `1,441` | `1,147` |
| 7:20–7:25 PM | `1,270` | `1,166` |
| 7:25–7:30 PM | `1,204` | `1,113` |
| 7:30–7:35 PM | `1,274` | `1,298` |
| 7:35–7:40 PM | `1,167` | `1,160` |
| 7:40–7:45 PM | `1,076` | `1,170` |
| 7:45–7:50 PM | `1,197` | `1,509` |
| 7:50–7:55 PM | `1,190` | `1,348` |
| 7:55–8:00 PM | `1,217` | `1,277` |
| **8:00–8:05 PM** | **`1,799`** | **`2,992`** |
| 8:05–8:10 PM | `1,513` | `2,368` |
| 8:10–8:15 PM | `1,383` | `2,138` |
| 8:15–8:20 PM | `1,520` | `2,304` |
| 8:20–8:25 PM | `1,347` | `1,921` |
| 8:25–8:30 PM | `1,247` | `1,741` |
| 8:30–8:35 PM | `1,713` | `1,921` |
| 8:35–8:40 PM | `1,478` | `1,723` |
| 8:40–8:45 PM | `1,344` | `1,677` |
| 8:45–8:50 PM | `1,329` | `1,781` |
| 8:50–8:55 PM | `1,277` | `1,658` |
| 8:55–9:00 PM | `1,242` | `1,566` |
| 9:00–9:05 PM | `1,374` | `2,154` |
| 9:05–9:10 PM | `1,167` | `1,860` |
| 9:10–9:15 PM | `1,133` | `1,734` |
| 9:15–9:20 PM | `1,161` | `1,920` |
| 9:20–9:25 PM | `1,095` | `1,759` |
| 9:25–9:30 PM | `1,023` | `1,617` |

</details>

<details>
<summary><strong>Per-Season EST Breakdown &amp; Asia Console Output</strong></summary>

```text
==========================================================================
MNQ ASIA SESSION VOLUME ANALYSIS (7:00-9:30 PM AMERICA/NEW_YORK)
==========================================================================
1. DATASET SUMMARY
  UTC Range              : 2019-05-05T22:03Z -> 2026-11-22T23:59Z
  Total CSV Rows Scanned : 4,069,140
  Outright Rows in Window: 409,831
  Calendar Spreads Skipped: 3,991
  Clean Active Evenings  : 1952 total (637 EST, 1315 EDT)
  Truncated Edge Days    : None
  Zero-Bucket Outage Days: 2020-06-30 (EDT, MNQU0: [0, 0, 3275, 3205, 4096])
  EST Front-Month Share  : 98.11% of total EST outright volume

EST Front-Month Proxy — Complete Seasons Only (N = 622 evenings)
  1.0h | 7:00-8:00:   15,530 vs 8:00-9:00:   17,192 | Winner: 8:00-9:00 (1,662, -9.67% vs 8-9)
  1.5h | 7:00-8:30:   24,339 vs 8:00-9:30:   24,146 | Winner: 7:00-8:30 (193, +0.80% vs 8-9:30)

EST All-Outrights Cross-Check — Complete Seasons Only (N = 622 evenings)
  1.0h | 7:00-8:00:   15,889 vs 8:00-9:00:   17,573 | Winner: 8:00-9:00 (1,683, -9.58% vs 8-9)
  1.5h | 7:00-8:30:   24,882 vs 8:00-9:30:   24,674 | Winner: 7:00-8:30 (208, +0.84% vs 8-9:30)

Per-Season EST Breakdown (Front-Month Proxy):
  Season     | Status   | Days |   Avg 7-8 |   Avg 8-9 | Win (1h) |  Diff % | Avg 7-8:30 | Avg 8-9:30 | Win (1.5h) |  Diff %
  -----------+----------+------+-----------+-----------+----------+---------+------------+------------+------------+--------
  2019-2020  | Complete |   88 |     6,104 |     6,945 | 8-9      | -12.11% |      9,572 |      9,810 | 8-9:30     |  -2.43%
  2020-2021  | Complete |   93 |    13,768 |    16,028 | 8-9      | -14.10% |     21,901 |     22,748 | 8-9:30     |  -3.72%
  2021-2022  | Complete |   89 |    18,218 |    22,045 | 8-9      | -17.36% |     29,174 |     30,663 | 8-9:30     |  -4.85%
  2022-2023  | Complete |   88 |    10,260 |    12,031 | 8-9      | -14.72% |     16,145 |     16,669 | 8-9:30     |  -3.14%
  2023-2024  | Complete |   88 |     9,542 |    10,132 | 8-9      |  -5.83% |     14,779 |     13,931 | 7-8:30     |  +6.08%
  2024-2025  | Complete |   88 |    19,649 |    20,147 | 8-9      |  -2.47% |     30,057 |     28,249 | 7-8:30     |  +6.40%
  2025-2026  | Complete |   88 |    31,240 |    33,030 | 8-9      |  -5.42% |     48,829 |     46,958 | 7-8:30     |  +3.98%
  2026-2027  | PARTIAL  |   15 |   104,371 |   135,218 | 8-9      | -22.81% |    181,211 |    188,058 | 8-9:30     |  -3.64%

  Season Consistency (Complete EST Seasons): 7-8 won 0/7 | 7-8:30 won 3/7
```

</details>

---

## Part 2 — Full Overnight Volume Profile (`6:00 PM – 9:30 AM ET`)

Complete-season overnight front-month proxy (`N = 621` EST, `N = 1,183` EDT; excludes 3 additional overnight outage / COVID limit-down sessions with zero 30m buckets: `2020-03-15`, `2020-03-17`, and `2025-11-27`). The full 15.5-hour overnight accounts for **`25.8%`** (EST) / **`26.4%`** (EDT) of total 23-hour MNQ daily volume.

### Key Overnight Takeaways

- **Globex Open (`6:00–7:00 PM ET`) is heavily Sunday-driven and front-loaded**: Overall `6:00–6:30 PM EST` (`8,955`) edges out `8:00–8:30 PM EST` (`8,815`) *only* because **Sunday opens average ~2× Mon–Thu** (`15,074` vs. `7,444` EST; `15,776` vs. `8,409` EDT), and nearly 30% of that half-hour prints in the first 5 minutes (`6:00–6:05 PM` = `2,722` EST / `2,988` EDT; Sunday = `4,905` / `5,188`). By `6:30–7:00 PM`, volume drops into a quiet pre-Tokyo lull (`6,464` EST / `6,505` EDT).
- **Post-Asia (`9:30 PM – 2:00 AM ET`) is genuinely the deadest stretch of the 24-hour day**:
  - In **EST**, every 30-minute bucket from `9:30 PM` to `2:00 AM` is lower than every bucket in `7:00–9:30 PM`, bottoming at **`11:30 PM – 12:00 AM`** (`4,160`, median `2,867`, `1.33%` of overnight) during the Hong Kong / Shanghai midday lunch break.
  - In **EDT**, **`9:30–10:00 PM`** (`10,679`, median `7,200`) is still active because it marks the **Hong Kong / Shanghai 9:30 AM cash open**. The true post-Asia fade starts at `10:00 PM EDT` and shifts 1 hour later, bottoming at **`12:30–1:00 AM EDT`** (`5,517`, median `3,545`, `1.45%` of overnight).
  - Volume rebounds `+25%` at `12:00 AM EST` / `+33%` at `1:00 AM EDT` right as HK & Shanghai reopen at 1:00 PM local time.
- **Pre-London (`2:00–3:00 AM`) vs. London (`3:00–5:00 AM`)**:
  - `2:00–2:30 AM ET` steps up sharply (`+47%` EST / `+30%` EDT) back to Asia-open volume (`8,129` EST / `10,210` EDT), followed by a brief pause at `2:30–3:00 AM`.
  - **`3:00–3:30 AM ET`** (London 8:00 AM / Frankfurt 9:00 AM cash open) breaks out to `13,833` EST / `15,133` EDT (`~57%` above EST's best Asia bucket).
  - **`4:00–4:30 AM ET`** produces a distinct secondary peak (`11,680` EST / `14,549` EDT) even in EST, driven by the **4:00 AM ET US equity extended-hours pre-market open** (`4:00–4:05 AM` jumps `+56%` in EST). During the ~3–4 US/UK DST gap weeks/year (mid–late March and late October, `N = 122`), London's open shifts onto `4:00 AM ET`, pushing `4:00–4:30 AM` to **`19,177`**.
- **Post-London (`5:00–9:30 AM ET`) is NOT all less volume**:
  - Volume cools for only ~2 hours (`5:00–7:00 AM`, trough `5:30–6:00 AM` at `8,297` EST / `9,541` EDT) — and even that dip matches or exceeds Asia's peak median (`6,958` vs. `6,125` EST).
  - From `7:00 AM ET` onward, volume climbs steeply: `8:00–8:30 AM` beats London's open, **`8:30–9:00 AM`** peaks at `28,493` EST / `30,094` EDT (Tier-1 US macro releases; `31–33k` Tue–Fri vs. `~18k` Mondays), and **`9:00–9:30 AM`** posts the highest overnight median (`~23.2k`). Just those last 2.5 hours (`7:00–9:30 AM`) account for **`~30–32%`** of total overnight volume.

### Overnight Session Blocks (Hourly Pace & Share of Overnight)

| Session Block (ET) | Hours | EST Avg/Hr | EST % of Ovn | EDT Avg/Hr | EDT % of Ovn |
|---|---:|---:|---:|---:|---:|
| Globex Open (`6:00–7:00 PM`) | `1.0` | `15,419` | `5.2%` | `16,391` | `4.7%` |
| Asia Main (`7:00–9:30 PM`) | `2.5` | `15,882` | `13.5%` | `19,920` | `14.3%` |
| **Post-Asia (`9:30 PM – 2:00 AM`)** | **`4.5`** | **`10,764`** | `16.5%` | **`14,807`** | `19.2%` |
| Pre-London (`2:00–3:00 AM`) | `1.0` | `15,318` | `5.2%` | `18,890` | `5.4%` |
| **London Open (`3:00–5:00 AM`)** | **`2.0`** | **`22,909`** | `15.6%` | **`26,390`** | `15.2%` |
| Post-London Lull (`5:00–7:00 AM`) | `2.0` | `17,794` | `12.1%` | `20,320` | `11.7%` |
| **Pre-NY / US Macro (`7:00–9:30 AM`)** | **`2.5`** | **`37,486`** | **`31.9%`** | **`41,110`** | **`29.5%`** |

### Full Overnight 30-Minute Profile (`6:00 PM – 9:30 AM ET`, Complete Seasons)

| Window (ET) | EST Avg (`N=621`) | EST Med | EST % | EDT Avg (`N=1,183`) | EDT Med | EDT % | Market Context |
|---|---:|---:|---:|---:|---:|---:|---|
| **6:00–6:30 PM** | **`8,955`** | `6,515` | `3.13%` | `9,885` | `6,125` | `2.69%` | Globex open (Sun 2× Mon–Thu) |
| 6:30–7:00 PM | `6,464` | `4,387` | `2.22%` | `6,505` | `3,985` | `1.71%` | Pre-Tokyo lull |
| 7:00–7:30 PM | `8,411` | `5,956` | `2.94%` | `7,181` | `4,272` | `1.86%` | Tokyo 9:00 AM open (EST) |
| 7:30–8:00 PM | `7,124` | `4,935` | `2.41%` | `7,766` | `4,661` | `2.02%` | Post-Tokyo lull (EST) |
| **8:00–8:30 PM** | **`8,815`** | `6,125` | `2.99%` | **`13,471`** | **`8,128`** | `3.46%` | **Asia peak** (8:00 + HK fut EST / Tokyo EDT) |
| 8:30–9:00 PM | `8,391` | `6,041` | `2.93%` | `10,334` | `6,309` | `2.65%` | HK / Shanghai 9:30 AM open (EST) |
| 9:00–9:30 PM | `6,963` | `5,060` | `2.33%` | `11,049` | `7,044` | `2.90%` | Post-open fade (EST) / HK fut 9:15 (EDT) |
| **9:30–10:00 PM** | `6,211` | `4,562` | `2.08%` | **`10,679`** | **`7,200`** | `2.93%` | Tokyo lunch (EST) / **HK & Shanghai open (EDT)** |
| 10:00–10:30 PM | `5,916` | `4,205` | `1.93%` | `8,888` | `5,949` | `2.38%` | Post-Asia slowdown |
| 10:30–11:00 PM | `5,520` | `3,640` | `1.73%` | `7,405` | `4,865` | `1.98%` | Tokyo lunch (EDT) / pre-HK lunch (EST) |
| 11:00–11:30 PM | `4,860` | `3,151` | `1.51%` | `6,858` | `4,640` | `1.83%` | HK & Shanghai lunch begins (EST) |
| **11:30 PM–12:00 AM** | **`4,160`** | **`2,867`** | **`1.33%`** | `6,341` | `4,031` | `1.65%` | **EST 24h trough** (HK/Shanghai lunch) |
| 12:00–12:30 AM | `5,208` | `3,818` | `1.70%` | `5,755` | `3,586` | `1.47%` | HK/Shanghai 1 PM reopen (EST) / lunch starts (EDT) |
| **12:30–1:00 AM** | `5,225` | `3,865` | `1.76%` | **`5,517`** | **`3,545`** | **`1.45%`** | **EDT 24h trough** (HK/Shanghai lunch) |
| 1:00–1:30 AM | `5,793` | `4,309` | `1.95%` | `7,332` | `5,052` | `2.00%` | Tokyo close (EST) / HK/Shanghai 1 PM reopen (EDT) |
| 1:30–2:00 AM | `5,543` | `4,232` | `1.81%` | `7,855` | `5,533` | `2.14%` | Late Asia / pre-Europe transition |
| **2:00–2:30 AM** | `8,129` | `6,705` | `2.81%` | `10,210` | `7,782` | `2.94%` | **Pre-London step-up** (8 AM CET / 7 AM UK) |
| 2:30–3:00 AM | `7,188` | `5,769` | `2.47%` | `8,680` | `6,636` | `2.50%` | Calm before London cash open |
| **3:00–3:30 AM** | **`13,833`** | **`11,611`** | `4.85%` | **`15,133`** | **`12,944`** | `4.74%` | **London 8 AM / Frankfurt 9 AM cash open** |
| 3:30–4:00 AM | `10,946` | `9,210` | `3.82%` | `12,148` | `10,357` | `3.76%` | London open follow-through |
| **4:00–4:30 AM** | **`11,680`** | `10,227` | `4.01%` | **`14,549`** | `12,107` | `4.36%` | **US 4 AM equity pre-market** (+ London in DST gap) |
| 4:30–5:00 AM | `9,359` | `7,630` | `3.15%` | `10,949` | `9,176` | `3.27%` | London open cooling |
| 5:00–5:30 AM | `8,884` | `7,208` | `3.00%` | `10,303` | `8,760` | `3.11%` | Post-London mid-morning |
| **5:30–6:00 AM** | `8,297` | `6,958` | `2.82%` | `9,541` | `7,981` | `2.90%` | **Post-London lull trough** (still matches Asia peak) |
| 6:00–6:30 AM | `8,997` | `7,463` | `3.10%` | `10,286` | `8,539` | `3.08%` | Early US desk arrivals |
| 6:30–7:00 AM | `9,411` | `7,672` | `3.17%` | `10,509` | `8,585` | `3.15%` | US pre-market build-up |
| **7:00–7:30 AM** | `12,079` | `10,552` | `4.07%` | `13,427` | `10,873` | `3.96%` | **Pre-NY ramp** (US desks / earnings) |
| 7:30–8:00 AM | `11,939` | `10,015` | `4.00%` | `13,588` | `11,083` | `4.04%` | Steady pre-NY build |
| **8:00–8:30 AM** | `15,168` | `14,083` | `5.29%` | `17,650` | `14,586` | `5.36%` | **Surpasses London `3:00 AM` peak** |
| **8:30–9:00 AM** | **`28,493`** | `20,473` | **`9.67%`** | **`30,094`** | `22,311` | **`9.26%`** | **Overnight peak** (8:30 AM US Tier-1 macro data) |
| **9:00–9:30 AM** | **`26,036`** | **`23,252`** | `9.02%` | **`28,017`** | **`23,165`** | `8.45%` | **Highest overnight median** (pre-NY cash bell) |
| *9:30–10:00 AM (ref)* | *`140,090`* | *`139,863`* | *`52.83%`* | *`157,218`* | *`144,499`* | *`50.23%`* | *NY RTH cash open (shown for scale)* |

<details>
<summary><strong>Sunday vs. Mon–Thu &amp; London US/UK DST Alignment Breakdowns</strong></summary>

#### Sunday Open vs. Mon–Thu Reopen (Complete Seasons)

| Window (ET) | EST Sun (`N=123`) | EST Mon–Thu (`N=498`) | Ratio | EDT Sun (`N=237`) | EDT Mon–Thu (`N=946`) | Ratio |
|---|---:|---:|---:|---:|---:|---:|
| **6:00–6:30 PM** | **`15,074`** | `7,444` | **`2.02x`** | **`15,776`** | `8,409` | **`1.88x`** |
| 6:30–7:00 PM | `9,309` | `5,761` | `1.62x` | `8,731` | `5,948` | `1.47x` |
| 7:00–7:30 PM | `11,113` | `7,744` | `1.44x` | `9,130` | `6,693` | `1.36x` |
| 8:00–8:30 PM | `10,573` | `8,380` | `1.26x` | `15,229` | `13,031` | `1.17x` |
| 8:30–9:00 AM *(Mon vs. Tue–Fri)* | `17,980` | **`31,090`** | `0.58x` | `18,437` | **`33,015`** | `0.56x` |

- `6:00–6:05 PM` opening 5-min burst: EST All `2,722` (Sun `4,905`, Mon–Thu `2,183`) | EDT All `2,988` (Sun `5,188`, Mon–Thu `2,437`).

#### London Open & US 4:00 AM Pre-Market — US/UK DST Alignment

| Window (ET) | EST 5h (`N=621`) | EDT 5h (`N=1,061`) | EDT 4h DST Gap (`N=122`) |
|---|---:|---:|---:|
| 2:00–2:30 AM | `8,129` | `10,418` | `8,399` |
| 2:30–3:00 AM | `7,188` | `8,764` | `7,951` |
| **3:00–3:30 AM** | **`13,833`** | **`15,528`** | `11,698` |
| 3:30–4:00 AM | `10,946` | `12,327` | `10,594` |
| **4:00–4:30 AM** | `11,680` | `14,017` | **`19,177`** |
| 4:30–5:00 AM | `9,359` | `10,578` | `14,179` |
| 5:00–5:30 AM | `8,884` | `9,965` | `13,247` |
| 5:30–6:00 AM | `8,297` | `9,257` | `12,013` |

- Opening 5-min spikes: `2:00–2:05 AM` (`1,711` EST / `2,209` EDT), `3:00–3:05 AM` (`2,939` EST / `3,241` EDT), `4:00–4:05 AM` (`2,518` EST / `3,255` EDT).

</details>

### Season-by-Season Regime Shift: Asia Overtaking London (`2023 → Nov 2026`)

While the 7-year average (`2019–2026`) shows London (`3:00–5:00 AM`) well ahead of Asia (`7:00–9:30 PM`), slicing by season reveals a **monotonic 8-season structural shift** since 2023: **London's share of the 23h day stayed flat at `3.5%–3.8%` while Asia more than tripled (`2.0% → 6.1% → 7.3%`) and decisively overtook London in 2026**.

| Season | Days | Asia `7–9:30 PM` (/hr) | London `3–5 AM` (/hr) | **Asia ÷ London** | **Asia % of 23h Day** | **London % of 23h Day** | **Ovn % of 23h Day** |
|---|---:|---:|---:|---:|---:|---:|---:|
| EDT 2023 | 170 | `8,521` | `19,754` | `0.43×` | `2.0%` | `3.8%` | `22.0%` |
| EST 2023–2024 | 88 | `9,389` | `18,350` | `0.51×` | `2.2%` | `3.5%` | `22.0%` |
| EDT 2024 | 169 | `13,667` | `23,180` | `0.59×` | `2.6%` | `3.5%` | `22.4%` |
| EST 2024–2025 | 88 | `19,159` | `25,890` | `0.74×` | `3.3%` | `3.6%` | `24.9%` |
| EDT 2025 | 169 | `22,476` | `27,613` | `0.81×` | `3.7%` | `3.7%` | `24.9%` |
| EST 2025–2026 | 87 | `31,544` | `32,909` | `0.96×` | `4.2%` | `3.5%` | `26.1%` |
| **EDT 2026** *(Mar–Nov '26)* | **170** | **`58,694`** | `44,966` | **`1.31×`** | **`6.1%`** | `3.7%` | **`31.2%`** |
| **EST Nov 2026\*** *(Nov 1–22)* | **15** | **`116,972`** | `70,415` | **`1.66×`** | **`7.3%`** | `3.5%` | **`33.2%`** |

---

## Interactive Web Viewer (`web/`)

A lightweight React + TypeScript + Vite viewer is included in [`web/`](./web) featuring year-by-year filtering (`All` and `2019`–`2026`), the 30-minute overnight chart, the 2019–2026 Asia vs. London crossover trend chart, and sortable/filterable tables:

```bash
cd web
npm install
npm run dev
```

---

## How to Reproduce

Raw market data is omitted due to Databento / CME Group redistribution restrictions.

1. **Download from [Databento](https://databento.com/)**:
   - **Dataset**: `GLBX.MDP3` | **Schema**: `ohlcv-1m` | **Symbol**: `MNQ.FUT` (`parent`)
   - **Range**: `2019-05-05` to present | **Encoding**: `csv` (`pretty_px`, `pretty_ts`, `map_symbols`) | **Compression**: `zstd`
2. **Decompress**:
   ```bash
   zstd -d path/to/glbx-mdp3-*.ohlcv-1m.csv.zst
   ```
3. **Set `CSV_PATH`** at the top of `NQOvernightVolumeAnalysis.ts` to your `.csv` path.
4. **Install & run**:
   ```bash
   npm install
   npm start
   ```
