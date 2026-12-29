import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { getExerciseTemplates } from "./api-client";
import { getMissingOAuthConfiguration } from "./config";
import { seal, unseal } from "./crypto";
import { latestWorkouts } from "./history";
import {
  ConnectionEndedError,
  exchangeAuthorizationCode,
  getAuthorizationUrl,
  refreshTokens,
} from "./oauth";

const tokens = {
  access_token: "access",
  refresh_token: "refresh",
  token_type: "Bearer",
  expires_in: 3600,
};

describe("Hevy login", () => {
  beforeEach(() => {
    vi.stubEnv("APP_URL", "https://whatworks.example");
    vi.stubEnv("HEVY_CLIENT_ID", "client-id");
    vi.stubEnv("HEVY_CLIENT_SECRET", "client-secret");
    vi.stubEnv("SESSION_ENCRYPTION_KEY", Buffer.alloc(32, 7).toString("base64"));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("sends people to Hevy's published login page", () => {
    const url = getAuthorizationUrl("state-value");
    expect(url.origin + url.pathname).toBe("https://hevy.com/oauth/authorize");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_id: "client-id",
      redirect_uri: "https://whatworks.example/api/hevy/callback",
      state: "state-value",
    });
  });

  it("trades the code for tokens and a user", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(Response.json({ ...tokens, user_id: "u1" }));
    vi.stubGlobal("fetch", fetchMock);
    const login = await exchangeAuthorizationCode("code");
    expect(login).toMatchObject({ userId: "u1", accessToken: "access" });
    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.toString()).toBe("https://hevy.com/api/token");
    expect(new URLSearchParams(String(init.body)).get("client_secret")).toBe(
      "client-secret",
    );
  });

  it("tells a removed connection apart from our own bad credentials", async () => {
    const answer = (error: string) =>
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(Response.json({ error }, { status: 400 })),
      );
    answer("invalid_grant");
    await expect(refreshTokens("old")).rejects.toBeInstanceOf(ConnectionEndedError);
    answer("invalid_client");
    await expect(refreshTokens("old")).rejects.not.toBeInstanceOf(ConnectionEndedError);
  });

  it("seals cookies so they cannot be read or changed", () => {
    const sealed = seal("secret");
    expect(sealed).not.toContain("secret");
    expect(unseal(sealed)).toBe("secret");
    expect(unseal(`${sealed.slice(0, -2)}xx`)).toBeNull();
    expect(unseal("junk")).toBeNull();
  });

  it("names unusable settings without showing them", () => {
    vi.stubEnv("APP_URL", "http://whatworks.example");
    vi.stubEnv("SESSION_ENCRYPTION_KEY", "short");
    const missing = getMissingOAuthConfiguration().join(" ");
    expect(missing).toMatch(/APP_URL .*SESSION_ENCRYPTION_KEY/);
    expect(missing).not.toContain("short");
  });
});

describe("reading Hevy", () => {
  it("keeps the newest version of a workout and drops deleted ones", () => {
    const workout = (id: string, title: string) => ({
      type: "updated" as const,
      workout: { id, title, start_time: "", updated_at: "" },
    });
    expect(
      latestWorkouts([
        workout("a", "new"),
        { type: "deleted", id: "b" },
        workout("a", "old"),
        workout("b", "gone"),
      ]).map((entry) => entry.title),
    ).toEqual(["new"]);
  });

  it("reads every page of exercises and skips malformed ones", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: URL) => {
        const page = url.searchParams.get("page");
        return Response.json({
          page_count: 2,
          exercise_templates: [
            { id: `x${page}`, title: "X", primary_muscle_group: "chest" },
            { id: 5 },
          ],
        });
      }),
    );
    const templates = await getExerciseTemplates("token");
    vi.unstubAllGlobals();
    expect(templates.map((entry) => entry.id)).toEqual(["x1", "x2"]);
  });
});
