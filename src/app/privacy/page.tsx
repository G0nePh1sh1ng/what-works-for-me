import type { Metadata } from "next";
import { PageFrame } from "@/components/site-layout";

export const metadata: Metadata = {
  title: "Privacy",
};

export default function PrivacyPage() {
  return (
    <PageFrame>
      <main className="page-width content-page prose">
        <p className="eyebrow">Privacy by default</p>
        <h1>Your training data is personal.</h1>
        <p className="content-intro">
          This starter is intentionally conservative about data access and storage.
          Replace this page with an accurate policy before inviting real users or
          submitting a finished project.
        </p>

        <h2>What this starter does</h2>
        <p>
          Demo mode uses fictional workout examples stored in the repository. It does
          not need a Hevy account or transmit demo data to Hevy. When configured, the
          server can exchange an OAuth authorization code and call the documented Hevy
          API on behalf of the connected user.
        </p>

        <h2>Credentials and tokens</h2>
        <p>
          OAuth secrets are read only by server code. Session tokens are encrypted with
          an application key and stored in an HttpOnly, SameSite cookie; they are not
          made available to browser JavaScript. Never commit environment files,
          credentials, or tokens.
        </p>

        <h2>Data use and retention</h2>
        <p>
          This scaffold has no database, analytics tracker, or webhook receiver. The
          workout event sync utility returns data to its caller and does not persist it.
          Before adding storage, document what is collected, why it is needed, how long
          it is retained, and how users can disconnect and request deletion.
        </p>
        <p>
          Do not use Hevy user data to train AI models, sell user data, or process it
          beyond the permissions and purposes allowed by Hevy&apos;s Developer Terms.
        </p>

        <h2>Before launch</h2>
        <p>
          Confirm your integration complies with current Hevy Developer Terms,
          applicable privacy law, and the Hevy Labs competition rules. Add a contact
          method, retention period, and complete controller/processor disclosures before
          going live.
        </p>
      </main>
    </PageFrame>
  );
}
