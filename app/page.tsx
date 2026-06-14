import Link from "next/link";
import { getOverview } from "../lib/data/monitoring.ts";

export default async function OverviewPage() {
  const { clients, latestRun, mode } = await getOverview();

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-semibold text-ink">Client health</h1>
        <p className="mt-1 text-sm text-slate-700">
          Laatste run: {latestRun ? new Date(latestRun.finishedAt ?? latestRun.startedAt).toLocaleString("nl-NL") : "-"}
          {mode === "mock" ? " · fixture mode" : ""}
        </p>
      </section>

      <section className="overflow-hidden rounded border border-line bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-panel text-xs uppercase tracking-wide text-slate-600">
            <tr>
              <th className="px-4 py-3">Klant</th>
              <th className="px-4 py-3">Health</th>
              <th className="px-4 py-3">Critical</th>
              <th className="px-4 py-3">Warning</th>
              <th className="px-4 py-3">Info</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {clients.map(({ client, health, counts }) => {
              return (
                <tr key={client.id}>
                  <td className="px-4 py-4">
                    <Link href={`/clients/${client.id}`} className="font-medium text-ink underline-offset-4 hover:underline">
                      {client.name}
                    </Link>
                  </td>
                  <td className="px-4 py-4">
                    <span className={healthClass(health)}>{health}</span>
                  </td>
                  <td className="px-4 py-4">{counts.critical}</td>
                  <td className="px-4 py-4">{counts.warning}</td>
                  <td className="px-4 py-4">{counts.info}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function healthClass(health: string) {
  const classes = {
    red: "border-critical/30 bg-red-50 text-critical",
    orange: "border-warning/30 bg-amber-50 text-warning",
    green: "border-ok/30 bg-emerald-50 text-ok"
  };

  return `rounded border px-2 py-1 text-xs font-semibold ${classes[health as keyof typeof classes]}`;
}
