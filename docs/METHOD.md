# Method

All code is in `src/lib/model`. The plain-language version is the `/method` page.

1. **History** (`history.ts`): best Epley estimate per lift per day from working sets of 12 reps or fewer. Warmups and assisted lifts are left out. Sets and rest days are counted per muscle.
2. **Questions** (`levers.ts`):
   - Weekly sets, days per week and reps are judged weekly: strength over the next three weeks against the last three, in % a month. Controls: time, distance from the previous eight weeks, change in reps of the best set.
   - Rest days, order and hour are judged per session: strength against three sessions on each side, in %. Controls: reps and day offset. The neighbours' own treatment is subtracted, because otherwise they hide part of the effect.
3. **Test** (`lever-test.ts`): up to nine cut points, each side at least 20% of the data. The best cut's score is compared with the best score at every circular shift of the calendar, which keeps the natural runs in both series. Below 5%, a Gumbel tail fitted to the shifted scores refines the p-value, limited to a tenfold stretch. The plotted dots and the numbers table are partial residuals: controls and neighbour effects are removed, so they agree with the headline gap.
4. **Ranges**: 90% moving-block bootstrap. Three-week averages recover about 70% of a slow effect, so the end of the range away from zero is divided by 0.7.
5. **Advice** (`explain.ts`): the suggested range is the middle 60% of the better side. "Keep doing" is only said when recent training is inside that range or beyond it, away from the cut.
6. **Verdict** (`analyze.ts`): clear is a Benjamini-Hochberg rate of 5% over all tests, with a range that excludes zero. A hint is p ≤ 0.02 alone. If two slow findings on a lift moved together (correlation 0.7 or more), only the stronger is reported.

## Known limits

- Observational. Nothing here proves cause.
- Slow effects are often missed: a 3% a month effect was found in 55% of two-year logs and 16.5% of one-year logs.
- A perfectly regular cycle, such as hard and easy blocks of equal length, looks the same after shifting it by one cycle. Such effects are missed, not invented.
- Ranges held the truth for 84 to 92% of clear findings, against a target of 90%.
- The simulated lifters are simpler than real ones.

## Redo the accuracy table

Run each case (0 to 3) and copy the numbers to `calibration.ts`. Cases can run at the same time; each takes a few minutes.

```powershell
$env:CALIBRATE = "200"; $env:CALIBRATE_OUT = "."; pnpm vitest run calibrate -t "case 0"
```
