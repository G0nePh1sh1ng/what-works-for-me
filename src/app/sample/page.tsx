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
      <p className="mt-4 mb-8 max-w-2xl text-lg">
        This lifter is made up: two years of training with missed days, good weeks and
        bad ones. We hid two real patterns in it, so you can judge whether the analysis
        finds them. The answers are at the bottom.
      </p>
      <ReportView report={report} />

      <section className="sheet mt-14">
        <h2 className="text-2xl">The answers we hid</h2>
        <dl className="mt-4 space-y-5">
          {answers.map(({ name, hidden, found, say }) => (
            <div className="border-t border-rule pt-4" key={name}>
              <dt className="font-semibold">{name}</dt>
              <dd className="mt-2 grid gap-3 sm:grid-cols-2">
                <p>
                  <span className="block text-sm text-soft">What we hid</span>
                  {hidden}
                </p>
                <p>
                  <span className="block text-sm text-soft">What the report found</span>
                  {found ? (
                    <>
                      {say(gapOf(found), found.chart.cut)}
                      <span className="block text-sm text-soft">{found.range}</span>
                    </>
                  ) : (
                    "Missed"
                  )}
                </p>
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 max-w-2xl border-t border-rule pt-4">
          Nothing else matters for this lifter. The report found {clear.length} clear
          patterns
          {hints.length > 0
            ? `, and ${hints.length === 1 ? "one hint that is" : `${hints.length} hints that are`} pure luck. That is why hints are kept apart.`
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
