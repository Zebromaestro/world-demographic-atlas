"""Data for the Economics explorer (docs/data/econ/).

Run from the repository root after build_data.py (it reads docs/data/meta.json for country names and regions, and
docs/data/c/*.json for population and age structure):
    python3 -I build/econ.py docs/data

Inputs (build/build.sh fetches them into downloads/, or $WDA_DOWNLOADS)
  weo/WEOOct2026all.xlsx           IMF World Economic Outlook database, October 2026 (estimates to the latest
                                    reported year, IMF staff forecasts to 2031). Checked against its SHA-256.
  ddf--open_numbers--world_development_indicators/   World Bank World Development Indicators (CC BY 4.0)
  vdemdata/data/vdem.RData         V-Dem Country-Year dataset v16 (CC BY-SA 4.0), from the V-Dem R package
  gdp-per-capita-long-run/data/    Maddison Project Database 2023 (CC BY 4.0), frozen copy by datasets/
  factbook.json/                   CIA World Factbook, final edition (public domain; the CIA stopped publishing it in
                                    February 2026)
  build/econ_systems.py            hand-written list of communist-ruled states and economic turning points, with sources

Outputs
  docs/data/econ/meta.json         indicators, countries (with communist-rule history), sources, rule periods, events
  docs/data/econ/map/<id>.json     one indicator for every country and year (map, rankings, scatter plots)
  docs/data/econ/c/<ISO>.json      every indicator for one country, Maddison long-run series and Factbook notes
  docs/data/econ/outlook.json      direction table: past and forecast growth, debt, market-state score, working-age people
  docs/data/econ/systems.json      Systems page: paired comparisons, people under communist rule, life after communism
  docs/data/econ/home.json         two small world series for the home page tiles

The market-state score is this site's own calculation (labelled "Model result"): the average of two V-Dem expert
ratings rescaled to 0-100, private ownership of the economy (v2clstown, original 0-4 scale) and property rights
(v2xcl_prpty, 0-1). 0 means the state owns virtually all capital and there are no property rights; 100 means very
little state ownership and fully secure private property.
"""
import csv, glob, hashlib, html, json, math, os, re, statistics, sys
from collections import defaultdict, Counter

import openpyxl
import pyreadr

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from econ_systems import POLITIES, EVENTS, LIST_URL  # noqa: E402

DATA = sys.argv[1] if len(sys.argv) > 1 else 'docs/data'
OUT = os.path.join(DATA, 'econ')
DL = os.environ.get('WDA_DOWNLOADS', 'downloads')
WEO_FILE = f'{DL}/weo/WEOOct2026all.xlsx'
WEO_SHA = '2aa4f70a05931197b41ed7e0202dc56eee8d816858ac14521e4f8f5dbc38696c'
WEO_URL = 'https://data.imf.org/-/media/iData/External-Storage/Documents/0FA3DC49A04D446E9D69DBEB29979E1C/en/WEOOct2026all.xlsx'
for d in ('map', 'c'):
    os.makedirs(os.path.join(OUT, d), exist_ok=True)


def sig(x, n=4):
    if x is None or (isinstance(x, float) and (math.isnan(x) or math.isinf(x))):
        return None
    if x == 0:
        return 0
    d = n - int(math.floor(math.log10(abs(x)))) - 1
    v = round(x, d)
    return int(v) if d <= 0 else v


def clean(t):
    t = html.unescape(re.sub(r'<[^>]+>', ' ', t or ''))
    return re.sub(r'\s+', ' ', t).strip()


# ---------------------------------------------------------------- countries (names and regions from the demographics build)
DM = json.load(open(os.path.join(DATA, 'meta.json')))
COUNTRIES = {c['iso']: c for c in DM['countries']}
AGGS = [dict(iso='WLD', name='World'), dict(iso='ADV', name='Advanced economies (IMF)'),
        dict(iso='EMD', name='Emerging and developing economies (IMF)'), dict(iso='EUU', name='European Union')]
IMF_GROUP = {'G001': 'WLD', 'G110': 'ADV', 'G200': 'EMD', 'G998': 'EUU'}
IMF_ISO = {'KOS': 'XKX', 'WBG': 'PSE'}
ENT = set(COUNTRIES) | {a['iso'] for a in AGGS}

S = defaultdict(lambda: defaultdict(dict))  # S[ind][iso][year] = value
LA = defaultdict(dict)                       # LA[ind][iso] = latest year of reported (not estimated) data, IMF only


def put(ind, iso, y, v):
    if iso in ENT and v is not None and not (isinstance(v, float) and math.isnan(v)):
        S[ind][iso][int(y)] = float(v)


# ---------------------------------------------------------------- IMF WEO October 2026
h = hashlib.sha256(open(WEO_FILE, 'rb').read()).hexdigest()
if h != WEO_SHA:
    sys.exit(f'{WEO_FILE}: SHA-256 {h} does not match the IMF file ({WEO_SHA})')
