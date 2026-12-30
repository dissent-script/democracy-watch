# Democracy Watch

Democracy Watch is an independent, neutral site that tracks how Belgian federal MPs (Chambre des représentants / Kamer van volksvertegenwoordigers) take part in plenary **votes nominatifs**.

It does **not** measure physical presence. The Chamber does not publish who was in the hemicycle. A recorded vote only shows that the MP took part in that vote.

The public interface is in French.

## What the proof of concept covers

- Legislature 56
- Plenary sittings from 1 October 2026 through the latest published report
- 150 current MPs, with mandate dates from the Chamber open-data actors API
- Per sitting, per day, per MP and per political group

The pipeline can be pointed at the start of the legislature by setting `start_date = "2024-07-04"` in `pipeline/config.toml`.

## Data sources

The Chamber open-data API (`https://data.dekamer.be/`) exposes written questions, organs and political actors. It does **not** expose nominal vote results per MP. Votes are therefore parsed from the official plenary integral reports (HTML, `doc/PCRI/html`).

Member names, groups and profile keys come from the official member list. Mandate start and end dates come from `data.dekamer.be` actor records. Official portraits are downloaded from the Chamber site, cropped and stored as WebP thumbnails.

For the current legislature, the integral reports consulted here no longer publish the list of excused members. The parser still recognises the historical “Excusés / Berichten van verhindering” block so a later backfill can use it if it reappears. Until then, an MP who does not vote is counted as absent without a recorded excuse.

## Metrics

For each MP whose mandate covers the sitting date:

- **present** (`A voté`): took part in at least one nominal vote
- **excused**: listed as excused, when that list exists
- **absent**: otherwise

The participation rate is the share of that sitting’s nominal votes the MP actually joined. Sittings with no nominal vote are shown but excluded from rates.

Name matching normalises accents, apostrophes and punctuation, handles compound surnames, and refuses a surname-only match when several sitting MPs share that surname. Unmatched names are written to `data/processed/unmatched.json`.

## Run the pipeline

```bash
python3 -m pip install -r pipeline/requirements.txt
PYTHONPATH=pipeline python3 -m democracy_watch
PYTHONPATH=pipeline python3 -m pytest pipeline/tests -q
```

Useful flags:

- `--refresh` re-downloads cached sources
- `--skip-photos` skips portrait downloads
- `--start 2024-07-04` backfills from the beginning of the legislature

Portraits can also be disabled with `photos_enabled = false` in `pipeline/config.toml` or `DW_PHOTOS_ENABLED=false`.

Raw downloads are cached under `data/raw/` (gitignored). Versioned outputs are written to:

- `data/processed/democracy_watch.sqlite`
- `data/processed/*.json`
- `web/public/data/` (JSON read by the site at build time)
- `web/public/portraits/`

## Build the site

```bash
cd web
npm ci
npm run build
```

The site is a TanStack Start app, prerendered to static files. `netlify.toml` builds `web` and publishes `web/dist/client`. No hosted database is required.

Local preview:

```bash
cd web
npm run dev
```

## Automation

`.github/workflows/pipeline.yml` runs every Friday at 08:00 Europe/Brussels and on `workflow_dispatch`. It refreshes the data, commits the updated files, and leaves deployment to Netlify on push. The owner connects Netlify separately.

## Pages

- `/` calendar of sitting days and absenteeism rate
- `/deputes` sortable MP ranking
- `/partis` sortable group ranking
- `/deputes/:slug` MP page with portrait, group and sitting history
- `/seances/:id` votes and who voted, was excused, or did not vote
- `/methodologie` sources, inference rules and limits
- `/credits` credits, including `© Chambre des représentants de Belgique` when portraits are enabled
