import { getRuns } from "../../lib/data/monitoring.ts";

export default async function RunsPage() {
  const { runs, mode } = await getRuns();

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-semibold text-ink">Run-historie</h1>
        <p className="mt-1 text-sm text-slate-700">Controleer of de dagelijkse monitoring zelf draait.{mode === "mock" ? " Fixture mode." : ""}</p>
      </section>

      <section className="overflow-hidden rounded border border-line bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-panel text-xs uppercase tracking-wide text-slate-600">
            <tr>
              <th className="px-4 py-3">Run</th>
              <th className="px-4 py-3">Start</th>
              <th className="px-4 py-3">Einde</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Samenvatting</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {runs.map((run) => (
              <tr key={run.id}>
                <td className="px-4 py-4 font-medium text-ink">{run.id}</td>
                <td className="px-4 py-4">{new Date(run.startedAt).toLocaleString("nl-NL")}</td>
                <td className="px-4 py-4">{run.finishedAt ? new Date(run.finishedAt).toLocaleString("nl-NL") : "-"}</td>
                <td className="px-4 py-4">{run.status}</td>
                <td className="px-4 py-4">{JSON.stringify(run.summary)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
