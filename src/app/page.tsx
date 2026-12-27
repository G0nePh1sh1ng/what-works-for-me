import Link from "next/link";
import { PageFrame } from "@/components/site-layout";

export default function Home() {
  return (
    <PageFrame>
      <main className="page-width">
        <section className="hero">
          <div>
            <p className="eyebrow">Insight</p>
            <h1>What Works for Me</h1>
            <p className="hero-copy">Personal training history analysis with lagged factors, effect sizes, confidence intervals, and clear limits. This is a Hevy Labs concept preview; product features are not implemented yet.</p>
            <div className="action-row">
              <Link className="button" href="/dashboard">Open concept <span aria-hidden="true">-&gt;</span></Link>
            </div>
          </div>
        </section>
      </main>
    </PageFrame>
  );
}

