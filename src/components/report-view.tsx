import Link from "next/link";
import type { FindingCard, Leftover, Report } from "@/lib/model/explain";
import type { LeverId } from "@/lib/model/levers";
import { MIN_SESSIONS } from "@/lib/model/analyze";
import { SplitChart } from "./split-chart";

const HABITS: Array<[LeverId, string]> = [
  ["sets", "Weekly sets"],
  ["days", "Days per week"],
  ["reps", "Reps per set"],
  ["rest", "Rest days"],
  ["order", "Place in workout"],
  ["hour", "Time of day"],
];

export function ReportView({ report }: { report: Report }) {
  const clear = report.cards.filter((card) => card.isClear);
  const hints = report.cards.filter((card) => !card.isClear);

  if (report.lifts.length === 0) {
    return (
      <section className="max-w-2xl">
        <h2 className="text-2xl">Not enough history yet</h2>
        <p className="mt-3">
          A lift needs {MIN_SESSIONS} logged sessions with weight before we compare
          anything. Below that, almost any pattern could be luck. Slow effects such as
          weekly sets take about nine months.
        </p>
        {report.progress.length > 0 ? (
          <dl className="mt-8 space-y-4">
            {report.progress.map(({ lift, sessions }) => (
              <div key={lift}>
                <div className="flex justify-between gap-4">
                  <dt className="capitalize-first font-semibold">{lift}</dt>
                  <dd className="text-soft">
                    {sessions} of {MIN_SESSIONS} sessions
                  </dd>
                </div>
                <div aria-hidden className="mt-1 h-2 bg-tint">
                  <div
                    className="h-full bg-better"
                    style={{ width: `${Math.min(1, sessions / MIN_SESSIONS) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </dl>
        ) : null}
        <p className="mt-8">
          Until then, see what a full report looks like for a made-up lifter with two
          years of training.
        </p>
        <Link className="button mt-4" href="/sample">
          Read a sample report
        </Link>
      </section>
    );
  }

  return (
    <>
      <Plan clear={clear} hints={hints} unknown={report.unknown} />

      {clear.length > 0 ? (
        <section className="mt-16">
          <h2 className="text-3xl">Clear findings</h2>
          <p className="mt-3 max-w-2xl">
            We asked {report.asked} questions about {list(report.lifts)}. With that
            many, some patterns turn up by luck, so these had to pass a stricter bar.
            Even so, on simulated lifters with about {report.odds.years} of training,
            roughly one clear finding in {report.odds.oneIn} was wrong.
          </p>
          {clear.map((card) => (
            <ClearFinding card={card} key={card.id} />
          ))}
        </section>
      ) : null}

      {hints.length > 0 ? (
        <section className="mt-20" id="hints">
          <h2 className="text-3xl">Hints that could be luck</h2>
          <p className="mt-3 max-w-2xl">
            These fell short of that stricter bar. About one lifter in three gets a hint
            even when nothing is there, so test one before you trust it.
          </p>
          {hints.map((card) => (
            <Hint card={card} key={card.id} />
          ))}
        </section>
      ) : null}

      <AllAnswers report={report} />

      <section className="mt-16 max-w-2xl">
        <h2 className="text-2xl">Before you change anything</h2>
        <p className="mt-3">
          Your log has no record of sleep, food, stress or injuries, and any of them
          could be the real reason behind a pattern here. Strength is estimated from the
          weight and reps you logged, so days you held back look like weaker days.
        </p>
        <p className="mt-3">
          The findings describe you so far and don’t carry over to other lifters. None
          of this is medical advice. If something hurts, ask a professional.{" "}
          <Link className="text-link" href="/method">
            How the analysis works and how often it is wrong
          </Link>
        </p>
      </section>
    </>
  );
}

function Plan({
  clear,
  hints,
  unknown,
}: {
  clear: FindingCard[];
  hints: FindingCard[];
  unknown: Leftover[];
}) {
  const sameEveryTime = unknown.find((item) => item.canVary);
  const changesFirst = [...clear].sort(
    (left, right) => Number(right.isChange) - Number(left.isChange),
  );
  return (
    <section className="band">
      <h2 className="text-xl">Your next six weeks</h2>
      {clear.length > 0 ? (
        <dl className="mt-6 space-y-8">
          {changesFirst.map((card) => (
            <div
              className="grid gap-x-8 gap-y-1 md:grid-cols-[11rem_1fr]"
              key={card.id}
            >
              <dt className="capitalize-first text-lg font-semibold md:pt-2">
                {card.lift}
              </dt>
              <dd>
                <p className="plan-line">{card.action}</p>
                {card.now ? <p className="mt-2">{card.now}</p> : null}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="plan-line mt-4 max-w-3xl">
          Your log shows no strong reason to change your plan. Something may still
          matter by less than we can see, so one planned test is the best way to learn
          more.
        </p>
      )}
      {hints.length > 0 ? (
        <p className="mt-9 max-w-2xl md:ml-[13rem]">
          If you want to run one test: {lowerFirst(hints[0].headline)}, but that could
          be luck.{" "}
          <a className="text-link" href="#hints">
            How to test it
          </a>
        </p>
      ) : sameEveryTime ? (
        <p className="mt-9 max-w-2xl md:ml-[13rem]">
          If you want to run one test, vary {sameEveryTime.lever} for your{" "}
          {sameEveryTime.lift} for a few weeks. You nearly always do the same, so your
          log has no answer yet.
        </p>
      ) : null}
    </section>
  );
}

function ClearFinding({ card }: { card: FindingCard }) {
  return (
    <article className="mt-12">
      <h3 className="max-w-3xl text-2xl sm:text-[1.75rem]">{card.headline}</h3>
      <div className="mt-5">
        <SplitChart data={card.chart} title={`${card.headline}. ${card.evidence}`} />
      </div>
      <div className="mt-5 grid gap-x-12 gap-y-5 md:grid-cols-[7fr_5fr]">
        <p>
          {card.evidence} {card.range} {card.caution}
        </p>
        <div>
          <h4 className="font-semibold">To test it</h4>
          <p>{card.experiment}</p>
        </div>
      </div>
    </article>
  );
}

function Hint({ card }: { card: FindingCard }) {
  return (
    <article className="mt-10 grid gap-x-12 gap-y-6 md:grid-cols-[5fr_6fr]">
      <div>
        <h3 className="text-xl">{card.headline}</h3>
        <p className="mt-3">
          {card.evidence} {card.range} {card.caution}
        </p>
        {card.now ? <p className="mt-3">{card.now}</p> : null}
        <h4 className="mt-4 font-semibold">To test it</h4>
        <p>{card.experiment}</p>
      </div>
      <SplitChart data={card.chart} title={`${card.headline}. ${card.evidence}`} />
    </article>
  );
}

/** One cell for every lift and habit, so nothing that was asked goes unreported. */
function AllAnswers({ report }: { report: Report }) {
  const { cards, noEffect, unknown, lifts } = report;
  const same = (lift: string, id: LeverId) => (item: Leftover) =>
    item.lift === lift && item.id === id;

  function answer(lift: string, id: LeverId) {
    const card = cards.find((entry) => entry.lift === lift && entry.lever === id);
    if (card) {
      const { betterAbove, aboveLabel, belowLabel } = card.chart;
      const side = betterAbove ? aboveLabel : belowLabel;
      return card.isClear ? (
        <strong className="text-better">Better: {lowerFirst(side)}</strong>
      ) : (
        <>Maybe better: {lowerFirst(side)}</>
      );
    }
    const small = noEffect.find(same(lift, id));
    return (
      <span className="text-soft">
        {(small ?? unknown.find(same(lift, id)))?.short}
      </span>
    );
  }

  return (
    <section className="mt-20">
      <h2 className="text-3xl">Every answer</h2>
      <p className="mt-3 max-w-2xl">
        “Under 1%” means you varied that habit and we saw no reliable difference. If it
        matters for that lift, it is probably by less than the figure shown.
      </p>
      <table className="answers mt-6" role="table">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">
              Lift
            </th>
            {HABITS.map(([id, name]) => (
              <th key={id} role="columnheader" scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {lifts.map((lift) => (
            <tr key={lift} role="row">
              <th className="capitalize-first" role="rowheader" scope="row">
                {lift}
              </th>
              {HABITS.map(([id, name]) => (
                <td key={id} role="cell">
                  <span aria-hidden="true" className="answers-label">
                    {name}
                  </span>
                  <span>{answer(lift, id)}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {unknown.length > 0 ? (
        <div className="mt-8 max-w-2xl">
          <h3 className="text-xl">What your log can’t answer yet</h3>
          {[...Map.groupBy(unknown, (item) => item.lift)].map(([lift, items]) => (
            <details className="mt-3" key={lift} open={unknown.length <= 3}>
              <summary>
                <span className="capitalize-first font-semibold">{lift}</span>:{" "}
                {list(items.map((item) => item.lever))}
              </summary>
              <ul className="mt-1 space-y-1">
                {items.map((item) => (
                  <li key={item.id}>
                    {items.length > 1 ? `${upperFirst(item.lever)}: ` : ""}
                    {item.note}
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

function upperFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function list(items: string[]): string {
  return new Intl.ListFormat("en", { type: "conjunction" }).format(items);
}
