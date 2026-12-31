import type { LiftHistory } from "./history";
import { testLever, type LeverTest } from "./lever-test";
import { LEVERS, type LeverId } from "./levers";
import { correlation, falseDiscoveryRates } from "./stats";

export type Verdict =
  /** Survives the correction for having looked at many levers and lifts. */
  | "clear"
  /** Stands out alone, but could be luck given how many were tried. */
  | "hint"
  /** Enough data and variety, and nothing stood out. */
  | "none"
  /** The lever never changed enough to compare. */
  | "no_variety"
  | "too_little";

export interface Finding {
  lever: LeverId;
  kind: "block" | "day";
  verdict: Verdict;
  test: LeverTest;
  /** A stronger finding whose lever moved in step with this one. */
  tiedWith: LeverId | null;
}

export interface LiftReport {
  history: LiftHistory;
  findings: Finding[];
}

const CLEAR_RATE = 0.05;
const HINT_P = 0.02;
/** Above this, two levers rose and fell together too often to tell apart. */
const TIED_CORRELATION = 0.7;
export const MAX_LIFTS = 6;
export const MIN_SESSIONS = 20;

export function analyze(histories: LiftHistory[]): LiftReport[] {
  const reports = histories
    .filter((history) => history.sessions.length >= MIN_SESSIONS)
    .slice(0, MAX_LIFTS)
    .map((history) => ({
      history,
      findings: LEVERS.map((lever) => ({
        lever: lever.id,
        kind: lever.kind,
        verdict: "too_little" as Verdict,
        test: testLever(lever.observe(history), lever.options),
        tiedWith: null as LeverId | null,
      })),
    }));

  const all = reports.flatMap((report) => report.findings);
  const tested = all.flatMap((finding) =>
    finding.test.status === "tested" ? [{ finding, test: finding.test }] : [],
  );
  const rates = falseDiscoveryRates(tested.map(({ test }) => test.pValue));

  for (const finding of all) {
    if (finding.test.status !== "tested") {
      finding.verdict = finding.test.status;
    }
  }
  tested.forEach(({ finding, test }, index) => {
    // The range must agree. A split whose range includes zero is not a finding.
    const isOneSided = test.low > 0 || test.high < 0;
    finding.verdict =
      isOneSided && rates[index] <= CLEAR_RATE
        ? "clear"
        : isOneSided && test.pValue <= HINT_P
          ? "hint"
          : "none";
  });
  for (const report of reports) {
    markTied(report.findings);
  }
  return reports;
}

function markTied(findings: Finding[]): void {
  const standing = findings
    .flatMap((finding) =>
      finding.test.status === "tested" &&
      (finding.verdict === "clear" || finding.verdict === "hint")
        ? [{ finding, test: finding.test }]
        : [],
    )
    .sort((left, right) => left.test.pValue - right.test.pValue);
  standing.forEach(({ finding, test }, index) => {
    const stronger = standing.slice(0, index).find(
      (other) =>
        other.finding.kind === finding.kind &&
        other.finding.tiedWith === null &&
        other.test.points.length === test.points.length &&
        Math.abs(
          correlation(
            other.test.points.map((point) => point.lever),
            test.points.map((point) => point.lever),
          ),
        ) >= TIED_CORRELATION,
    );
    finding.tiedWith = stronger?.finding.lever ?? null;
  });
}
