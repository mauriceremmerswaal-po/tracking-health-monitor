# Tracking & Tag Health Monitor

Interne multi-client monitor voor GA4, GTM en Cookiebot setups. De huidige basis bevat het datamodel, genormaliseerde types, adapter-interfaces, fixtures, tests, offline checks en een dashboard dat zonder credentials op fixtures terugvalt. Externe API-calls zijn nog niet live en blijven achter read-only adapters.

## Commands

```bash
npm install
npm run dev
npm run test
npm run build
```

`npm run check` draait de sandbox-veilige testset zonder netwerk of credentials.

Zonder Supabase-env vars draait de UI in fixture mode. Met `NEXT_PUBLIC_SUPABASE_URL` en `SUPABASE_SERVICE_ROLE_KEY` leest het overzicht, klantdetail en run-historie uit Supabase en schrijft de finding-statusroute mutaties terug.

## Configuratie

Kopieer `.env.example` naar `.env.local` en vul server-only secrets in. Zet klantconfiguratie op basis van `config/clients.example.json`.

Maurice vult later in:
- Google service-account-JSON en scopes voor GA4 Admin, GA4 Data en GTM API v2.
- Per klant: GA4 property-ID, verwachte measurement ID, GTM account/container, Cookiebot domain group en `consentModeExpected`.
- Welke klant als eerste actief is.

## Statusmutaties

`PATCH /api/findings/:findingId` ondersteunt `acknowledged`, `resolved` en `false_positive`. Bij `false_positive` wordt ook een detail-specifieke suppression aangemaakt op `client_id + check_key + detail_hash`.

## Cron runs

`GET` of `POST /api/cron` start een check-run. Standaard gebruikt de runner fixture-adapters, zodat de pipeline zonder live externe API-calls te valideren is. Met `?mode=live` gebruikt hij de live adaptergrenzen; die blijven read-only en geven nu nog expliciete `TODO(maurice)` connection findings terug zolang echte API-implementaties ontbreken.

De runner:
- maakt een `check_runs`-rij aan;
- loopt alle clients en actieve connections langs;
- draait `runAllChecks`;
- dedupet open/acknowledged findings op `client_id + check_key + detail_hash`;
- respecteert `suppressions`;
- rondt de run af als `success`, `partial_failure` of `failed`.

## Invarianten

- Geen schrijfacties richting GA4, GTM of Cookiebot.
- Secrets nooit in de repo en nooit in de client-bundle.
- Externe calls altijd achter `lib/adapters`.
- Checks zijn pure functies tegen genormaliseerde types.
- Live API-details met onzekerheid krijgen `TODO(maurice)`.
