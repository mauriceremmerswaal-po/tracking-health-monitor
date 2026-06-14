import { createServiceSupabaseClient } from "../supabase/client.ts";
import type { CheckRun, ClientConfig, Finding, FindingSeverity, FindingStatus } from "../types.ts";
import { getClientHealth as getMockClientHealth, getMockFindings, mockClients, mockRuns } from "../mock/data.ts";

type Health = "green" | "orange" | "red";

export type ClientHealth = {
  client: ClientConfig;
  health: Health;
  counts: Record<FindingSeverity, number>;
};

export type ClientDetail = ClientHealth & {
  findings: Finding[];
  latestRun?: CheckRun;
};

export type FindingFilters = {
  severity?: FindingSeverity;
  status?: FindingStatus;
};

const severities: FindingSeverity[] = ["critical", "warning", "info"];
const statuses: FindingStatus[] = ["open", "acknowledged", "resolved", "false_positive"];

export function isSupabaseConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function isFindingSeverity(value: unknown): value is FindingSeverity {
  return typeof value === "string" && severities.includes(value as FindingSeverity);
}

export function isFindingStatus(value: unknown): value is FindingStatus {
  return typeof value === "string" && statuses.includes(value as FindingStatus);
}

export async function getOverview(): Promise<{ clients: ClientHealth[]; latestRun?: CheckRun; mode: "supabase" | "mock" }> {
  if (!isSupabaseConfigured()) {
    return {
      clients: mockClients.map((client) => {
        const health = getMockClientHealth(client.id);
        return { client, health: health.health as Health, counts: health.counts };
      }),
      latestRun: mockRuns[0],
      mode: "mock"
    };
  }

  const supabase = createServiceSupabaseClient();
  const [{ data: clientRows, error: clientsError }, { data: findingRows, error: findingsError }, { data: runRows, error: runsError }] =
    await Promise.all([
      supabase.from("clients").select("id,name,notes").order("name", { ascending: true }),
      supabase.from("findings").select("*").in("status", ["open", "acknowledged"]),
      supabase.from("check_runs").select("*").order("started_at", { ascending: false }).limit(1)
    ]);

  if (clientsError || findingsError || runsError) {
    throw new Error(clientsError?.message ?? findingsError?.message ?? runsError?.message);
  }

  const findings = (findingRows ?? []).map(mapFinding);
  const clients = (clientRows ?? []).map((row) => {
    const client = mapClient(row);
    const openFindings = findings.filter((finding) => finding.clientId === client.id && finding.status === "open");
    return { client, ...summarizeFindings(openFindings) };
  });

  return { clients, latestRun: runRows?.[0] ? mapRun(runRows[0]) : undefined, mode: "supabase" };
}

export async function getClientDetail(clientId: string, filters: FindingFilters): Promise<ClientDetail | undefined> {
  if (!isSupabaseConfigured()) {
    const client = mockClients.find((item) => item.id === clientId);
    if (!client) {
      return undefined;
    }

    const health = getMockClientHealth(client.id);
    const findings = getMockFindings().filter((finding) => {
      if (finding.clientId !== clientId) {
        return false;
      }
      if (filters.severity && finding.severity !== filters.severity) {
        return false;
      }
      return !filters.status || finding.status === filters.status;
    });

    return { client, health: health.health as Health, counts: health.counts, findings, latestRun: mockRuns[0] };
  }

  const supabase = createServiceSupabaseClient();
  let query = supabase.from("findings").select("*").eq("client_id", clientId).order("last_seen_at", { ascending: false });

  if (filters.severity) {
    query = query.eq("severity", filters.severity);
  }
  if (filters.status) {
    query = query.eq("status", filters.status);
  }

  const [{ data: clientRow, error: clientError }, { data: findingRows, error: findingsError }, { data: openRows, error: openError }, { data: runRows, error: runsError }] =
    await Promise.all([
      supabase.from("clients").select("id,name,notes").eq("id", clientId).maybeSingle(),
      query,
      supabase.from("findings").select("severity,status").eq("client_id", clientId).eq("status", "open"),
      supabase.from("check_runs").select("*").order("started_at", { ascending: false }).limit(1)
    ]);

  if (clientError || findingsError || openError || runsError) {
    throw new Error(clientError?.message ?? findingsError?.message ?? openError?.message ?? runsError?.message);
  }
  if (!clientRow) {
    return undefined;
  }

  const client = mapClient(clientRow);
  const summary = summarizeFindings((openRows ?? []).map((row) => ({ severity: row.severity, status: row.status }) as Finding));

  return {
    client,
    ...summary,
    findings: (findingRows ?? []).map(mapFinding),
    latestRun: runRows?.[0] ? mapRun(runRows[0]) : undefined
  };
}

export async function getRuns(): Promise<{ runs: CheckRun[]; mode: "supabase" | "mock" }> {
  if (!isSupabaseConfigured()) {
    return { runs: mockRuns, mode: "mock" };
  }

  const { data, error } = await createServiceSupabaseClient().from("check_runs").select("*").order("started_at", { ascending: false }).limit(50);

  if (error) {
    throw new Error(error.message);
  }

  return { runs: (data ?? []).map(mapRun), mode: "supabase" };
}

function summarizeFindings(findings: Finding[]) {
  const counts = {
    critical: findings.filter((finding) => finding.severity === "critical").length,
    warning: findings.filter((finding) => finding.severity === "warning").length,
    info: findings.filter((finding) => finding.severity === "info").length
  };
  const health: Health = counts.critical > 0 ? "red" : counts.warning > 0 ? "orange" : "green";

  return { health, counts };
}

function mapClient(row: { id: string; name: string; notes?: string | null }): ClientConfig {
  return {
    id: row.id,
    name: row.name,
    notes: row.notes ?? undefined,
    active: true,
    expected: {
      primaryDomain: "",
      allowedHostnames: [],
      measurementIds: [],
      consentModeExpected: false,
      ga4StreamCount: 1
    },
    connections: []
  };
}

function mapFinding(row: Record<string, unknown>): Finding {
  return {
    id: String(row.id),
    checkRunId: String(row.check_run_id),
    clientId: String(row.client_id),
    source: row.source as Finding["source"],
    checkKey: String(row.check_key),
    severity: row.severity as FindingSeverity,
    title: String(row.title),
    message: String(row.message),
    detail: (row.detail as Record<string, unknown>) ?? {},
    detailHash: String(row.detail_hash),
    remediationHint: String(row.remediation_hint),
    firstSeenAt: String(row.first_seen_at),
    lastSeenAt: String(row.last_seen_at),
    status: row.status as FindingStatus,
    feedbackReason: row.feedback_reason ? String(row.feedback_reason) : undefined,
    note: row.note ? String(row.note) : undefined
  };
}

function mapRun(row: Record<string, unknown>): CheckRun {
  return {
    id: String(row.id),
    startedAt: String(row.started_at),
    finishedAt: row.finished_at ? String(row.finished_at) : undefined,
    status: row.status as CheckRun["status"],
    summary: (row.summary as Record<string, unknown>) ?? {}
  };
}
