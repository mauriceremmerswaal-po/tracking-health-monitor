import type { CheckContext, CookiebotConfig, Finding } from "../types.ts";
import { withHash } from "./hash.ts";

export function runCookiebotChecks(config: CookiebotConfig, context: CheckContext): Finding[] {
  const findings: Finding[] = [];
  const expectedDomains = new Set(context.client.expected.allowedHostnames.map((domain) => domain.replace(/^www\./, "")));
  const configuredDomains = new Set(config.domains.map((domain) => domain.replace(/^www\./, "")));
  const missingDomains = [...expectedDomains].filter((domain) => !configuredDomains.has(domain));

  if (!config.cmpDetected || missingDomains.length > 0) {
    findings.push(
      withHash({
        clientId: context.client.id,
        source: "cookiebot",
        checkKey: "cookiebot_domain_group_mismatch",
        severity: "warning",
        title: "Cookiebot-config wijkt af van verwachting",
        message: "Cookiebot is best-effort gecontroleerd en mist een verwachte CMP- of domeingroep-match.",
        detail: { domainGroupId: config.domainGroupId, cmpDetected: config.cmpDetected, missingDomains, confidence: config.confidence },
        remediationHint: "Controleer in Cookiebot of de domeingroep alle klantdomeinen bevat en of CMP-detectie beschikbaar is."
      })
    );
  }

  if (config.confidence === "low") {
    findings.push(
      withHash({
        clientId: context.client.id,
        source: "cookiebot",
        checkKey: "cookiebot_low_confidence",
        severity: "info",
        title: "Cookiebot-check heeft lage betrouwbaarheid",
        message: "De Cookiebot-adapter had beperkte data en rapporteert deze check met lage betrouwbaarheid.",
        detail: { domainGroupId: config.domainGroupId, confidence: config.confidence },
        remediationHint: "Valideer de Cookiebot API-toegang en vul de klantconfiguratie aan waar nodig."
      })
    );
  }

  return findings;
}
