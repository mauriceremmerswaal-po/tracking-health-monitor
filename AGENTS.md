# Tracking & Tag Health Monitor

## Stack en structuur

- Next.js App Router + TypeScript.
- Supabase voor Postgres/Auth.
- Tailwind voor functionele UI.
- `lib/types.ts`: genormaliseerde domeintypes.
- `lib/checks/`: pure check-functies, geen netwerk en geen database.
- `lib/adapters/`: read-only grenzen voor GA4, GTM en Cookiebot.
- `fixtures/`: realistische testdata voor offline ontwikkeling.
- `supabase/migrations/`: datamodel.

## Run-command

```bash
npm run check
```

Voor volledige app-validatie na dependency-install:

```bash
npm run lint && npm run test && npm run build
```

## Harde invarianten

- Externe systemen zijn strikt read-only.
- Secrets en service-account-credentials staan alleen in env vars.
- Nooit live externe API's aanroepen in tests of tijdens fixture-gedreven development.
- Check-logica werkt alleen op genormaliseerde types.
- Adapter-aannames over externe APIs markeren met `TODO(maurice)`.
- Findings deduppen op `client_id + check_key + detail_hash`.
