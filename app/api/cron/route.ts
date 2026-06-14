import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "../../../lib/data/monitoring.ts";
import { runMonitoring } from "../../../lib/run/engine.ts";

export async function POST(request: Request) {
  return handleCron(request);
}

export async function GET(request: Request) {
  return handleCron(request);
}

async function handleCron(request: Request) {
  const expectedSecret = process.env.CRON_SECRET;
  const providedSecret = request.headers.get("authorization")?.replace("Bearer ", "");

  if (expectedSecret && providedSecret !== expectedSecret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase service env vars ontbreken; cron kan nog geen runs wegschrijven." }, { status: 503 });
  }

  const url = new URL(request.url);
  const mode = url.searchParams.get("mode") === "live" ? "live" : "fixture";

  try {
    const result = await runMonitoring(mode);
    return NextResponse.json({ accepted: true, ...result });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Cron run mislukt." }, { status: 500 });
  }
}