IMF = {  # our id: (IMF code, multiplier)
    'gdppc': ('NGDPRPPPPC', 1), 'gdp_usd': ('NGDPD', 1e9), 'gdppc_usd': ('NGDPDPC', 1), 'ppp_share': ('PPPSH', 1),
    'growth': ('NGDP_RPCH', 1), 'infl': ('PCPIPCH', 1), 'gov_exp': ('GGX_NGDP', 1), 'gov_rev': ('GGR_NGDP', 1),
    'gov_bal': ('GGXCNL_NGDP', 1), 'gov_debt': ('GGXWDG_NGDP', 1), 'ca': ('BCA_NGDPD', 1), 'invest': ('NID_NGDP', 1),
    'savings': ('NGSD_NGDP', 1), 'imf_pop': ('LP', 1e6)}
CODE2ID = {v[0]: k for k, v in IMF.items()}
wb = openpyxl.load_workbook(WEO_FILE, read_only=True)
for sheet in ('Countries', 'Country Groups'):
    rows = wb[sheet].iter_rows(values_only=True)
    hd = list(next(rows))
    ci, ii, li, sc = hd.index('COUNTRY.ID'), hd.index('INDICATOR.ID'), hd.index('LATEST_ACTUAL_ANNUAL_DATA'), hd.index('SCALE')
    years = [(k, c) for k, c in enumerate(hd) if isinstance(c, int)]
    for r in rows:
        if not r[ci] or r[ii] not in CODE2ID:
            continue
        iso = IMF_GROUP.get(r[ci]) if sheet != 'Countries' else IMF_ISO.get(r[ci], r[ci])
        if not iso:
            continue
        ind = CODE2ID[r[ii]]
        mult = IMF[ind][1]
        scale = (r[sc] or '').lower()
        if ind == 'gdp_usd' and scale not in ('billions',):
            sys.exit(f'unexpected scale {scale} for NGDPD')
        if ind == 'imf_pop' and scale not in ('millions',):
            continue  # country groups give an index, not persons
        for k, y in years:
            v = r[k]
            if isinstance(v, (int, float)):
                put(ind, iso, y, v * mult)
        la = r[li]
        if sheet == 'Countries':
            m = re.search(r'(\d{4})', str(la)) if la not in (None, 0, '0') else None
            LA[ind][iso] = int(m.group(1)) if m else 0   # 0: the whole series is IMF staff estimates
# shares of world GDP carry no reporting date of their own: they follow the country's GDP series
LA['ppp_share'] = dict(LA['growth'])
print('IMF series', {k: len(v) for k, v in S.items()})

# ---------------------------------------------------------------- World Bank WDI
WDI = {
    'unemp': 'sl_uem_totl_zs', 'youth_unemp': 'sl_uem_1524_zs', 'lfp': 'sl_tlf_cact_zs', 'self_emp': 'sl_emp_self_zs',
    'emp_agri': 'sl_agr_empl_zs', 'emp_ind': 'sl_ind_empl_zs', 'emp_serv': 'sl_srv_empl_zs',
    'va_agri': 'nv_agr_totl_zs', 'va_ind': 'nv_ind_totl_zs', 'va_manuf': 'nv_ind_manf_zs', 'va_serv': 'nv_srv_totl_zs',
    'trade': 'ne_trd_gnfs_zs', 'exports': 'ne_exp_gnfs_zs', 'fdi': 'bx_klt_dinv_wd_gd_zs', 'credit': 'fs_ast_prvt_gd_zs',
    'tax': 'gc_tax_totl_gd_zs', 'mil': 'ms_mil_xpnd_gd_zs', 'rd': 'gb_xpd_rsdv_gd_zs', 'hitech': 'tx_val_tech_mf_zs',
    'rents': 'ny_gdp_totl_rt_zs', 'gini': 'si_pov_gini', 'top10': 'si_dst_10th_10', 'bottom20': 'si_dst_frst_20',
    'pov3': 'si_pov_dday', 'pov8': 'si_pov_umic', 'newbiz': 'ic_bus_ndns_zs',
    'wdi_gdppc': 'ny_gdp_pcap_pp_kd'}
WD = f'{DL}/ddf--open_numbers--world_development_indicators/datapoints'
for ind, code in WDI.items():
    with open(f'{WD}/ddf--datapoints--{code}--by--geo--time.csv') as f:
        for r in csv.DictReader(f):
            if r[code] != '':
                put(ind, r['geo'].upper(), r['time'], float(r[code]))
# Cuba, North Korea and a few territories are missing from the IMF database: fill GDP per person from the World
# Bank (same units: constant 2021 international dollars, PPP) only where the IMF has nothing for that country.
for iso, ser in S['wdi_gdppc'].items():
    if iso not in S['gdppc'] and iso in COUNTRIES:
        S['gdppc'][iso] = dict(ser)
        LA['gdppc'][iso] = max(ser)
        print('gdppc from World Bank for', iso)
WDI_GDPPC = S.pop('wdi_gdppc')  # kept for the 'after communism' comparison on the Systems page

# ---------------------------------------------------------------- V-Dem v16
vd = list(pyreadr.read_r(f'{DL}/vdemdata/data/vdem.RData').values())[0]
vd = vd[['country_name', 'country_text_id', 'year', 'v2clstown_osp', 'v2xcl_prpty', 'v2x_polyarchy', 'v2x_rule', 'v2x_corr',
         'e_gdppc', 'e_pop']]
