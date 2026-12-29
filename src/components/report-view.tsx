import Link from "next/link";
import type { FindingCard, Leftover, Report } from "@/lib/model/explain";
import { SplitChart } from "./split-chart";

export function ReportView({ report }: { report: Report }) {
  const clear = report.cards.filter((card) => card.isClear);
  const hints = report.cards.filter((card) => !card.isClear);

  if (report.lifts.length === 0) {
    return (
      <section className="sheet max-w-2xl">
        <h2 className="text-2xl">Not enough history yet</h2>
        <p className="mt-3">
          A lift needs at least 20 logged sessions with weight before anything can be
          said about it, and about nine months before slow effects such as weekly sets
          can show up. Keep logging and come back.
        </p>
      </section>
    );
  }

  return (
    <>
      <NextBlock clear={clear} hints={hints} unknown={report.unknown} />

      {clear.length > 0 ? (
        <section className="mt-14">
          <h2 className="text-3xl">What stood out clearly</h2>
          <p className="mt-2 max-w-2xl text-soft">
            We asked {report.asked} separate questions about {list(report.lifts)}.
            Asking that many means some patterns appear by luck, so these had to pass a
            stricter bar. On test lifters with about {report.odds.years} of training,
            roughly one clear finding in {report.odds.oneIn} was still wrong.
          </p>
          <div className="mt-6 space-y-6">
            {clear.map((card) => (
              <Card card={card} key={card.id} />
            ))}
          </div>
        </section>
      ) : null}

      {hints.length > 0 ? (
        <section className="mt-14">
          <h2 className="text-3xl">Hints that could be luck</h2>
          <p className="mt-2 max-w-2xl text-soft">
            Each looks real alone, but not after counting how many things we checked.
            About one lifter in three gets a hint even when nothing is there. Test these
            before you trust them.
          </p>
          <div className="mt-6 space-y-6">
            {hints.map((card) => (
              <Card card={card} key={card.id} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-14 grid gap-6 md:grid-cols-2">
        <LeftoverList
          empty="Every question had enough variety to test."
          intro="Your log cannot answer these, and no amount of analysis will change that."
          items={report.unknown}
          title="What we can’t tell"
        />
        <LeftoverList
          empty="Nothing landed here."
          intro="You varied these and saw no reliable difference. Each note says how big an effect could still be hiding."
          items={report.noEffect}
          title="What showed no difference"
        />
      </section>

      <section className="mt-14 max-w-2xl">
        <h2 className="text-2xl">Read this before you change anything</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>
            This shows what went together in your log. Sleep, food, stress and injuries
            are not in it and could be the real reason.
          </li>
          <li>
            Strength is estimated from the weight and reps you logged. Days you held
            back look like weaker days.
          </li>
          <li>It describes you, so far. It says nothing about other lifters.</li>
          <li>It is not medical advice. If something hurts, ask a professional.</li>
        </ul>
        <p className="mt-4">
          <Link className="text-link" href="/method">
            How the analysis works and how often it is wrong
          </Link>
        </p>
      </section>
    </>
  );
}

function NextBlock({
  clear,
  hints,
  unknown,
}: {
  clear: FindingCard[];
  hints: FindingCard[];
  unknown: Leftover[];
}) {
  const sameEveryTime = unknown.find((item) => item.canVary);
  return (
    <section className="sheet">
      <h2 className="text-2xl">Your next six weeks</h2>
      {clear.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {clear.map((card) => (
            <li className="text-lg" key={card.id}>
              <strong className="first-letter:uppercase inline-block">
                {card.lift}.
              </strong>{" "}
              {card.action}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 max-w-2xl text-lg">
          Your log shows no strong reason to change your plan. Something may still
          matter by less than we can see, so one planned test is the best way to learn
          more.
        </p>
      )}
      {hints.length > 0 ? (
        <p className="mt-5 max-w-2xl border-t border-rule pt-4">
          <strong>Worth one test.</strong> {hints[0].headline}, maybe.{" "}
          {hints[0].experiment}
        </p>
      ) : sameEveryTime ? (
        <p className="mt-5 max-w-2xl border-t border-rule pt-4">
          <strong>Worth one test.</strong> Try varying {sameEveryTime.lever} for your{" "}
          {sameEveryTime.lift} for a few weeks. You always do the same, so your log has
          no answer yet.
        </p>
      ) : null}
    </section>
  );
}

function Card({ card }: { card: FindingCard }) {
  return (
    <article className="sheet grid gap-6 md:grid-cols-[5fr_6fr] md:gap-10">
      <div>
        <h3 className="text-2xl">
          <span className={card.isClear ? "marked" : ""}>{card.headline}</span>
        </h3>
        <p className="mt-4">{card.evidence}</p>
        <p className="mt-3">{card.range}</p>
        {card.now ? <p className="mt-3">{card.now}</p> : null}
        <p className="mt-3 font-semibold">{card.action}</p>
        {card.caution ? <p className="mt-3 text-soft">{card.caution}</p> : null}
        <details className="mt-4">
          <summary className="cursor-pointer font-semibold">
            How to check it yourself
          </summary>
          <p className="mt-2">{card.experiment}</p>
        </details>
      </div>
      <SplitChart data={card.chart} title={`${card.headline}. ${card.evidence}`} />
    </article>
  );
}

function LeftoverList({
  title,
  intro,
  items,
  empty,
}: {
  title: string;
  intro: string;
  items: Leftover[];
  empty: string;
}) {
  const byLift = Map.groupBy(items, (item) => item.lift);
  return (
    <div className="sheet">
      <h2 className="text-2xl">{title}</h2>
      <p className="mt-2 text-soft">{items.length > 0 ? intro : empty}</p>
      {[...byLift].map(([lift, entries]) => (
        <details className="mt-3 border-t border-rule pt-3" key={lift}>
          <summary className="cursor-pointer">
            <strong className="first-letter:uppercase inline-block">{lift}</strong>:{" "}
            {list(entries.map((entry) => entry.lever))}
          </summary>
          <ul className="mt-2 space-y-1.5 text-[0.95rem]">
            {entries.map((entry) => (
              <li key={entry.lever}>
                <span className="font-semibold first-letter:uppercase inline-block">
                  {entry.lever}.
                </span>{" "}
                {entry.note}
              </li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
}

function list(items: string[]): string {
  return new Intl.ListFormat("en", { type: "conjunction" }).format(items);
}
