"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** Weeks start on the lifter's own Monday, so the form sends the browser's time zone. */
export function TimeZoneField({ fallback }: { fallback: string }) {
  const timeZone = useSyncExternalStore(
    subscribe,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || fallback,
    () => fallback,
  );
  return <input name="timeZone" type="hidden" value={timeZone} />;
}
