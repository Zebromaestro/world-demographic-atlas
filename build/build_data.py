"""Build the static data files for the Demographic Atlas.

Inputs (all free & public, fetched from GitHub mirrors of the original publishers):
  - UN World Population Prospects 2024 (PPgp/wpp2024 R package data, UN Population Division)
  - Gapminder Fasttrack (open-numbers/ddf--gapminder--fasttrack)
  - World Bank World Development Indicators (open-numbers/ddf--open_numbers--world_development_indicators)
  - Our World in Data datasets (owid/owid-datasets) + OWID/HYDE 3.3 long-run population
  - CIA World Factbook (factbook/factbook.json, public domain)
Outputs: docs/data/*.json (run from the repository root)
"""
import json, os, re, glob, math, sys, html
import numpy as np
import pandas as pd
import pyreadr

RAW = os.environ.get('WDA_DOWNLOADS', 'downloads')
WPP = f'{RAW}/wpp2024/data/'
GM = f'{RAW}/ddf--gapminder--fasttrack/'
WDI = f'{RAW}/ddf--open_numbers--world_development_indicators/'
OWID = f'{RAW}/owid-datasets/datasets/'
OUT = sys.argv[1] if len(sys.argv) > 1 else 'docs/data'
os.makedirs(OUT + '/c', exist_ok=True)
os.makedirs(OUT + '/map', exist_ok=True)

LAST_OBS = 2023  # WPP 2024: estimates to 2023, projections from 2024
Y0, Y1 = 1950, 2100


def rd(name):
    r = pyreadr.read_r(WPP + name + '.rda')
    df = list(r.values())[0]
    df['year'] = df['year'].astype(int)
    return df


def sig(x, n=4):
    if x is None or (isinstance(x, float) and (math.isnan(x) or math.isinf(x))):
        return None
    if x == 0:
        return 0
    d = n - int(math.floor(math.log10(abs(x)))) - 1
    v = round(x, d)
    if d <= 0:
        return int(v)
    return float(v)


def rnd(x, d):
    if x is None or (isinstance(x, float) and (math.isnan(x) or math.isinf(x))):
        return None
    v = round(float(x), d)
    return int(v) if d == 0 else v


# ---------------------------------------------------------------- locations
loc = pd.read_csv(WPP + 'UNlocations.txt', sep='\t')
gm_geo = pd.read_csv(GM + 'ddf--entities--geo--country.csv')
wdi_geo = pd.read_csv(WDI + 'ddf--entities--geo--country.csv')
num2iso = {}
for df in (wdi_geo, gm_geo):
    for _, r in df.iterrows():
        if isinstance(r.get('iso3166_1_alpha3'), str) and not pd.isna(r.get('iso3166_1_numeric')):
            num2iso.setdefault(int(r['iso3166_1_numeric']), r['iso3166_1_alpha3'])
num2iso.update({830: 'CHI', 412: 'XKX', 158: 'TWN', 534: 'SXM', 531: 'CUW', 535: 'BES', 652: 'BLM', 663: 'MAF', 275: 'PSE', 736: 'SDN', 728: 'SSD'})

AGG = {900: ('WLD', 'World'), 903: ('AFR', 'Africa'), 935: ('ASI', 'Asia'), 908: ('EUR', 'Europe'),
       904: ('LAC', 'Latin America & Caribbean'), 905: ('NAC', 'Northern America'), 909: ('OCE', 'Oceania'),
       1503: ('HIC', 'High-income countries'), 1502: ('UMC', 'Upper-middle-income countries'),
       1501: ('LMC', 'Lower-middle-income countries'), 1500: ('LIC', 'Low-income countries'),
       941: ('LDC', 'Least developed countries'), 1834: ('SSA', 'Sub-Saharan Africa')}

NICE = {'China, Taiwan Province of China': 'Taiwan', 'China, Hong Kong SAR': 'Hong Kong', 'China, Macao SAR': 'Macao',
        'Russian Federation': 'Russia', 'Iran (Islamic Republic of)': 'Iran', 'Republic of Korea': 'South Korea',
        "Dem. People's Republic of Korea": 'North Korea', 'Viet Nam': 'Vietnam', 'Türkiye': 'Turkey',
        'United Republic of Tanzania': 'Tanzania', 'Syrian Arab Republic': 'Syria', 'Venezuela (Bolivarian Republic of)': 'Venezuela',
        'Bolivia (Plurinational State of)': 'Bolivia', "Lao People's Democratic Republic": 'Laos', 'Republic of Moldova': 'Moldova',
        'Micronesia (Fed. States of)': 'Micronesia', 'Democratic Republic of the Congo': 'DR Congo', 'United States of America': 'United States',
        'United Kingdom': 'United Kingdom', 'State of Palestine': 'Palestine', 'Kosovo (under UNSC res. 1244)': 'Kosovo',
        'Brunei Darussalam': 'Brunei', 'Cabo Verde': 'Cape Verde', 'Côte d\'Ivoire': "Côte d'Ivoire", 'Czechia': 'Czechia',
        'Netherlands': 'Netherlands', 'Saint Martin (French part)': 'Saint Martin', 'Sint Maarten (Dutch part)': 'Sint Maarten',
        'Bonaire, Sint Eustatius and Saba': 'Caribbean Netherlands', 'Falkland Islands (Malvinas)': 'Falkland Islands',
        'Wallis and Futuna Islands': 'Wallis and Futuna', 'United States Virgin Islands': 'US Virgin Islands',
        'Holy See': 'Vatican City', 'Réunion': 'Réunion', 'Curaçao': 'Curaçao', 'Türkiye ': 'Turkey',
        'Turkiye': 'Türkiye', "Cote d'Ivoire": "Côte d'Ivoire", 'Curacao': 'Curaçao', 'Reunion': 'Réunion', 'Saint-Barthelemy': 'Saint Barthélemy'}

