import type { CheckContext, CookiebotConfig, Finding, Ga4Config, Ga4Report, GtmContainer } from "../types.ts";
import { runCookiebotChecks } from "./cookiebot.ts";
import { runGa4AdminChecks, runGa4DataChecks } from "./ga4.ts";
import { runGtmChecks } from "./gtm.ts";

export type NormalizedClientSnapshot = {
  gtm?: GtmContainer;
  ga4Config?: Ga4Config;
  ga4Report?: Ga4Report;
  cookiebot?: CookiebotConfig;
};

export function runAllChecks(snapshot: NormalizedClientSnapshot, context: CheckContext): Finding[] {
  return [
    ...(snapshot.gtm ? runGtmChecks(snapshot.gtm, context) : []),
    ...(snapshot.ga4Config ? runGa4AdminChecks(snapshot.ga4Config, context) : []),
    ...(snapshot.ga4Report ? runGa4DataChecks(snapshot.ga4Report, context) : []),
    ...(snapshot.cookiebot ? runCookiebotChecks(snapshot.cookiebot, context) : [])
  ];
}