VD = {}
for r in vd.itertuples(index=False):
    VD[(r.country_text_id, int(r.year))] = r
    if r.year < 1900:
        continue
    iso = r.country_text_id
    own = None if math.isnan(r.v2clstown_osp) else min(100, max(0, r.v2clstown_osp / 4 * 100))
    prop = None if math.isnan(r.v2xcl_prpty) else r.v2xcl_prpty * 100
    put('own', iso, r.year, own)
    put('prop', iso, r.year, prop)
    if own is not None and prop is not None:
        put('mkt', iso, r.year, (own + prop) / 2)
    for ind, col in (('dem', 'v2x_polyarchy'), ('rol', 'v2x_rule'), ('corr', 'v2x_corr')):
        v = getattr(r, col)
        put(ind, iso, r.year, None if math.isnan(v) else v * 100)
print('V-Dem countries', len(S['mkt']))

# ---------------------------------------------------------------- Maddison Project Database 2023
MPD = defaultdict(dict)
MPD_NAME = {}
with open(f'{DL}/gdp-per-capita-long-run/data/maddison-gdp-per-capita.csv') as f:
    for r in csv.DictReader(f):
        if r['gdp_per_capita']:
            MPD[r['country_code']][int(r['year'])] = float(r['gdp_per_capita'])
            MPD_NAME[r['country_code']] = r['country']
MPD_REG = defaultdict(dict)
with open(f'{DL}/gdp-per-capita-long-run/data/maddison-regions.csv') as f:
    for r in csv.DictReader(f):
        if r['gdp_per_capita']:
            MPD_REG[r['region']][int(r['year'])] = float(r['gdp_per_capita'])
for iso, ser in MPD.items():
    for y, v in ser.items():
        if y >= 1820:
            put('gdppc_long', iso, y, v)
for y, v in MPD_REG['World'].items():
    put('gdppc_long', 'WLD', y, v)

# ---------------------------------------------------------------- communist rule: per-country periods and status
RULE = defaultdict(list)  # iso -> [(from, to, kind, polity name, part)]
for p in POLITIES:
    for iso in p['isos']:
        for a, b, k in p['seg']:
            a2 = max(a, p.get('start', {}).get(iso, a))
            RULE[iso].append((a2, b, k, p['name'], bool(p.get('part'))))


def status(iso):
    r = RULE.get(iso)
    if not r:
        return 'never'
    return 'now' if any(b is None for _, b, *_ in r) else 'former'


def under_rule(iso, y, kinds=('ml',)):
    for a, b, k, _, part in RULE.get(iso, []):
        if k in kinds and a <= y <= (b if b is not None else 9999):
            return part and 'part' or 'all'
    return None


# ---------------------------------------------------------------- Factbook (final edition): economy notes
FIPS = {'cf': 'COG', 'cg': 'COD', 'ct': 'CAF', 'cv': 'CPV', 'ga': 'GMB', 'iv': 'CIV', 'sh': 'SHN', 'cw': 'COK', 'fm': 'FSM',
        'wf': 'WLF', 'bf': 'BHS', 'dr': 'DOM', 'nn': 'SXM', 'rn': 'MAF', 'sc': 'KNA', 'st': 'LCA', 'tb': 'BLM', 'uc': 'CUW',
        'vc': 'VCT', 'vq': 'VIR', 'kg': 'KGZ', 'bm': 'MMR', 'hk': 'HKG', 'la': 'LAO', 'mc': 'MAC', 'ez': 'CZE', 'fo': 'FRO',
        'kv': 'XKX', 'lo': 'SVK', 'uk': 'GBR', 'vt': 'VAT', 'ae': 'ARE', 'gz': 'PSE', 'we': 'PSE', 'sb': 'SPM', 'us': 'USA',
        'fk': 'FLK', 'tw': 'TWN', 'kn': 'PRK', 'ks': 'KOR', 'cu': 'CUB', 'ch': 'CHN', 'vm': 'VNM', 'rs': 'RUS'}
name2iso = {}
for c in DM['countries']:
    name2iso[c['name'].lower()] = c['iso']
    if c.get('un_name'):
        name2iso[c['un_name'].lower()] = c['iso']
FB_FIELDS = [  # (section, key, our key)
    ('Economy', 'Economic overview', 'overview'), ('Economy', 'Industries', 'industries'),
    ('Economy', 'Agricultural products', 'agri'), ('Economy', 'Exports - commodities', 'exp_com'),
    ('Economy', 'Exports - partners', 'exp_par'), ('Economy', 'Imports - commodities', 'imp_com'),
    ('Economy', 'Imports - partners', 'imp_par'), ('Economy', 'Labor force', 'labor'),
    ('Economy', 'Budget', 'budget'), ('Economy', 'Public debt', 'debt'), ('Economy', 'Taxes and other revenues', 'taxes'),
    ('Economy', 'Remittances', 'remit'), ('Economy', 'Reserves of foreign exchange and gold', 'reserves'),
    ('Economy', 'Real GDP per capita', 'gdppc'), ('Economy', 'Real GDP growth rate', 'growth'),
    ('Economy', 'Inflation rate (consumer prices)', 'infl'), ('Economy', 'Unemployment rate', 'unemp'),
    ('Economy', 'Population below poverty line', 'pov'), ('Economy', 'Credit ratings', 'credit'),
    ('Economy', 'Exchange rates', 'fx'), ('Economy', 'Debt - external', 'extdebt'),
    ('Government', 'Government type', 'govtype'), ('Geography', 'Natural resources', 'resources')]


