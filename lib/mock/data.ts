import clientFixture from "../../fixtures/client.json" with { type: "json" };
import cookiebotProblem from "../../fixtures/cookiebot.problem.json" with { type: "json" };
import ga4AdminProblem from "../../fixtures/ga4-admin.problem.json" with { type: "json" };
import ga4DataProblem from "../../fixtures/ga4-data.problem.json" with { type: "json" };
import gtmProblem from "../../fixtures/gtm-container.problem.json" with { type: "json" };
import { runAllChecks } from "../checks/index.ts";
import type { CheckRun, ClientConfig, CookiebotConfig, Finding, Ga4Config, Ga4Report, GtmContainer } from "../types.ts";

export const mockClients = [clientFixture as ClientConfig];

export const mockRuns: CheckRun[] = [
  {
    id: "run-2026-06-14",
    startedAt: "2026-06-14T06:00:00.000Z",
    finishedAt: "2026-06-14T06:00:18.000Z",
    status: "success",
    summary: {
      clientsChecked: 1,
      openFindings: 14
    }
  },
  {
    id: "run-2026-06-13",
    startedAt: "2026-06-13T06:00:00.000Z",
    finishedAt: "2026-06-13T06:00:16.000Z",
    status: "success",
    summary: {
      clientsChecked: 1,
      openFindings: 9
    }
  }
];

export function getMockFindings(): Finding[] {
  const client = mockClients[0];
  const now = "2026-06-14T06:00:18.000Z";

  return runAllChecks(
    {
      gtm: gtmProblem as GtmContainer,
      ga4Config: ga4AdminProblem as Ga4Config,
      ga4Report: ga4DataProblem as Ga4Report,
      cookiebot: cookiebotProblem as CookiebotConfig
    },
    { client }
  ).map((finding, index) => ({
    ...finding,
    id: `finding-${index + 1}`,
    checkRunId: mockRuns[0].id,
    firstSeenAt: index < 4 ? "2026-06-10T06:00:00.000Z" : now,
    lastSeenAt: now,
    status: "open"
  }));
}

export function getClientHealth(clientId: string) {
  const findings = getMockFindings().filter((finding) => finding.clientId === clientId && finding.status === "open");
  const counts = {
    critical: findings.filter((finding) => finding.severity === "critical").length,
    warning: findings.filter((finding) => finding.severity === "warning").length,
    info: findings.filter((finding) => finding.severity === "info").length
  };
  const health = counts.critical > 0 ? "red" : counts.warning > 0 ? "orange" : "green";

  return { health, counts, findings };
}
