import Link from "next/link";
import { PageFrame } from "@/components/site-layout";

const bars = [38, 55, 42, 78, 60, 92, 68];
const days = ["M", "T", "W", "T", "F", "S", "S"];

export default function Home() {
  return (
    <PageFrame>
      <main className="page-width">
        <section className="hero">
          <div>
            <p className="eyebrow">See the trend behind the last set</p>
            <h1>
              Every lift tells a story. <span>Find the signal.</span>
            </h1>
            <p className="hero-copy">
              Plateau Radar is an insight concept for per-lift trends, possible plateaus
              and fatigue patterns, and exploratory PR predictions. Insights would show
              their evidence and uncertainty; this scaffold does not analyze real
              training data.
            </p>
            <div className="action-row">
              <Link className="button" href="/dashboard">
                Open dashboard <span aria-hidden="true">-&gt;</span>
              </Link>
              <Link className="button button-secondary" href="/connect">
                Connect Hevy
              </Link>
            </div>
            <p
              className="muted-copy"
              style={{ marginTop: "1rem", fontSize: "0.75rem" }}
            >
              Fictional demo data only. No account is needed to explore.
            </p>
          </div>

          <aside
            aria-label="Sample training dashboard preview"
            className="preview-card"
          >
            <div className="preview-topline">
              <p className="preview-title">Lift trend preview</p>
              <span className="tag tag-live">
                <span aria-hidden="true" className="tag-dot" />
                SAMPLE DATA
              </span>
            </div>
            <p
              className="muted-copy"
              style={{ marginTop: "0.4rem", fontSize: "0.75rem" }}
            >
              Weekly working sets
            </p>
            <div aria-hidden="true" className="chart">
              {bars.map((height, index) => (
                <div className="chart-column" key={`${days[index]}-${index}`}>
                  <span className="chart-bar" style={{ height: `${height}%` }} />
                  <span className="chart-label">{days[index]}</span>
                </div>
              ))}
            </div>
            <div className="stat-grid">
              <div className="stat-tile">
                <span className="stat-value">4</span>
                <span className="stat-label">sessions this week</span>
              </div>
              <div className="stat-tile">
                <span className="stat-value">+2.5 kg</span>
                <span className="stat-label">bench estimated 1RM</span>
              </div>
            </div>
          </aside>
        </section>

        <section aria-label="Plateau Radar concept" className="feature-strip">
          <article className="feature">
            <p className="eyebrow">01 / Trend</p>
            <h2>Follow each lift over time</h2>
            <p>
              A planned per-lift view helps make changes in training performance easier
              to spot.
            </p>
          </article>
          <article className="feature">
            <p className="eyebrow">02 / Notice</p>
            <h2>Explore plateaus and fatigue</h2>
            <p>
              Potential patterns should be presented as signals to investigate, not a
              diagnosis or a coaching verdict.
            </p>
          </article>
          <article className="feature">
            <p className="eyebrow">03 / Estimate</p>
            <h2>See possible PR trajectories</h2>
            <p>
              Any future prediction should include the data window, assumptions, and
              uncertainty rather than promise a result.
            </p>
          </article>
        </section>
      </main>
    </PageFrame>
  );
}
