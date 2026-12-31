import type { Finding, LiftReport } from "./analyze";
import type { LiftHistory } from "./history";
import { currentLevers } from "./current";
import { CALIBRATION } from "./calibration";
import type { LeverId } from "./levers";
import { quantile } from "./stats";

export interface FindingCard {
  id: string;
  lift: string;
  lever: LeverId;
  isClear: boolean;
  /** Recent training is not what the finding favours, so the advice is to change. */
  isChange: boolean;
  headline: string;
  evidence: string;
  range: string;
  now: string | null;
  action: string;
  experiment: string;
  caution: string | null;
  chart: ChartData;
}

export interface ChartData {
  points: Array<{ lever: number; outcome: number }>;
  cut: number;
  betterAbove: boolean;
  meanBelow: number;
  meanAbove: number;
  belowLabel: string;
  aboveLabel: string;
  xLabel: string;
  yLabel: string;
  /** What one dot stands for. */
  unit: "weeks" | "sessions";
  /** Words for lever values that do not read well as numbers. */
  tickLabels: Record<number, string>;
}

export interface Leftover {
  lift: string;
  id: LeverId;
  lever: string;
  /** A few words for the table of all answers. */
  short: string;
  note: string;
  /** The lifter could answer this by changing what they do. */
  canVary?: boolean;
}

export interface Report {
  cards: FindingCard[];
  noEffect: Leftover[];
  unknown: Leftover[];
  lifts: string[];
  /** The lifts with the most sessions, for a log that is still too short to test. */
  progress: Array<{ lift: string; sessions: number }>;
  /** Separate questions asked, so the reader can judge the odds of a fluke. */
  asked: number;
  /** How often clear findings were wrong on test lifters with a log about this long. */
  odds: { years: string; oneIn: number };
}

const [, , TWO_YEARS, ONE_YEAR] = CALIBRATION;
/** Halfway between the one-year and two-year test lifters. */
const LONG_LOG_DAYS = 1.5 * 365;

type Tested = Extract<Finding["test"], { status: "tested" }>;

export const LEVER_NAMES: Record<LeverId, string> = {
  sets: "weekly sets",
  days: "days per week",
  reps: "reps per set",
  rest: "days since the last session",
  order: "place in the workout",
  hour: "time of day",
};

const MUSCLE_NAMES: Record<string, string> = {
  quadriceps: "quad",
  hamstrings: "hamstring",
  upper_back: "upper back",
  lower_back: "lower back",
  shoulders: "shoulder",
  abdominals: "ab",
  glutes: "glute",
  lats: "lat",
  full_body: "full body",
  calves: "calf",
};

export function explain(reports: LiftReport[], histories: LiftHistory[] = []): Report {
  const report: Report = {
    cards: [],
    noEffect: [],
    unknown: [],
    lifts: reports.map(({ history }) => shortName(history.title)),
    progress: histories
      .map(({ title, sessions }) => ({
        lift: shortName(title),
        sessions: sessions.length,
      }))
      .sort((left, right) => right.sessions - left.sessions)
      .slice(0, 4),
    asked: 0,
    odds: oddsFor(reports),
  };

  const strength = new Map<string, number>();
  for (const lift of reports) {
    const name = shortName(lift.history.title);
    for (const finding of lift.findings) {
      const { test } = finding;
      const entry = {
        lift: name,
        id: finding.lever,
        lever: LEVER_NAMES[finding.lever],
      };
      if (test.status === "too_little") {
        report.unknown.push({
          ...entry,
          short: finding.kind === "block" ? "Too few weeks" : "Too few sessions",
          note: `Needs ${test.need} usable ${finding.kind === "block" ? "weeks" : "sessions"}, has ${test.have}.`,
        });
        continue;
      }
      if (test.status === "no_variety") {
        report.unknown.push({
          ...entry,
          short: "Hardly varied",
          note: `You nearly always do the same: ${amount(finding.lever, test.typical)}. Vary it for a few weeks to find out.`,
          canVary: true,
        });
        continue;
      }
      report.asked += 1;
      if (finding.verdict === "none") {
        const most = Math.max(Math.abs(test.low), Math.abs(test.high));
        const limit = `${percent(most)}${finding.kind === "block" ? " a month" : ""}`;
        report.noEffect.push({
          ...entry,
          short: `Under ${limit}`,
          note: `If it matters, it is probably by less than ${limit}.`,
        });
        continue;
      }
      if (finding.tiedWith) {
        report.unknown.push({
          ...entry,
          short: `Tied to ${LEVER_NAMES[finding.tiedWith]}`,
          note: `Moved in step with ${LEVER_NAMES[finding.tiedWith]}, so your log cannot separate the two.`,
        });
        continue;
      }
      const card = toCard(lift, finding, test);
      strength.set(card.id, test.pValue);
      report.cards.push(card);
    }
  }
  report.cards.sort(
    (left, right) =>
      Number(right.isClear) - Number(left.isClear) ||
      strength.get(left.id)! - strength.get(right.id)!,
  );
  return report;
}

