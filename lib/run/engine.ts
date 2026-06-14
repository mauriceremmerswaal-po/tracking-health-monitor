import { createFixtureCookiebotAdapter, createFixtureGa4Adapter, createFixtureGtmAdapter } from "../adapters/fixtures.ts";
import { createLiveCookiebotAdapter, createLiveGa4Adapter, createLiveGtmAdapter } from "../adapters/live.ts";
import type { AdapterResult, CookiebotAdapter, Ga4Adapter, GtmAdapter } from "../adapters/types.ts";
import { runAllChecks, type NormalizedClientSnapshot } from "../checks/index.ts";
import { withHash } from "../checks/hash.ts";
import { createServiceSupabaseClient } from "../supabase/client.ts";
import type { CheckRunStatus, ClientConfig, ConnectionConfig, Finding, FindingSource } from "../types.ts";

type RunMode = "fixture" | "live";

type EngineAdapters = {
  ga4: Ga4Adapter;
  gtm: GtmAdapter;
  cookiebot: CookiebotAdapter;
};

type ClientRow = {
  id: string;
  name: string;
  notes: string | null;
  connections?: Array<{
    type: "ga4" | "gtm" | "cookiebot";
    identifier: string;
    expected_config: Record<string, unknown>;
    active: boolean;
  }>;
};

type RunSummary = {
  mode: RunMode;
  clientsChecked: number;
  findingsProduced: number;
  findingsWritten: number;
  findingsSuppressed: number;
  connectionFailures: number;
};

export async function runMonitoring(mode: RunMode = "fixture") {
  const supabase = createServiceSupabaseClient();
  const run = await supabase.from("check_runs").insert({ status: "running", summary: { mode } }).select("id").single();

  if (run.error) {
    throw new Error(run.error.message);
  }

  const runId = run.data.id as string;
  const summary: RunSummary = {
    mode,
    clientsChecked: 0,
    findingsProduced: 0,
    findingsWritten: 0,
    findingsSuppressed: 0,
    connectionFailures: 0
  };
  let status: CheckRunStatus = "success";

  try {
    const clients = await fetchClients();
    const adapters = createAdapters(mode);

    for (const client of clients) {
      summary.clientsChecked += 1;
      const { snapshot, failures } = await fetchSnapshot(client, adapters);
      const findings = [
        ...runAllChecks(snapshot, { client }),
        ...failures.map((failure) => connectionFailureToFinding(client, failure))
      ].map((finding) => ({ ...finding, checkRunId: runId, status: "open" as const }));

      summary.findingsProduced += findings.length;
      summary.connectionFailures += failures.length;

      const writeResult = await writeFindings(runId, findings);
      summary.findingsWritten += writeResult.written;
      summary.findingsSuppressed += writeResult.suppressed;

      if (failures.length > 0 && status === "success") {
        status = "partial_failure";
      }
    }
  } catch (error) {
    status = "failed";
    await finishRun(runId, status, {
      ...summary,
      error: error instanceof Error ? error.message : "Unknown monitoring error"
    });
    throw error;
  }

  await finishRun(runId, status, summary);

  return { runId, status, summary };
}

