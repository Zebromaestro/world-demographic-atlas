# World Demographic Atlas

An interactive atlas of the population of every country, from the first farmers to UN projections for 2100. It is a static website: plain HTML, CSS and JavaScript with [D3](https://d3js.org) and [topojson-client](https://github.com/topojson/topojson-client), and data prebuilt as JSON. No server code, no API keys, no paid services.

## What is in it

- **Map**: 37 indicators on a world map with a time slider (1800 to 2100 where data exist), rankings beside the map, world summary and a 12,000-year population chart.
- **Country profiles** for 236 countries and territories plus world, continents and income groups: population, age structure (animated pyramid), births and deaths, fertility, sex ratio at birth, life expectancy, child and maternal mortality, migration, refugees, urbanisation, literacy, schooling, income, women's work, ethnic groups, religions, languages, and the historical events that affected each country.
- **Compare**: up to eight places side by side, with presets, pyramids and a snapshot table.
- **Rankings** for any indicator and year, filterable by region.
- **History**: 27 border snapshots from 3000 BCE to 2010, and 45 sourced entries on wars, epidemics, famines, colonisation, migration and policy.
- **Future**: the UN 2024 projections with prediction intervals, peak years, shrinking and growing countries, ageing.
- **Analysis**: four model-based tools, labelled as model results: a what-if population simulator (cohort-component projection from UN age data, with the long-run growth rate and stable age structure from the Leslie matrix), a crisis detector that flags unusual collapses in life expectancy, a spectral test for generation-long echoes in births, and S-curve fits measuring how fast fertility fell.
- **Insights**: statistics and correlations computed from the data at build time.
- **Sources**: every dataset, licence and method.

Every value is labelled as **official data** (UN or World Bank estimates), **historical estimate** (reconstructions such as Gapminder before 1950 and HYDE before 1800) or **projection** (UN medium scenario). Results of the site's own models appear only on the Analysis page and are labelled **model result**. Charts draw them solid, dotted and dashed. Missing data are shown as gaps, never filled in.

## Run it locally

```bash
cd docs
python3 -m http.server 8000
# open http://localhost:8000
```

The page fetches its JSON files, so it needs to be served over HTTP; opening `index.html` directly from disk will not load the data.

## Host it for free

`docs/` is the complete static site (about 30 MB, loaded lazily: the first view downloads about 1.3 MB before compression). This repository serves it with GitHub Pages (Settings → Pages → Deploy from a branch → `main`, folder `/docs`). Any other static host works too, such as Cloudflare Pages or Netlify (publish directory `docs`, no build command).

## Rebuild the data

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install -r build/requirements.txt
bash build/build.sh
```

`build/build.sh` shallow-clones the public data repositories into `downloads/`, rebuilds the map files with mapshaper, then runs `build/build_data.py` (indicators, country files, metadata), `build/insights.py` (the computed insights) and `build/analysis.py` (the Analysis page: `docs/data/sim/` simulator inputs and `docs/data/analysis.json`). The simulator itself runs in the browser (`docs/js/analysis.js`) with the same equations as `build/analysis.py`, which also checks it against the UN's own projections. `docs/data/events.json`, the history entries, is written by hand; each entry links to its sources and its figures were checked against the data.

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
| D3 7.9, topojson-client 3.1 | | ISC | vendored in `docs/js` |

The files in `docs/data/borders/` are simplified versions of the historical-basemaps data and stay under GPL-3.0. If you redistribute the site, keep the attributions shown on its Sources page.

## Caveats

- UN WPP 2024 estimates run to 2023; 2024 onwards is projection. The UN revises these figures every two years.
- Figures before 1950, and especially before 1800, are reconstructions with wide uncertainty.
- Factbook shares come from national sources of different years and definitions; treat them as approximate.
- Historical borders before the 19th century are approximate, and many regions had no fixed borders.
- Correlations describe patterns across countries, not causes.
