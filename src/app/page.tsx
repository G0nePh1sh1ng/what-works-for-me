import Link from "next/link";
import { PageFrame } from "@/components/site-layout";
import { SplitChart } from "@/components/split-chart";
import { getSampleReport } from "@/lib/sample";

export default function HomePage() {
  const example = getSampleReport().cards[0];
  return (
    <PageFrame>
      <section className="grid items-center gap-10 md:grid-cols-[5fr_6fr]">
        <div>
          <h1 className="text-[clamp(2.4rem,6vw,3.9rem)]">
            Find out what <span className="marked">actually moves</span> your lifts.
          </h1>
          <p className="mt-5 text-lg">
            Every lifter has theories. Your Hevy log has already tested some of them. We
            check your sets, rep range, training days, rest, exercise order and time of
            day against how each lift really went, then tell you what to do next.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link className="button" href="/connect">
              Check my log
            </Link>
            <Link className="button button-plain" href="/sample">
              See a sample report
            </Link>
          </div>
        </div>
        <div className="sheet">
          <p className="font-display text-xl font-bold">{example.headline}</p>
          <p className="mt-1 mb-4 text-sm text-soft">From the sample report</p>
          <SplitChart data={example.chart} title={example.headline} />
        </div>
      </section>

      <section className="mt-20 grid gap-8 md:grid-cols-3">
        <div>
          <h2 className="text-xl">Compared with you</h2>
          <p className="mt-2">
            No averages from other people. Your weeks are compared with your own weeks,
            and normal slowing of gains is taken out first.
          </p>
        </div>
        <div>
          <h2 className="text-xl">Checked for luck</h2>
          <p className="mt-2">
            Search enough numbers and a pattern always turns up. We measure how often
            chance alone would do as well, and only call it clear when it rarely would.
          </p>
        </div>
        <div>
          <h2 className="text-xl">Happy to say “don’t know”</h2>
          <p className="mt-2">
            If you always train the same way, your log can’t say what a change would do.
            The report tells you, and suggests a test that would.
          </p>
        </div>
      </section>
    </PageFrame>
  );
}