function oddsFor(reports: LiftReport[]): Report["odds"] {
  const days = reports.map(
    ({ history: { sessions } }) => sessions.at(-1)!.day - sessions[0].day,
  );
  const isLong = Math.max(0, ...days) >= LONG_LOG_DAYS;
  const { wrong } = isLong ? TWO_YEARS : ONE_YEAR;
  return {
    years: isLong ? "two years" : "one year",
    oneIn: Math.round(100 / wrong!),
  };
}

function toCard(lift: LiftReport, finding: Finding, test: Tested): FindingCard {
  const { lever, kind } = finding;
  const name = shortName(lift.history.title);
  const { muscle: group } = lift.history;
  const muscle = group === "unknown" ? name : (MUSCLE_NAMES[group] ?? group);
  const words = wording(lever, test.cut, muscle);
  const betterAbove = test.effect > 0;
  const better = betterAbove ? words.above : words.below;
  const worse = betterAbove ? words.below : words.above;
  const worseShort = lowerFirst(betterAbove ? words.belowShort : words.aboveShort);
  const gap = Math.abs(test.effect);
  const [near, far] = [Math.abs(test.low), Math.abs(test.high)].sort((a, b) => a - b);
  const now = currentLevers(lift.history)[lever];
  const isOnBetterSide = now !== undefined && now > test.cut === betterAbove;
  const [low, high] = goodRange(test, betterAbove);
  const target = words.target(low, high);
  // On the better side, but closer to the line than most of the better results were.
  const isBorderline =
    isOnBetterSide &&
    lever !== "order" &&
    (betterAbove ? now < roundFor(lever, low) : now > roundFor(lever, high));
  const isPastRange =
    isOnBetterSide &&
    lever !== "order" &&
    (betterAbove ? now > roundFor(lever, high) : now < roundFor(lever, low));
  const place = isBorderline
    ? "only just on the better side"
    : `on the ${isOnBetterSide ? "better" : kind === "block" ? "slower" : "weaker"} side`;
  const isBlock = kind === "block";
  const [betterMean, worseMean] = betterAbove
    ? [test.meanAbove, test.meanBelow]
    : [test.meanBelow, test.meanAbove];
  const [betterCount, worseCount] = betterAbove
    ? [test.countAbove, test.countBelow]
    : [test.countBelow, test.countAbove];

  return {
    id: `${lift.history.id}-${lever}`,
    lift: name,
    lever,
    isClear: finding.verdict === "clear",
    isChange: !isOnBetterSide || isBorderline,
    headline: isBlock
      ? `Your ${name} grew faster ${better}`
      : `Your ${name} was stronger ${better}`,
    evidence: isBlock
      ? `After those ${betterCount} weeks it moved ${signed(betterMean)} a month on average. After the ${worseCount} weeks with ${worseShort} it moved ${signed(worseMean)} a month.`
      : `Those ${betterCount} sessions averaged ${percent(gap)} stronger than the ${worseCount} ${worseShort}.`,
    range: `Allowing for noise, the real gap is probably between ${percent(near)} and ${percent(far)}${isBlock ? " a month" : ""}.`,
    now: now === undefined ? null : `${lately(lever, now)}, ${place}.`,
    action:
      isOnBetterSide && !isBorderline
        ? keepTo(isPastRange ? amount(lever, now) : target)
        : `Try ${target}.`,
    experiment: isBlock
      ? `Spend six weeks ${better}, then six weeks ${worse}, and keep everything else the same. If the gap does not come back, drop the idea.`
      : `Alternate for eight sessions: one ${better}, the next ${worse}. Keep the sets and reps the same.`,
    caution: caution(lever),
    chart: {
      points: test.points,
      cut: test.cut,
      betterAbove,
      meanBelow: test.meanBelow,
      meanAbove: test.meanAbove,
      belowLabel: words.belowShort,
      aboveLabel: words.aboveShort,
      xLabel: words.axis,
      yLabel: isBlock
        ? "How strength moved over the next three weeks, % a month"
        : "Strength that day, % above or below nearby sessions",
      unit: isBlock ? "weeks" : "sessions",
      tickLabels: tickLabels(
        lever,
        test.points.map((point) => point.lever),
      ),
    },
  };

  /** Stays inside what this lifter has already done, never beyond it. */
  function goodRange(result: Tested, above: boolean): [number, number] {
    const side = result.points
      .map((point) => point.lever)
      .filter((value) => value > result.cut === above);
    return [quantile(side, 0.2), quantile(side, 0.8)];
  }
}

