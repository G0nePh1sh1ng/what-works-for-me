import type { Metadata } from "next";
import Link from "next/link";
import { ReportView } from "@/components/report-view";
import { PageFrame } from "@/components/site-layout";
import { CALIBRATION, LIFTERS_PER_CASE } from "@/lib/model/calibration";
import type { FindingCard } from "@/lib/model/explain";
import { getSampleReport, SAMPLE_TRUTH } from "@/lib/sample";

export const metadata: Metadata = { title: "Sample report" };

export default function SamplePage() {
  const report = getSampleReport();
  const clear = report.cards.filter((card) => card.isClear);
  const hints = report.cards.filter((card) => !card.isClear);
  const [, , strongEffects] = CALIBRATION;
  const answers = [
    {
      name: "Bench press and weekly chest sets",
      hidden: `${Math.abs(SAMPLE_TRUTH.setsEffect)}% a month slower above ${SAMPLE_TRUTH.setsCut} sets`,
      found: clear.find((card) => card.lift === "bench press" && card.lever === "sets"),
      say: (gap: string, cut: number) => `${gap}% a month slower above ${cut} sets`,
    },
    {
      name: "Squat and days since the last quad session",
      hidden: `${SAMPLE_TRUTH.restEffect}% stronger after ${SAMPLE_TRUTH.restCut + 1} or more days`,
      found: clear.find((card) => card.lift === "squat" && card.lever === "rest"),
      say: (gap: string, cut: number) =>
        `${gap}% stronger after ${cut + 1} or more days`,
    },
  ];
  return (
    <PageFrame>
      <h1 className="text-4xl sm:text-5xl">A sample report</h1>
      <p className="mt-4 mb-10 max-w-2xl text-lg">
        We made this lifter up: two years of training, with missed days and some bad
        weeks. We also hid two real patterns in the log. Read the report, then{" "}
        <a className="text-link" href="#answers">
          check what it got right
        </a>
        .
      </p>
      <ReportView report={report} />

      <section className="mt-20" id="answers">
        <h2 className="text-3xl">What we hid in this log</h2>
        <div className="mt-5 max-w-4xl space-y-6">
          {answers.map(({ name, hidden, found, say }) => (
            <div key={name}>
              <h3 className="text-xl">{name}</h3>
              <dl className="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-[11rem_1fr]">
                <dt className="text-soft">Hidden in the log</dt>
                <dd>{hidden}</dd>
                <dt className="text-soft">Found by the report</dt>
                <dd>
                  {found
                    ? `${say(gapOf(found), found.chart.cut)}. ${found.range}`
                    : "Missed"}
                </dd>
              </dl>
            </div>
          ))}
        </div>
        <p className="mt-7 max-w-2xl">
          Nothing else matters for this lifter. The report gave {clear.length} clear
          findings
          {hints.length > 0
            ? `, and ${hints.length === 1 ? "one hint that is" : `${hints.length} hints that are`} pure luck.`
            : "."}
        </p>
        <p className="mt-3 max-w-2xl">
          We picked this lifter because both patterns were found. That is not always so:
          across {LIFTERS_PER_CASE} lifters with strong hidden effects, the rest pattern
          was found in {strongEffects.restFound}% and the weekly sets pattern in{" "}
          {strongEffects.setsFound}%.{" "}
          <Link className="text-link" href="/method">
            See how often it is wrong
          </Link>
        </p>
        <Link className="button mt-6" href="/connect">
          Check my own log
        </Link>
      </section>
    </PageFrame>
  );
}

function gapOf({ chart }: FindingCard): string {
  return Math.abs(chart.meanAbove - chart.meanBelow).toFixed(1);
}
