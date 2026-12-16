#!/usr/bin/env bash
# Rebuild every data file in docs/data from public sources.
# Run from the repository root:  bash build/build.sh
# Needs: git, Python 3.10+ (pip install -r build/requirements.txt), Node.js 18+ (for mapshaper).
set -euo pipefail

DL=${WDA_DOWNLOADS:-downloads}
mkdir -p "$DL" build docs/data/geo docs/data/borders

clone() {  # shallow clone of a public GitHub repository, only the paths we need
  local repo=$1 dir=$2; shift 2
  if [ ! -d "$DL/$dir" ]; then
    git clone --depth 1 --filter=blob:none --no-checkout "https://github.com/$repo.git" "$DL/$dir"
    git -C "$DL/$dir" checkout HEAD -- "$@"
  fi
}

# 1. Downloads (all public, all free)
clone PPgp/wpp2024 wpp2024 data                                        # UN World Population Prospects 2024 (R package data, about 400 MB)
clone open-numbers/ddf--gapminder--fasttrack ddf--gapminder--fasttrack \
  countries_etc_datapoints ddf--concepts.csv ddf--entities--geo--country.csv   # Gapminder Fast Track indicators
clone open-numbers/ddf--open_numbers--world_development_indicators ddf--open_numbers--world_development_indicators \
  ddf--entities--geo--country.csv ddf--concepts--continuous.csv \
  datapoints/ddf--datapoints--ag_lnd_totl_k2--by--geo--time.csv datapoints/ddf--datapoints--ag_srf_totl_k2--by--geo--time.csv datapoints/ddf--datapoints--bx_trf_pwkr_dt_gd_zs--by--geo--time.csv datapoints/ddf--datapoints--en_pop_dnst--by--geo--time.csv datapoints/ddf--datapoints--it_net_user_zs--by--geo--time.csv datapoints/ddf--datapoints--ny_gdp_pcap_pp_kd--by--geo--time.csv datapoints/ddf--datapoints--se_adt_litr_fe_zs--by--geo--time.csv datapoints/ddf--datapoints--se_adt_litr_ma_zs--by--geo--time.csv datapoints/ddf--datapoints--se_adt_litr_zs--by--geo--time.csv datapoints/ddf--datapoints--se_prm_cmpt_zs--by--geo--time.csv datapoints/ddf--datapoints--se_sec_enrr--by--geo--time.csv datapoints/ddf--datapoints--se_ter_enrr--by--geo--time.csv datapoints/ddf--datapoints--se_xpd_totl_gd_zs--by--geo--time.csv datapoints/ddf--datapoints--sh_sta_mmrt--by--geo--time.csv datapoints/ddf--datapoints--sh_xpd_chex_pc_cd--by--geo--time.csv datapoints/ddf--datapoints--si_pov_gini--by--geo--time.csv datapoints/ddf--datapoints--sl_tlf_cact_fe_zs--by--geo--time.csv datapoints/ddf--datapoints--sm_pop_rhcr_ea--by--geo--time.csv datapoints/ddf--datapoints--sm_pop_rhcr_eo--by--geo--time.csv datapoints/ddf--datapoints--sm_pop_totl--by--geo--time.csv datapoints/ddf--datapoints--sm_pop_totl_zs--by--geo--time.csv datapoints/ddf--datapoints--sp_ado_tfrt--by--geo--time.csv datapoints/ddf--datapoints--sp_dyn_conu_zs--by--geo--time.csv datapoints/ddf--datapoints--sp_dyn_imrt_in--by--geo--time.csv datapoints/ddf--datapoints--sp_dyn_le00_in--by--geo--time.csv datapoints/ddf--datapoints--sp_urb_totl_in_zs--by--geo--time.csv \
  datapoints/ddf--datapoints--sl_uem_totl_zs--by--geo--time.csv datapoints/ddf--datapoints--sl_uem_1524_zs--by--geo--time.csv datapoints/ddf--datapoints--sl_tlf_cact_zs--by--geo--time.csv datapoints/ddf--datapoints--sl_emp_self_zs--by--geo--time.csv datapoints/ddf--datapoints--sl_agr_empl_zs--by--geo--time.csv datapoints/ddf--datapoints--sl_ind_empl_zs--by--geo--time.csv datapoints/ddf--datapoints--sl_srv_empl_zs--by--geo--time.csv datapoints/ddf--datapoints--nv_agr_totl_zs--by--geo--time.csv datapoints/ddf--datapoints--nv_ind_totl_zs--by--geo--time.csv datapoints/ddf--datapoints--nv_ind_manf_zs--by--geo--time.csv datapoints/ddf--datapoints--nv_srv_totl_zs--by--geo--time.csv datapoints/ddf--datapoints--ne_trd_gnfs_zs--by--geo--time.csv datapoints/ddf--datapoints--ne_exp_gnfs_zs--by--geo--time.csv datapoints/ddf--datapoints--bx_klt_dinv_wd_gd_zs--by--geo--time.csv datapoints/ddf--datapoints--fs_ast_prvt_gd_zs--by--geo--time.csv datapoints/ddf--datapoints--gc_tax_totl_gd_zs--by--geo--time.csv datapoints/ddf--datapoints--ms_mil_xpnd_gd_zs--by--geo--time.csv datapoints/ddf--datapoints--gb_xpd_rsdv_gd_zs--by--geo--time.csv datapoints/ddf--datapoints--tx_val_tech_mf_zs--by--geo--time.csv datapoints/ddf--datapoints--ny_gdp_totl_rt_zs--by--geo--time.csv datapoints/ddf--datapoints--si_dst_10th_10--by--geo--time.csv datapoints/ddf--datapoints--si_dst_frst_20--by--geo--time.csv datapoints/ddf--datapoints--si_pov_dday--by--geo--time.csv datapoints/ddf--datapoints--si_pov_umic--by--geo--time.csv datapoints/ddf--datapoints--ic_bus_ndns_zs--by--geo--time.csv \
  datapoints/ddf--datapoints--ms_mil_xpnd_cd--by--geo--time.csv datapoints/ddf--datapoints--ms_mil_xpnd_zs--by--geo--time.csv datapoints/ddf--datapoints--ms_mil_totl_p1--by--geo--time.csv datapoints/ddf--datapoints--ms_mil_totl_tf_zs--by--geo--time.csv datapoints/ddf--datapoints--ms_mil_mprt_kd--by--geo--time.csv datapoints/ddf--datapoints--ms_mil_xprt_kd--by--geo--time.csv datapoints/ddf--datapoints--is_shp_good_tu--by--geo--time.csv   # the last two groups are for the Economics and Military explorers
