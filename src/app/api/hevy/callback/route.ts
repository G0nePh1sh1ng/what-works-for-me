import { timingSafeEqual } from "node:crypto";
import { connection, NextResponse } from "next/server";
import {
  getMissingOAuthConfiguration,
  getOAuthConfiguration,
  isDemoMode,
} from "@/lib/hevy/config";
import { exchangeAuthorizationCode } from "@/lib/hevy/oauth";
import { consumePendingLogin, saveSession } from "@/lib/hevy/session";

export async function GET(request: Request) {
  await connection();
  if (isDemoMode() || getMissingOAuthConfiguration().length > 0) {
    return new Response(null, { status: 404 });
  }
  const { appUrl } = getOAuthConfiguration();
  const params = new URL(request.url).searchParams;
  const fail = (error: string) =>
    NextResponse.redirect(new URL(`/connect?error=${error}`, appUrl));

  const pending = await consumePendingLogin();
  const received = params.get("state");
  if (!received || !pending || !isSame(received, pending.state)) {
    return fail("invalid_state");
  }
  if (params.has("error")) {
    return fail(
      params.get("error") === "access_denied" ? "access_denied" : "oauth_error",
    );
  }
  const code = params.get("code");
  if (!code) {
    return fail("oauth_error");
  }

  try {
    const { userId, accessToken, refreshToken, expiresAt } =
      await exchangeAuthorizationCode(code);
    await saveSession({
      userId,
      accessToken,
      refreshToken,
      expiresAt,
      timeZone: pending.timeZone,
    });
    return NextResponse.redirect(new URL("/report", appUrl));
  } catch (error) {
    console.error("Login failed:", error instanceof Error ? error.message : "unknown");
    return fail("token_exchange_failed");
  }
}

function isSame(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.byteLength === b.byteLength && timingSafeEqual(a, b);
}
