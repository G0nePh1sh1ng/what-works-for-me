import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { getWorkoutEventsPage, HevyApiError, syncWorkoutEvents } from "./api-client";

const updatedEvent = {
  type: "updated",
  workout: {
    id: "workout-1",
    title: "Upper body",
    start_time: "2026-12-20T10:00:00Z",
    updated_at: "2026-12-20T11:00:00Z",
  },
};

describe("Hevy workout events client", () => {
  beforeEach(() => {
    process.env.HEVY_API_BASE_URL = "https://api.hevyapp.com";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.HEVY_API_BASE_URL;
  });

  it("requests the documented event route and pagination parameters", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        Response.json({ page: 2, page_count: 2, events: [updatedEvent] }),
      );
    vi.stubGlobal("fetch", fetchMock);

    await getWorkoutEventsPage("private-token", {
      page: 2,
      pageSize: 10,
      since: "2026-12-19T00:00:00Z",
    });

    const [url, options] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.pathname).toBe("/v1/workouts/events");
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.get("pageSize")).toBe("10");
    expect(url.searchParams.get("since")).toBe("2026-12-19T00:00:00Z");
    expect(new Headers(options.headers).get("authorization")).toBe(
      "Bearer private-token",
    );
  });

  it("walks every response page and returns the newest event timestamp", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({
          page: 1,
          page_count: 2,
          events: [updatedEvent],
        }),
      )
      .mockResolvedValueOnce(
        Response.json({
          page: 2,
          page_count: 2,
          events: [
            {
              type: "deleted",
              id: "workout-2",
              deleted_at: "2026-12-20T12:00:00Z",
            },
          ],
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const result = await syncWorkoutEvents("private-token", "2026-12-19T00:00:00Z");

    expect(result.events).toHaveLength(2);
    expect(result.nextCursor).toBe("2026-12-20T12:00:00Z");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("retries a rate-limited read and honors Retry-After", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(null, {
          status: 429,
          headers: { "Retry-After": "0" },
        }),
      )
      .mockResolvedValueOnce(Response.json({ page: 1, page_count: 1, events: [] }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getWorkoutEventsPage("private-token")).resolves.toEqual({
      page: 1,
      page_count: 1,
      events: [],
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("accepts an empty feed with zero available pages", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(Response.json({ page: 1, page_count: 0, events: [] }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(syncWorkoutEvents("private-token")).resolves.toEqual({
      events: [],
      nextCursor: "1970-01-01T00:00:00Z",
    });
  });

  it("reads again once after a dropped connection, and after a server error", async () => {
    const page = () => Response.json({ page: 1, page_count: 0, events: [] });
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce(new Response(null, { status: 500 }))
      .mockResolvedValueOnce(page());
    vi.stubGlobal("fetch", fetchMock);
    await expect(getWorkoutEventsPage("private-token")).resolves.toBeTruthy();

    fetchMock.mockReset().mockRejectedValue(new TypeError("fetch failed"));
    await expect(getWorkoutEventsPage("private-token")).rejects.toThrow("fetch failed");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does not silently retry after the retry budget is exhausted", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(null, {
        status: 429,
        headers: { "Retry-After": "0" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(getWorkoutEventsPage("private-token")).rejects.toBeInstanceOf(
      HevyApiError,
    );
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("rejects page sizes outside the API maximum", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      getWorkoutEventsPage("private-token", { pageSize: 11 }),
    ).rejects.toThrow("between 1 and 10");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