countries = []  # dicts
code2iso = {}
for _, r in loc.iterrows():
    c = int(r.country_code)
    if r.location_type == 4:
        iso = num2iso.get(c)
        if not iso:
            print('NO ISO for', c, r['name'])
            continue
        code2iso[c] = iso
        sub = r['reg_name'] if isinstance(r['reg_name'], str) else None
        reg = r['area_name'] if isinstance(r['area_name'], str) else sub
        if reg in (None, 'Americas'):
            reg = sub
        countries.append(dict(iso=iso, m49=c, name=NICE.get(r['name'], r['name']), un_name=r['name'],
                              sub=sub if sub != reg else None, reg=reg))
    elif c in AGG:
        code2iso[c] = AGG[c][0]
iso2m49 = {v: k for k, v in code2iso.items()}
print('countries', len(countries))
# region: put Northern America / Latin America instead of 'Americas'
for c in countries:
    if c['reg'] == 'Americas' or c['reg'] not in ('Africa', 'Asia', 'Europe', 'Oceania'):
        pass
# WPP area_name for Americas countries is 'Latin America and the Caribbean' or 'Northern America'
REG_SHORT = {'Latin America and the Caribbean': 'Latin America & Caribbean'}
for c in countries:
    c['reg'] = REG_SHORT.get(c['reg'], c['reg'])

# income group membership from WPP agcode columns (1500..1503)
inc = {}
for col, g in (('agcode_1503000', 'High income'), ('agcode_1502000', 'Upper-middle income'),
               ('agcode_1501000', 'Lower-middle income'), ('agcode_1500000', 'Low income')):
    if col in loc.columns:
        for _, r in loc[(loc.location_type == 4) & (loc[col] == 1503000 if False else loc[col] != -1)].iterrows():
            pass
# simpler: membership columns hold the aggregate code when member
for _, r in loc[loc.location_type == 4].iterrows():
    for col, g in (('agcode_1503000', 'High income'), ('agcode_1502000', 'Upper-middle income'),
                   ('agcode_1501000', 'Lower-middle income'), ('agcode_1500000', 'Low income')):
        if col in loc.columns and r[col] not in (-1, '-1') and not pd.isna(r[col]):
            inc[int(r.country_code)] = g
for c in countries:
    c['inc'] = inc.get(c['m49'])

ENT = [c['iso'] for c in countries] + [v[0] for v in AGG.values()]

# ---------------------------------------------------------------- WPP series
S = {}  # S[ind][iso] = dict(year->value)


def put(ind, iso, year, val):
    if val is None or (isinstance(val, float) and math.isnan(val)):
        return
    S.setdefault(ind, {}).setdefault(iso, {})[int(year)] = float(val)


def load_frame(df, cols, scale=None):
    df = df[df.country_code.isin(code2iso.keys())]
    for col, ind in cols.items():
        sub = df[['country_code', 'year', col]].dropna()
        for cc, y, v in sub.itertuples(index=False):
            if y < Y0:
                continue
            put(ind, code2iso[cc], y, v * (scale.get(col, 1) if scale else 1))


print('WPP pop by age...')
pa = rd('popAge1dt')
pp = rd('popprojAge1dt')
pp = pp.rename(columns={})
pp['pop'] = pp.popM + pp.popF
age = pd.concat([pa[['country_code', 'year', 'age', 'popM', 'popF', 'pop']],
                 pp[['country_code', 'year', 'age', 'popM', 'popF', 'pop']]])
age = age[(age.year >= Y0) & age.country_code.isin(code2iso.keys())]
age['age'] = age['age'].astype(int)
age = age.sort_values(['country_code', 'year', 'age'])

