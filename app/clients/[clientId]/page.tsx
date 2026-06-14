import { notFound } from "next/navigation";
import { FindingList } from "../../../components/FindingList.tsx";
import { getClientHealth, mockClients, mockRuns } from "../../../lib/mock/data.ts";

export default async function ClientDetailPage({ params }: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params;
  const client = mockClients.find((item) => item.id === clientId);

  if (!client) {
    notFound();
  }

  const health = getClientHealth(client.id);
  const latestRun = mockRuns[0];

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink">{client.name}</h1>
          <p className="mt-1 text-sm text-slate-700">Laatste run: {new Date(latestRun.finishedAt ?? latestRun.startedAt).toLocaleString("nl-NL")}</p>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center text-sm">
          <Metric label="Critical" value={health.counts.critical} />
          <Metric label="Warning" value={health.counts.warning} />
          <Metric label="Info" value={health.counts.info} />
        </div>
      </section>

      <section className="grid gap-3 rounded border border-line bg-white p-4 md:grid-cols-3">
        <label className="text-sm text-slate-700">
          Severity
          <select className="mt-1 w-full rounded border border-line bg-white px-3 py-2">
            <option>Alle severities</option>
            <option>Critical</option>
            <option>Warning</option>
            <option>Info</option>
          </select>
        </label>
        <label className="text-sm text-slate-700">
          Status
          <select className="mt-1 w-full rounded border border-line bg-white px-3 py-2">
            <option>Open</option>
            <option>Acknowledged</option>
            <option>Resolved</option>
            <option>False positive</option>
          </select>
        </label>
        <label className="text-sm text-slate-700">
          Notitie voor statusactie
          <input className="mt-1 w-full rounded border border-line bg-white px-3 py-2" placeholder="Wordt in PR 5 opgeslagen" />
        </label>
      </section>

      <FindingList findings={health.findings} />
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded border border-line bg-white px-4 py-3">
      <div className="text-lg font-semibold text-ink">{value}</div>
      <div className="text-xs text-slate-600">{label}</div>
    </div>
  );
}