clone owid/owid-datasets owid-datasets \
  "datasets/Absolute population change - OWID based on HYDE & UN" \
  "datasets/Cross-country literacy rates - World Bank, CIA World Factbook, and other sources" \
  "datasets/Estimated historical literacy rates - Buringh and Van Zanden (2009)" \
  "datasets/Global Population by Region with projections - HYDE (2016) & UN (2017)" \
  "datasets/Global literacy since 1800 (OWID based on OECD & UNESCO (2019))" \
  "datasets/Historical urban fraction estimates and total computed urban areas - HYDE 3.1 (2010)" \
  "datasets/Historical world population comparison (various sources)" \
  "datasets/Life expectancy - Riley (2005), Clio Infra (2015), and UN (2019)" \
  "datasets/Maddison Project Database 2020 (Bolt and van Zanden (2020))" \
  "datasets/Population (Clio-infra (2016)), with Island of Ireland (Rep. + Northern)" \
  "datasets/Urbanization in the long run - OWID based on the UN World Urbanization Prospects 2018 and others" \
  "datasets/Years of Schooling - based on Lee-Lee (2016), Barro-Lee (2018) and UNDP (2018)"
clone factbook/factbook.json factbook.json .                           # CIA World Factbook as JSON
clone aourednik/historical-basemaps historical-basemaps geojson        # historical borders (GPL-3.0)
clone datasets/international-migrant-stock international-migrant-stock data   # UN DESA International Migrant Stock 2024 (origin x destination)
# Economics explorer
clone vdeminstitute/vdemdata vdemdata data/vdem.RData                  # V-Dem Country-Year dataset v16 (CC BY-SA 4.0)
clone datasets/gdp-per-capita-long-run gdp-per-capita-long-run data    # Maddison Project Database 2023 (CC BY 4.0)
# IMF World Economic Outlook database, October 2026 (checked by SHA-256 in build/econ.py). The IMF's own link first;
# if it cannot be reached, a byte-identical copy kept in a public GitHub repository.
WEO=WEOOct2026all.xlsx
mkdir -p "$DL/weo"
if [ ! -f "$DL/weo/$WEO" ]; then
  curl -fsSL -o "$DL/weo/$WEO" "https://data.imf.org/-/media/iData/External-Storage/Documents/0FA3DC49A04D446E9D69DBEB29979E1C/en/$WEO" ||
  curl -fsSL -o "$DL/weo/$WEO" "https://raw.githubusercontent.com/Teal-Insights/debt-projection-tool-v2/main/data/weo/2026-10/$WEO"
fi
npm install --no-save world-atlas@2.0.2 mapshaper@0.6.102

# raw/wup2025_cities.txt is a compact extract of UN World Urbanization Prospects 2025 (cities reaching 2 million,
# city size classes, share living in cities); population.un.org is not reachable from every build machine.
# raw/mil/ holds the extracts for the Military & Security explorer (UCDP, FlightGlobal, Wikipedia, FAS, NATO, SIPRI,
# UNCTAD, USGS); raw/mil/README.md says where each comes from.
# raw/owid_hyde_sparse.txt is a small extract of OWID's "population_historical" grapher (HYDE 3.3 before 1800).
# It is kept in the repository because OWID's site is not reachable from every build machine.

# 2. Present-day map (Natural Earth 1:50m via world-atlas), with ISO3 ids
python3 build/geo.py
npx mapshaper -i build/world50_iso.json -simplify 40% keep-shapes -o docs/data/geo/world.json format=topojson

# 3. Historical borders: one simplified TopoJSON per snapshot year
for f in "$DL"/historical-basemaps/geojson/world_*.geojson; do
  y=$(basename "$f" .geojson); y=${y#world_}
  npx mapshaper -i "$f" -filter-fields NAME,SUBJECTO,PARTOF,BORDERPRECISION -simplify 5% keep-shapes \
    -rename-layers b -o "docs/data/borders/$y.json" format=topojson quantization=100000
done

# 4. Indicators, country files, metadata, then the computed insights and the Analysis page's models
python3 -I build/build_data.py docs/data
python3 -I build/insights.py docs/data
python3 -I build/analysis.py docs/data    # simulator inputs, crisis detector, birth echoes, fertility transition speed (about 3 minutes)
python3 -I build/features.py docs/data    # Migration and Cities pages: mig.json (migrant corridors) and cities.json
python3 -I build/econ.py docs/data        # Economics explorer: docs/data/econ/ (after build_data.py, which it reads)
python3 -I build/mil.py docs/data         # Military & Security explorer: docs/data/mil/ (WDI, Factbook and the extracts in raw/mil/)
python3 build/stamp.py docs                # cache-busting versions on script, stylesheet and data URLs
echo "Done. Serve the docs folder with any static server, e.g.  cd docs && python3 -m http.server"
