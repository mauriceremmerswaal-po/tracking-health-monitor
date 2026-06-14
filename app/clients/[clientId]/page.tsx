import { notFound } from "next/navigation";
import { FindingList } from "../../../components/FindingList.tsx";
import { getClientDetail, isFindingSeverity, isFindingStatus } from "../../../lib/data/monitoring.ts";
import type { FindingSeverity, FindingStatus } from "../../../lib/types.ts";

export default async function ClientDetailPage({
  params,
  searchParams
}: {
  params: Promise<{ clientId: string }>;
  searchParams: Promise<{ severity?: string; status?: string }>;
}) {
  const { clientId } = await params;
  const query = await searchParams;
  const severity = isFindingSeverity(query.severity) ? query.severity : undefined;
  const status = isFindingStatus(query.status) ? query.status : "open";
  const detail = await getClientDetail(clientId, { severity, status });

  if (!detail) {
    notFound();
  }

  const { client, latestRun } = detail;

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink">{client.name}</h1>
          <p className="mt-1 text-sm text-slate-700">
            Laatste run: {latestRun ? new Date(latestRun.finishedAt ?? latestRun.startedAt).toLocaleString("nl-NL") : "-"}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center text-sm">
          <Metric label="Critical" value={detail.counts.critical} />
          <Metric label="Warning" value={detail.counts.warning} />
          <Metric label="Info" value={detail.counts.info} />
        </div>
      </section>

      <form className="grid gap-3 rounded border border-line bg-white p-4 md:grid-cols-[1fr_1fr_auto]" action={`/clients/${client.id}`}>
        <label className="text-sm text-slate-700">
          Severity
          <select name="severity" defaultValue={severity ?? ""} className="mt-1 w-full rounded border border-line bg-white px-3 py-2">
            <option value="">Alle severities</option>
            <SeverityOption value="critical" label="Critical" />
            <SeverityOption value="warning" label="Warning" />
            <SeverityOption value="info" label="Info" />
          </select>
        </label>
        <label className="text-sm text-slate-700">
          Status
          <select name="status" defaultValue={status} className="mt-1 w-full rounded border border-line bg-white px-3 py-2">
            <StatusOption value="open" label="Open" />
            <StatusOption value="acknowledged" label="Acknowledged" />
            <StatusOption value="resolved" label="Resolved" />
            <StatusOption value="false_positive" label="False positive" />
          </select>
        </label>
        <button className="self-end rounded border border-line bg-ink px-4 py-2 text-sm font-semibold text-white">Filter</button>
      </form>

      <FindingList findings={detail.findings} showActions />
    </div>
  );
}

function SeverityOption({ value, label }: { value: FindingSeverity; label: string }) {
  return <option value={value}>{label}</option>;
}

function StatusOption({ value, label }: { value: FindingStatus; label: string }) {
  return <option value={value}>{label}</option>;
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded border border-line bg-white px-4 py-3">
      <div className="text-lg font-semibold text-ink">{value}</div>
      <div className="text-xs text-slate-600">{label}</div>
    </div>
  );
}
