import cookiebotProblem from "../../fixtures/cookiebot.problem.json" with { type: "json" };
import ga4AdminProblem from "../../fixtures/ga4-admin.problem.json" with { type: "json" };
import ga4DataProblem from "../../fixtures/ga4-data.problem.json" with { type: "json" };
import gtmProblem from "../../fixtures/gtm-container.problem.json" with { type: "json" };
import type { CookiebotConfig, Ga4Config, Ga4Report, GtmContainer } from "../types.ts";
import type { CookiebotAdapter, Ga4Adapter, GtmAdapter } from "./types.ts";

export function createFixtureGtmAdapter(): GtmAdapter {
  return {
    async fetchContainer() {
      return { ok: true, data: gtmProblem as GtmContainer };
    }
  };
}

export function createFixtureGa4Adapter(): Ga4Adapter {
  return {
    async fetchConfig() {
      return { ok: true, data: ga4AdminProblem as Ga4Config };
    },
    async fetchReport() {
      return { ok: true, data: ga4DataProblem as Ga4Report };
    }
  };
}

export function createFixtureCookiebotAdapter(): CookiebotAdapter {
  return {
    async fetchConfig() {
      return { ok: true, data: cookiebotProblem as CookiebotConfig };
    }
  };
}
