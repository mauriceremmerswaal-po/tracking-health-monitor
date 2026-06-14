import type { CookiebotAdapter, Ga4Adapter, GtmAdapter } from "./types.ts";

export function createLiveGa4Adapter(): Ga4Adapter {
  return {
    async fetchConfig(connection) {
      return {
        ok: false,
        source: "ga4",
        message: "Live GA4 Admin adapter is nog niet geactiveerd in PR 1.",
        detail: {
          identifier: connection.identifier,
          todo: "TODO(maurice): bevestig GA4 Admin endpointvorm, service-account scopes en property identifier format."
        }
      };
    },
    async fetchReport(connection) {
      return {
        ok: false,
        source: "ga4",
        message: "Live GA4 Data adapter is nog niet geactiveerd in PR 1.",
        detail: {
          identifier: connection.identifier,
          todo: "TODO(maurice): bevestig GA4 Data API payload, dimensies hostName/sourceMedium en metric mapping."
        }
      };
    }
  };
}

export function createLiveGtmAdapter(): GtmAdapter {
  return {
    async fetchContainer(connection) {
      return {
        ok: false,
        source: "gtm",
        message: "Live GTM adapter is nog niet geactiveerd in PR 1.",
        detail: {
          identifier: connection.identifier,
          todo: "TODO(maurice): bevestig GTM API v2 account/container path, workspace lookup en published version mapping."
        }
      };
    }
  };
}

export function createLiveCookiebotAdapter(): CookiebotAdapter {
  return {
    async fetchConfig(connection) {
      return {
        ok: false,
        source: "cookiebot",
        message: "Live Cookiebot adapter is nog niet geactiveerd in PR 1.",
        detail: {
          identifier: connection.identifier,
          todo: "TODO(maurice): bevestig beschikbare Cookiebot endpoint(s) en authenticatievorm."
        }
      };
    }
  };
}
