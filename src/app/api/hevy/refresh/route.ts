import { connection, NextResponse } from "next/server";
import { getOAuthConfiguration } from "@/lib/hevy/config";
import { ConnectionEndedError, refreshTokens, type HevyTokens } from "@/lib/hevy/oauth";
import { clearSession, getSession, saveSession } from "@/lib/hevy/session";
import { forgetReport } from "@/lib/report";

const KEEP_MS = 60_000;

/**
 * A refresh token works once. Two tabs opened together would both spend it, so the
 * second one shares the first one's answer.
 */
const inFlight = new Map<string, Promise<HevyTokens>>();

/** Pages cannot set cookies, so an expired login passes through here on its way. */
export async function GET(request: Request) {
  await connection();
  const session = await getSession();
  if (!session) {
    return NextResponse.redirect(new URL("/connect", request.url));
  }
  const { appUrl } = getOAuthConfiguration();
  try {
    const tokens = await refreshOnce(session.refreshToken);
    await saveSession({ ...session, ...tokens });
    return NextResponse.redirect(new URL("/report", appUrl));
  } catch (error) {
    if (error instanceof ConnectionEndedError) {
      forgetReport(session.userId);
      await clearSession();
      return NextResponse.redirect(new URL("/connect?error=ended", appUrl));
    }
    console.error(
      "Refresh failed:",
      error instanceof Error ? error.message : "unknown",
    );
    return NextResponse.redirect(new URL("/connect?error=hevy_down", appUrl));
  }
}

function refreshOnce(refreshToken: string): Promise<HevyTokens> {
  const running = inFlight.get(refreshToken);
  if (running) {
    return running;
  }
  const started = refreshTokens(refreshToken);
  inFlight.set(refreshToken, started);
  const forget = () => inFlight.delete(refreshToken);
  started.then(() => setTimeout(forget, KEEP_MS).unref(), forget);
  return started;
}
