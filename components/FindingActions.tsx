"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FindingStatus } from "../lib/types.ts";

const actions: Array<{ status: FindingStatus; label: string }> = [
  { status: "acknowledged", label: "Acknowledge" },
  { status: "resolved", label: "Resolve" },
  { status: "false_positive", label: "False positive" }
];

export function FindingActions({ findingId, currentStatus }: { findingId?: string; currentStatus: FindingStatus }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [pendingStatus, setPendingStatus] = useState<FindingStatus | undefined>();
  const [error, setError] = useState<string | undefined>();

  if (!findingId || currentStatus === "resolved" || currentStatus === "false_positive") {
    return null;
  }

  async function updateStatus(status: FindingStatus) {
    setPendingStatus(status);
    setError(undefined);

    const response = await fetch(`/api/findings/${findingId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        status,
        note: note.trim() || undefined,
        feedbackReason: status === "false_positive" ? note.trim() || "Marked as false positive" : undefined
      })
    });

    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? "Update mislukt.");
      setPendingStatus(undefined);
      return;
    }

    setNote("");
    setPendingStatus(undefined);
    router.refresh();
  }

  return (
    <div className="mt-3 grid gap-2">
      <input
        value={note}
        onChange={(event) => setNote(event.target.value)}
        className="w-full rounded border border-line bg-white px-3 py-2 text-sm"
        placeholder="Notitie"
      />
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => (
          <button
            key={action.status}
            type="button"
            onClick={() => updateStatus(action.status)}
            disabled={Boolean(pendingStatus)}
            className="rounded border border-line bg-panel px-3 py-2 text-xs font-semibold text-ink hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pendingStatus === action.status ? "Opslaan..." : action.label}
          </button>
        ))}
      </div>
      {error ? <p className="text-xs text-critical">{error}</p> : null}
    </div>
  );
}
