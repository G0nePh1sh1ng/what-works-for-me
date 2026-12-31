import { connection } from "next/server";
import { Suspense } from "react";

const ISSUES_URL = "https://github.com/G0nePh1sh1ng/what-works-for-me/issues";

/** Read when the page is asked for, so the address can change without a new build. */
export function Contact() {
  return (
    <Suspense>
      <Address />
    </Suspense>
  );
}

async function Address() {
  await connection();
  const email = process.env.CONTACT_EMAIL?.trim();
  if (email) {
    return (
      <>
        Write to{" "}
        <a className="text-link" href={`mailto:${email}`}>
          {email}
        </a>
        .
      </>
    );
  }
  return (
    <>
      To reach us,{" "}
      <a className="text-link" href={ISSUES_URL}>
        open an issue on GitHub
      </a>
      . Issues are public, so leave out training, health and other private details.
    </>
  );
}
