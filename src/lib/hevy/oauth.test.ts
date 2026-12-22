import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  createPkceVerifier,
  exchangeAuthorizationCode,
  getAuthorizationUrl,
} from "./oauth";

describe("Hevy OAuth scaffolding", () => {
  beforeEach(() => {
    vi.stubEnv("APP_URL", "https://rep-ledger.example");
    vi.stubEnv("HEVY_CLIENT_ID", "client-id");
    vi.stubEnv("HEVY_CLIENT_SECRET", "client-secret");
    vi.stubEnv("HEVY_AUTHORIZATION_URL", "https://auth.example/authorize");
    vi.stubEnv("HEVY_TOKEN_URL", "https://auth.example/token");
    vi.stubEnv("HEVY_OAUTH_SCOPES", "workouts:read");
    vi.stubEnv("HEVY_TOKEN_AUTH_METHOD", "client_secret_post");
    vi.stubEnv("HEVY_OAUTH_PKCE", "true");
    vi.stubEnv("SESSION_ENCRYPTION_KEY", Buffer.alloc(32).toString("base64"));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("uses configured OAuth URLs and adds an S256 PKCE challenge", () => {
    const verifier = createPkceVerifier();
    const url = getAuthorizationUrl("state-value", verifier);
    const expectedChallenge = createHash("sha256").update(verifier).digest("base64url");

    expect(url.origin).toBe("https://auth.example");
    expect(url.pathname).toBe("/authorize");
    expect(url.searchParams.get("client_id")).toBe("client-id");
    expect(url.searchParams.get("redirect_uri")).toBe(
      "https://rep-ledger.example/api/hevy/callback",
    );
    expect(url.searchParams.get("scope")).toBe("workouts:read");
    expect(url.searchParams.get("state")).toBe("state-value");
    expect(url.searchParams.get("code_challenge")).toBe(expectedChallenge);
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
  });

  it("exchanges a code using the selected token auth method", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({
        access_token: "access-token",
        token_type: "Bearer",
        expires_in: 3600,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const verifier = createPkceVerifier();

    const result = await exchangeAuthorizationCode("authorization-code", verifier);

    expect(result.accessToken).toBe("access-token");
    expect(result.expiresAt).toBeGreaterThan(Date.now());
    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.toString()).toBe("https://auth.example/token");
    expect(init.method).toBe("POST");
    const body = new URLSearchParams(String(init.body));
    expect(body.get("client_id")).toBe("client-id");
    expect(body.get("client_secret")).toBe("client-secret");
    expect(body.get("grant_type")).toBe("authorization_code");
    expect(body.get("code")).toBe("authorization-code");
    expect(body.get("code_verifier")).toBe(verifier);
  });

  it("does not invent PKCE parameters when disabled", () => {
    vi.stubEnv("HEVY_OAUTH_PKCE", "false");
    const url = getAuthorizationUrl("state-value");

    expect(url.searchParams.has("code_challenge")).toBe(false);
    expect(url.searchParams.has("code_challenge_method")).toBe(false);
  });

  it("fails explicitly when the OAuth endpoint configuration is incomplete", () => {
    vi.stubEnv("HEVY_OAUTH_SCOPES", "");

    expect(() => getAuthorizationUrl("state-value")).toThrow("HEVY_OAUTH_SCOPES");
  });
});
