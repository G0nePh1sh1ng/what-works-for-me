import "server-only";
import { cookies } from "next/headers";
import { seal, unseal } from "./crypto";
import type { HevyTokens } from "./oauth";

const SESSION_COOKIE = "whatworks_session";
const STATE_COOKIE = "whatworks_oauth_state";
const STATE_MAX_AGE_SECONDS = 10 * 60;
const REFRESH_EARLY_MS = 2 * 60_000;
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export interface Session extends HevyTokens {
  userId: string;
  timeZone: string;
}

export interface PendingLogin {
  state: string;
  timeZone: string;
}

const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge,
});

/**
 * There is no database. The login lives in this one encrypted cookie, so clearing it
 * removes everything the app holds about a person.
 */
export async function getSession(): Promise<Session | null> {
  return read<Session>(SESSION_COOKIE);
}

/** Leaves enough time to read a long history before the login runs out. */
export function isExpiring(session: Session): boolean {
  return session.expiresAt - Date.now() < REFRESH_EARLY_MS;
}

export async function saveSession(session: Session): Promise<void> {
  (await cookies()).set(
    SESSION_COOKIE,
    seal(JSON.stringify(session)),
    cookieOptions(SESSION_MAX_AGE_SECONDS),
  );
}

export async function clearSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function savePendingLogin(pending: PendingLogin): Promise<void> {
  (await cookies()).set(
    STATE_COOKIE,
    seal(JSON.stringify(pending)),
    cookieOptions(STATE_MAX_AGE_SECONDS),
  );
}

export async function consumePendingLogin(): Promise<PendingLogin | null> {
  const pending = await read<PendingLogin>(STATE_COOKIE);
  (await cookies()).delete(STATE_COOKIE);
  return pending;
}

async function read<T>(name: string): Promise<T | null> {
  const sealed = (await cookies()).get(name)?.value;
  const plain = sealed ? unseal(sealed) : null;
  // Only this app can seal a value, so a readable one has the shape it was saved with.
  return plain ? (JSON.parse(plain) as T) : null;
}
