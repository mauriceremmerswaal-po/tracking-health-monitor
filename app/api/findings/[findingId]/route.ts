import { NextResponse } from "next/server";
import { isFindingStatus, isSupabaseConfigured } from "../../../../lib/data/monitoring.ts";
import { createServiceSupabaseClient } from "../../../../lib/supabase/client.ts";

export async function PATCH(request: Request, { params }: { params: Promise<{ findingId: string }> }) {
  const { findingId } = await params;
  const body = (await request.json()) as { status?: string; note?: string; feedbackReason?: string };

  if (!isFindingStatus(body.status)) {
    return NextResponse.json({ error: "Ongeldige finding status." }, { status: 400 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase service env vars ontbreken; statusmutaties zijn alleen beschikbaar buiten fixture mode." }, { status: 503 });
  }

  const supabase = createServiceSupabaseClient();
  const { data: finding, error: readError } = await supabase
    .from("findings")
    .select("id,client_id,check_key,detail_hash")
    .eq("id", findingId)
    .maybeSingle();

  if (readError) {
    return NextResponse.json({ error: readError.message }, { status: 500 });
  }
  if (!finding) {
    return NextResponse.json({ error: "Finding niet gevonden." }, { status: 404 });
  }

  const update = {
    status: body.status,
    note: body.note ?? null,
    feedback_reason: body.feedbackReason ?? null
  };
  const { error: updateError } = await supabase.from("findings").update(update).eq("id", findingId);

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  if (body.status === "false_positive") {
    const reason = body.feedbackReason ?? body.note ?? "Marked as false positive";
    const { error: suppressionError } = await supabase.from("suppressions").insert({
      client_id: finding.client_id,
      check_key: finding.check_key,
      detail_hash: finding.detail_hash,
      reason
    });

    if (suppressionError) {
      return NextResponse.json({ error: suppressionError.message }, { status: 500 });
    }
  }

  return NextResponse.json({ findingId, accepted: true, status: body.status });
}
