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
            <p className="eyebrow">A thoughtful starting point</p>
            <h1>
              Make your training data <span>mean more.</span>
            </h1>
            <p className="hero-copy">
              Rep Ledger is a clean, privacy-first starter for building useful tools
              around your Hevy training history. Start with a working demo, then connect
              an account when your integration is ready.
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
              Demo data is local and fictional. No account is needed to explore.
            </p>
          </div>

          <aside
            aria-label="Sample training dashboard preview"
            className="preview-card"
          >
            <div className="preview-topline">
              <p className="preview-title">Training overview</p>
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

        <section aria-label="Starter features" className="feature-strip">
          <article className="feature">
            <p className="eyebrow">01 / Analyze</p>
            <h2>Small, tested training metrics</h2>
            <p>
              Start with estimated 1RM, working volume, and sets by muscle. Extend the
              analytics without coupling them to the UI.
            </p>
          </article>
          <article className="feature">
            <p className="eyebrow">02 / Connect</p>
            <h2>Keep secrets on the server</h2>
            <p>
              OAuth configuration and encrypted session handling stay on the server. The
              browser never receives an access token.
            </p>
          </article>
          <article className="feature">
            <p className="eyebrow">03 / Build</p>
            <h2>Designed for your next idea</h2>
            <p>
              App Router, strict TypeScript, responsive states, tests, and CI are ready
              before you add product features.
            </p>
          </article>
        </section>
      </main>
    </PageFrame>
  );
}
