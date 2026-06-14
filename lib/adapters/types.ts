import type { ConnectionConfig, CookiebotConfig, Ga4Config, Ga4Report, GtmContainer } from "../types.ts";

export type AdapterResult<T> =
  | { ok: true; data: T }
  | { ok: false; source: "ga4" | "gtm" | "cookiebot"; message: string; detail: Record<string, unknown> };

export interface Ga4Adapter {
  fetchConfig(connection: ConnectionConfig): Promise<AdapterResult<Ga4Config>>;
  fetchReport(connection: ConnectionConfig): Promise<AdapterResult<Ga4Report>>;
}

export interface GtmAdapter {
  fetchContainer(connection: ConnectionConfig): Promise<AdapterResult<GtmContainer>>;
}

export interface CookiebotAdapter {
  fetchConfig(connection: ConnectionConfig): Promise<AdapterResult<CookiebotConfig>>;
}
