import type { Metadata } from "next";
import Link from "next/link";
import { PageFrame } from "@/components/site-layout";
import { CALIBRATION, LIFTERS_PER_CASE } from "@/lib/model/calibration";

export const metadata: Metadata = { title: "Method" };

export default function MethodPage() {
  const [nothing] = CALIBRATION;
  return (
    <PageFrame>
      <div className="prose max-w-2xl">
        <h1 className="text-4xl sm:text-5xl">
          How it works, and how often it is wrong
        </h1>
        <p className="text-lg">
          Six choices are checked for each of your six most logged lifts: weekly sets,
          days per week, reps per set, days since that muscle was last trained, place in
          the workout and time of day.
        </p>

        <h2>The comparison</h2>
        <p>
          Sets, days and reps act slowly, so each week is judged by how fast the lift
          moved over the next three weeks compared with the last three. Rest, order and
          time of day act at once, so each session is compared with the sessions around
          it.
        </p>
        <p>
          Before comparing, we take out what would mislead: gains slowing down over the
          years, bouncing back after a bad patch, and changes in rep range that shift
          the strength estimate.
        </p>
        <p>
          Then we look for the split that best separates good results from poor ones,
          such as “14 sets or fewer” against “more than 14”.
        </p>

        <h2>Is it luck?</h2>
        <p>
          The best of many splits always looks good. So we slide your training choices
          along the calendar, to weeks where they cannot have caused anything, and run
          the same search each time. If chance often does as well, there is no finding.
          The result is then corrected for the number of questions asked.
        </p>
        <ul>
          <li>
            <strong>Clear</strong> means it passed after that correction (5% false
            discovery rate, Benjamini-Hochberg).
          </li>
          <li>
            <strong>A hint</strong> means it stood out alone (p at or below 0.02) but
            did not pass the correction.
          </li>
          <li>
            Ranges are 90% block bootstrap ranges, which respect that nearby weeks are
            alike.
          </li>
        </ul>
      </div>

      <section className="mt-12">
        <h2 className="text-2xl">Tested on lifters whose answers we know</h2>
        <p className="mt-3 max-w-2xl">
          We simulated {LIFTERS_PER_CASE} lifters for each row, hid known patterns in
          their logs, and counted how often the report got it right.
        </p>
        <div
          aria-label="How often findings were right"
          className="mt-5 overflow-x-auto"
          role="region"
          tabIndex={0}
        >
          <table className="plain-table min-w-[44rem]">
            <thead>
              <tr>
                <th scope="col">What was true</th>
                <th scope="col">Any clear finding</th>
                <th scope="col">Rest effect found</th>
                <th scope="col">Weekly sets effect found</th>
                <th scope="col">Clear findings that were wrong</th>
                <th scope="col">Range held the truth</th>
              </tr>
            </thead>
            <tbody>
              {CALIBRATION.map((row) => (
                <tr key={row.label}>
                  <th className="max-w-64" scope="row">
                    {row.label}
                  </th>
                  <td>{row.anyClear}%</td>
                  <td>{percent(row.restFound)}</td>
                  <td>{percent(row.setsFound)}</td>
                  <td>{percent(row.wrong)}</td>
                  <td>{percent(row.covered)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="mt-5 max-w-2xl list-disc space-y-2 pl-5">
          <li>
            With nothing to find, {nothing.anyClear}% of lifters were still told
            something was clear, and {nothing.anyHint}% got a hint.
          </li>
          <li>
            Same-day effects are found reliably. Slow ones are often missed, even when
            they are large. “No difference” can mean “too small to see”.
          </li>
          <li>
            Slow effects come out about 30% too small, because three-week averages blur
            when a change took hold. The far end of their range is stretched to make up
            for it.
          </li>
        </ul>
        <p className="mt-4 max-w-2xl text-soft">
          Real lifters are messier than simulated ones, so expect real results to be
          somewhat worse than this table.
        </p>
      </section>

      <div className="prose max-w-2xl">
        <h2>What it can never tell you</h2>
        <ul>
          <li>
            <strong>Cause.</strong> If you sleep better on weeks you train less, the log
            shows only the training. A planned test, like the ones we suggest, is much
            stronger proof.
          </li>
          <li>
            <strong>Things you never varied.</strong> No statistics can fix that.
          </li>
          <li>
            <strong>Things that moved together.</strong> If more sets always came with
            more days, the two cannot be told apart. The report names the stronger one
            and says so.
          </li>
          <li>
            <strong>Muscle growth.</strong> Strength is estimated with the Epley formula
            from sets of 12 reps or fewer. Assisted lifts are left out.
          </li>
        </ul>
        <p>
          <Link className="text-link" href="/sample">
            See it applied to a sample lifter
          </Link>
        </p>
      </div>
    </PageFrame>
  );
}

function percent(value: number | null): string {
  return value === null ? "Does not apply" : `${value}%`;
}
