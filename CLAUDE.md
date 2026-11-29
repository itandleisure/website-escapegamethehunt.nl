# CLAUDE.md – escapegamethehunt.nl

Instructies voor Claude (en voor collega's) bij werk aan de website van Escape Game The Hunt.
Deze repo staat los van andere websites (zoals badassrentals.nl en badassgames.nl): pas hier alleen
escapegamethehunt.nl aan en neem geen bestanden, sleutels of instellingen van die sites over.

## Taal en toon

- Alle teksten op de site zijn Nederlands. Schrijf in de toon van de bestaande pagina's: actief, spannend, "jullie".
- Commitberichten en uitleg in het Nederlands.

## Hoe de site werkt

- Statische site, gehost op GitHub Pages vanuit de map `docs/` (domein in `docs/CNAME`).
- Alle pagina's worden gebouwd door `python tools/build.py` uit `src/data/*.json` en `src/content/**.json`.
  Zie `README.md` voor de volledige structuur.
- **Pas gegenereerde `docs/**/index.html` nooit met de hand aan.** Wijzig de bron in `src/` (of de templates in
  `tools/render.py`, `tools/pages.py`, `tools/pages_more.py`) en draai daarna de build.
- Lokaal bekijken: `python tools/build.py` en dan `python -m http.server 8090 --directory docs`
  (op de laptop van Frans staat dit ook in `.claude/launch.json`, die niet in git staat).
- Ontwerp: `docs/assets/css/style.css`; JavaScript: `docs/assets/js/main.js`.

## Werkwijze

- Werk op een eigen branch en open een pull request naar `main`; push niet direct naar `main`.
  Wat in `main` staat, staat binnen een paar minuten live.
- Draai `python tools/build.py` vóór elke commit en commit de bijgewerkte `docs/` mee.
- Pagina weghalen of URL wijzigen: altijd een 301 in `docs/_redirects` en `.htaccess`, plus een doorverwijspagina
  (GitHub Pages leest `_redirects` niet).
- Nieuwe pagina: unieke `<title>`, meta description en canonical; de build werkt `sitemap.xml` bij.
- `docs/statistiek/` en `tools/seo/metingen/` worden elke dag door GitHub Actions bijgewerkt
  (`.github/workflows/statistiek.yml`). Pas die niet met de hand aan en verwacht commits van "Statistieken".

## Koppelingen en sleutels

- **Nooit sleutels, wachtwoorden of tokens in de repo zetten**, ook niet in `.mcp.json`, voorbeelden of commits.
  Echte waarden staan in de gedeelde password manager en lokaal in omgevingsvariabelen.
- `.mcp.json` (wel in git) start twee MCP-servers voor Claude Code en leest de sleutels uit omgevingsvariabelen:
  - `dataforseo`: `DATAFORSEO_LOGIN`, `DATAFORSEO_PASSWORD`
  - `search-console`: `GSC_SLEUTEL` = pad naar het JSON-bestand van het Google-serviceaccount
- Claude Code leest deze variabelen uit de omgeving, niet uit `.env`. Zet ze op Windows eenmalig met
  `setx DATAFORSEO_LOGIN "..."` (enz.) en start daarna de terminal en Claude Code opnieuw.
  De commando's in `.mcp.json` gebruiken `cmd /c npx` (Windows). Werk je op een Mac of Linux, voeg de servers dan
  zelf toe met `claude mcp add --scope local` in plaats van `.mcp.json` aan te passen.
- `.env.example` toont welke variabelen de scripts in `tools/` gebruiken (ook `CLARITY_TOKEN`, `LOQUIZ_API_KEY`).
- Google Analytics (property 493051204) en Google Ads (`AW-17938866567`) worden gemeten via de tag in
  `tools/render.py`; de cijfers komen via hetzelfde serviceaccount binnen. Ubersuggest en Google Ads beheer je
  via hun eigen website of de Claude-connector met je eigen account.
- In GitHub Actions staan de sleutels als repository-secrets (Settings > Secrets and variables > Actions).

## Niet in git (en zo laten)

`.env`, `.claude/`, `tools/seo/statistiek.local.json`, `tools/seo/data/`,
`tools/seo/horeca/`, `tools/seo/outreach/*.local.json`, `tools/loquiz/uitvoer/` en de foto's van deelnemers,
`fotos-nieuw/`. Grote videobestanden (zoals de 4K-trailer) horen niet in de repo.
