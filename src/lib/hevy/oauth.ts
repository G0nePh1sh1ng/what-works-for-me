import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { getOAuthCallbackUrl, getOAuthConfiguration } from "./config";

export interface OAuthTokenResponse {
  accessToken: string;
  expiresAt?: number;
}

export function createOAuthState(): string {
  return randomUUID();
}

export function createPkceVerifier(): string {
  return randomBytes(32).toString("base64url");
}

export function getAuthorizationUrl(state: string, codeVerifier?: string): URL {
  const configuration = getOAuthConfiguration();
  const url = new URL(configuration.authorizationUrl);

  if (configuration.pkceEnabled && !codeVerifier) {
    throw new Error("A PKCE verifier is required by the OAuth configuration.");
  }

  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", configuration.clientId);
  url.searchParams.set("redirect_uri", getOAuthCallbackUrl(configuration).toString());
  url.searchParams.set("state", state);
  url.searchParams.set("scope", configuration.scopes);
  if (configuration.pkceEnabled && codeVerifier) {
    url.searchParams.set("code_challenge", createPkceChallenge(codeVerifier));
    url.searchParams.set("code_challenge_method", "S256");
  }

  return url;
}

export async function exchangeAuthorizationCode(
  code: string,
  codeVerifier?: string,
): Promise<OAuthTokenResponse> {
  const configuration = getOAuthConfiguration();
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: getOAuthCallbackUrl(configuration).toString(),
  });
  const headers = new Headers({
    "Content-Type": "application/x-www-form-urlencoded",
    Accept: "application/json",
  });

  if (configuration.pkceEnabled) {
    if (!codeVerifier) {
      throw new Error("A PKCE verifier is required by the OAuth configuration.");
    }
    body.set("code_verifier", codeVerifier);
  }

  if (configuration.tokenAuthMethod === "client_secret_post") {
    body.set("client_id", configuration.clientId);
    body.set("client_secret", configuration.clientSecret);
  } else {
    const credentials = `${encodeURIComponent(configuration.clientId)}:${encodeURIComponent(configuration.clientSecret)}`;
    headers.set(
      "Authorization",
      `Basic ${Buffer.from(credentials).toString("base64")}`,
    );
  }

  const response = await fetch(configuration.tokenUrl, {
    method: "POST",
    headers,
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    throw new Error(`OAuth token exchange failed with HTTP ${response.status}.`);
  }

  const tokenResponse: unknown = await response.json();
  if (!isTokenResponse(tokenResponse)) {
    throw new Error("OAuth token response is missing a valid bearer access token.");
  }

  const expiresAt =
    typeof tokenResponse.expires_in === "number"
      ? Date.now() + tokenResponse.expires_in * 1000
      : undefined;

  return {
    accessToken: tokenResponse.access_token,
    expiresAt,
  };
}

function createPkceChallenge(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}

function isTokenResponse(value: unknown): value is {
  access_token: string;
  token_type: string;
  expires_in?: number;
} {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const response = value as Record<string, unknown>;
  return (
    typeof response.access_token === "string" &&
    response.access_token.length > 0 &&
    typeof response.token_type === "string" &&
    response.token_type.toLowerCase() === "bearer" &&
    (response.expires_in === undefined ||
      (typeof response.expires_in === "number" &&
        Number.isFinite(response.expires_in) &&
        response.expires_in > 0))
  );
}
