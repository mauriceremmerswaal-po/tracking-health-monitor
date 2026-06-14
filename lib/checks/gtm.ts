import type { CheckContext, Finding, GtmContainer, GtmTag } from "../types.ts";
import { withHash } from "./hash.ts";

const ALL_PAGES_TYPES = new Set(["all_pages", "page_view"]);

export function runGtmChecks(container: GtmContainer, context: CheckContext): Finding[] {
  return [
    ...checkMultipleConfigTags(container, context),
    ...checkEventDestinations(container, context),
    ...checkUnknownMeasurementIds(container, context),
    ...checkAllPagesDuplicates(container, context),
    ...checkMissingConsent(container, context),
    ...checkUnpublishedChanges(container, context)
  ];
}

function base(context: CheckContext, checkKey: string): Pick<Finding, "clientId" | "source" | "checkKey"> {
  return {
    clientId: context.client.id,
    source: "gtm",
    checkKey
  };
}

function checkMultipleConfigTags(container: GtmContainer, context: CheckContext): Finding[] {
  const configTags = container.tags.filter((tag) => tag.type === "ga4_config" && tag.measurementId);
  const ids = unique(configTags.map((tag) => tag.measurementId as string));

  if (ids.length <= 1) {
    return [];
  }

  return [
    withHash({
      ...base(context, "gtm_multiple_ga4_config_ids"),
      severity: "critical",
      title: "Meerdere GA4 config-tags met verschillende measurement ID's",
      message: `${context.client.name} heeft ${ids.length} GA4 measurement ID's in dezelfde GTM-container.`,
      detail: { containerId: container.publicId, measurementIds: ids, tagNames: configTags.map((tag) => tag.name) },
      remediationHint: "Controleer welke GA4 config-tag leidend is en verwijder of corrigeer config-tags die naar een andere property sturen."
    })
  ];
}

function checkEventDestinations(container: GtmContainer, context: CheckContext): Finding[] {
  const expectedIds = new Set(context.client.expected.measurementIds);
  const configTagById = new Map(container.tags.filter((tag) => tag.type === "ga4_config").map((tag) => [tag.id, tag]));

  return container.tags
    .filter((tag) => tag.type === "ga4_event")
    .flatMap((tag) => {
      const destinationId = resolveDestination(tag, configTagById);

      if (destinationId && expectedIds.has(destinationId)) {
        return [];
      }

      return [
        withHash({
          ...base(context, "gtm_event_unknown_destination"),
          severity: "critical",
          title: "GA4 event-tag stuurt naar onbekende destination",
          message: `Event-tag "${tag.name}" verwijst naar ${destinationId ?? "geen bekende config-tag"}.`,
          detail: { tagId: tag.id, tagName: tag.name, destinationId, configTagId: tag.configTagId },
          remediationHint: "Koppel de event-tag aan de verwachte GA4 config-tag of corrigeer de measurement ID in de destination."
        })
      ];
    });
}

function checkUnknownMeasurementIds(container: GtmContainer, context: CheckContext): Finding[] {
  const expectedIds = new Set(context.client.expected.measurementIds);
  const ids = unique(
    [
      ...container.tags.map((tag) => tag.measurementId),
      ...container.variables.map((variable) => variable.value).filter((value) => value?.startsWith("G-"))
    ].filter(Boolean) as string[]
  ).filter((id) => !expectedIds.has(id));

  if (ids.length === 0) {
    return [];
  }

  return [
    withHash({
      ...base(context, "gtm_unknown_measurement_ids"),
      severity: "critical",
      title: "Onbekende measurement ID's in GTM",
      message: `De container bevat measurement ID's die niet bij ${context.client.name} horen.`,
      detail: { containerId: container.publicId, unknownMeasurementIds: ids },
      remediationHint: "Zoek de ID's in tags en variabelen op en bevestig of dit roll-up tracking is of een foutieve klant-property."
    })
  ];
}

function checkAllPagesDuplicates(container: GtmContainer, context: CheckContext): Finding[] {
  const allPagesTriggerIds = new Set(container.triggers.filter((trigger) => ALL_PAGES_TYPES.has(trigger.type)).map((trigger) => trigger.id));
  const pageViewTags = container.tags.filter(
    (tag) => tag.type === "ga4_config" && tag.firingTriggerIds.some((triggerId) => allPagesTriggerIds.has(triggerId))
  );

  if (pageViewTags.length <= 1) {
    return [];
  }

  return [
    withHash({
      ...base(context, "gtm_duplicate_all_pages_pageviews"),
      severity: "warning",
      title: "Mogelijk dubbele page-view-mechanismen op All Pages",
      message: `${pageViewTags.length} GA4 config-tags vuren op All Pages.`,
      detail: { tagNames: pageViewTags.map((tag) => tag.name) },
      remediationHint: "Controleer of slechts een van deze tags page_view events verstuurt, of schakel dubbele page-view tracking uit."
    })
  ];
}

function checkMissingConsent(container: GtmContainer, context: CheckContext): Finding[] {
  if (!context.client.expected.consentModeExpected) {
    return [];
  }

  return container.tags
    .filter((tag) => ["ga4_config", "ga4_event"].includes(tag.type) && !tag.consent?.required)
    .map((tag) =>
      withHash({
        ...base(context, "gtm_missing_consent_settings"),
        severity: "warning",
        title: "Tag zonder consent-instellingen",
        message: `Tag "${tag.name}" heeft geen expliciete consent-instellingen terwijl Consent Mode verwacht wordt.`,
        detail: { tagId: tag.id, tagName: tag.name },
        remediationHint: "Zet de consent requirements expliciet op de tag of bevestig waarom deze tag buiten Consent Mode valt."
      })
    );
}

function checkUnpublishedChanges(container: GtmContainer, context: CheckContext): Finding[] {
  if (!container.workspaceHasUnpublishedChanges) {
    return [];
  }

  return [
    withHash({
      ...base(context, "gtm_unpublished_workspace_changes"),
      severity: "info",
      title: "Niet-gepubliceerde GTM workspace-wijzigingen",
      message: "De GTM-container heeft workspace-wijzigingen die niet in de gepubliceerde versie zitten.",
      detail: { containerId: container.publicId, publishedVersion: container.publishedVersion },
      remediationHint: "Vergelijk de workspace met de live versie en publiceer of verwerp wijzigingen volgens het releaseproces."
    })
  ];
}

function resolveDestination(tag: GtmTag, configTagById: Map<string, GtmTag>): string | undefined {
  if (tag.measurementId) {
    return tag.measurementId;
  }

  if (tag.configTagId) {
    return configTagById.get(tag.configTagId)?.measurementId;
  }

  return undefined;
}

function unique(values: string[]): string[] {
  return [...new Set(values)].sort();
}
