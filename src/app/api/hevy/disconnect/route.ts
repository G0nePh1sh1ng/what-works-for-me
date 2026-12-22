import { NextResponse } from "next/server";
import { clearHevySession } from "@/lib/hevy/session";

export async function POST(request: Request) {
  await clearHevySession();
  return NextResponse.redirect(new URL("/connect", request.url), 303);
}
