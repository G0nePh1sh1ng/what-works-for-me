import { NextResponse } from "next/server";
import { getMissingOAuthConfiguration, isDemoMode } from "@/lib/hevy/config";
import { createOAuthState, getAuthorizationUrl } from "@/lib/hevy/oauth";
import { savePendingLogin } from "@/lib/hevy/session";

/** A POST, so no link preview or prefetch can start a login. */
export async function POST(request: Request) {
  if (isDemoMode() || getMissingOAuthConfiguration().length > 0) {
    return new Response(null, { status: 303, headers: { Location: "/connect" } });
  }
  const form = await request.formData();
  const state = createOAuthState();
  await savePendingLogin({ state, timeZone: validTimeZone(form.get("timeZone")) });
  return NextResponse.redirect(getAuthorizationUrl(state), 303);
}

function validTimeZone(value: FormDataEntryValue | null): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: String(value),
    }).resolvedOptions().timeZone;
  } catch {
    return "UTC";
  }
}
