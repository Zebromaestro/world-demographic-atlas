# Extracts for the Military & Security explorer

`build/mil.py` reads these small text files together with the World Bank WDI and CIA World Factbook downloads that
`build/build.sh` fetches. They are kept in the repository because some of the source sites cannot be downloaded from
every build machine (several need a web browser, and some publish tables only as images in a PDF). Each file was
reduced to the columns the explorer uses; nothing in them was estimated or filled in by this project.

Every file starts with, or is described below with, its source. `build/mil.py` refuses to run if one of the larger
extracts does not match the SHA-256 listed here.

| File | Source | What it holds |
|---|---|---|
| `ucdp_orgviol_cy261.txt` | [UCDP](https://ucdp.uu.se/downloads/) Organized Violence country-year dataset, version 26.1 (CC BY 4.0) | One line per country: `gwno|name|` then `year-1900:state-based.non-state.one-sided.fourth` deaths (UCDP best estimates; empty = 0). The fourth count is kept but not used. |
| `ucdp_acd261.txt` | UCDP/PRIO Armed Conflict Dataset 26.1 with UCDP battle-related deaths 26.1 (CC BY 4.0) | One line per conflict: `id|location|location codes|side A|side B|type and incompatibility|territory|start year|active years (w = war level, 1,000+ battle deaths)|supporters|battle deaths since 1989|battle deaths in 2025`. Long name lists are shortened to four names and "+N"; the full government lists are in the next file. |
| `ucdp_acd261_parties.txt` | the same dataset | `id|gwno_a|gwno_a_2nd|gwno_b|gwno_b_2nd`: Gleditsch–Ward codes of every government on each side, all years together (primary parties and secondary, troop-sending parties). |
| `waf2027.txt` | FlightGlobal, [World Air Forces 2027](https://www.flightglobal.com/defence/world-air-forces-directory) (Cirium fleet data, November 2026) | One line per country: totals in service, on order and planned for six categories (combat, special mission, tanker, transport, helicopter, trainer), aircraft by service, and the type tables (type:in service:on order:planned). |
| `wiki_equipment.txt` | Wikipedia, [List of countries by level of military equipment](https://en.wikipedia.org/wiki/List_of_countries_by_level_of_military_equipment) (revision 1391526656), [List of submarine classes in service](https://en.wikipedia.org/wiki/List_of_submarine_classes_in_service) (1388686151), [List of aircraft carriers in service](https://en.wikipedia.org/wiki/List_of_aircraft_carriers_in_service) (1389452028) (CC BY-SA 4.0) | Equipment counts by country (mostly IISS The Military Balance), submarines by navy and type ("?" marks counts the page gives as uncertain), and every carrier and amphibious assault ship in service. |
| `wiki_personnel.txt` | Wikipedia, [List of countries by number of military and paramilitary personnel](https://en.wikipedia.org/wiki/List_of_countries_by_number_of_military_and_paramilitary_personnel) (revision 1388289679; IISS The Military Balance 2025) (CC BY-SA 4.0) | Active, reserve and paramilitary personnel. |
| `fas_nuclear_2026.txt` | Federation of American Scientists, [Status of World Nuclear Forces 2026](https://fas.org/initiative/status-world-nuclear-forces/) | Warheads by country: deployed strategic, deployed non-strategic, reserve, military stockpile, total inventory. |
| `nato_defexp_2026.txt` | NATO, [Defence Expenditure of NATO Countries (2014–2026)](https://www.nato.int/content/dam/nato/webready/documents/finance/def-exp-2026-en.pdf), July 2026 | Core defence spending as a share of GDP (2014, 2023, 2024, 2025e, 2026e) and the equipment share. The PDF's tables are images with no text layer, so the numbers were read off them by hand. |
| `sipri_top100_2025.txt` | SIPRI, [Top 100 arms-producing and military services companies, 2025](https://www.sipri.org/visualizations/2026/sipri-top-100-four-charts-arms-industry-revenues-2025), December 2026 | Excerpt used with attribution: the top 25 companies and totals by country. |
| `unctad_shipbuilding.txt` | UNCTADstat, [Merchant fleet: Ship building, annual](https://unctadstat.unctad.org/datacentre/dataviewer/US.ShipBuilding), updated June 2026 | Gross tonnage of merchant ships completed, by country of building, 2014–2025. |
| `usgs_mcs2026_minerals.txt` | US Geological Survey, [Mineral Commodity Summaries 2026 data release](https://doi.org/10.5066/P1WKQ63T) (CC0) | 2025 world production and reserves by country for 13 critical minerals. |

Hand-written facts (intelligence agencies, published intelligence budgets, alliances, the years countries first
showed a capability, where aircraft types were designed) are in `build/mil_curated.py`, each with its source.

## SHA-256

```
493b8829dfe2a7e528dcf446818a9f9437a667766dc9b985bf97d4f7a9e29c6e  ucdp_orgviol_cy261.txt
056ea57d2b54a9bea1353a49f7f8d8fb061c94a54cce4c24c92c33768d5dc3b2  ucdp_acd261.txt
e69dcdca7ca0f732e355e6caa2fddb789a2e0c6c5f82d7974cce04a96471f9da  ucdp_acd261_parties.txt
d40e16e49b1a65d9d1df0987608e75e83bf2cfd7e97b40f24306b960468f3276  waf2027.txt
70d6ef4fe9227e95e4330c43eb713ac54df727938a0148088f3fa36e4160c2b8  wiki_equipment.txt
1a6fccaef3ed2fb195bfdba39d9aa1ececcb5d6f8b02caa1af2ac17bde965a74  wiki_personnel.txt
2c52f516a617cbcd7ad021708c6c9f42b8ba2f1849e0f712d5d873bb21a41fdd  fas_nuclear_2026.txt
7f20ccc3c8271077bea996b24b4131930145438442a87e7c6c7bd6ce4b839939  nato_defexp_2026.txt
b9fcf329acf9904cc25220b024ae303e8dbc162c2f5674a2affd966237274f65  sipri_top100_2025.txt
091e0dcf8717165aca42bfb23cefb5e166d21dab23e05540f639ae4169100d3c  unctad_shipbuilding.txt
d780a0db0b24f135e470a5abb43ca756fb10d5b51fc5d1280c3353c77efdd8a6  usgs_mcs2026_minerals.txt
```

## Licences

Files derived from Wikipedia are CC BY-SA 4.0, and so are the explorer's data files built from them. UCDP data are
CC BY 4.0; the USGS data are public domain (CC0). The FlightGlobal, FAS, NATO, SIPRI and UNCTAD figures are used with
attribution under their publishers' terms; SIPRI's excerpt is limited to what the pages show.
