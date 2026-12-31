import { clearSession, getSession } from "@/lib/hevy/session";
import { forgetReport } from "@/lib/report";

export async function POST() {
  const session = await getSession();
  if (session) {
    forgetReport(session.userId);
  }
  await clearSession();
  return new Response(null, { status: 303, headers: { Location: "/connect?done=1" } });
}
