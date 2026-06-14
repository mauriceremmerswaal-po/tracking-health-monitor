export type ConnectionType = "ga4" | "gtm" | "cookiebot";
export type FindingSource = "ga4" | "gtm" | "cookiebot" | "runtime";
export type FindingSeverity = "critical" | "warning" | "info";
export type FindingStatus = "open" | "acknowledged" | "resolved" | "false_positive";
export type CheckRunStatus = "running" | "success" | "partial_failure" | "failed";

export type ClientExpectedConfig = {
  primaryDomain: string;
  allowedHostnames: string[];
  measurementIds: string[];
  consentModeExpected: boolean;
  ga4StreamCount: number;
};

export type ClientConfig = {
  id: string;
  name: string;
  notes?: string;
  active: boolean;
  expected: ClientExpectedConfig;
  connections: ConnectionConfig[];
};

export type ConnectionConfig = {
  type: ConnectionType;
  identifier: string;
  expectedConfig: Record<string, unknown>;
  active: boolean;
};

export type Finding = {
  id?: string;
  checkRunId?: string;
  clientId: string;
  source: FindingSource;
  checkKey: string;
  severity: FindingSeverity;
  title: string;
  message: string;
  detail: Record<string, unknown>;
  detailHash?: string;
  remediationHint: string;
  firstSeenAt?: string;
  lastSeenAt?: string;
  status?: FindingStatus;
  feedbackReason?: string;
  note?: string;
  suppressed?: boolean;
};

export type CheckContext = {
  client: Pick<ClientConfig, "id" | "name" | "expected">;
};

export type GtmContainer = {
  accountId: string;
  containerId: string;
  publicId: string;
  publishedVersion?: string;
  workspaceHasUnpublishedChanges: boolean;
  tags: GtmTag[];
  triggers: GtmTrigger[];
  variables: GtmVariable[];
};

export type GtmTag = {
  id: string;
  name: string;
  type: "ga4_config" | "ga4_event" | "html" | "other";
  measurementId?: string;
  configTagId?: string;
  eventName?: string;
  firingTriggerIds: string[];
  consent?: {
    required: boolean;
    mode?: string;
  };
};

export type GtmTrigger = {
  id: string;
  name: string;
  type: "all_pages" | "page_view" | "custom_event" | "other";
};

export type GtmVariable = {
  id: string;
  name: string;
  value?: string;
};

export type Ga4Config = {
  propertyId: string;
  dataStreams: Array<{
    streamId: string;
    displayName: string;
    measurementId: string;
    defaultUri?: string;
    enhancedMeasurementEnabled?: boolean;
  }>;
};

export type Ga4Report = {
  propertyId: string;
  dateRange: {
    startDate: string;
    endDate: string;
  };
  hostnames: Array<{
    hostname: string;
    eventCount: number;
  }>;
  dailyMetrics: Array<{
    date: string;
    pageViews: number;
    events: number;
    directSessions: number;
    unassignedSessions: number;
    selfReferralSessions: number;
  }>;
};

export type CookiebotConfig = {
  domainGroupId: string;
  domains: string[];
  cmpDetected: boolean;
  confidence: "high" | "medium" | "low";
};

export type CheckRun = {
  id: string;
  startedAt: string;
  finishedAt?: string;
  status: CheckRunStatus;
  summary: Record<string, unknown>;
};
