import { NextResponse } from "next/server";
import { getOAuthConfiguration } from "@/lib/hevy/config";
import {
  createOAuthState,
  createPkceVerifier,
  getAuthorizationUrl,
} from "@/lib/hevy/oauth";
import { saveOAuthState } from "@/lib/hevy/session";

export async function GET(request: Request) {
  const requestOrigin = new URL(request.url).origin;
  const configuration = getOAuthConfiguration();
  if (requestOrigin !== configuration.appUrl.origin) {
    return NextResponse.json(
      { error: "Start OAuth from the origin configured in APP_URL." },
      { status: 400 },
    );
  }

  const state = createOAuthState();
  const codeVerifier = configuration.pkceEnabled ? createPkceVerifier() : undefined;
  const authorizationUrl = getAuthorizationUrl(state, codeVerifier);
  await saveOAuthState(state, codeVerifier);

  return NextResponse.redirect(authorizationUrl);
}