def fb_text(v):
    """Factbook field -> one line of text: newest dated entry, or the text, or sub-fields joined."""
    if not isinstance(v, dict):
        return ''
    if 'text' in v:
        return clean(v['text'])
    parts = []
    for k, x in v.items():
        if k == 'note' or not isinstance(x, dict):
            continue
        t = clean(x.get('text', ''))
        if not t:
            continue
        if re.search(r'\d{4}$', k) and parts:  # dated series ("Real GDP growth rate 2024"): keep the newest only
            continue
        parts.append(t if re.search(r'\d{4}$', k) else f'{k}: {t}')
    return '; '.join(parts)


FB = {}
fb_files = sorted(glob.glob(f'{DL}/factbook.json/*/*.json'))
for f in fb_files:
    code = os.path.basename(f)[:-5]
    if any(x in f for x in ('/meta/', '/oceans/', '/world/')):
        continue
    d = json.load(open(f))
    n = d.get('Government', {}).get('Country name', {}).get('conventional short form', {}).get('text', '')
    iso = FIPS.get(code) or name2iso.get(clean(n).split(';')[0].lower())
    if not iso:
        n2 = d.get('Government', {}).get('Country name', {}).get('conventional long form', {}).get('text', '')
        iso = name2iso.get(clean(n2).lower())
    if not iso or iso not in COUNTRIES or iso in FB:
        continue
    rec = {}
    for sec, key, out in FB_FIELDS:
        t = fb_text(d.get(sec, {}).get(key))
        if t and t.lower() not in ('na', 'n/a'):
            if out == 'fx':
                t = t.split(';')[0]
            rec[out] = t[:600]
    if rec:
        FB[iso] = rec
print('Factbook economies', len(FB))

# ---------------------------------------------------------------- indicator metadata
SRC = {
    'imf': {'name': 'World Economic Outlook database, October 2026', 'org': 'International Monetary Fund',
            'url': 'https://data.imf.org/en/datasets/IMF.RES:WEO', 'file': WEO_URL,
            'license': 'Free to use with attribution (IMF copyright and usage terms)', 'terms': 'https://www.imf.org/external/terms.htm'},
    'wdi': DM['src']['wdi'],
    'vdem': {'name': 'V-Dem Country-Year dataset v16', 'org': 'Varieties of Democracy Institute, University of Gothenburg',
             'url': 'https://www.v-dem.net/data/the-v-dem-dataset/', 'via': 'https://github.com/vdeminstitute/vdemdata',
             'license': 'CC BY-SA 4.0',
             'cite': 'Coppedge, Michael, et al. 2026. "V-Dem Country-Year Dataset v16." Varieties of Democracy (V-Dem) Project.'},
    'mpd': {'name': 'Maddison Project Database 2023', 'org': 'Groningen Growth and Development Centre (Bolt and van Zanden)',
            'url': 'https://www.rug.nl/ggdc/historicaldevelopment/maddison/releases/maddison-project-database-2023',
            'via': 'https://github.com/datasets/gdp-per-capita-long-run', 'license': 'CC BY 4.0',
            'cite': 'Bolt, Jutta and Jan Luiten van Zanden (2024), "Maddison style estimates of the evolution of the world economy: A new 2023 update", Journal of Economic Surveys.'},
    'fariss': {'name': 'Historical GDP and population estimates (Fariss et al. 2022), as distributed in V-Dem', 'org': 'Fariss, Anders, Markowitz and Barnum',
               'url': 'https://doi.org/10.1177/00220027211054432', 'via': 'https://github.com/vdeminstitute/vdemdata', 'license': 'CC BY-SA 4.0 (V-Dem)'},
    'factbook': {'name': 'The World Factbook, final edition', 'org': 'US Central Intelligence Agency (public domain); publication ended in February 2026',
                 'url': 'https://www.cia.gov/the-world-factbook/', 'via': 'https://github.com/factbook/factbook.json', 'license': 'Public domain'},
    'rule': {'name': 'List of communist states', 'org': 'Wikipedia (dates checked 2026-12-15)', 'url': LIST_URL, 'license': 'CC BY-SA 4.0'},
    'wpp': DM['src']['wpp'],
}

G_SIZE, G_PRICES, G_GOV, G_SYS, G_TRADE, G_STRUCT, G_INEQ = (
    'Size and growth', 'Prices and jobs', 'Government', 'Economic system and institutions', 'Trade and investment',
    'Structure of the economy', 'Inequality and poverty')
