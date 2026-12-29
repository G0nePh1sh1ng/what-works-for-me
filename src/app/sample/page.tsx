import type { Metadata } from "next";
import Link from "next/link";
import { ReportView } from "@/components/report-view";
import { PageFrame } from "@/components/site-layout";
import { getSampleReport, SAMPLE_TRUTH } from "@/lib/sample";

export const metadata: Metadata = { title: "Sample report" };

export default function SamplePage() {
  const report = getSampleReport();
  const clear = report.cards.filter((card) => card.isClear);
  const hints = report.cards.filter((card) => !card.isClear);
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
        <ul className="mt-4 list-disc space-y-2 pl-5">
          <li>
            Bench gains {Math.abs(SAMPLE_TRUTH.setsEffect)}% a month less above{" "}
            {SAMPLE_TRUTH.setsCut} chest sets a week.
          </li>
          <li>
            Squat is {SAMPLE_TRUTH.restEffect}% stronger after more than{" "}
            {SAMPLE_TRUTH.restCut} days of rest.
          </li>
          <li>Nothing else matters for this lifter.</li>
        </ul>
        <p className="mt-4 max-w-2xl">
          The report found {clear.length} clear patterns
          {hints.length > 0
            ? `, and ${hints.length === 1 ? "one hint that is" : `${hints.length} hints that are`} pure luck. That is why hints are kept apart.`
            : "."}
        </p>
        <Link className="button mt-6" href="/connect">
          Check my own log
        </Link>
      </section>
    </PageFrame>
  );
}