async function fetchClients(): Promise<ClientConfig[]> {
  const { data, error } = await createServiceSupabaseClient()
    .from("clients")
    .select("id,name,notes,connections(type,identifier,expected_config,active)")
    .order("name", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return ((data ?? []) as ClientRow[]).map(mapClientConfig);
}

function createAdapters(mode: RunMode): EngineAdapters {
  if (mode === "live") {
    return {
      ga4: createLiveGa4Adapter(),
      gtm: createLiveGtmAdapter(),
      cookiebot: createLiveCookiebotAdapter()
    };
  }

  return {
    ga4: createFixtureGa4Adapter(),
    gtm: createFixtureGtmAdapter(),
    cookiebot: createFixtureCookiebotAdapter()
  };
}

async function fetchSnapshot(client: ClientConfig, adapters: EngineAdapters) {
  const snapshot: NormalizedClientSnapshot = {};
  const failures: Array<Extract<AdapterResult<never>, { ok: false }>> = [];

  for (const connection of client.connections.filter((item) => item.active)) {
    if (connection.type === "gtm") {
      const result = await adapters.gtm.fetchContainer(connection);
      result.ok ? (snapshot.gtm = result.data) : failures.push(result);
    }

    if (connection.type === "ga4") {
      const [config, report] = await Promise.all([adapters.ga4.fetchConfig(connection), adapters.ga4.fetchReport(connection)]);
      config.ok ? (snapshot.ga4Config = config.data) : failures.push(config);
      report.ok ? (snapshot.ga4Report = report.data) : failures.push(report);
    }

    if (connection.type === "cookiebot") {
      const result = await adapters.cookiebot.fetchConfig(connection);
      result.ok ? (snapshot.cookiebot = result.data) : failures.push(result);
    }
  }

  return { snapshot, failures };
}

async function writeFindings(runId: string, findings: Finding[]) {
  const supabase = createServiceSupabaseClient();
  let written = 0;
  let suppressed = 0;

  for (const finding of findings) {
    if (await isSuppressed(finding)) {
      suppressed += 1;
      continue;
    }

    const { data: existing, error: existingError } = await supabase
      .from("findings")
      .select("id")
      .eq("client_id", finding.clientId)
      .eq("check_key", finding.checkKey)
      .eq("detail_hash", finding.detailHash)
      .in("status", ["open", "acknowledged"])
      .maybeSingle();

    if (existingError) {
      throw new Error(existingError.message);
    }

    const row = {
      check_run_id: runId,
      client_id: finding.clientId,
      source: finding.source,
      check_key: finding.checkKey,
      severity: finding.severity,
      title: finding.title,
      message: finding.message,
      detail: finding.detail,
      detail_hash: finding.detailHash,
      remediation_hint: finding.remediationHint,
      last_seen_at: new Date().toISOString()
    };

    const result = existing
      ? await supabase.from("findings").update(row).eq("id", existing.id)
      : await supabase.from("findings").insert({ ...row, status: "open" });

    if (result.error) {
      throw new Error(result.error.message);
    }

    written += 1;
  }

  return { written, suppressed };
}

async function isSuppressed(finding: Finding) {
  const { data, error } = await createServiceSupabaseClient()
    .from("suppressions")
    .select("id,detail_hash")
    .eq("client_id", finding.clientId)
    .eq("check_key", finding.checkKey);

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).some((suppression) => !suppression.detail_hash || suppression.detail_hash === finding.detailHash);
}

async function finishRun(runId: string, status: CheckRunStatus, summary: Record<string, unknown>) {
  const { error } = await createServiceSupabaseClient()
    .from("check_runs")
    .update({ status, summary, finished_at: new Date().toISOString() })
    .eq("id", runId);

  if (error) {
    throw new Error(error.message);
  }
}

function connectionFailureToFinding(client: ClientConfig, failure: Extract<AdapterResult<never>, { ok: false }>): Finding {
  return withHash({
    clientId: client.id,
    source: failure.source as FindingSource,
    checkKey: `${failure.source}_connection_failed`,
    severity: "warning",
    title: `${failure.source.toUpperCase()} connectie mislukt`,
    message: failure.message,
    detail: failure.detail,
    remediationHint: "Controleer de credentials, toegangsrechten en klantconfiguratie. De overige checks blijven doorlopen."
  });
}

function mapClientConfig(row: ClientRow): ClientConfig {
  const connections = (row.connections ?? []).map((connection) => ({
    type: connection.type,
    identifier: connection.identifier,
    expectedConfig: connection.expected_config ?? {},
    active: connection.active
  }));
  const expectedObjects = connections.map((connection) => connection.expectedConfig);

  return {
    id: row.id,
    name: row.name,
    notes: row.notes ?? undefined,
    active: true,
    expected: {
      primaryDomain: firstString(expectedObjects, "primaryDomain") ?? firstDomain(expectedObjects) ?? "",
      allowedHostnames: firstStringArray(expectedObjects, "allowedHostnames") ?? firstStringArray(expectedObjects, "domains") ?? [],
      measurementIds: collectMeasurementIds(connections),
      consentModeExpected: firstBoolean(expectedObjects, "consentModeExpected") ?? false,
      ga4StreamCount: firstNumber(expectedObjects, "ga4StreamCount") ?? 1
    },
    connections
  };
}

function collectMeasurementIds(connections: ConnectionConfig[]) {
  return [
    ...new Set(
      connections.flatMap((connection) => {
        const value = connection.expectedConfig.measurementIds ?? connection.expectedConfig.measurementId;
        return Array.isArray(value) ? value.filter(isString) : isString(value) ? [value] : [];
      })
    )
  ].sort();
}

function firstString(objects: Array<Record<string, unknown>>, key: string) {
  return objects.map((object) => object[key]).find(isString);
}

function firstStringArray(objects: Array<Record<string, unknown>>, key: string) {
  return objects.map((object) => object[key]).find((value): value is string[] => Array.isArray(value) && value.every(isString));
}

function firstBoolean(objects: Array<Record<string, unknown>>, key: string) {
  return objects.map((object) => object[key]).find((value): value is boolean => typeof value === "boolean");
}

function firstNumber(objects: Array<Record<string, unknown>>, key: string) {
  return objects.map((object) => object[key]).find((value): value is number => typeof value === "number");
}

function firstDomain(objects: Array<Record<string, unknown>>) {
  return firstStringArray(objects, "domains")?.[0];
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}
