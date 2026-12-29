import { NextResponse } from "next/server";
import { clearSession, getSession } from "@/lib/hevy/session";
import { forgetReport } from "@/lib/report";

export async function POST(request: Request) {
  const session = await getSession();
  if (session) {
    forgetReport(session.userId);
  }
  await clearSession();
  return NextResponse.redirect(new URL("/connect?done=1", request.url), 303);
}