/** The precision each lever is written with, so advice is checked as the reader sees it. */
function roundFor(lever: LeverId, value: number): number {
  return lever === "days" ? Math.round(value * 10) / 10 : Math.round(value);
}

interface Wording {
  below: string;
  above: string;
  belowShort: string;
  aboveShort: string;
  axis: string;
  target: (low: number, high: number) => string;
}

function wording(lever: LeverId, cut: number, muscle: string): Wording {
  const between = (low: number, high: number) => {
    const [from, to] = [tidy(low), tidy(high)];
    return from === to ? from : `${from} to ${to}`;
  };
  switch (lever) {
    case "sets":
      return {
        below: `at ${cut} ${muscle} sets a week or fewer`,
        above: `above ${cut} ${muscle} sets a week`,
        belowShort: `${cut} or fewer`,
        aboveShort: `More than ${cut}`,
        axis: `Working ${muscle} sets a week, averaged over three weeks`,
        target: (low, high) =>
          `${between(Math.round(low), Math.round(high))} ${muscle} sets a week`,
      };
    case "days":
      return {
        below: `on ${tidy(cut)} days a week or fewer`,
        above: `on more than ${tidy(cut)} days a week`,
        belowShort: `${tidy(cut)} or fewer`,
        aboveShort: `More than ${tidy(cut)}`,
        axis: "Days a week with this lift, averaged over three weeks",
        target: (low, high) =>
          `training it ${between(low, high)} days a week on average`,
      };
    case "reps":
      return {
        below: `with sets of ${cut} reps or fewer`,
        above: `with sets of more than ${cut} reps`,
        belowShort: `${cut} or fewer`,
        aboveShort: `More than ${cut}`,
        axis: "Average reps per working set over three weeks",
        target: (low, high) =>
          `sets of ${between(Math.round(low), Math.round(high))} reps`,
      };
    case "rest": {
      const days = (value: number) => (value === 1 ? "1 day" : `${value} days`);
      const apart = (low: number, high: number) =>
        Math.round(low) === Math.round(high)
          ? days(Math.round(low))
          : `${Math.round(low)} to ${days(Math.round(high))}`;
      return {
        below: `within ${days(cut)} of your last ${muscle} session`,
        above: `${cut + 1} or more days after your last ${muscle} session`,
        belowShort: `Within ${days(cut)}`,
        aboveShort: `${days(cut + 1)} or more`,
        axis: `Days since the last ${muscle} session`,
        target: (low, high) => `spacing ${muscle} sessions ${apart(low, high)} apart`,
      };
    }
    case "order": {
      const place =
        cut === 0
          ? "as the first exercise"
          : `as one of the first ${count(cut + 1)} exercises`;
      const later =
        cut === 0
          ? "later in the workout"
          : `after the first ${count(cut + 1)} exercises`;
      return {
        below: place,
        above: later,
        belowShort:
          cut === 0 ? "As the first exercise" : `In the first ${count(cut + 1)}`,
        aboveShort: "Later in the workout",
        axis: "Place in the workout",
        target: (low) => `doing it ${low <= cut ? place : later}`,
      };
    }
    case "hour":
      return {
        below: `before ${clock(cut + 1)}`,
        above: `after ${clock(cut + 1)}`,
        belowShort: `Before ${clock(cut + 1)}`,
        aboveShort: `After ${clock(cut + 1)}`,
        axis: "Start of the workout",
        target: (low, high) =>
          Math.round(low) === Math.round(high)
            ? `starting around ${clock(Math.round(low))}`
            : `starting between ${clock(Math.round(low))} and ${clock(Math.round(high))}`,
      };
  }
}

