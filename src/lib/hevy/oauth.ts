import "server-only";
import { randomUUID } from "node:crypto";
import { getOAuthCallbackUrl, getOAuthConfiguration } from "./config";

export interface HevyTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

export interface HevyLogin extends HevyTokens {
  userId: string;
  username: string;
}

/** Hevy no longer accepts this connection, usually because the user removed it. */
export class ConnectionEndedError extends Error {
  constructor() {
    super("Hevy has ended this connection.");
    this.name = "ConnectionEndedError";
  }
}

export function createOAuthState(): string {
  return randomUUID();
}

export function getAuthorizationUrl(state: string): URL {
  const configuration = getOAuthConfiguration();
  const url = new URL(configuration.authorizationUrl);
  url.searchParams.set("client_id", configuration.clientId);
  url.searchParams.set("redirect_uri", getOAuthCallbackUrl(configuration).toString());
  url.searchParams.set("state", state);
  return url;
}

export async function exchangeAuthorizationCode(code: string): Promise<HevyLogin> {
  const response = await requestToken({ grant_type: "authorization_code", code });
  if (!response.ok) {
    throw new Error(`Hevy rejected the sign-in code with HTTP ${response.status}.`);
  }
  const body = await readObject(response);
  if (typeof body.user_id !== "string" || !body.user_id) {
    throw new Error("Hevy's sign-in response did not include a user.");
  }
  return {
    ...parseTokens(body),
    userId: body.user_id,
    username: typeof body.username === "string" ? body.username : "",
  };
}

/** Each refresh token works once. Save the result before using it. */
export async function refreshTokens(refreshToken: string): Promise<HevyTokens> {
  const response = await requestToken({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
  });
  if (response.status === 400 || response.status === 401) {
    const body = await readObject(response).catch(
      () => ({}) as Record<string, unknown>,
    );
    // Our own bad credentials must never look like the user leaving.
    if (body.error !== "invalid_client") {
      throw new ConnectionEndedError();
    }
  }
  if (!response.ok) {
    throw new Error(`Hevy token refresh failed with HTTP ${response.status}.`);
  }
  return parseTokens(await readObject(response));
}

function requestToken(fields: Record<string, string>): Promise<Response> {
  const configuration = getOAuthConfiguration();
  return fetch(configuration.tokenUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: new URLSearchParams({
      ...fields,
      client_id: configuration.clientId,
      client_secret: configuration.clientSecret,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
}

async function readObject(response: Response): Promise<Record<string, unknown>> {
  const body: unknown = await response.json();
  if (typeof body !== "object" || body === null) {
    throw new Error("Hevy returned an unreadable token response.");
  }
  return body as Record<string, unknown>;
}

function parseTokens(body: Record<string, unknown>): HevyTokens {
  if (
    typeof body.access_token !== "string" ||
    !body.access_token ||
    typeof body.refresh_token !== "string" ||
    !body.refresh_token
  ) {
    throw new Error("Hevy's token response is missing a token.");
  }
  const seconds = typeof body.expires_in === "number" ? body.expires_in : 3600;
  return {
    accessToken: body.access_token,
    refreshToken: body.refresh_token,
    expiresAt: Date.now() + seconds * 1000,
  };
}