PYR = {}  # iso -> {'m': [...], 'f': [...]} flattened year-major (151 years x 21 groups), thousands
for cc, g in age.groupby('country_code'):
    iso = code2iso[cc]
    years = sorted(g.year.unique())
    m_all, f_all = [], []
    for y, gy in g.groupby('year'):
        a = gy.age.values
        pm = gy.popM.values
        pf = gy.popF.values
        tot = pm + pf
        T = tot.sum()
        grp = np.minimum(a // 5, 20)
        mg = np.bincount(grp, weights=pm, minlength=21)
        fg = np.bincount(grp, weights=pf, minlength=21)
        m_all += [sig(x, 4) for x in mg]
        f_all += [sig(x, 4) for x in fg]
        put('pop', iso, y, T * 1000)
        put('popM', iso, y, pm.sum() * 1000)
        put('popF', iso, y, pf.sum() * 1000)
        cum = np.cumsum(tot)
        k = int(np.searchsorted(cum, T / 2))
        before = cum[k - 1] if k > 0 else 0
        med = a[k] + (T / 2 - before) / tot[k] if tot[k] > 0 else a[k]
        put('median_age', iso, y, med)
        u15 = tot[a < 15].sum(); w = tot[(a >= 15) & (a < 65)].sum(); o65 = tot[a >= 65].sum(); o80 = tot[a >= 80].sum()
        put('pct_u15', iso, y, 100 * u15 / T)
        put('pct65', iso, y, 100 * o65 / T)
        put('pct80', iso, y, 100 * o80 / T)
        put('oadr', iso, y, 100 * o65 / w)
        put('dep', iso, y, 100 * (u15 + o65) / w)
        put('sexratio', iso, y, 100 * pm.sum() / pf.sum())
        put('u5', iso, y, tot[a < 5].sum() * 1000)
        put('o65n', iso, y, o65 * 1000)
        put('wa', iso, y, w * 1000)
    PYR[iso] = {'y0': int(years[0]), 'm': m_all, 'f': f_all}
del pa, pp, age

print('WPP indicators...')
pj = rd('popproj1dt')
for col in ['pop_80l', 'pop_80u', 'pop_95l', 'pop_95u', 'pop_low', 'pop_high']:
    load_frame(pj, {col: col}, {col: 1000})
tf = rd('tfr1dt'); load_frame(tf, {'tfr': 'tfr'})
tp = rd('tfrproj1dt'); load_frame(tp, {'tfr': 'tfr', 'tfr_80l': 'tfr_80l', 'tfr_80u': 'tfr_80u', 'tfr_95l': 'tfr_95l', 'tfr_95u': 'tfr_95u', 'tfr_low': 'tfr_low', 'tfr_high': 'tfr_high'})
e0 = rd('e01dt'); load_frame(e0, {'e0B': 'lex', 'e0M': 'lexM', 'e0F': 'lexF'})
ep = rd('e0proj1dt'); load_frame(ep, {'e0B': 'lex', 'e0M': 'lexM', 'e0F': 'lexF', 'e0B_80l': 'lex_80l', 'e0B_80u': 'lex_80u', 'e0B_95l': 'lex_95l', 'e0B_95u': 'lex_95u'})
mg = rd('mig1dt'); load_frame(mg, {'mig': 'netmig'}, {'mig': 1000})
mp = rd('migproj1dt'); load_frame(mp, {'mig': 'netmig', 'mig_80l': 'netmig_80l', 'mig_80u': 'netmig_80u'}, {'mig': 1000, 'mig_80l': 1000, 'mig_80u': 1000})
for nm in ('misc1dt', 'miscproj1dt'):
    m = rd(nm)
    load_frame(m, {'births': 'births', 'deaths': 'deaths', 'cbr': 'cbr', 'cdr': 'cdr', 'growthrate': 'growth', 'cnmr': 'nmr', 'NatChangeRT': 'nat'},
               {'births': 1000, 'deaths': 1000})
sr = rd('sexRatio1dt'); load_frame(sr, {'srb': 'srb'}, {'srb': 100})
for iso, d in S['lexF'].items():
    for y, v in d.items():
        if y in S['lexM'].get(iso, {}):
            put('lexgap', iso, y, v - S['lexM'][iso][y])

countries = [c for c in countries if c['iso'] in S['pop']]
ENT = [c['iso'] for c in countries] + [v[0] for v in AGG.values()]
print('countries with WPP data', len(countries))
# ---------------------------------------------------------------- Gapminder (pre-1950 + others)
print('Gapminder...')
gmiso = {r['country']: r['iso3166_1_alpha3'] for _, r in gm_geo.iterrows() if isinstance(r.get('iso3166_1_alpha3'), str)}
gmiso.update({'kos': 'XKX'})


def gm(file, ind, y_max=None, y_min=None, scale=1.0, only_pre=None):
    df = pd.read_csv(GM + f'countries_etc_datapoints/ddf--datapoints--{file}--by--country--time.csv')
    col = df.columns[2]
    for g, y, v in df[['country', 'time', col]].itertuples(index=False):
        iso = gmiso.get(g)
        if not iso or iso not in iso2m49 and iso not in ENT:
            continue
        if only_pre and y >= only_pre:
            continue
        put(ind, iso, y, float(v) * scale)


gm('pop', 'pop', only_pre=1950)
gm('children_per_woman_total_fertility', 'tfr', only_pre=1950)
gm('lex', 'lex', only_pre=1950)
gm('child_mortality_0_5_year_olds_dying_per_1000_born', 'u5mr')
gm('gdp_pcap', 'gdp')
gm('immigrant_pc', 'immig_pc')
gm('emigrant_pc', 'emig_pc')
gm('gm_epov_rate', 'epov')

# ---------------------------------------------------------------- World Bank WDI
print('WDI...')
wdiiso = {r['country']: r['iso3166_1_alpha3'] for _, r in wdi_geo.iterrows() if isinstance(r.get('iso3166_1_alpha3'), str)}
wdiiso.update({'xkx': 'XKX', 'kos': 'XKX', 'chi': 'CHI'})
WDIMAP = {'sp_urb_totl_in_zs': 'urban', 'se_adt_litr_zs': 'lit', 'se_adt_litr_fe_zs': 'litF', 'se_adt_litr_ma_zs': 'litM',
          'sm_pop_totl_zs': 'migstock', 'sm_pop_rhcr_eo': 'ref_origin', 'sm_pop_rhcr_ea': 'ref_asylum', 'sp_dyn_imrt_in': 'imr',
          'si_pov_gini': 'gini', 'sl_tlf_cact_fe_zs': 'flfp', 'sp_ado_tfrt': 'adofert', 'sh_sta_mmrt': 'mmr',
          'se_ter_enrr': 'tert', 'se_sec_enrr': 'sec', 'sp_dyn_conu_zs': 'contra', 'bx_trf_pwkr_dt_gd_zs': 'remit',
          'en_pop_dnst': 'density', 'sh_xpd_chex_pc_cd': 'healthexp', 'it_net_user_zs': 'internet', 'ag_lnd_totl_k2': 'land'}
for f, ind in WDIMAP.items():
    p = WDI + f'datapoints/ddf--datapoints--{f}--by--geo--time.csv'
    if not os.path.exists(p):
        print('missing', f); continue
    df = pd.read_csv(p)
    col = df.columns[2]
    for g, y, v in df[['geo', 'time', col]].itertuples(index=False):
        iso = wdiiso.get(g)
        if iso and iso in iso2m49:
            put(ind, iso, y, v)
# Density from WPP population & WDI land area (latest land area) so it extends to 2100
for iso, d in S['pop'].items():
    la = S.get('land', {}).get(iso)
    if not la:
        continue
    area = la[max(la)]
    if area and area > 0:
        for y, v in d.items():
            if y >= 1950:
                put('dens', iso, y, v / area)

# ---------------------------------------------------------------- OWID datasets (long run)
print('OWID...')
name2iso = {}
for c in countries:
    name2iso[c['name'].lower()] = c['iso']; name2iso[c['un_name'].lower()] = c['iso']
for _, r in gm_geo.iterrows():
    if isinstance(r.get('iso3166_1_alpha3'), str):
        name2iso.setdefault(str(r['name']).lower(), r['iso3166_1_alpha3'])
name2iso.update({'world': 'WLD', 'africa': 'AFR', 'asia': 'ASI', 'europe': 'EUR', 'oceania': 'OCE', 'czech republic': 'CZE',
                 'democratic republic of congo': 'COD', 'congo': 'COG', 'cote d\'ivoire': 'CIV', 'timor': 'TLS', 'eswatini': 'SWZ',
                 'swaziland': 'SWZ', 'macedonia': 'MKD', 'north macedonia': 'MKD', 'micronesia (country)': 'FSM', 'cape verde': 'CPV',
                 'united states': 'USA', 'united kingdom': 'GBR', 'russia': 'RUS', 'south korea': 'KOR', 'north korea': 'PRK',
                 'laos': 'LAO', 'vietnam': 'VNM', 'syria': 'SYR', 'iran': 'IRN', 'bolivia': 'BOL', 'venezuela': 'VEN', 'tanzania': 'TZA',
                 'moldova': 'MDA', 'palestine': 'PSE', 'brunei': 'BRN', 'kyrgyzstan': 'KGZ', 'slovakia': 'SVK', 'turkey': 'TUR',
                 'hong kong': 'HKG', 'macao': 'MAC', 'taiwan': 'TWN', 'gambia': 'GMB', 'bahamas': 'BHS', 'kosovo': 'XKX'})


def owid(folder, col_idx, ind, maxyear=None):
    p = OWID + folder + '/' + folder + '.csv'
    df = pd.read_csv(p)
    col = df.columns[col_idx]
    n = 0
    for e, y, v in df[['Entity', 'Year', col]].itertuples(index=False):
        iso = name2iso.get(str(e).lower())
        if not iso or pd.isna(v):
            continue
        if maxyear and y > maxyear:
            continue
        put(ind, iso, y, v); n += 1
    print(' ', ind, n)


owid('Years of Schooling - based on Lee-Lee (2016), Barro-Lee (2018) and UNDP (2018)', 2, 'school')
owid('Life expectancy - Riley (2005), Clio Infra (2015), and UN (2019)', 2, 'lex_long', maxyear=1949)
owid('Urbanization in the long run - OWID based on the UN World Urbanization Prospects 2018 and others', 2, 'urban_long', maxyear=1959)
owid('Cross-country literacy rates - World Bank, CIA World Factbook, and other sources', 2, 'lit_long', maxyear=1999)

# ---------------------------------------------------------------- HYDE deep history (via OWID)
hyde = {}
with open('raw/owid_hyde_sparse.txt') as fh:
    HY = None
    for line in fh:
        line = line.strip()
        if not line or line.startswith('#'):
            continue
        if line.startswith('Y:'):
            HY = [int(x) for x in line[2:].split(',')]; continue
        k, v = line.split('|')
        k = {'OWID_WRL': 'WLD', 'OWID_AFR': 'AFR', 'OWID_ASI': 'ASI', 'OWID_EUR': 'EUR', 'OWID_OCE': 'OCE',
             'OWID_NAM': 'NAM_OWID', 'OWID_SAM': 'SAM_OWID'}.get(k, k)
        hyde[k] = [None if x == '' else float(x) * 1000 for x in v.split(',')]

# ---------------------------------------------------------------- Factbook
print('Factbook...')
FIPS = {'cf': 'COG', 'cg': 'COD', 'ct': 'CAF', 'cv': 'CPV', 'ga': 'GMB', 'iv': 'CIV', 'sh': 'SHN', 'cw': 'COK', 'fm': 'FSM',
        'wf': 'WLF', 'bf': 'BHS', 'dr': 'DOM', 'nn': 'SXM', 'rn': 'MAF', 'sc': 'KNA', 'st': 'LCA', 'tb': 'BLM', 'uc': 'CUW',
        'vc': 'VCT', 'vq': 'VIR', 'kg': 'KGZ', 'bm': 'MMR', 'hk': 'HKG', 'la': 'LAO', 'mc': 'MAC', 'ez': 'CZE', 'fo': 'FRO',
        'kv': 'XKX', 'lo': 'SVK', 'uk': 'GBR', 'vt': 'VAT', 'ae': 'ARE', 'gz': 'PSE', 'we': 'PSE', 'sb': 'SPM', 'us': 'USA',
        'fk': 'FLK', 'tw': 'TWN'}


def clean(t):
    t = html.unescape(re.sub(r'<[^>]+>', '', t or ''))
    return re.sub(r'\s+', ' ', t).strip()


def parse_pct(text):
    """Pull 'name 12.3%' pairs out of a Factbook list. Returns [] when not cleanly parseable."""
    t = re.sub(r'\([^()]*\)', '', text)  # drop parentheticals (one level)
    t = re.sub(r'\([^()]*\)', '', t)
    items = []
    for part in re.split(r',(?![^()]*\))|;', t):
        m = re.match(r'\s*(.+?)\s+(<\s*)?([\d.]+)%\s*$', part.strip())
        if m:
            nm = m.group(1).strip(' :')
            val = float(m.group(3))
            if m.group(2):
                val = min(val, 0.1)
            if len(nm) < 60:
                items.append([nm, val])
    s = sum(v for _, v in items)
    if not items or s > 103 or s < 50:
        return []
    return items


FB = {}
fb_date = None
for f in sorted(glob.glob(f'{RAW}/factbook.json/*/*.json')):
    code = os.path.basename(f)[:-5]
    if any(x in f for x in ('/meta/', '/oceans/', '/world/')):
        continue
    d = json.load(open(f))
    n = d.get('Government', {}).get('Country name', {}).get('conventional short form', {}).get('text', '')
    iso = FIPS.get(code) or name2iso.get(clean(n).split(';')[0].lower())
    if not iso:
        n2 = d.get('Government', {}).get('Country name', {}).get('conventional long form', {}).get('text', '')
        iso = name2iso.get(clean(n2).lower())
    if not iso or iso not in iso2m49:
        continue
    p = d.get('People and Society', {})
    rec = FB.setdefault(iso, {})
    prefix = {'gz': 'Gaza Strip: ', 'we': 'West Bank: '}.get(code, '')
    for key, out in (('Ethnic groups', 'eth'), ('Religions', 'rel'), ('Languages', 'lang')):
        v = p.get(key)
        if not v:
            continue
        if key == 'Languages' and isinstance(v, dict) and 'Languages' in v:
            v = v['Languages']
        txt = clean(v.get('text', '')) if isinstance(v, dict) else ''
        note = clean(v.get('note', '')) if isinstance(v, dict) else ''
        if not txt:
            continue
        yr = re.findall(r'\((\d{4})(?:-\d{2,4})? est\.?\)', txt)
        if out in rec and prefix:
            rec[out]['text'] += ' | ' + prefix + txt
            rec[out]['items'] = []
            continue
        rec[out] = {'text': prefix + txt, 'note': note.replace('note:', '').strip()[:400], 'items': parse_pct(txt),
                    'year': yr[-1] if yr else None}
print('factbook countries', len(FB))

# ---------------------------------------------------------------- indicator metadata
SRC = {
    'wpp': {'name': 'UN World Population Prospects 2024', 'org': 'UN DESA Population Division', 'url': 'https://population.un.org/wpp/',
            'via': 'https://github.com/PPgp/wpp2024', 'license': 'CC BY 3.0 IGO'},
    'gm': {'name': 'Gapminder Fasttrack (population, fertility, life expectancy, child mortality, GDP, migration)', 'org': 'Gapminder Foundation',
           'url': 'https://www.gapminder.org/data/', 'via': 'https://github.com/open-numbers/ddf--gapminder--fasttrack', 'license': 'CC BY 4.0'},
    'wdi': {'name': 'World Development Indicators', 'org': 'World Bank', 'url': 'https://databank.worldbank.org/source/world-development-indicators',
            'via': 'https://github.com/open-numbers/ddf--open_numbers--world_development_indicators', 'license': 'CC BY 4.0'},
    'hyde': {'name': 'HYDE 3.3 long-run population (via Our World in Data)', 'org': 'Klein Goldewijk et al., PBL / Utrecht University; OWID',
             'url': 'https://ourworldindata.org/grapher/population', 'license': 'CC BY 4.0'},
    'owid_school': {'name': 'Average years of schooling (Lee-Lee 2016, Barro-Lee 2018, UNDP 2018)', 'org': 'Our World in Data',
                    'url': 'https://ourworldindata.org/global-education', 'via': 'https://github.com/owid/owid-datasets', 'license': 'CC BY 4.0'},
    'owid_lex': {'name': 'Life expectancy in the long run (Riley 2005, Clio Infra 2015, UN 2019)', 'org': 'Our World in Data',
                 'url': 'https://ourworldindata.org/life-expectancy', 'via': 'https://github.com/owid/owid-datasets', 'license': 'CC BY 4.0'},
    'owid_urban': {'name': 'Urbanization in the long run (UN WUP 2018 and historical sources)', 'org': 'Our World in Data',
                   'url': 'https://ourworldindata.org/urbanization', 'via': 'https://github.com/owid/owid-datasets', 'license': 'CC BY 4.0'},
    'owid_lit': {'name': 'Literacy rates in the long run (World Bank, CIA Factbook, historical sources)', 'org': 'Our World in Data',
                 'url': 'https://ourworldindata.org/literacy', 'via': 'https://github.com/owid/owid-datasets', 'license': 'CC BY 4.0'},
    'owid_hyde_reg': {'name': 'Population by world region, 10,000 BCE–2100 (HYDE 2016 & UN 2017)', 'org': 'Our World in Data',
                      'url': 'https://ourworldindata.org/world-population-growth', 'via': 'https://github.com/owid/owid-datasets', 'license': 'CC BY 4.0'},
    'factbook': {'name': 'The World Factbook (ethnic groups, religions, languages)', 'org': 'US Central Intelligence Agency (public domain)',
                 'url': 'https://www.cia.gov/the-world-factbook/', 'via': 'https://github.com/factbook/factbook.json', 'license': 'Public domain'},
    'ne': {'name': 'Natural Earth 1:50m country boundaries (world-atlas)', 'org': 'Natural Earth', 'url': 'https://www.naturalearthdata.com/',
           'via': 'https://github.com/topojson/world-atlas', 'license': 'Public domain'},
    'hb': {'name': 'Historical basemaps (approximate historical borders)', 'org': 'André Ourednik', 'url': 'https://github.com/aourednik/historical-basemaps',
           'license': 'GPL-3.0'},
}

# tiers: h = last year of "historical estimate", o = last year of "official data"; later = projection
IND = [
    # id, label, unit, fmt, group, source, tier, scale, hi_good
    ('pop', 'Population', 'people', 'big', 'Population', 'wpp+gm', {'h': 1949, 'o': 2023}, 'log'),
    ('dens', 'Population density', 'people per km²', 'n1', 'Population', 'wpp+wdi', {'h': 0, 'o': 2023}, 'log'),
    ('growth', 'Population growth rate', '% per year', 'pct2', 'Population', 'wpp', {'h': 0, 'o': 2023}, 'div0'),
    ('nat', 'Rate of natural increase', 'per 1,000 people', 'n1', 'Population', 'wpp', {'h': 0, 'o': 2023}, 'div0'),
    ('tfr', 'Fertility rate (births per woman)', 'births per woman', 'n2', 'Fertility & births', 'wpp+gm', {'h': 1949, 'o': 2023}, 'seq'),
    ('cbr', 'Crude birth rate', 'births per 1,000 people', 'n1', 'Fertility & births', 'wpp', {'h': 0, 'o': 2023}, 'seq'),
    ('adofert', 'Adolescent birth rate', 'births per 1,000 women aged 15–19', 'n1', 'Fertility & births', 'wdi', {'h': 0, 'o': 2100}, 'seq'),
    ('contra', 'Contraceptive prevalence', '% of married women 15–49', 'pct1', 'Fertility & births', 'wdi', {'h': 0, 'o': 2100}, 'seq'),
    ('srb', 'Sex ratio at birth', 'boys per 100 girls', 'n1', 'Fertility & births', 'wpp', {'h': 0, 'o': 2023}, 'seq'),
    ('lex', 'Life expectancy at birth', 'years', 'n1', 'Mortality & health', 'wpp+gm', {'h': 1949, 'o': 2023}, 'seq'),
    ('lexgap', 'Female–male life expectancy gap', 'years', 'n1', 'Mortality & health', 'wpp', {'h': 0, 'o': 2023}, 'seq'),
    ('u5mr', 'Child mortality (under 5)', 'deaths per 1,000 live births', 'n1', 'Mortality & health', 'gm', {'h': 1949, 'o': 2021}, 'log'),
    ('imr', 'Infant mortality', 'deaths per 1,000 live births', 'n1', 'Mortality & health', 'wdi', {'h': 0, 'o': 2100}, 'log'),
    ('cdr', 'Crude death rate', 'deaths per 1,000 people', 'n1', 'Mortality & health', 'wpp', {'h': 0, 'o': 2023}, 'seq'),
    ('mmr', 'Maternal mortality ratio', 'per 100,000 live births', 'n0', 'Mortality & health', 'wdi', {'h': 0, 'o': 2100}, 'log'),
    ('median_age', 'Median age', 'years', 'n1', 'Age structure', 'wpp', {'h': 0, 'o': 2023}, 'seq'),
    ('pct_u15', 'Children under 15', '% of population', 'pct1', 'Age structure', 'wpp', {'h': 0, 'o': 2023}, 'seq'),
    ('pct65', 'People aged 65+', '% of population', 'pct1', 'Age structure', 'wpp', {'h': 0, 'o': 2023}, 'seq'),
    ('pct80', 'People aged 80+', '% of population', 'pct1', 'Age structure', 'wpp', {'h': 0, 'o': 2023}, 'seq'),
    ('oadr', 'Old-age dependency ratio', '65+ per 100 aged 15–64', 'n1', 'Age structure', 'wpp', {'h': 0, 'o': 2023}, 'seq'),
    ('sexratio', 'Sex ratio, whole population', 'men per 100 women', 'n1', 'Age structure', 'wpp', {'h': 0, 'o': 2023}, 'div100'),
    ('nmr', 'Net migration rate', 'per 1,000 people', 'n1', 'Migration', 'wpp', {'h': 0, 'o': 2023}, 'div0'),
    ('immig_pc', 'Immigrants (foreign-born) share', '% of population', 'pct1', 'Migration', 'gm', {'h': 0, 'o': 2100}, 'log'),
    ('emig_pc', 'Emigrants living abroad', '% of home population', 'pct1', 'Migration', 'gm', {'h': 0, 'o': 2100}, 'log'),
    ('ref_origin', 'Refugees by country of origin', 'people', 'big', 'Migration', 'wdi', {'h': 0, 'o': 2100}, 'log'),
    ('ref_asylum', 'Refugees hosted', 'people', 'big', 'Migration', 'wdi', {'h': 0, 'o': 2100}, 'log'),
    ('remit', 'Personal remittances received', '% of GDP', 'pct1', 'Migration', 'wdi', {'h': 0, 'o': 2100}, 'log'),
    ('urban', 'Urban population', '% of population', 'pct1', 'Urbanization & education', 'wdi', {'h': 0, 'o': 2100}, 'seq'),
    ('lit', 'Adult literacy rate', '% of people 15+', 'pct1', 'Urbanization & education', 'wdi', {'h': 0, 'o': 2100}, 'seq'),
    ('school', 'Average years of schooling (adults)', 'years', 'n1', 'Urbanization & education', 'owid_school', {'h': 1949, 'o': 2100}, 'seq'),
    ('sec', 'Secondary school enrolment', '% gross', 'pct1', 'Urbanization & education', 'wdi', {'h': 0, 'o': 2100}, 'seq'),
    ('tert', 'Tertiary enrolment', '% gross', 'pct1', 'Urbanization & education', 'wdi', {'h': 0, 'o': 2100}, 'seq'),
    ('gdp', 'GDP per person (PPP, 2021 $)', 'international $', 'money', 'Economy & society', 'gm', {'h': 1989, 'o': 2024}, 'log'),
    ('epov', 'Extreme poverty', '% below $2.15/day', 'pct1', 'Economy & society', 'gm', {'h': 1989, 'o': 2024}, 'seq'),
    ('gini', 'Income inequality (Gini)', 'Gini index', 'n1', 'Economy & society', 'wdi', {'h': 0, 'o': 2100}, 'seq'),
    ('flfp', 'Women in the labour force', '% of women 15+', 'pct1', 'Economy & society', 'wdi', {'h': 0, 'o': 2100}, 'seq'),
    ('healthexp', 'Health spending per person', 'current US$', 'money', 'Economy & society', 'wdi', {'h': 0, 'o': 2100}, 'log'),
]
IND_SRC = {i[0]: i[5] for i in IND}

# year ranges and rounding
DIG = {'pop': 's4', 'dens': 1, 'growth': 2, 'nat': 1, 'tfr': 2, 'cbr': 1, 'adofert': 1, 'contra': 1, 'srb': 1, 'lex': 1, 'lexgap': 1,
       'u5mr': 1, 'imr': 1, 'cdr': 1, 'mmr': 0, 'median_age': 1, 'pct_u15': 1, 'pct65': 1, 'pct80': 2, 'oadr': 1, 'sexratio': 1,
       'nmr': 1, 'immig_pc': 2, 'emig_pc': 2, 'ref_origin': 's3', 'ref_asylum': 's3', 'remit': 2, 'urban': 1, 'lit': 1,
       'school': 1, 'sec': 1, 'tert': 1, 'gdp': 's3', 'epov': 1, 'gini': 1, 'flfp': 1, 'healthexp': 's3'}


def fmtv(ind, v):
    d = DIG.get(ind, 2)
    if isinstance(d, str):
        return sig(v, int(d[1:]))
    return rnd(v, d)


meta_ind = []
for (iid, label, unit, fmt, group, src, tier, scale) in IND:
    data = S.get(iid, {})
    ys = [y for d in data.values() for y in d]
    if not ys:
        print('NO DATA', iid); continue
    y0, y1 = min(ys), max(ys)
    if iid in ('pop', 'tfr', 'lex', 'u5mr', 'gdp', 'epov'):
        y0 = max(y0, 1800)
    y1 = min(y1, 2100)
    if iid in ('gdp', 'epov'):
        y1 = min(y1, 2030)
    vals = {}
    for iso in ENT:
        d = data.get(iso)
        if not d:
            continue
        arr = [fmtv(iid, d[y]) if y in d else None for y in range(y0, y1 + 1)]
        # trim
        if all(a is None for a in arr):
            continue
        vals[iso] = arr
    # sparse indicators: record last available year per country for "latest" view
    json.dump({'id': iid, 'y0': y0, 'y1': y1, 'v': vals}, open(f'{OUT}/map/{iid}.json', 'w'), separators=(',', ':'))
    # coverage count per year (countries only)
    cnt = [sum(1 for c in countries if c['iso'] in vals and vals[c['iso']][y - y0] is not None) for y in range(y0, y1 + 1)]
    dense = [y for y, n in zip(range(y0, y1 + 1), cnt) if n >= 60]
    meta_ind.append(dict(id=iid, label=label, unit=unit, fmt=fmt, group=group, src=src.split('+'), tier=tier, scale=scale,
                         y0=y0, y1=y1, dy0=min(dense) if dense else y0, dy1=max(dense) if dense else y1))
    print(f'  map {iid}: {y0}-{y1} entities={len(vals)} dense={meta_ind[-1]["dy0"]}-{meta_ind[-1]["dy1"]}')

# ---------------------------------------------------------------- per-entity files
PER_SERIES = ['pop', 'popM', 'popF', 'pop_80l', 'pop_80u', 'pop_95l', 'pop_95u', 'pop_low', 'pop_high',
              'tfr', 'tfr_80l', 'tfr_80u', 'tfr_95l', 'tfr_95u', 'tfr_low', 'tfr_high',
              'lex', 'lexM', 'lexF', 'lex_80l', 'lex_80u', 'lex_95l', 'lex_95u',
              'births', 'deaths', 'cbr', 'cdr', 'growth', 'nmr', 'nat', 'netmig', 'netmig_80l', 'netmig_80u', 'srb',
              'median_age', 'pct_u15', 'pct65', 'pct80', 'oadr', 'dep', 'sexratio', 'u5', 'o65n', 'wa',
              'u5mr', 'imr', 'mmr', 'gdp', 'epov', 'immig_pc', 'emig_pc', 'ref_origin', 'ref_asylum', 'remit',
              'urban', 'urban_long', 'lit', 'litF', 'litM', 'lit_long', 'school', 'sec', 'tert', 'adofert', 'contra', 'gini',
              'flfp', 'healthexp', 'dens', 'lex_long', 'lexgap']
SDIG = dict(DIG)
SDIG.update({'pop': 's6', 'popM': 's5', 'popF': 's5', 'pop_80l': 's5', 'pop_80u': 's5', 'pop_95l': 's5', 'pop_95u': 's5', 'pop_low': 's5', 'pop_high': 's5',
             'tfr_80l': 2, 'tfr_80u': 2, 'tfr_95l': 2, 'tfr_95u': 2, 'tfr_low': 2, 'tfr_high': 2, 'lexM': 1, 'lexF': 1,
             'lex_80l': 1, 'lex_80u': 1, 'lex_95l': 1, 'lex_95u': 1, 'births': 's5', 'deaths': 's5', 'netmig': 's3', 'netmig_80l': 's3',
             'netmig_80u': 's3', 'dep': 1, 'u5': 's4', 'o65n': 's4', 'wa': 's4', 'urban_long': 1, 'litF': 1, 'litM': 1, 'lit_long': 1, 'lex_long': 1})


def series_obj(ind, iso):
    d = S.get(ind, {}).get(iso)
    if not d:
        return None
    ys = sorted(y for y in d if y <= 2100)
    if not ys:
        return None
    d_ = SDIG.get(ind, 2)
    f = (lambda v: sig(v, int(d_[1:]))) if isinstance(d_, str) else (lambda v: rnd(v, d_))
    y0, y1 = ys[0], ys[-1]
    if len(ys) >= (y1 - y0 + 1) * 0.6:
        return {'y0': y0, 'v': [f(d[y]) if y in d else None for y in range(y0, y1 + 1)]}
    return {'y': ys, 'v': [f(d[y]) for y in ys]}


ent_info = {c['iso']: c for c in countries}
for code, (iso, nm) in AGG.items():
    ent_info[iso] = dict(iso=iso, m49=code, name=nm, agg=True)

for iso, info in ent_info.items():
    out = {k: info[k] for k in info if k in ('iso', 'name', 'reg', 'sub', 'inc', 'agg')}
    out['s'] = {}
    for ind in PER_SERIES:
        so = series_obj(ind, iso)
        if so:
            out['s'][ind] = so
    if iso in PYR:
        out['pyr'] = PYR[iso]
    if iso in hyde:
        out['hyde'] = {'y': HY, 'v': [sig(v, 3) if v is not None else None for v in hyde[iso]]}
    if iso in FB:
        out['fb'] = FB[iso]
    json.dump(out, open(f'{OUT}/c/{iso}.json', 'w'), separators=(',', ':'), ensure_ascii=False, allow_nan=False)

# ---------------------------------------------------------------- long-run world/regional population
hr = pd.read_csv(OWID + 'Global Population by Region with projections - HYDE (2016) & UN (2017)/Global Population by Region with projections - HYDE (2016) & UN (2017).csv')
regions_long = {}
for e, g in hr.groupby('Entity'):
    g = g[g.Year <= 1950]
    regions_long[e] = {'y': g.Year.astype(int).tolist(), 'v': [sig(float(x), 3) for x in g.iloc[:, 2]]}
world_long = {'hyde_y': HY, 'hyde_v': [sig(v, 3) for v in hyde['WLD']], 'regions': regions_long}

meta = {
    'built': '2026-12-14', 'last_obs': LAST_OBS,
    'countries': [{k: c[k] for k in ('iso', 'm49', 'name', 'reg', 'sub', 'inc') if k in c} for c in countries],
    'aggs': [{'iso': v[0], 'm49': k, 'name': v[1]} for k, v in AGG.items()],
    'ind': meta_ind, 'src': SRC, 'world_long': world_long,
    'pyr_groups': [f'{i*5}–{i*5+4}' for i in range(20)] + ['100+'],
}
json.dump(meta, open(f'{OUT}/meta.json', 'w'), separators=(',', ':'), ensure_ascii=False, allow_nan=False)

# keep S for insights
import pickle
pickle.dump({'S': S, 'countries': countries, 'hyde': hyde, 'HY': HY}, open('build/S.pkl', 'wb'))
print('done')
