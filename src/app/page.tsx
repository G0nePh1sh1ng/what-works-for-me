import Link from "next/link";
import { SplitChart } from "@/components/split-chart";
import { PageFrame } from "@/components/site-layout";
import { getSampleReport } from "@/lib/sample";

export default function HomePage() {
  const example = getSampleReport().cards[0];
  return (
    <PageFrame>
      <section className="pt-4 md:pt-8">
        <h1 className="max-w-4xl text-[clamp(2.2rem,5.6vw,3.9rem)]">
          Which of your training habits went with better lifts?
        </h1>
        <p className="mt-5 max-w-2xl text-lg">
          Your Hevy log already has some of the answers. We compare your weekly sets,
          rep range, training days, rest, exercise order and time of day with how each
          lift went, and suggest what to do for the next six weeks.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link className="button" href="/connect">
            Check my log
          </Link>
          <Link className="text-link" href="/sample">
            Read a sample report
          </Link>
        </div>
      </section>

      <section className="mt-16">
        <h2 className="max-w-3xl text-2xl">{example.headline}</h2>
        <p className="mt-2 mb-6 max-w-2xl">
          One finding from the sample report, which uses a made-up lifter.{" "}
          {example.evidence}
        </p>
        <SplitChart data={example.chart} title={example.headline} />
      </section>

      <section className="mt-16 grid gap-x-12 gap-y-8 md:grid-cols-[7fr_5fr]">
        <div>
          <h2 className="text-2xl">How it avoids fooling you</h2>
          <p className="mt-3">
            Your weeks are compared only with your own weeks, after the normal slowing
            of gains is taken out. Search enough numbers and some pattern will turn up,
            so we also measure how often chance alone would do as well. A finding is
            called clear only when that is rare.{" "}
            <Link className="text-link" href="/method">
              How often it is still wrong
            </Link>
          </p>
        </div>
        <div>
          <h2 className="text-2xl">When your log can’t say</h2>
          <p className="mt-3">
            If you train the same way every week, there is nothing to compare. The
            report tells you which habits those are and suggests one to vary.
          </p>
        </div>
      </section>
    </PageFrame>
  );
}
