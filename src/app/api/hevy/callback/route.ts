import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getOAuthConfiguration } from "@/lib/hevy/config";
import { exchangeAuthorizationCode, type OAuthTokenResponse } from "@/lib/hevy/oauth";
import { consumeOAuthState, saveHevySession } from "@/lib/hevy/session";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const receivedState = requestUrl.searchParams.get("state");
  const { state: expectedState, codeVerifier } = await consumeOAuthState();
  const configuration = getOAuthConfiguration();
  const redirectUrl = new URL("/connect", configuration.appUrl);

  if (
    !receivedState ||
    !expectedState ||
    !secureStringEqual(receivedState, expectedState)
  ) {
    redirectUrl.searchParams.set("error", "invalid_state");
    return NextResponse.redirect(redirectUrl);
  }

  const providerError = requestUrl.searchParams.get("error");
  if (providerError) {
    redirectUrl.searchParams.set(
      "error",
      providerError === "access_denied" ? "access_denied" : "oauth_error",
    );
    return NextResponse.redirect(redirectUrl);
  }

  const code = requestUrl.searchParams.get("code");
  if (!code) {
    redirectUrl.searchParams.set("error", "missing_code");
    return NextResponse.redirect(redirectUrl);
  }

  let tokenResponse: OAuthTokenResponse;
  try {
    tokenResponse = await exchangeAuthorizationCode(code, codeVerifier);
  } catch {
    redirectUrl.searchParams.set("error", "token_exchange_failed");
    return NextResponse.redirect(redirectUrl);
  }

  try {
    await saveHevySession(tokenResponse);
  } catch {
    redirectUrl.searchParams.set("error", "session_setup_failed");
    return NextResponse.redirect(redirectUrl);
  }

  return NextResponse.redirect(new URL("/dashboard", configuration.appUrl));
}

function secureStringEqual(left: string, right: string): boolean {
  const leftBytes = Buffer.from(left);
  const rightBytes = Buffer.from(right);
  return (
    leftBytes.byteLength === rightBytes.byteLength &&
    timingSafeEqual(leftBytes, rightBytes)
  );
}