function caution(lever: LeverId): string | null {
  switch (lever) {
    case "sets":
      return "Hard blocks can hide gains until you ease off, so part of this may be fatigue lifting.";
    case "reps":
      return "Strength is estimated from reps and weight, and that estimate shifts a little with the rep range.";
    case "rest":
      return "Longer gaps also tend to fall on certain days of your week, which could be part of it.";
    case "order":
      return "How tired you are by that point in the workout could explain it. The gap is in strength on the day, and says nothing about how fast the lift grows.";
    case "hour":
      return "Time of day often travels with sleep, food and which day of the week it is.";
    case "days":
      return null;
  }
}

function tickLabels(lever: LeverId, values: number[]): Record<number, string> {
  if (lever !== "hour" && lever !== "order") {
    return {};
  }
  const [first, last] = [Math.min(...values), Math.max(...values)];
  return Object.fromEntries(
    Array.from({ length: last - first + 1 }, (_, index) => {
      const value = first + index;
      return [value, lever === "hour" ? clock(value) : String(value + 1)];
    }),
  );
}

/** Opens a sentence about recent training. */
function lately(lever: LeverId, value: number): string {
  switch (lever) {
    case "sets":
    case "days":
    case "reps":
      return `Lately you have been doing ${amount(lever, value)}`;
    case "rest":
      return `Your recent sessions were ${value === 1 ? "1 day" : `${tidy(value)} days`} apart`;
    case "order":
      return `Lately it has been ${amount(lever, value)}`;
    case "hour":
      return `Lately you have been ${amount(lever, value)}`;
  }
}

function keepTo(target: string): string {
  return /^(spacing|training|doing|starting) /.test(target)
    ? `Keep ${target}.`
    : `Stay with ${target}.`;
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

function count(value: number): string {
  return ["zero", "one", "two", "three", "four", "five", "six"][value] ?? String(value);
}

function amount(lever: LeverId, value: number): string {
  switch (lever) {
    case "sets":
      return `${Math.round(value)} sets a week`;
    case "days":
      return `${tidy(value)} days a week`;
    case "reps":
      return `sets of about ${Math.round(value)} reps`;
    case "rest":
      return `sessions ${value === 1 ? "1 day" : `${tidy(value)} days`} apart`;
    case "order":
      return value === 0
        ? "first in the workout"
        : `exercise ${Math.round(value) + 1} in the workout`;
    case "hour":
      return `starting around ${clock(Math.round(value))}`;
  }
}

export function clock(hour: number): string {
  const wrapped = ((hour % 24) + 24) % 24;
  return `${wrapped % 12 === 0 ? 12 : wrapped % 12} ${wrapped < 12 ? "am" : "pm"}`;
}

/** "Bench Press (Barbell)" reads better as "bench press" in a sentence. */
export function shortName(title: string): string {
  return title
    .replace(/\s*\(barbell\)\s*$/i, "")
    .replace(/\(([^)]*)\)/, (_, kind: string) => `(${kind})`)
    .toLowerCase();
}

function tidy(value: number): string {
  return String(Math.round(value * 10) / 10);
}

function percent(value: number): string {
  return `${(Math.round(value * 10) / 10).toFixed(1)}%`;
}

function signed(value: number): string {
  return `${value >= 0 ? "+" : "−"}${percent(Math.abs(value))}`;
}
