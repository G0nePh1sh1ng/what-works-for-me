import { connection, NextResponse } from "next/server";
import { getOAuthConfiguration } from "@/lib/hevy/config";
import { ConnectionEndedError, refreshTokens, type HevyTokens } from "@/lib/hevy/oauth";
import { clearSession, getSession, isExpiring, saveSession } from "@/lib/hevy/session";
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
    return new Response(null, { status: 303, headers: { Location: "/connect" } });
  }
  const { appUrl } = getOAuthConfiguration();
  const isSecondLook = new URL(request.url).searchParams.has("again");
  if (isSecondLook && !isExpiring(session)) {
    return NextResponse.redirect(new URL("/report?fresh=1", appUrl));
  }
  try {
    const tokens = await refreshOnce(session.refreshToken);
    await saveSession({ ...session, ...tokens });
    return NextResponse.redirect(new URL("/report?fresh=1", appUrl));
  } catch (error) {
    if (error instanceof ConnectionEndedError && !isSecondLook) {
      // Another tab may have used the token on another server a moment ago. Its new
      // login is in the browser by now, so look at the cookie once more.
      await new Promise((resolve) => setTimeout(resolve, 1_000));
      return NextResponse.redirect(new URL("/api/hevy/refresh?again=1", appUrl));
    }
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
