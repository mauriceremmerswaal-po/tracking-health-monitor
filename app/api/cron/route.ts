import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const expectedSecret = process.env.CRON_SECRET;
  const providedSecret = request.headers.get("authorization")?.replace("Bearer ", "");

  if (expectedSecret && providedSecret !== expectedSecret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    status: "accepted",
    mode: "fixture",
    message: "Cron endpoint scaffold. PR 5 koppelt dit idempotent aan adapters en Supabase writes."
  });
}