IND = [
    # id, label, unit, fmt, group, src, scale, extra
    ('gdppc', 'GDP per person (PPP)', 'constant 2021 international $', 'money', G_SIZE, 'imf', 'log',
     'Real GDP per person at purchasing power parity, which adjusts for price differences between countries. IMF; World Bank where the IMF has no data.'),
    ('gdp_usd', 'GDP (US dollars)', 'current US$', 'usd', G_SIZE, 'imf', 'log', 'Total output at market exchange rates.'),
    ('gdppc_usd', 'GDP per person (US dollars)', 'current US$', 'money', G_SIZE, 'imf', 'log', 'At market exchange rates, so not adjusted for living costs.'),
    ('ppp_share', 'Share of world GDP (PPP)', '% of world', 'pcts', G_SIZE, 'imf', 'log', 'Each economy’s share of world output measured at purchasing power parity.'),
    ('growth', 'Real GDP growth', '% per year', 'spct', G_SIZE, 'imf', 'div0', 'Annual change in output after inflation.'),
    ('gdppc_long', 'GDP per person, long run', '2011 international $', 'money', G_SIZE, 'mpd', 'log',
     'Maddison Project estimates back to 1820 (a few countries earlier). Use for history; the IMF series is better for recent years.'),
    ('infl', 'Inflation', '% per year', 'spct', G_PRICES, 'imf', 'th:0,2,4,6,10,20,50',
     'Average annual change in consumer prices.'),
    ('unemp', 'Unemployment', '% of labour force', 'pct1', G_PRICES, 'wdi', None, 'ILO modelled estimates.'),
    ('youth_unemp', 'Youth unemployment', '% of labour force aged 15–24', 'pct1', G_PRICES, 'wdi', None, 'ILO modelled estimates.'),
    ('lfp', 'Labour force participation', '% of people 15+', 'pct1', G_PRICES, 'wdi', None, 'Share of people aged 15 and over working or looking for work (ILO modelled).'),
    ('self_emp', 'Self-employed', '% of employment', 'pct1', G_PRICES, 'wdi', None, 'Employers, own-account workers and family workers (ILO modelled). High in poorer, farm-based economies.'),
    ('gov_exp', 'Government spending', '% of GDP', 'pct1', G_GOV, 'imf', None, 'General government expenditure.'),
    ('gov_rev', 'Government revenue', '% of GDP', 'pct1', G_GOV, 'imf', None, 'Taxes, social contributions, grants and other revenue of general government.'),
    ('gov_bal', 'Budget balance', '% of GDP', 'spct', G_GOV, 'imf', 'div0', 'General government net lending (+) or borrowing (−).'),
    ('gov_debt', 'Government debt', '% of GDP', 'pct1', G_GOV, 'imf', 'th:20,40,60,80,100,130,160', 'General government gross debt.'),
    ('tax', 'Tax revenue', '% of GDP', 'pct1', G_GOV, 'wdi', None, 'Central government tax revenue.'),
    ('mil', 'Military spending', '% of GDP', 'pct1', G_GOV, 'wdi', 'log', 'SIPRI data via the World Bank.'),
    ('mkt', 'Market–state score', '0 = state-run, 100 = market-led', 'n0', G_SYS, 'mod', None,
     'This site’s average of two V-Dem expert ratings: private ownership of the economy and property rights. A summary of who owns and controls capital, not of how big the welfare state is.'),
    ('own', 'Private ownership of the economy', '0 = state owns nearly all capital, 100 = very little', 'n0', G_SYS, 'vdem', None,
     'V-Dem expert rating of how much valuable capital the state owns or directly controls (v2clstown), rescaled to 0–100.'),
    ('prop', 'Property rights', '0 = none, 100 = fully secure', 'n0', G_SYS, 'vdem', None, 'V-Dem property rights index (v2xcl_prpty) × 100.'),
    ('dem', 'Electoral democracy', '0–100', 'n0', G_SYS, 'vdem', None, 'V-Dem electoral democracy index (v2x_polyarchy) × 100.'),
    ('rol', 'Rule of law', '0–100', 'n0', G_SYS, 'vdem', None, 'V-Dem rule of law index (v2x_rule) × 100.'),
    ('corr', 'Political corruption', '0 = clean, 100 = pervasive', 'n0', G_SYS, 'vdem', None, 'V-Dem political corruption index (v2x_corr) × 100.'),
    ('trade', 'Trade', '% of GDP', 'pct1', G_TRADE, 'wdi', 'log', 'Exports plus imports of goods and services.'),
    ('exports', 'Exports', '% of GDP', 'pct1', G_TRADE, 'wdi', 'log', 'Exports of goods and services.'),
    ('ca', 'Current account balance', '% of GDP', 'spct', G_TRADE, 'imf', 'div0', 'Trade, income and transfers with the rest of the world.'),
    ('fdi', 'Foreign direct investment', '% of GDP', 'spct', G_TRADE, 'wdi', 'th:0,1,2,3,5,8,12', 'Net inflows.'),
    ('invest', 'Investment', '% of GDP', 'pct1', G_TRADE, 'imf', None, 'Gross capital formation.'),
    ('savings', 'National savings', '% of GDP', 'pct1', G_TRADE, 'imf', None, 'Gross national savings.'),
    ('credit', 'Bank credit to the private sector', '% of GDP', 'pct1', G_TRADE, 'wdi', 'log', 'Domestic credit to the private sector.'),
    ('newbiz', 'New businesses registered', 'per 1,000 people aged 15–64', 'n1', G_TRADE, 'wdi', 'log', 'New limited liability companies registered in the year.'),
    ('rd', 'Research and development', '% of GDP', 'pct1', G_TRADE, 'wdi', 'log', 'Spending on research and development.'),
    ('hitech', 'High-tech exports', '% of manufactured exports', 'pct1', G_TRADE, 'wdi', None, 'Products with high R&D intensity.'),
    ('rents', 'Natural resource rents', '% of GDP', 'pct1', G_STRUCT, 'wdi', 'log', 'Oil, gas, coal, minerals and forests. High values mean an economy depends on resources.'),
    ('va_agri', 'Agriculture', '% of GDP', 'pct1', G_STRUCT, 'wdi', None, 'Value added by agriculture, forestry and fishing.'),
    ('va_ind', 'Industry', '% of GDP', 'pct1', G_STRUCT, 'wdi', None, 'Value added by industry, including construction and mining.'),
    ('va_manuf', 'Manufacturing', '% of GDP', 'pct1', G_STRUCT, 'wdi', None, 'Value added by manufacturing.'),
    ('va_serv', 'Services', '% of GDP', 'pct1', G_STRUCT, 'wdi', None, 'Value added by services.'),
    ('emp_agri', 'Jobs in agriculture', '% of employment', 'pct1', G_STRUCT, 'wdi', None, 'ILO modelled estimates.'),
    ('emp_ind', 'Jobs in industry', '% of employment', 'pct1', G_STRUCT, 'wdi', None, 'ILO modelled estimates.'),
    ('emp_serv', 'Jobs in services', '% of employment', 'pct1', G_STRUCT, 'wdi', None, 'ILO modelled estimates.'),
    ('gini', 'Income inequality (Gini)', '0 = equal, 100 = one person has all', 'n1', G_INEQ, 'wdi', None, 'World Bank Gini index of income or consumption.'),
    ('top10', 'Income share of the richest 10%', '% of income', 'pct1', G_INEQ, 'wdi', None, 'Share of income or consumption.'),
    ('bottom20', 'Income share of the poorest 20%', '% of income', 'pct1', G_INEQ, 'wdi', None, 'Share of income or consumption.'),
    ('pov3', 'Extreme poverty ($3 a day)', '% of people', 'pct1', G_INEQ, 'wdi', 'log', 'Living on less than $3.00 a day (2021 PPP), the World Bank’s international poverty line.'),
    ('pov8', 'Poverty ($8.30 a day)', '% of people', 'pct1', G_INEQ, 'wdi', None, 'Living on less than $8.30 a day (2021 PPP), the line for upper-middle-income countries.'),
]
SRCKEY = {'imf': ['imf'], 'wdi': ['wdi'], 'vdem': ['vdem'], 'mod': ['vdem'], 'mpd': ['mpd']}
meta_ind = []
for i, label, unit, fmt, group, src, scale, desc in IND:
    ser = S[i]
    ys = sorted({y for s in ser.values() for y in s})
    if not ys:
        sys.exit('no data for ' + i)
    # dense range: years where at least a third of the best-covered year's countries have data
    cnt = Counter(y for iso, s in ser.items() if iso in COUNTRIES for y in s)
    best = max(cnt.values())
    dense = [y for y in ys if cnt[y] >= best / 3]
    o = 2031
    if src == 'imf':
        o = Counter(v for iso, v in LA[i].items() if v).most_common(1)[0][0]
    elif src in ('wdi', 'vdem', 'mod'):
        o = max(ys)
    m = dict(id=i, label=label, unit=unit, fmt=fmt, group=group, src=SRCKEY[src] + (['wdi'] if i == 'gdppc' else []), kind=src,
             tier={'h': 1949 if src == 'mpd' else 0, 'o': o}, y0=ys[0], y1=ys[-1], dy0=dense[0], dy1=dense[-1], desc=desc)
    if scale and scale.startswith('th:'):
        m['scale'] = 'th'
        m['th'] = [float(x) for x in scale[3:].split(',')]
    elif scale:
        m['scale'] = scale
    meta_ind.append(m)
