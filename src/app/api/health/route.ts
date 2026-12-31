import { connection } from "next/server";
import { getMissingOAuthConfiguration, isDemoMode } from "@/lib/hevy/config";

/** For the host's health check. Names a setting that is wrong, never its value. */
export async function GET() {
  await connection();
  const missing = isDemoMode() ? [] : getMissingOAuthConfiguration();
  return Response.json(
    missing.length > 0
      ? { status: "error", problem: `Settings to fix: ${missing.join(", ")}` }
      : { status: "ok" },
    {
      status: missing.length > 0 ? 503 : 200,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
