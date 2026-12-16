# World in Numbers

Free, open-source explorers of the world's data. The home page (`docs/index.html`) has one tile per explorer:

- **Demographics** (`docs/demographics/`): the population of every country, from the first farmers to UN projections for 2100.
- **Economics** (`docs/economics/`): a factbook of every economy, where it sits between state-run and market-led, and where it is heading (IMF forecasts to 2031).

It is a static website: plain HTML, CSS and JavaScript with [D3](https://d3js.org) and [topojson-client](https://github.com/topojson/topojson-client), and data prebuilt as JSON. No server code, no API keys, no paid services. The explorers share `docs/js/core.js`, `share.js`, `charts.js` and `docs/css/app.css`; each explorer page says where it is through attributes on its `<html>` element (`data-root`, `data-explorer`). Links made before the site had several explorers (`/#country-jpn` and so on) are forwarded to `demographics/`.

## Demographics

- **Map**: 37 indicators on a world map with a time slider (1800 to 2100 where data exist), optional city bubbles, rankings beside the map, world summary and a 12,000-year population chart.
- **Country profiles** for 236 countries and territories plus world, continents and income groups: population, age structure (a pyramid that morphs from 1950 to 2100, with speed control, a highlighted generation you can follow as it ages, and events named as they pass), births and deaths, fertility, sex ratio at birth, life expectancy, child and maternal mortality, migration, refugees, urbanisation, literacy, schooling, income, women's work, ethnic groups, religions, languages, and the historical events that affected each country.
- **Compare**: up to eight places side by side, with presets, pyramids side by side or overlaid on one chart, six trend charts side by side, and a snapshot table.
- **Rankings** for any indicator and year, filterable by region.
- **Tools**: *Where would I rank?* (enter a birth year and country: share of people older and younger, size of your generation, births that year, then-and-now comparisons, remaining life expectancy from UN death rates); a *demographic dividend tracker* (which countries are entering, inside or leaving the UN's demographic window, on a map from 1950 to 2100, with every country's window years); and *country lookalikes* (which countries in one year look most like a given country in another, matched on age structure, fertility and mortality).
- **Migration**: arcs from country of birth to country of residence for 1990–2024 (UN International Migrant Stock 2024), by country or between world regions, with totals and a region-by-region table.
- **Cities**: 302 cities that reach 2 million people, 1975–2050, as bubbles over a map of the share of people living in cities (UN World Urbanization Prospects 2025), with megacity counts, city growth charts and the fastest-growing and shrinking big cities.
- **History**: 27 border snapshots from 3000 BCE to 2010, and 45 sourced entries on wars, epidemics, famines, colonisation, migration and policy.
- **Future**: the UN 2024 projections with prediction intervals, peak years, shrinking and growing countries, ageing.
- **Analysis**: four model-based tools, labelled as model results: a what-if population simulator (cohort-component projection from UN age data, with the long-run growth rate and stable age structure from the Leslie matrix), a crisis detector that flags unusual collapses in life expectancy, a spectral test for generation-long echoes in births, and S-curve fits measuring how fast fertility fell.
- **Insights**: statistics and correlations computed from the data at build time.
- **Sources**: every dataset, licence and method.

Every value is labelled as **official data** (UN or World Bank estimates), **historical estimate** (reconstructions such as Gapminder before 1950 and HYDE before 1800) or **projection** (UN medium scenario). Results of the site's own models appear only on the Analysis and Tools pages and are labelled **model result**. Charts draw them solid, dotted and dashed. Missing data are shown as gaps, never filled in.

## Economics

- **Map**: 46 indicators on a world map with a time slider (1980–2031 for IMF series, 1900–2025 for V-Dem ratings, 1820–2022 for Maddison), plus a map of communist party rule from 1917 to today, rankings beside the map and the world economy at a glance.
- **Country profiles** for 212 countries and territories plus the world, advanced and emerging economies and the EU: where the country is heading (growth, catching up with the US, debt, inflation, market–state score, democracy, working-age people), its economic system over time, output and income since 1820, prices and jobs, government, trade and investment, structure of the economy, inequality and poverty, Factbook text (final edition) and its economic turning points.
- **Compare** up to eight economies with presets (communist-ruled today, after the Soviet Union, China and India, the Nordics and the US, and others).
- **Rankings** for any indicator and year, filterable by region and by history of communist rule.
- **Systems**: capitalism, communism and everything in between. A systems map (market–state score against prosperity, government size, democracy, inequality or growth, 1950–2025), a timeline of every communist and socialist-oriented state since 1917 with 33 sourced turning points, the share of the world's people under communist rule, divided countries and neighbours (the two Koreas, the two Germanys, China/Taiwan/Hong Kong, China and India, Cuba, Vietnam, the Soviet Union and the West, Venezuela), life after communism and the five communist-ruled countries today.
- **Outlook**: shares of world output to 2031, fastest and slowest growth ahead, whether poorer countries are catching up, government debt, which countries moved towards markets or the state in 2015–2025, workforce change against growth, and a sortable direction table for every country.
- **Sources**: every dataset, licence and method, the list of communist states and the turning points.

The explorer takes no side between economic systems: it shows the data and says where they are uncertain. Values are labelled **official data** (reported figures via the IMF and World Bank), **IMF estimate or forecast** (after each country's last reported year, to 2031), **historical estimate** (Maddison Project), **expert rating** (V-Dem) or **model result** (the site's own calculations, such as the market–state score: the average of V-Dem's state-ownership and property-rights ratings, 0 = state-run, 100 = market-led).

## Both explorers

Every chart and map has a download button (PNG, SVG, or the data as CSV), and every view keeps its settings in the address (for example `#compare?c=JPN,NGA&pm=overlay&y=2050`), so the Share button gives a link to exactly what is on screen and an embed code (`&embed=1` hides the site's header and footer).

## Run it locally

```bash
cd docs
python3 -m http.server 8000
# open http://localhost:8000 (home), /demographics/ or /economics/
```

The page fetches its JSON files, so it needs to be served over HTTP; opening `index.html` directly from disk will not load the data.

After changing any file in `docs/js`, `docs/css` or `docs/data`, run `python3 build/stamp.py` before committing. It adds a content version to every script and stylesheet link (`core.js?v=1a2b3c4d`) and a data version to each page, so visitors never mix a new page with old cached files right after a deploy.

## Host it for free

`docs/` is the complete static site (about 40 MB, loaded lazily: the first view of an explorer downloads about 1.3 MB before compression). This repository serves it with GitHub Pages (Settings → Pages → Deploy from a branch → `main`, folder `/docs`). Any other static host works too, such as Cloudflare Pages or Netlify (publish directory `docs`, no build command).

## Rebuild the data

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install -r build/requirements.txt
bash build/build.sh
```

`build/build.sh` shallow-clones the public data repositories into `downloads/`, rebuilds the map files with mapshaper, then runs `build/build_data.py` (indicators, country files, metadata), `build/insights.py` (the computed insights), `build/analysis.py` (the Analysis page: `docs/data/sim/` simulator inputs and `docs/data/analysis.json`) `build/features.py` (the Migration and Cities pages: `docs/data/mig.json` and `docs/data/cities.json`) and `build/econ.py` (the Economics explorer: `docs/data/econ/`; the list of communist states and turning points is written by hand in `build/econ_systems.py`, with sources). The simulator itself runs in the browser (`docs/js/analysis.js`) with the same equations as `build/analysis.py`, which also checks it against the UN's own projections. `docs/data/events.json`, the history entries, is written by hand; each entry links to its sources and its figures were checked against the data.

## Data sources and licences

| Data | Publisher | Licence | Copy used |
|---|---|---|---|
| World Population Prospects 2024 | UN DESA Population Division | CC BY 3.0 IGO | [PPgp/wpp2024](https://github.com/PPgp/wpp2024) (official UN R package) |
| Fast Track indicators (population, fertility, life expectancy before 1950, child mortality, GDP per person, poverty, migrant stocks) | Gapminder | CC BY 4.0 | [open-numbers/ddf--gapminder--fasttrack](https://github.com/open-numbers/ddf--gapminder--fasttrack) |
| World Development Indicators | World Bank | CC BY 4.0 | [open-numbers/ddf--open_numbers--world_development_indicators](https://github.com/open-numbers/ddf--open_numbers--world_development_indicators) |
| Long-run series (HYDE 3.3 population, schooling, literacy, urbanisation, life expectancy) | Our World in Data and the original authors | CC BY 4.0 | [owid/owid-datasets](https://github.com/owid/owid-datasets), plus `raw/owid_hyde_sparse.txt` from ourworldindata.org |
| The World Factbook (ethnic groups, religions, languages) | US CIA | Public domain | [factbook/factbook.json](https://github.com/factbook/factbook.json) |
| Country boundaries 1:50m | Natural Earth | Public domain | [world-atlas](https://github.com/topojson/world-atlas) |
| Historical borders | historical-basemaps project | GPL-3.0 | [aourednik/historical-basemaps](https://github.com/aourednik/historical-basemaps) |
| International Migrant Stock 2024 (origin by destination) | UN DESA Population Division | CC BY 3.0 IGO | [datasets/international-migrant-stock](https://github.com/datasets/international-migrant-stock) |
| World Urbanization Prospects 2025 (cities, degree of urbanisation) | UN DESA Population Division | CC BY 3.0 IGO | `raw/wup2025_cities.txt`, an extract of files F21 and F02 from [population.un.org/wup](https://population.un.org/wup/) (format described in `build/features.py`) |
| World Economic Outlook database, October 2026 | International Monetary Fund | Free with attribution ([IMF terms](https://www.imf.org/external/terms.htm)) | [data.imf.org](https://data.imf.org/en/datasets/IMF.RES:WEO) (`WEOOct2026all.xlsx`, checked by SHA-256) |
| V-Dem Country-Year dataset v16 | V-Dem Institute | CC BY-SA 4.0 | [vdeminstitute/vdemdata](https://github.com/vdeminstitute/vdemdata) |
| Maddison Project Database 2023 | Groningen Growth and Development Centre | CC BY 4.0 | [datasets/gdp-per-capita-long-run](https://github.com/datasets/gdp-per-capita-long-run) |
| List of communist states (dates) | Wikipedia | CC BY-SA 4.0 | [en.wikipedia.org](https://en.wikipedia.org/wiki/List_of_communist_states), checked 15 December 2026 |
| D3 7.9, topojson-client 3.1 | | ISC | vendored in `docs/js` |

The files in `docs/data/borders/` are simplified versions of the historical-basemaps data and stay under GPL-3.0. Files in `docs/data/econ/` that carry V-Dem values (the market–state score, ownership, property rights, democracy, rule of law and corruption series, and the country files that include them) are shared under CC BY-SA 4.0, as V-Dem requires. The Fraser Institute and Heritage Foundation economic-freedom indices are linked, not copied, because their publishers ask that their data be downloaded from their own sites. If you redistribute the site, keep the attributions shown on its Sources page.

## Caveats

- UN WPP 2024 estimates run to 2023; 2024 onwards is projection. The UN revises these figures every two years.
- Figures before 1950, and especially before 1800, are reconstructions with wide uncertainty.
- Factbook shares come from national sources of different years and definitions; treat them as approximate.
- Historical borders before the 19th century are approximate, and many regions had no fixed borders.
- Correlations describe patterns across countries, not causes.
- IMF forecasts assume current policies and are revised twice a year; Maddison and IMF figures use different price bases; GDP for closed economies (North Korea, Cuba, the Soviet Union) is reconstructed by outside researchers; the IMF has no data for Cuba and North Korea.
- V-Dem ratings are expert judgements with error margins; the CIA stopped publishing the World Factbook in February 2026, so its text is from the final edition.
- Migration arcs are migrant stocks (people born in one country living in another), not yearly flows.
- Cities use the UN's degree-of-urbanisation definition, so their populations differ from administrative city limits and from national "urban" statistics.
