import { connection } from "next/server";
import { Suspense } from "react";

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
  return email ? (
    <a className="text-link" href={`mailto:${email}`}>
      {email}
    </a>
  ) : (
    <strong>[contact email goes here before launch]</strong>
  );
}