IDS = [m['id'] for m in meta_ind]

# ---------------------------------------------------------------- map files
def dense_series(ser, y0, y1, nd=4):
    return [sig(ser.get(y), nd) for y in range(y0, y1 + 1)]


def trim(arr):
    while arr and arr[-1] is None:
        arr.pop()
    return arr


for m in meta_ind:
    i = m['id']
    y0, y1 = m['y0'], m['y1']
    v = {}
    for iso, s in S[i].items():
        if iso in ENT and s:
            v[iso] = trim(dense_series(s, y0, y1))
    out = dict(id=i, y0=y0, y1=y1, v=v)
    if m['kind'] == 'imf':
        out['la'] = {iso: LA[i].get(iso, 0) for iso in v if iso in COUNTRIES}
    json.dump(out, open(os.path.join(OUT, 'map', i + '.json'), 'w'), separators=(',', ':'))

# ---------------------------------------------------------------- population and working-age people (UN WPP via the demographics files)
POP = {}
WA = {}
for iso in list(COUNTRIES) + ['WLD']:
    fn = os.path.join(DATA, 'c', iso + '.json')
    if not os.path.exists(fn):
        continue
    c = json.load(open(fn))
    p = c['s'].get('pop')
    if p:
        POP[iso] = {p['y0'] + k: x for k, x in enumerate(p['v']) if x is not None}
    pyr = c.get('pyr')
    if pyr:
        n = 21
        wa = {}
        for k in range(len(pyr['m']) // n):
            m_, f_ = pyr['m'][k * n:(k + 1) * n], pyr['f'][k * n:(k + 1) * n]
            wa[pyr['y0'] + k] = sum(m_[3:13]) + sum(f_[3:13])
        WA[iso] = wa


def avg(ser, a, b, need):
    vals = [ser[y] for y in range(a, b + 1) if y in ser]
    return sum(vals) / len(vals) if len(vals) >= need else None


def cagr(ser, a, b):
    if ser.get(a) and ser.get(b) and ser[a] > 0 and ser[b] > 0:
        return ((ser[b] / ser[a]) ** (1 / (b - a)) - 1) * 100
    return None


# ---------------------------------------------------------------- outlook (direction table)
OUTL = {}
for iso in sorted(ENT):
    g = S['growth'].get(iso, {})
    rec = dict(
        g_past=avg(g, 2015, 2024, 8), g_next=avg(g, 2026, 2031, 6),
        gpc_next=cagr(S['gdppc'].get(iso, {}), 2025, 2031), gpc_past=cagr(S['gdppc'].get(iso, {}), 2015, 2025),
        gdppc25=S['gdppc'].get(iso, {}).get(2025), debt25=S['gov_debt'].get(iso, {}).get(2025), debt31=S['gov_debt'].get(iso, {}).get(2031),
        bal_next=avg(S['gov_bal'].get(iso, {}), 2026, 2031, 6),
        infl25=S['infl'].get(iso, {}).get(2025), infl31=S['infl'].get(iso, {}).get(2031),
        share25=S['ppp_share'].get(iso, {}).get(2025), share31=S['ppp_share'].get(iso, {}).get(2031),
        mkt15=S['mkt'].get(iso, {}).get(2015), mkt25=S['mkt'].get(iso, {}).get(2025),
        dem15=S['dem'].get(iso, {}).get(2015), dem25=S['dem'].get(iso, {}).get(2025))
    wa = WA.get(iso)
    if wa and wa.get(2025) and wa.get(2050):
        rec['wa25'] = wa[2025] * 1000
        rec['wa_chg'] = (wa[2050] / wa[2025] - 1) * 100
    rec = {k: sig(v) for k, v in rec.items() if v is not None}
    if len(rec) >= 3:
        OUTL[iso] = rec
json.dump(OUTL, open(os.path.join(OUT, 'outlook.json'), 'w'), separators=(',', ':'))

# ---------------------------------------------------------------- country files
EV_BY_ISO = defaultdict(list)
for k, e in enumerate(EVENTS):
    for iso in e['isos']:
        EV_BY_ISO[iso].append(k)
n_files = 0
for iso in sorted(ENT):
    s = {}
    for m in meta_ind:
        ser = S[m['id']].get(iso)
        if not ser:
            continue
        if m['kind'] == 'mpd':
            ys = sorted(ser)
            s[m['id']] = dict(y=ys, v=[sig(ser[y]) for y in ys])
            continue
        y0, y1 = min(ser), max(ser)
        o = dict(y0=y0, v=dense_series(ser, y0, y1))
        if m['kind'] == 'imf' and iso in LA[m['id']]:
            o['la'] = LA[m['id']][iso]
        s[m['id']] = o
    if not s:
        continue
    E = COUNTRIES.get(iso) or next(a for a in AGGS if a['iso'] == iso)
    rec = dict(iso=iso, name=E['name'], s=s)
    if iso in POP:
        rec['pop'] = dict(y0=1950, v=[sig(POP[iso].get(y), 4) for y in range(1950, 2051)])
    if iso in FB:
        rec['fb'] = FB[iso]
    if iso in RULE:
        rec['rule'] = [list(r) for r in RULE[iso]]
    if iso in EV_BY_ISO:
        rec['ev'] = EV_BY_ISO[iso]
    json.dump(rec, open(os.path.join(OUT, 'c', iso + '.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
    n_files += 1
print('country files', n_files)

# ---------------------------------------------------------------- Systems page
def mpd_series(code, a=1950, b=2022):
    ser = MPD.get(code) or {}
    return dict(y=[y for y in sorted(ser) if a <= y <= b], v=[sig(ser[y]) for y in sorted(ser) if a <= y <= b])


PAIR_CODES = ['KOR', 'PRK', 'CHN', 'TWN', 'HKG', 'IND', 'CUB', 'DOM', 'CRI', 'PRI', 'VNM', 'THA', 'PHL', 'SUN', 'USA', 'JPN',
              'POL', 'UKR', 'RUS', 'BLR', 'EST', 'VEN', 'COL', 'CHL', 'ARG', 'MEX', 'DEU', 'AUT', 'FIN', 'CSK', 'YUG', 'GRC', 'PRT', 'ESP',
              'GBR', 'FRA', 'ITA', 'BRA']
START = {'SUN': 1913, 'USA': 1913, 'JPN': 1913, 'DEU': 1913, 'GBR': 1913, 'FRA': 1913, 'ITA': 1913, 'KOR': 1911, 'PRK': 1911}
sysd = dict(mpd={c: mpd_series(c, START.get(c, 1950)) for c in PAIR_CODES if c in MPD},
            mpd_names={c: MPD_NAME.get(c, c) for c in PAIR_CODES},
            mpd_reg={r: dict(y=sorted(v), v=[sig(v[y]) for y in sorted(v)]) for r, v in MPD_REG.items()})
# East and West Germany: V-Dem distributes Fariss et al. (2022) model estimates of GDP per person for both states
ger = {}
for code in ('DEU', 'DDR'):
    ys = [y for y in range(1949, 1991) if (code, y) in VD and not math.isnan(VD[(code, y)].e_gdppc)]
    ger[code] = dict(y=ys, v=[sig(VD[(code, y)].e_gdppc) for y in ys])
sysd['ger'] = ger
# ownership and property rights for states that no longer exist (East Germany, South Vietnam, South Yemen)
hist_own = {}
for code, name in (('DDR', 'East Germany'), ('VDR', 'South Vietnam'), ('YMD', 'South Yemen'), ('VNM', 'Vietnam (North Vietnam before 1976)')):
    ys = [y for y in range(1900, 2026) if (code, y) in VD and not math.isnan(VD[(code, y)].v2clstown_osp)]
    hist_own[code] = dict(name=name, y=ys, own=[sig(min(100, VD[(code, y)].v2clstown_osp * 25), 3) for y in ys])
sysd['hist_own'] = hist_own

# people living under communist party rule, 1917-2025. Present-day countries count in full when the whole territory
# was ruled; East Germany, North Vietnam (to 1975) and South Yemen count by their share of the present-day country's
# population (V-Dem/Fariss population estimates, which run to 2019). North Vietnam is counted from 1954.
def part_share(iso, y):
    pairs = {'DEU': ('DDR', 'DEU'), 'VNM': ('VNM', 'VDR'), 'YEM': ('YMD', 'YEM')}
    a, b = pairs[iso]
    ra, rb = VD.get((a, y)), VD.get((b, y))
    pa = ra.e_pop if ra is not None and not math.isnan(ra.e_pop) else None
    pb = rb.e_pop if rb is not None and not math.isnan(rb.e_pop) else None
    if pa and pb:
        return pa / (pa + pb)
    return None


ps_y, ps_n, ps_share, ps_now = [], [], [], []
for y in range(1917, 2026):
    tot = 0.0
    ok = True
    for iso in RULE:
        u = under_rule(iso, y)
        if not u:
            continue
        p = POP.get(iso, {}).get(y)
        if p is None:
            continue
        if u == 'part' or (iso == 'VNM' and y < 1975):
            f = part_share(iso, y)
            if f is None:
                if iso == 'VNM' and y < 1954:
                    continue  # 1945-1953: the north was contested in the First Indochina War; not counted
                ok = False
                continue
            p *= f
        tot += p
    w = POP.get('WLD', {}).get(y)
    if not w:  # before 1950: sum of the countries' Gapminder estimates
        vals = [POP[i][y] for i in COUNTRIES if i in POP and y in POP[i]]
        w = sum(vals) if len(vals) > 180 else None
    if not w or not ok:
        continue
    ps_y.append(y); ps_n.append(sig(tot, 4)); ps_share.append(sig(tot / w * 100, 3))
sysd['popshare'] = dict(y=ps_y, n=ps_n, share=ps_share)
# life after communism: GDP per person for every formerly communist-ruled country from 1990, from the World Bank
# (PPP, constant 2021 international dollars: one consistent official series). Maddison's 2022 index is kept beside it,
# because Maddison joins different sources and for some countries shows much faster growth since 1990.
sysd['trans'] = {}
sysd['trans_mpd'] = {}
for iso in sorted(RULE):
    if status(iso) != 'former':
        continue
    w = WDI_GDPPC.get(iso, {})
    if 1990 in w:
        ys = sorted(y for y in w if y >= 1990)
        sysd['trans'][iso] = dict(y=ys, v=[sig(w[y], 4) for y in ys])
    m = MPD.get(iso, {})
    if m.get(1990) and m.get(2022):
        sysd['trans_mpd'][iso] = sig(m[2022] / m[1990] * 100, 3)
json.dump(sysd, open(os.path.join(OUT, 'systems.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
print('people under communist rule, peak share', max(ps_share), 'in', ps_y[ps_share.index(max(ps_share))])

# ---------------------------------------------------------------- home page tiles
wp = POP.get('WLD', {})
home = dict(pop=[[y, sig(wp[y], 3)] for y in range(1950, 2101, 5) if y in wp],
            gdppc=[[y, sig(v, 3)] for y, v in sorted(MPD_REG['World'].items()) if y >= 1820])
wdm = json.load(open(os.path.join(DATA, 'c', 'WLD.json')))['s']['pop']
home['pop'] = [[wdm['y0'] + k, sig(x, 3)] for k, x in enumerate(wdm['v']) if x is not None and (wdm['y0'] + k) % 10 == 0]
json.dump(home, open(os.path.join(OUT, 'home.json'), 'w'), separators=(',', ':'))

# ---------------------------------------------------------------- meta
countries = []
for iso, c in COUNTRIES.items():
    if not os.path.exists(os.path.join(OUT, 'c', iso + '.json')):
        continue
    countries.append(dict(iso=iso, name=c['name'], reg=c['reg'], sub=c.get('sub'), inc=c.get('inc'), sys=status(iso)))
polities = [dict(id=p['id'], name=p['name'], isos=p['isos'], seg=[list(s) for s in p['seg']], part=bool(p.get('part')),
                 start=p.get('start', {}), note=p.get('note', '')) for p in POLITIES]
meta = dict(built=__import__('datetime').date.today().isoformat(), countries=countries,
            aggs=[a for a in AGGS if os.path.exists(os.path.join(OUT, 'c', a['iso'] + '.json'))],
            ind=meta_ind, src=SRC, polities=polities, events=EVENTS,
            weo=dict(edition='October 2026', last_year=2031))
json.dump(meta, open(os.path.join(OUT, 'meta.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
print('indicators', len(meta_ind), 'countries', len(countries))
