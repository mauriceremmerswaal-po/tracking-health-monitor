import { NextResponse } from "next/server";

export async function PATCH(request: Request, { params }: { params: Promise<{ findingId: string }> }) {
  const { findingId } = await params;
  const body = (await request.json()) as { status?: string; note?: string; feedbackReason?: string };

  return NextResponse.json({
    findingId,
    accepted: true,
    requestedUpdate: body,
    mode: "mock",
    message: "Statusmutatie scaffold. PR 5 schrijft acknowledged/resolved/false_positive naar Supabase en suppressions."
  });
}
