import type { Metadata } from "next";
import { Contact } from "@/components/contact";
import { PageFrame } from "@/components/site-layout";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <PageFrame>
      <div className="prose max-w-2xl">
        <h1 className="text-4xl sm:text-5xl">Privacy</h1>
        <p className="text-lg">
          There is no database. We read your workouts, make the report, and let the
          workouts go.
        </p>
        <h2>What is read from Hevy</h2>
        <p>
          Your workouts, and the exercise list so sets can be counted per muscle. Never
          your body measurements, routines or profile.
        </p>
        <h2>What is kept, and for how long</h2>
        <ul>
          <li>
            Your Hevy login, user ID and time zone, encrypted in a cookie in your own
            browser, for up to 30 days.
          </li>
          <li>
            Your finished report, in the server’s memory, for up to 15 minutes, so a
            reload is quick. Your workouts are not kept.
          </li>
        </ul>
        <p>
          “Disconnect Hevy” on your report deletes your login right away. A copy of the
          report can stay in a server’s memory until its 15 minutes are up, and nobody
          can open it without your login. If you remove the app inside Hevy, the login
          stops working too.
        </p>
        <h2>What it is used for</h2>
        <p>
          Your report, with your consent, and nothing else. It is not sold, shared, used
          for ads, combined with other people’s data, used to train AI, or sent to an AI
          service.
        </p>
        <h2>Who else handles it</h2>
        <p>
          Vercel hosts the app, so requests pass through its servers, which can be
          outside your country. It keeps a short log of requests, such as the time and
          address of a page. Your workouts and report are never written to it.
        </p>
        <h2>Your rights</h2>
        <p>
          We use your data only because you agreed to it when you connected, and you can
          withdraw that at any time by disconnecting. You can also ask for a copy, a
          correction or deletion, or complain to your local data protection authority.
          Write to <Contact />. This app is for people aged 16 or over.
        </p>
        <h2>Cookies</h2>
        <p>
          The login cookie above, and one that protects the sign-in step for ten
          minutes. There is no tracking.
        </p>
      </div>
    </PageFrame>
  );
}
