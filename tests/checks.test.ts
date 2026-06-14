import assert from "node:assert/strict";
import test from "node:test";
import clientFixture from "../fixtures/client.json" with { type: "json" };
import cookiebotOk from "../fixtures/cookiebot.ok.json" with { type: "json" };
import cookiebotProblem from "../fixtures/cookiebot.problem.json" with { type: "json" };
import ga4AdminOk from "../fixtures/ga4-admin.ok.json" with { type: "json" };
import ga4AdminProblem from "../fixtures/ga4-admin.problem.json" with { type: "json" };
import ga4DataOk from "../fixtures/ga4-data.ok.json" with { type: "json" };
import ga4DataProblem from "../fixtures/ga4-data.problem.json" with { type: "json" };
import gtmOk from "../fixtures/gtm-container.ok.json" with { type: "json" };
import gtmProblem from "../fixtures/gtm-container.problem.json" with { type: "json" };
import { runCookiebotChecks } from "../lib/checks/cookiebot.ts";
import { runGa4AdminChecks, runGa4DataChecks } from "../lib/checks/ga4.ts";
import { runGtmChecks } from "../lib/checks/gtm.ts";
import type { CheckContext, ClientConfig, CookiebotConfig, Ga4Config, Ga4Report, GtmContainer } from "../lib/types.ts";

const client = clientFixture as ClientConfig;
const context: CheckContext = { client };

test("GTM checks detect roll-up destination, unknown IDs, duplicate pageviews, missing consent and unpublished drift", () => {
  const findings = runGtmChecks(gtmProblem as GtmContainer, context);
  const keys = findings.map((finding) => finding.checkKey);

  assert.equal(findings.length, 7);
  assert.ok(keys.includes("gtm_multiple_ga4_config_ids"));
  assert.ok(keys.includes("gtm_event_unknown_destination"));
  assert.ok(keys.includes("gtm_unknown_measurement_ids"));
  assert.ok(keys.includes("gtm_duplicate_all_pages_pageviews"));
  assert.ok(keys.includes("gtm_missing_consent_settings"));
  assert.ok(keys.includes("gtm_unpublished_workspace_changes"));
  assert.ok(findings.every((finding) => finding.detailHash));
});

test("GTM checks return zero findings for a clean container", () => {
  assert.deepEqual(runGtmChecks(gtmOk as GtmContainer, context), []);
});

test("GA4 Admin checks detect unexpected measurement ID and stream count", () => {
  const findings = runGa4AdminChecks(ga4AdminProblem as Ga4Config, context);
  const keys = findings.map((finding) => finding.checkKey);

  assert.equal(findings.length, 2);
  assert.ok(keys.includes("ga4_admin_unexpected_measurement_id"));
  assert.ok(keys.includes("ga4_admin_unexpected_stream_count"));
});

test("GA4 Admin checks return zero findings for expected streams", () => {
  assert.deepEqual(runGa4AdminChecks(ga4AdminOk as Ga4Config, context), []);
});

test("GA4 Data checks detect hostname pollution, metric anomaly and attribution spike", () => {
  const findings = runGa4DataChecks(ga4DataProblem as Ga4Report, context);
  const keys = findings.map((finding) => finding.checkKey);

  assert.equal(findings.length, 3);
  assert.ok(keys.includes("ga4_data_unexpected_hostnames"));
  assert.ok(keys.includes("ga4_data_metric_anomaly"));
  assert.ok(keys.includes("ga4_data_direct_unassigned_spike"));
});

test("GA4 Data checks return zero findings for stable expected data", () => {
  assert.deepEqual(runGa4DataChecks(ga4DataOk as Ga4Report, context), []);
});

test("Cookiebot checks degrade gracefully with warning plus low-confidence info", () => {
  const findings = runCookiebotChecks(cookiebotProblem as CookiebotConfig, context);
  const keys = findings.map((finding) => finding.checkKey);

  assert.equal(findings.length, 2);
  assert.ok(keys.includes("cookiebot_domain_group_mismatch"));
  assert.ok(keys.includes("cookiebot_low_confidence"));
});

test("Cookiebot checks return zero findings for a matching high-confidence config", () => {
  assert.deepEqual(runCookiebotChecks(cookiebotOk as CookiebotConfig, context), []);
});
