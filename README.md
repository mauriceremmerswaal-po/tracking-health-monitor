# Tracking & Tag Health Monitor

Interne multi-client monitor voor GA4, GTM en Cookiebot setups. PR 1 bevat de scaffold, het datamodel, genormaliseerde types, adapter-interfaces, fixtures, tests en een mock-dashboard. Externe API-calls zijn nog niet live en blijven achter read-only adapters.

## Commands

```bash
npm install
npm run dev
npm run test
npm run build
```

`npm run check` draait de sandbox-veilige testset zonder netwerk of credentials.

## Configuratie

Kopieer `.env.example` naar `.env.local` en vul server-only secrets in. Zet klantconfiguratie op basis van `config/clients.example.json`.

Maurice vult later in:
- Google service-account-JSON en scopes voor GA4 Admin, GA4 Data en GTM API v2.
- Per klant: GA4 property-ID, verwachte measurement ID, GTM account/container, Cookiebot domain group en `consentModeExpected`.
- Welke klant als eerste actief is.

## Invarianten

- Geen schrijfacties richting GA4, GTM of Cookiebot.
- Secrets nooit in de repo en nooit in de client-bundle.
- Externe calls altijd achter `lib/adapters`.
- Checks zijn pure functies tegen genormaliseerde types.
- Live API-details met onzekerheid krijgen `TODO(maurice)`.
