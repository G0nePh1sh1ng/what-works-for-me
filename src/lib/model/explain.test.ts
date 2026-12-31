import { describe, expect, it } from "vitest";
import { getSampleReport } from "@/lib/sample";
import { analyze } from "./analyze";
import { clock, explain, shortName } from "./explain";
import { buildHistories } from "./history";

const report = getSampleReport();

describe("the sample report", () => {
  it("finds both hidden patterns and calls nothing else clear", () => {
    const clear = report.cards.filter((card) => card.isClear);
    expect(clear.map((card) => `${card.lift}:${card.lever}`).sort()).toEqual([
      "bench press:sets",
      "squat:rest",
    ]);
    expect(clear.find((card) => card.lever === "rest")!.chart.betterAbove).toBe(true);
    expect(clear.find((card) => card.lever === "sets")!.chart.betterAbove).toBe(false);
  });

  it("only suggests amounts this lifter has already done", () => {
    const sets = report.cards.find((card) => card.lever === "sets")!;
    const done = sets.chart.points.map((point) => point.lever);
    const suggested = [...sets.action.matchAll(/\d+/g)].map(Number);
    expect(suggested.length).toBeGreaterThan(0);
    for (const amount of suggested) {
      expect(amount).toBeGreaterThanOrEqual(Math.min(...done));
      expect(amount).toBeLessThanOrEqual(sets.chart.cut);
    }
  });

  it("only says to keep going when recent training is inside the advice", () => {
    for (const lever of ["sets", "rest"]) {
      const card = report.cards.find(
        (entry) => entry.isClear && entry.lever === lever,
      )!;
      const now = Number(card.now!.match(/[\d.]+/)![0]);
      const [low, high] = [...card.action.matchAll(/\d+/g)].map(Number);
      expect(card.isChange).toBe(now < low || now > high);
      expect(card.action.startsWith("Try ")).toBe(card.isChange);
    }
  });

  it("shows this lifter something to change", () => {
    const clear = report.cards.filter((card) => card.isClear);
    expect(clear.some((card) => card.action.startsWith("Try "))).toBe(true);
  });

  it("plots dots that add up to the headline gap", () => {
    for (const { chart } of report.cards) {
      const side = (isAbove: boolean) => {
        const values = chart.points
          .filter((point) => point.lever > chart.cut === isAbove)
          .map((point) => point.outcome);
        return values.reduce((total, value) => total + value, 0) / values.length;
      };
      const gap = chart.meanAbove - chart.meanBelow;
      expect(Math.abs(side(true) - side(false) - gap)).toBeLessThan(0.1);
    }
  });

  it("quotes the error rate for a log of this length", () => {
    expect(report.odds).toEqual({ years: "two years", oneIn: 10 });
  });

  it("puts every question in exactly one list", () => {
    const levers = 6;
    expect(report.cards.length + report.noEffect.length + report.unknown.length).toBe(
      report.lifts.length * levers,
    );
  });

  it("never writes a broken number", () => {
    expect(JSON.stringify(report)).not.toMatch(/NaN|undefined|Infinity|null%/);
  });
});

describe("thin histories", () => {
  const session = (day: number, weight = 100) => ({
    id: String(day),
    title: "Day",
    start_time: new Date(Date.UTC(2026, 0, 1 + day, 18)).toISOString(),
    updated_at: "2026-01-01T00:00:00Z",
    exercises: [
      {
        title: "Squat (Barbell)",
        exercise_template_id: "squat",
        sets: [{ type: "normal" as const, weight_kg: weight, reps: 5 }],
      },
    ],
  });
  const reportFor = (days: number[]) =>
    explain(
      analyze(
        buildHistories(
          days.map((day) => session(day, 100 + (day % 4))),
          new Map(),
          "UTC",
        ),
      ),
    );

  it("handles an empty log and a short one", () => {
    expect(reportFor([]).lifts).toEqual([]);
    expect(reportFor([0, 3, 7]).lifts).toEqual([]);
  });

  it("says so when the lifter always does the same thing", () => {
    const steady = reportFor(Array.from({ length: 60 }, (_, index) => index * 7));
    expect(steady.cards).toEqual([]);
    expect(
      steady.unknown.find((item) => item.lever === "days since the last session")?.note,
    ).toMatch(/nearly always do the same: sessions 7 days apart/);
  });
});

describe("wording", () => {
  it("reads clock hours and lift names naturally", () => {
    expect([0, 9, 12, 18, 24].map(clock)).toEqual([
      "12 am",
      "9 am",
      "12 pm",
      "6 pm",
      "12 am",
    ]);
    expect(shortName("Bench Press (Barbell)")).toBe("bench press");
    expect(shortName("Chest Fly (Machine)")).toBe("chest fly (machine)");
  });
});

describe("a log that is too short", () => {
  it("says how far along each lift is instead of guessing", () => {
    const histories = [4, 9].map((count, index) => ({
      id: String(index),
      title: index ? "Squat (Barbell)" : "Bench Press (Barbell)",
      muscle: "chest",
      sessions: Array.from({ length: count }, () => ({}) as never),
      muscleSets: new Map<number, number>(),
    }));
    const short = explain(analyze(histories), histories);
    expect(short.lifts).toEqual([]);
    expect(short.progress).toEqual([
      { lift: "squat", sessions: 9 },
      { lift: "bench press", sessions: 4 },
    ]);
  });
});
