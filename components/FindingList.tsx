import { SeverityBadge, StatusBadge } from "./SeverityBadge.tsx";
import { FindingActions } from "./FindingActions.tsx";
import type { Finding } from "../lib/types.ts";

export function FindingList({ findings, showActions = false }: { findings: Finding[]; showActions?: boolean }) {
  if (findings.length === 0) {
    return <div className="rounded border border-line bg-white p-4 text-sm text-slate-700">Geen findings voor deze filters.</div>;
  }

  return (
    <div className="divide-y divide-line rounded border border-line bg-white">
      {findings.map((finding) => (
        <article key={finding.id ?? finding.detailHash} className="grid gap-3 p-4 md:grid-cols-[160px_1fr_150px]">
          <div className="flex flex-wrap items-start gap-2">
            <SeverityBadge severity={finding.severity} />
            <StatusBadge status={finding.status ?? "open"} />
            <span className="rounded border border-line bg-panel px-2 py-1 text-xs text-slate-700">{finding.source}</span>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink">{finding.title}</h3>
            <p className="mt-1 text-sm text-slate-700">{finding.message}</p>
            <p className="mt-2 text-sm text-slate-600">{finding.remediationHint}</p>
            {finding.note ? <p className="mt-2 text-xs text-slate-500">Notitie: {finding.note}</p> : null}
            {finding.feedbackReason ? <p className="mt-1 text-xs text-slate-500">Feedback: {finding.feedbackReason}</p> : null}
            {showActions ? <FindingActions findingId={finding.id} currentStatus={finding.status ?? "open"} /> : null}
          </div>
          <div className="text-xs text-slate-600">
            <div>First: {formatDate(finding.firstSeenAt)}</div>
            <div>Last: {formatDate(finding.lastSeenAt)}</div>
          </div>
        </article>
      ))}
    </div>
  );
}

function formatDate(value?: string) {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat("nl-NL", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Europe/Amsterdam"
  }).format(new Date(value));
}
