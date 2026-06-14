import type { CheckContext, Finding, Ga4Config, Ga4Report } from "../types.ts";
import { withHash } from "./hash.ts";

export function runGa4AdminChecks(config: Ga4Config, context: CheckContext): Finding[] {
  return [...checkMeasurementIds(config, context), ...checkStreamCount(config, context)];
}

export function runGa4DataChecks(report: Ga4Report, context: CheckContext): Finding[] {
  return [...checkUnexpectedHostnames(report, context), ...checkMetricAnomalies(report, context), ...checkTrafficQuality(report, context)];
}

function checkMeasurementIds(config: Ga4Config, context: CheckContext): Finding[] {
  const expected = new Set(context.client.expected.measurementIds);

  return config.dataStreams
    .filter((stream) => !expected.has(stream.measurementId))
    .map((stream) =>
      withHash({
        clientId: context.client.id,
        source: "ga4",
        checkKey: "ga4_admin_unexpected_measurement_id",
        severity: "critical",
        title: "GA4 datastream wijkt af van verwachte measurement ID",
        message: `Datastream "${stream.displayName}" gebruikt ${stream.measurementId}.`,
        detail: { propertyId: config.propertyId, streamId: stream.streamId, measurementId: stream.measurementId },
        remediationHint: "Controleer of de property en webstream bij deze klant horen en pas de klantconfiguratie of trackingconfiguratie aan."
      })
    );
}

function checkStreamCount(config: Ga4Config, context: CheckContext): Finding[] {
  const expectedCount = context.client.expected.ga4StreamCount;

  if (config.dataStreams.length === expectedCount) {
    return [];
  }

  return [
    withHash({
      clientId: context.client.id,
      source: "ga4",
      checkKey: "ga4_admin_unexpected_stream_count",
      severity: "warning",
      title: "Onverwacht aantal GA4 datastreams",
      message: `Verwacht ${expectedCount} datastream(s), gevonden ${config.dataStreams.length}.`,
      detail: { propertyId: config.propertyId, expectedCount, actualCount: config.dataStreams.length },
      remediationHint: "Controleer of extra streams bewust zijn toegevoegd of oude webstreams nog actief zijn."
    })
  ];
}

function checkUnexpectedHostnames(report: Ga4Report, context: CheckContext): Finding[] {
  const allowed = new Set(context.client.expected.allowedHostnames.map((host) => host.toLowerCase()));
  const unexpected = report.hostnames.filter((host) => !allowed.has(host.hostname.toLowerCase()) && host.eventCount > 0);

  if (unexpected.length === 0) {
    return [];
  }

  return [
    withHash({
      clientId: context.client.id,
      source: "ga4",
      checkKey: "ga4_data_unexpected_hostnames",
      severity: "critical",
      title: "GA4 ontvangt data van onbekende hostnames",
      message: `De property bevat events van ${unexpected.map((host) => host.hostname).join(", ")}.`,
      detail: { propertyId: report.propertyId, unexpectedHostnames: unexpected },
      remediationHint: "Controleer GTM destinations, cross-domain instellingen en eventuele roll-up tags die naar deze property lekken."
    })
  ];
}

function checkMetricAnomalies(report: Ga4Report, context: CheckContext): Finding[] {
  if (report.dailyMetrics.length < 8) {
    return [];
  }

  const latest = report.dailyMetrics.at(-1);
  const baseline = report.dailyMetrics.slice(-8, -1);

  if (!latest) {
    return [];
  }

  const pageViewAverage = average(baseline.map((day) => day.pageViews));
  const eventAverage = average(baseline.map((day) => day.events));
  const pageViewRatio = ratio(latest.pageViews, pageViewAverage);
  const eventRatio = ratio(latest.events, eventAverage);

  if (pageViewRatio >= 0.5 && pageViewRatio <= 1.8 && eventRatio >= 0.5 && eventRatio <= 1.8) {
    return [];
  }

  return [
    withHash({
      clientId: context.client.id,
      source: "ga4",
      checkKey: "ga4_data_metric_anomaly",
      severity: "warning",
      title: "Plotselinge afwijking in pageviews of events",
      message: `Laatste dag wijkt af van het 7-daags gemiddelde: pageviews ${pageViewRatio.toFixed(2)}x, events ${eventRatio.toFixed(2)}x.`,
      detail: { date: latest.date, pageViews: latest.pageViews, events: latest.events, pageViewAverage, eventAverage },
      remediationHint: "Controleer recente GTM-publicaties, Consent Mode wijzigingen en tracking deploys rond deze datum."
    })
  ];
}

function checkTrafficQuality(report: Ga4Report, context: CheckContext): Finding[] {
  if (report.dailyMetrics.length < 8) {
    return [];
  }

  const latest = report.dailyMetrics.at(-1);
  const baseline = report.dailyMetrics.slice(-8, -1);

  if (!latest) {
    return [];
  }

  const latestRiskSessions = latest.directSessions + latest.unassignedSessions + latest.selfReferralSessions;
  const baselineRiskAverage = average(baseline.map((day) => day.directSessions + day.unassignedSessions + day.selfReferralSessions));
  const riskRatio = ratio(latestRiskSessions, baselineRiskAverage);

  if (riskRatio <= 1.75) {
    return [];
  }

  return [
    withHash({
      clientId: context.client.id,
      source: "ga4",
      checkKey: "ga4_data_direct_unassigned_spike",
      severity: "warning",
      title: "Verdachte stijging in direct, unassigned of self-referrals",
      message: `Risicoverkeer is ${riskRatio.toFixed(2)}x hoger dan het 7-daags gemiddelde.`,
      detail: { date: latest.date, latestRiskSessions, baselineRiskAverage },
      remediationHint: "Controleer referral exclusions, cross-domain configuratie en consent/transports die sessie-attributie kunnen breken."
    })
  ];
}

function average(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function ratio(value: number, baseline: number): number {
  if (baseline === 0) {
    return value === 0 ? 1 : Number.POSITIVE_INFINITY;
  }

  return value / baseline;
}
