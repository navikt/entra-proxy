# Entra-proxy

Spring Boot-tjeneste som gir Nav-applikasjoner tilgang til ansattdata fra Entra ID, NORG og NOM.

Tjenesten henter ut:

1. Ansatts tematilganger
2. Ansatts enhetstilhørighet
3. Medlemmer i en bestemt enhet
4. Medlemmer i en bestemt arkivtema-gruppe
5. Utvidet informasjon om ansatt basert på navIdent eller T-ident
6. Ansattes grupper (bare SecEnabled)
7. Enhetsnavn fra NORG via `GET /api/v1/navn/{enhetsnummer}` (krever innlogging eller gyldig token, returnerer `text/plain`)

## Kom i gang

**Forutsetninger:** JDK 27 (se `.java-version`), Node.js 24 eller nyere og npm.

```bash
git clone https://github.com/navikt/entra-proxy
cd entra-proxy
./gradlew build      # kompilerer, kjører tester og bygger frontend
./gradlew bootRun    # starter appen lokalt
```

Kjør kodeanalyse med `./gradlew detekt`.
Detekt-rapporten fra siste vellykkede main-build publiseres på
[GitHub Pages](https://navikt.github.io/entra-proxy/detekt/).

Fra samme main-build publiseres også
[JaCoCo-dekningsrapporten](https://navikt.github.io/entra-proxy/jacoco/) og
[testrapporten](https://navikt.github.io/entra-proxy/tests/).

### Frontend

Trykk mellomrom én gang utenfor skjemafeltene for å slå snø- og dyreanimasjonene
av eller på. Trykk to ganger innen et halvt sekund for å skjule eller vise dyrene
uten å endre animasjonsinnstillingen.

Hold pekeren over løven for å se den brøle, eller trykk på den for å høre brølet.
Lyden er et forkortet opptak fra [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Lion_raring-sound1TamilNadu178.ogg), frigitt til offentlig eie.

Skriptene til utforskersidene ligger i `src/main/typescript/`. HTML og CSS
ligger i `src/main/resources/static/`. Gradle kjører `npm ci` og kompilerer
skriptene ved `processResources`, slik at `bootRun` og `bootJar` inkluderer
JavaScript-modulene. Genererte filer ligger under `build/` og skal ikke sjekkes inn.

```bash
npm ci && npm run build        # kompiler separat
npm run playwright:install     # installer Chromium til frontend-testene
npm test                       # lint, bygg og Playwright-tester
./gradlew frontendTest         # samme tester via Gradle (kjøres også av ./gradlew check)
```

På Linux kan systemavhengigheter installeres med
`npm run playwright:install -- --with-deps`. Testene bruker en lokal statisk
server og simulerte API-svar, så Spring Boot trenger ikke å kjøre.
Feilspor lagres i `build/playwright-results/`.

Gruppematrisen beholder delvise resultater hvis oppslag av Nom-enheter eller
permisjonsstatus feiler. Berørte celler merkes «Oppslag feilet» med feildetaljer,
og kopiering blokkeres til dataene er hentet uten feil.

## Tech stack

- **Språk:** Kotlin 2.4, JDK 27
- **Rammeverk:** Spring Boot 4.1
- **Cache og sesjoner:** Spring Data Valkey med GLIDE. Spring Session lagrer HTTP-sesjonene i den samme Valkey-instansen slik at de deles mellom replikaene.
- **Frontend:** TypeScript, esbuild, Playwright
- **Test:** Kotest, Playwright
- **Plattform:** Nais (GCP)
- **Auth:** Entra ID (OBO, client credentials og Authorization Code Flow for utforskersidene)

## API

Produksjons-API-et ligger under `/api/v1`. Endepunkter for manuell testing ligger under `/dev`.
Se Swagger for full oversikt.

| Miljø | Swagger |
|-------|---------|
| Dev | <https://entraproxy.intern.dev.nav.no/swagger-ui/index.html#/> |
| Prod | <https://entraproxy.intern.nav.no/swagger-ui/index.html#/> |

Dev har to kontrollere: `dev` for manuell testing og `API/V1` for integrasjon mot systemer.

## Konfigurasjon

Settes i `.nais/naiserator.yaml` og i `.nais/dev-gcp.json` / `.nais/prod-gcp.json`.

| Variabel | Beskrivelse |
|----------|-------------|
| `GROUPS_DISABLED` | Deaktiverte grupper |
| `GROUPS_UTFORSKER` | Entra-gruppe som gir tilgang til utforskersidene |
| `NOMGRAPH` | URL til NOM GraphQL |
| `NAIS_CLUSTER_TYPE` | Klyngetype (dev/prod) |
| `NAIS_CLUSTER_CACHE` | Valkey-instans |

I GCP henter `spring.data.valkey` tilkoblingsverdiene direkte fra Nais for instansen valgt med `NAIS_CLUSTER_CACHE`.

Utgående kall til Microsoft Graph logges på `INFO` med HTTP-metode, responsstatus og varighet i millisekunder.
Transportfeil logges med HTTP-metode og varighet. Timingloggen inneholder ikke URL eller forespørselsinnhold.

## Cache

Graph-integrasjonen er delt i `graph.client`, `graph.config`, `graph.exceptions`,
`graph.tjeneste` og `graph.oppfriskere`. Domenetypene blir i `graph` for å bevare klassenavnene til
eksisterende cacheverdier.

Løsningen har flere cacher:

| Data | Varighet |
|------|----------|
| Kobling mellom _navident_ og _entraOid_ | 365 dager |
| Ansatts enhetstilhørighet | 3 timer |
| Ansatts tematilganger | 3 timer |
| Medlemmer i en enhet-gruppe | 3 timer |
| Medlemmer i en arkivtema-gruppe | 3 timer |

## Deploy

Deployes til Nais via GitHub Actions (`.github/workflows/`). Manifestene ligger i `.nais/`.

## Observability

- **Helse:** `/monitoring/health/liveness` og `/monitoring/health/readiness`
- **Metrikker:** `/monitoring/prometheus`
- **Alerts:** `.nais/alerts.yaml`, `.nais/probe-alerts.yaml`

## Dokumentasjon

- [Dokumentasjon og arkitekturbeslutninger (Antora)](https://navikt.github.io/entra-proxy/)
- [ADR-kilder](docs/modules/ROOT/pages/adr/index.adoc)
- [Confluence](https://confluence.adeo.no/spaces/TM/pages/758383588/entra-proxy)

Bygg dokumentasjonen lokalt med `npm --prefix docs ci && npm --prefix docs run build`.
Nettstedet genereres i `build/reports/pages/`. Main-build publiserer det sammen med
Detekt-, JaCoCo- og testrapportene på GitHub Pages.

## Team

Team Sikkerhetstjenesten. Spørsmål og support:
[#team-sikkerhetstjenesten](https://nav-it.slack.com/archives/C09KKNS0RJS)

## Lisens

Se [LICENSE](LICENSE).
