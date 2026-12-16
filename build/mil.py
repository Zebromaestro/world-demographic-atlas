"""Data for the Military & Security explorer (docs/data/mil/).

Run from the repository root after build_data.py (it reads docs/data/meta.json for country names and regions, and
docs/data/c/*.json for population):
    python3 -I build/mil.py docs/data

Inputs
  downloads/ (build/build.sh, or $WDA_DOWNLOADS)
    ddf--open_numbers--world_development_indicators/datapoints/   World Bank WDI (CC BY 4.0). The military series in
        WDI come from SIPRI: military expenditure (% of GDP, current US$, % of government spending), arms imports and
        exports (SIPRI trend-indicator values) and armed forces personnel; plus container port traffic.
    factbook.json/                 CIA World Factbook, final edition (public domain): branches, personnel, equipment,
                                   service age, deployments, space programmes, merchant fleets, disputes
  raw/mil/ (compact extracts kept in the repository, each checked against a SHA-256 below; how each was made is in
            raw/mil/README.md)
    ucdp_orgviol_cy261.txt   UCDP Organized Violence country-year v26.1: deaths by country and year, 1989-2025
    ucdp_acd261.txt          UCDP/PRIO Armed Conflict Dataset v26.1 + UCDP battle-related deaths: every conflict 1946-2025
    waf2027.txt              FlightGlobal World Air Forces 2027 (Cirium data): aircraft in service and on order
    wiki_equipment.txt       Wikipedia tables: equipment by country (mostly IISS Military Balance), submarines, carriers
    wiki_personnel.txt       Wikipedia: active, reserve and paramilitary personnel (IISS Military Balance 2025)
    fas_nuclear_2026.txt     Federation of American Scientists, Status of World Nuclear Forces 2026
    nato_defexp_2026.txt     NATO, Defence Expenditure of NATO Countries (2014-2026)
    sipri_top100_2025.txt    SIPRI Top 100 arms companies 2025 (excerpt: top 25 and country totals)
    unctad_shipbuilding.txt  UNCTADstat ships built by country of building, gross tonnage, 2014-2025
    usgs_mcs2026_minerals.txt USGS Mineral Commodity Summaries 2026: production and reserves of critical minerals
  build/mil_curated.py       intelligence agencies, published intelligence budgets, alliances, first-capability years,
                             aircraft design origin

Outputs (docs/data/mil/)
  meta.json        countries, indicators, sources
  map/<id>.json    one indicator for every country (and year, for time series)
  c/<ISO>.json     dossier for one country
  inv.json         inventory table (people, aircraft, ships, tanks, warheads) and the power-score components
  tech.json        strategic capabilities: who has them and since when
  industry.json    shipbuilding, arms companies, arms trade leaders, critical minerals
  intel.json       intelligence agencies, budgets, alliances
  conflict.json    deaths in organised violence by year and type, every armed conflict since 1946
  budget.json      world spending, NATO estimates for 2026
  home.json        small series for the home page tile

The power score is this site's own calculation (labelled "Model result"). Each of eight parts is scaled 0-100 on a
logarithmic scale relative to the largest value in the world, then averaged with weights the reader can change.
"""
import csv, glob, hashlib, html, json, math, os, re, sys
from collections import defaultdict, Counter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mil_curated as CUR  # noqa: E402

DATA = sys.argv[1] if len(sys.argv) > 1 else 'docs/data'
OUT = os.path.join(DATA, 'mil')
DL = os.environ.get('WDA_DOWNLOADS', 'downloads')
RAW = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'raw', 'mil')
for d in ('map', 'c'):
    os.makedirs(os.path.join(OUT, d), exist_ok=True)

SHA = {
    'ucdp_orgviol_cy261.txt': '493b8829dfe2a7e528dcf446818a9f9437a667766dc9b985bf97d4f7a9e29c6e',
    'ucdp_acd261.txt': '056ea57d2b54a9bea1353a49f7f8d8fb061c94a54cce4c24c92c33768d5dc3b2',
    'waf2027.txt': 'd40e16e49b1a65d9d1df0987608e75e83bf2cfd7e97b40f24306b960468f3276',
    'wiki_equipment.txt': '70d6ef4fe9227e95e4330c43eb713ac54df727938a0148088f3fa36e4160c2b8',
    'wiki_personnel.txt': '1a6fccaef3ed2fb195bfdba39d9aa1ececcb5d6f8b02caa1af2ac17bde965a74',
    'ucdp_acd261_parties.txt': 'e69dcdca7ca0f732e355e6caa2fddb789a2e0c6c5f82d7974cce04a96471f9da',
}


def raw(name):
    p = os.path.join(RAW, name)
    if name in SHA:
        h = hashlib.sha256(open(p, 'rb').read()).hexdigest()
        if h != SHA[name]:
            sys.exit(f'{p}: SHA-256 {h} does not match the extract ({SHA[name]})')
    return [l.rstrip('\n') for l in open(p, encoding='utf-8')]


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


def num(t):
    """Leading number in a table cell: '7?' -> (7, True), 'c. 19' -> (19, True), '' -> (None, False)."""
    t = (t or '').strip()
    m = re.search(r'(\d[\d,]*)', t)
    if not m:
        return None, False
    return int(m.group(1).replace(',', '')), bool(re.search(r'\?|c\.|~|>|approx', t))


# ---------------------------------------------------------------- countries
DM = json.load(open(os.path.join(DATA, 'meta.json')))
COUNTRIES = {c['iso']: c for c in DM['countries']}
N2I = {}
for c in DM['countries']:
    N2I[c['name'].lower()] = c['iso']
    if c.get('un_name'):
        N2I[c['un_name'].lower()] = c['iso']
N2I.update(CUR.ALIAS)
UNRESOLVED = Counter()


def iso_of(name, src=''):
    n = re.sub(r'\s+', ' ', (name or '').strip()).lower().replace('’', "'")
    if n in N2I:
        return N2I[n]
    n2 = re.sub(r'^the ', '', n)
    if n2 in N2I:
        return N2I[n2]
    UNRESOLVED[(src, name)] += 1
    return None


POP = {}
for iso in COUNTRIES:
    fn = os.path.join(DATA, 'c', iso + '.json')
    if os.path.exists(fn):
        p = json.load(open(fn))['s'].get('pop')
        if p:
            POP[iso] = {p['y0'] + k: x for k, x in enumerate(p['v']) if x is not None}

S = defaultdict(lambda: defaultdict(dict))  # time series S[ind][iso][year]
SNAP = defaultdict(dict)                    # snapshot SNAP[ind][iso] = value


def put(ind, iso, y, v):
    if iso in COUNTRIES and v is not None and not (isinstance(v, float) and math.isnan(v)):
        S[ind][iso][int(y)] = float(v)


# ---------------------------------------------------------------- World Bank WDI (SIPRI series)
WDI = {'milex_gdp': 'ms_mil_xpnd_gd_zs', 'milex_usd': 'ms_mil_xpnd_cd', 'milex_gov': 'ms_mil_xpnd_zs',
       'forces': 'ms_mil_totl_p1', 'forces_lf': 'ms_mil_totl_tf_zs', 'arms_imp': 'ms_mil_mprt_kd', 'arms_exp': 'ms_mil_xprt_kd',
       'port_teu': 'is_shp_good_tu'}
WD = f'{DL}/ddf--open_numbers--world_development_indicators/datapoints'
for ind, code in WDI.items():
    with open(f'{WD}/ddf--datapoints--{code}--by--geo--time.csv') as f:
        for r in csv.DictReader(f):
            if r[code] == '':
                continue
            iso = {'kos': 'XKX'}.get(r['geo'], r['geo'].upper())
            v = float(r[code])
            if ind in ('arms_imp', 'arms_exp'):
                v /= 1e6  # SIPRI trend-indicator values are published in millions
            put(ind, iso, r['time'], v)
for iso, ser in S['milex_usd'].items():
    for y, v in ser.items():
        p = POP.get(iso, {}).get(y)
        if p:
            put('milex_pc', iso, y, v / p)
print('WDI', {k: len(v) for k, v in S.items()})

# ---------------------------------------------------------------- UCDP: deaths in organised violence, 1989-2025
GW = {}  # Gleditsch-Ward code -> ISO3 (from UCDP's own country names)
UCDP = {}
for line in raw('ucdp_orgviol_cy261.txt'):
    gw, name, rest = line.split('|', 2)
    iso = iso_of(name, 'ucdp') if rest.strip() else None  # rows with no deaths at all (e.g. Czechoslovakia) are skipped
    if not iso:
        continue
    GW[gw] = iso
    yrs = {}
    for tok in rest.split():
        yy, vals = tok.split(':')
        f = (vals.split('.') + ['', '', '', ''])[:4]
        sb, ns, os_, si = (int(x) if x else 0 for x in f)
        y = 1900 + int(yy)
        yrs[y] = (sb, ns, os_, si)
    UCDP[iso] = yrs
    for y in range(1989, 2026):
        sb, ns, os_, si = yrs.get(y, (0, 0, 0, 0))
        put('deaths', iso, y, sb + ns + os_)
        pop = POP.get(iso, {}).get(y)
        if iso == 'ISR' and pop and POP.get('PSE', {}).get(y):
            pop += POP['PSE'][y]  # UCDP counts Gaza and the West Bank under Israel, so the rate uses both populations
        put('deaths_pc', iso, y, (sb + ns + os_) / pop * 1e5 if pop else None)
WORLD_DEATHS = {y: [sum(UCDP[i].get(y, (0, 0, 0, 0))[k] for i in UCDP) for k in range(4)] for y in range(1989, 2026)}

# ---------------------------------------------------------------- UCDP/PRIO Armed Conflict Dataset, 1946-2025
lines = raw('ucdp_acd261.txt')
rows, buf = [], ''
for l in lines:
    buf = buf + ' ' + l if buf else l
    if buf.count('|') >= 11:
        rows.append(buf)
        buf = ''
TYPE = {'1': 'Extrasystemic (colonial)', '2': 'Between states', '3': 'Within a state', '4': 'Within a state, with foreign troops'}
INCOMP = {'1': 'territory', '2': 'government', '3': 'territory and government'}


def yy(t):
    n = int(t)
    return 1900 + n if n >= 46 else 2000 + n


CONFLICTS = []
ACTIVE = defaultdict(lambda: Counter())  # year -> Counter(type) ; wars separately
WARS = defaultdict(Counter)
for r in rows:
    f = [x.strip() for x in r.split('|')]
    cid, loc, gws, sa, sb_, ti, terr, start, years, sup, tot, d25 = f[:12]
    span = []
    for tok in years.split():
        war = tok.endswith('w')
        tok = tok.rstrip('w')
        a, _, b = tok.partition('-')
        a = yy(a)
        b = yy(b) if b else a
        if b < a:  # e.g. "96-3" is 1996-2003
            b += 100
        span.append([a, b, 1 if war else 0])
        for y in range(a, b + 1):
            ACTIVE[y][ti[0]] += 1
            if war:
                WARS[y][ti[0]] += 1
    isos = sorted({GW.get(g.strip()) for g in gws.split(',') if GW.get(g.strip())})
    CONFLICTS.append(dict(id=int(cid), loc=loc, isos=isos, a=sa, b=sb_, t=int(ti[0]), inc=int(ti[1]) if len(ti) > 1 else None,
                          terr=terr, y0=int(start), span=span, sup=sup, d=int(tot) if tot else None, d25=int(d25) if d25 else None,
                          last=max(s[1] for s in span) if span else int(start)))
# UCDP writes states that changed name as "Current (Former)". For a conflict that began after the change, the current
# name alone is right; older conflicts keep UCDP's form, since they may involve the earlier state.
RENAMED = {'Russia (Soviet Union)': ('Russia', 1992), 'Myanmar (Burma)': ('Myanmar', 1989), 'DR Congo (Zaire)': ('DR Congo', 1997),
           'Vietnam (North Vietnam)': ('Vietnam', 1976), 'Yemen (North Yemen)': ('Yemen', 1990), 'Cambodia (Kampuchea)': ('Cambodia', 1993),
           'Serbia (Yugoslavia)': ('Serbia', 2006), 'Madagascar (Malagasy)': ('Madagascar', 1975), 'Zimbabwe (Rhodesia)': ('Zimbabwe', 1980)}
for c in CONFLICTS:
    for k in ('loc', 'a', 'b', 'sup'):
        for old_name, (new_name, since) in RENAMED.items():
            if c['y0'] >= since and c[k]:
                c[k] = c[k].replace(old_name, new_name)
# governments on each side, all years together (Gleditsch-Ward codes from UCDP's gwno_a, gwno_a_2nd, gwno_b, gwno_b_2nd):
# primary parties and secondary supporters, so a state's wars abroad and its troop contributions can be listed
GW_OLD = {'260': ['DEU'], '265': ['DEU'], '315': ['CZE', 'SVK'], '345': ['SRB'], '680': ['YEM'], '817': ['VNM']}  # states that no longer exist
gw_iso = lambda g: [GW[g]] if g in GW else GW_OLD.get(g, [])
PARTIES = {}
for l in raw('ucdp_acd261_parties.txt'):
    cid, A_, a_, B_, b_ = l.split('|')
    isos_of = lambda t: {i for g in t.split(',') if g for i in gw_iso(g)}
    PARTIES[int(cid)] = (isos_of(A_) | isos_of(B_), isos_of(a_) | isos_of(b_))
for c in CONFLICTS:
    pri, sec = PARTIES.get(c['id'], (set(), set()))
    c['pa'] = sorted(pri - set(c['isos']))
    c['su'] = sorted(sec - pri - set(c['isos']))
    c['sides'] = sorted((pri | sec) - set(c['isos']))
print('conflicts', len(CONFLICTS))

# ---------------------------------------------------------------- FlightGlobal World Air Forces 2027
CATS = ['combat', 'special', 'tanker', 'transport', 'heli', 'trainer']
AIR = {}
for line in raw('waf2027.txt'):
    f = line.split('|')
    name = f[0]
    if name == 'NATO':
        continue
    iso = iso_of(name.title().replace(' And ', ' and ').replace(' Of ', ' of ').replace(' The ', ' the '), 'waf') or iso_of(name, 'waf')
    if not iso:
        continue
    act, ordr, plan = ([int(x) for x in f[k].split(',')] for k in (1, 2, 3))
    svc = []
    for it in f[4].split(';'):
        if it:
            n, _, v = it.rpartition(':')
            if n.replace(' ', '') == 'Tanker' and svc:  # a letter-spaced page heading read as a service: belongs to the air force above
                svc[-1][1] += int(v)
            else:
                svc.append([n, int(v)])

    def types(s):
        out = []
        for it in s.split(';'):
            if not it:
                continue
            p = it.split(':')
            q = [int(x) if x else 0 for x in p[1:]] + [0, 0, 0]
            out.append([p[0], q[0], q[1], q[2]])
        return out
    combat, special, tanker, helis = types(f[5]), types(f[6]), types(f[7]), types(f[8]) if len(f) > 8 else []
    # tankers the page layout placed in other tables
    for lst, cat in ((combat, 0), (special, 1)):
        for t in [t for t in lst if re.match(r'(767 \(KC-46A\)|A330 MRTT|KC-130B/H)', t[0])]:
            lst.remove(t)
            tanker.append(t)
            for k, arr in ((1, act), (2, ordr), (3, plan)):
                arr[cat] -= t[k]
                arr[2] += t[k]
    AIR[iso] = dict(act=act, ord=ordr, plan=plan, svc=svc, combat=combat, special=special, tanker=tanker, heli=helis)


def origin(t):
    for p, o in CUR.AIRCRAFT_PREFIX:
        if t.startswith(p):
            return o
    return 'other'


ROLE_RE = {'aew': r'\(AEW\)', 'mpa': r'\((MPA|MPA/MSA|MSA)\)', 'ew': r'\((EW|ELINT|SIGINT)\)', 'recce': r'\(Recce\)'}
for iso, a in AIR.items():
    for k, ix in zip(CATS, range(6)):
        SNAP['air_' + k][iso] = a['act'][ix]
    SNAP['air_total'][iso] = sum(a['act'])
    SNAP['air_ordered'][iso] = sum(a['ord'])
    SNAP['air_combat_ord'][iso] = a['ord'][0] + a['plan'][0]
    SNAP['stealth'][iso] = sum(t[1] for t in a['combat'] if t[0].startswith(CUR.STEALTH))
    SNAP['stealth_ord'][iso] = sum(t[2] + t[3] for t in a['combat'] if t[0].startswith(CUR.STEALTH))
    SNAP['bombers'][iso] = sum(t[1] for t in a['combat'] if t[0].startswith(CUR.BOMBERS))
    for r, rx in ROLE_RE.items():
        SNAP['air_' + r][iso] = sum(t[1] for t in a['special'] if re.search(rx, t[0]))
    mix = Counter()
    for t in a['combat']:
        mix[origin(t[0])] += t[1]
    a['mix'] = dict(mix)
print('air forces', len(AIR))

# ---------------------------------------------------------------- Wikipedia equipment, submarines, carriers, personnel
EQ_COLS = ['tanks', 'carriers_eq', 'amphib', 'cruisers', 'destroyers', 'frigates', 'corvettes', 'subs_nuc_eq', 'subs_conv_eq',
           'combat_ac_eq', 'attack_heli_eq', 'nukes_eq', 'milsat']
sec = None
EQ, SUBS, CARR, CV = {}, {}, {}, []
cv_cur = {}
for line in raw('wiki_equipment.txt'):
    if line.startswith('#'):
        sec = line.split()[0][1:]
        continue
    f = line.split('|')
    if sec == 'EQUIP':
        iso = iso_of(f[0], 'wiki-eq') if f[0] != 'Total' else None
        if iso:
            EQ[iso] = {k: num(v) for k, v in zip(EQ_COLS, f[1:])}
    elif sec == 'SUBS' and f[0] != 'Navy':
        iso = CUR.NAVY.get(f[0])
        if not iso:
            UNRESOLVED[('navy', f[0])] += 1
            continue
        SUBS[iso] = dict(ssbn=num(f[1]), ssgn=num(f[2]), ssn=num(f[3]), ssk=num(f[4]), midget=num(f[5]) if len(f) > 5 else (None, False),
                         note=' · '.join(x for x in f[1:] if re.search(r'[a-zA-Z]', x)),
                         doubt={k for k, x in zip(('ssbn', 'ssgn', 'ssn', 'ssk'), f[1:5]) if '?' in x})  # '?' = Wikipedia doubts the boat exists or is in service
    elif sec == 'CARRIERS' and f[0] != 'Country':
        iso = iso_of(f[0], 'wiki-cv')
        if iso:
            CARR[iso] = dict(zip(['service', 'reserve', 'trials', 'fitting', 'building', 'ordered', 'planned'], [int(x) for x in f[2:9]]))
    elif sec == 'CVLIST' and f[0] != 'Country':
        # first row of a country: 9 cells; first row of another class: 8; later ships of a class: 4 or 5
        if len(f) == 9:
            cv_cur = dict(iso=iso_of(f[0], 'wiki-cv'), cls=f[1], prop=f[5], type=f[6], kind=f[7])
            name, length, ton, kind, date = f[2], f[3], f[4], f[7], f[8]
        elif len(f) == 8:
            cv_cur = dict(cv_cur, cls=f[0], prop=f[4], type=f[5], kind=f[6])
            name, length, ton, kind, date = f[1], f[2], f[3], f[6], f[7]
        elif len(f) == 5:
            name, length, ton, kind, date = f[0], f[1], f[2], f[3], f[4]
        else:
            name, length, ton, date = f[0], f[1], f[2], f[3]
            kind = cv_cur['kind']
        t = cv_cur['type']
        fixed = t in ('CATOBAR', 'STOBAR')
        stovl = (not fixed) and re.search(r'aircraft carrier', kind, re.I) and not re.search(r'helicopter carrier', kind, re.I)
        tons = num(ton)[0]
        CV.append(dict(iso=cv_cur['iso'], cls=cv_cur['cls'].split('(')[0].strip(), name=name, tons=tons, prop=cv_cur['prop'],
                       launch=t, kind=kind, since=re.sub(r'.*?(\d{4})$', r'\1', date),
                       cat='large' if fixed else ('light' if stovl else 'amphib')))
for c in CV:
    SNAP['cv_large'][c['iso']] = SNAP['cv_large'].get(c['iso'], 0) + (c['cat'] == 'large')
    SNAP['cv_light'][c['iso']] = SNAP['cv_light'].get(c['iso'], 0) + (c['cat'] == 'light')
    SNAP['cv_amphib'][c['iso']] = SNAP['cv_amphib'].get(c['iso'], 0) + (c['cat'] == 'amphib')
for iso, e in EQ.items():
    for k in ('tanks', 'cruisers', 'destroyers', 'frigates', 'corvettes', 'amphib', 'milsat'):
        if e[k][0] is not None:
            SNAP[k][iso] = e[k][0]
    SNAP['surface'][iso] = sum((e[k][0] or 0) for k in ('cruisers', 'destroyers', 'frigates', 'corvettes'))
for iso, s in SUBS.items():
    for k in ('ssbn', 'ssgn', 'ssn', 'ssk'):
        SNAP[k][iso] = s[k][0] or 0
    SNAP['subs'][iso] = sum((s[k][0] or 0) for k in ('ssbn', 'ssgn', 'ssn', 'ssk'))
# countries the submarine table leaves out: fall back to the equipment table's totals
for iso, e in EQ.items():
    if iso not in SNAP['subs'] and (e['subs_nuc_eq'][0] or e['subs_conv_eq'][0]):
        SNAP['subs'][iso] = (e['subs_nuc_eq'][0] or 0) + (e['subs_conv_eq'][0] or 0)
PERS = {}
for line in raw('wiki_personnel.txt'):
    if line.startswith('#'):
        continue
    f = line.split('|')
    iso = iso_of(f[0], 'wiki-pers')
    if iso:
        PERS[iso] = [int(x) for x in f[1:4]]
        SNAP['active'][iso], SNAP['reserve'][iso], SNAP['para'][iso] = PERS[iso]
        if POP.get(iso, {}).get(2025):
            SNAP['active_pk'][iso] = PERS[iso][0] / POP[iso][2025] * 1000

# ---------------------------------------------------------------- FAS nuclear forces 2026
NUKE = {}
for line in raw('fas_nuclear_2026.txt'):
    if line.startswith('#'):
        continue
    iso, *v = line.split('|')
    v = [None if x == 'n.a.' else int(x) for x in v]
    NUKE[iso] = dict(strat=v[0], nonstrat=v[1], reserve=v[2], stockpile=v[3], total=v[4])
    SNAP['warheads'][iso] = v[4]

# ---------------------------------------------------------------- NATO 2026
NATO = []
for line in raw('nato_defexp_2026.txt'):
    if line.startswith('#'):
        continue
    f = line.split('|')
    iso = iso_of(f[0], 'nato') if not f[0].startswith('NATO') else None
    vals = [float(x) if x else None for x in f[1:]]
    NATO.append(dict(iso=iso, name=f[0], gdp=dict(zip(['2014', '2023', '2024', '2025', '2026'], vals[:5])),
                     eq=dict(zip(['2014', '2024', '2025', '2026'], vals[5:9]))))
for r in NATO:
    if r['iso']:
        SNAP['nato26'][r['iso']] = r['gdp']['2026']

# ---------------------------------------------------------------- SIPRI Top 100, UNCTAD shipbuilding, USGS minerals
TOP, TOPAGG = [], []
mode = None
for line in raw('sipri_top100_2025.txt'):
    if line.startswith('#AGG'):
        mode = 'agg'
        continue
    if line.startswith('#TOP'):
        mode = 'top'
        continue
    if line.startswith('#'):
        continue
    f = line.split('|')
    if mode == 'agg':
        TOPAGG.append(dict(name=f[0], iso=iso_of(f[0], 'sipri') if f[0] != 'Trans-European' else None, n=int(f[1]), rev=int(f[2])))
    else:
        TOP.append(dict(rank=int(f[0]), co=f[1], name=f[2], iso=iso_of(f[2], 'sipri') if f[2] != 'Trans-European' else None,
                        rev=int(f[3]), rev24=int(f[4]), chg=float(f[5]), tot=int(f[6]), share=int(f[7])))
for a in TOPAGG:
    if a['iso']:
        SNAP['arms_rev'][a['iso']] = a['rev'] * 1e6
SHIP_WORLD = {}
for line in raw('unctad_shipbuilding.txt'):
    if line.startswith('#'):
        continue
    f = line.split('|')
    vals = [None if x == '..' else int(x) for x in f[1:]]
    if f[0] == 'World':
        SHIP_WORLD = {2014 + k: v for k, v in enumerate(vals)}
        continue
    iso = iso_of(f[0], 'unctad')
    for k, v in enumerate(vals):
        put('ship_gt', iso, 2014 + k, v)
for iso, ser in S['ship_gt'].items():
    for y, v in ser.items():
        put('ship_share', iso, y, v / SHIP_WORLD[y] * 100)
MIN = defaultdict(dict)  # commodity -> {'unit','P':{iso or label: (value, est)}, 'R':...}
for line in raw('usgs_mcs2026_minerals.txt'):
    if line.startswith('#'):
        continue
    pr, com, unit, rest = line.split('|', 3)
    m = MIN[com]
    m['unit'] = unit
    d = {}
    for it in rest.split(';'):
        n, _, v = it.rpartition(':')
        est = v.endswith('e')
        v = v.rstrip('e')
        val = int(v) if re.fullmatch(r'\d+', v) else (0 if v == '-' else None)
        key = 'WLD' if n == 'World total' else ('OTH' if n == 'Other countries' else iso_of(n, 'usgs'))
        if key:
            d[key] = [val, 1 if est else 0, v if val is None else None]
    m[pr] = d

# ---------------------------------------------------------------- CIA World Factbook: military and security text
FIPS = {'cf': 'COG', 'cg': 'COD', 'ct': 'CAF', 'cv': 'CPV', 'ga': 'GMB', 'iv': 'CIV', 'sh': 'SHN', 'cw': 'COK', 'fm': 'FSM',
        'wf': 'WLF', 'bf': 'BHS', 'dr': 'DOM', 'nn': 'SXM', 'rn': 'MAF', 'sc': 'KNA', 'st': 'LCA', 'tb': 'BLM', 'uc': 'CUW',
        'vc': 'VCT', 'vq': 'VIR', 'kg': 'KGZ', 'bm': 'MMR', 'hk': 'HKG', 'la': 'LAO', 'mc': 'MAC', 'ez': 'CZE', 'fo': 'FRO',
        'kv': 'XKX', 'lo': 'SVK', 'uk': 'GBR', 'vt': 'VAT', 'ae': 'ARE', 'gz': 'PSE', 'we': 'PSE', 'sb': 'SPM', 'us': 'USA',
        'fk': 'FLK', 'tw': 'TWN', 'kn': 'PRK', 'ks': 'KOR', 'cu': 'CUB', 'ch': 'CHN', 'vm': 'VNM', 'rs': 'RUS'}
FB_FIELDS = [('Military and Security', 'Military and security forces', 'forces'),
             ('Military and Security', 'Military and security service personnel strengths', 'pers'),
             ('Military and Security', 'Military equipment inventories and acquisitions', 'equip'),
             ('Military and Security', 'Military service age and obligation', 'service'),
             ('Military and Security', 'Military deployments', 'deploy'),
             ('Military and Security', 'Military - note', 'note'),
             ('Space', 'Space agency/agencies', 'space_agency'), ('Space', 'Space launch site(s)', 'space_sites'),
             ('Space', 'Space program overview', 'space'), ('Space', 'Key space-program milestones', 'space_miles'),
             ('Terrorism', 'Terrorist group(s)', 'terror'),
             ('Transnational Issues', 'Disputes - international', 'disputes')]


def fb_text(v):
    if not isinstance(v, dict):
        return ''
    if 'text' in v:
        return clean(v['text'])
    parts = []
    for k, x in v.items():
        if k == 'note' or not isinstance(x, dict):
            continue
        t = clean(x.get('text', ''))
        if t:
            parts.append(f'{k}: {t}')
    return '; '.join(parts)


FB = {}
for f in sorted(glob.glob(f'{DL}/factbook.json/*/*.json')):
    code = os.path.basename(f)[:-5]
    if any(x in f for x in ('/meta/', '/oceans/', '/world/')):
        continue
    d = json.load(open(f))
    n = d.get('Government', {}).get('Country name', {}).get('conventional short form', {}).get('text', '')
    iso = FIPS.get(code) or N2I.get(clean(n).split(';')[0].lower())
    if not iso:
        n2 = d.get('Government', {}).get('Country name', {}).get('conventional long form', {}).get('text', '')
        iso = N2I.get(clean(n2).lower())
    if not iso or iso not in COUNTRIES or iso in FB:
        continue
    rec = {}
    for s_, key, out in FB_FIELDS:
        t = fb_text(d.get(s_, {}).get(key))
        if t and t.lower() not in ('na', 'n/a', 'none'):
            if len(t) > 900:  # long entries are shortened at a clause boundary and marked
                cut = max(t.rfind('; ', 0, 900), t.rfind('. ', 0, 900))
                t = t[:cut if cut > 400 else 900].rstrip(' ;.,') + ' …'
            rec[out] = t
    mm = d.get('Transportation', {}).get('Merchant marine', {})
    if isinstance(mm, dict) and mm.get('total'):
        rec['merchant'] = clean(mm['total'].get('text', ''))
        if mm.get('by type'):
            rec['merchant_types'] = clean(mm['by type'].get('text', ''))
        m = re.match(r'([\d,]+)', rec['merchant'])
        if m:
            SNAP['merchant'][iso] = int(m.group(1).replace(',', ''))
    if rec:
        FB[iso] = rec
print('Factbook entries', len(FB))

# ---------------------------------------------------------------- strategic capabilities
CLUBS = []
for c in CUR.CLUBS:
    CLUBS.append(dict(id=c['id'], name=c['name'], desc=c['desc'], src=c['src'],
                      members={k: list(v) for k, v in c['members'].items()}, former=c.get('former', {})))


def derived_club(id_, name, desc, src, vals, minimum=1, note=None):
    CLUBS.append(dict(id=id_, name=name, desc=desc, src=src,
                      members={iso: [None, note(iso) if note else f'{v:,}'] for iso, v in sorted(vals.items(), key=lambda x: -x[1]) if v and v >= minimum}))


WIKI_SUBS = ('Wikipedia, List of submarine classes in service (submarines by navy)', CUR.WIKI + 'List_of_submarine_classes_in_service')
WIKI_CV = ('Wikipedia, List of aircraft carriers in service', CUR.WIKI + 'List_of_aircraft_carriers_in_service')
WAF_SRC = ('FlightGlobal, World Air Forces 2027 (Cirium data)', 'https://www.flightglobal.com/defence/world-air-forces-directory')
derived_club('ssbn', 'Ballistic-missile submarines', 'Nuclear-powered submarines that carry nuclear ballistic missiles: the most survivable way to keep a nuclear deterrent.', WIKI_SUBS,
             {i: SNAP['ssbn'].get(i, 0) for i in SNAP['ssbn'] if 'ssbn' not in SUBS[i]['doubt']}, note=lambda i: f"{SNAP['ssbn'][i]} in service")  # counts marked '?' do not qualify
derived_club('ssn', 'Nuclear-powered attack submarines', 'Submarines that can stay submerged for months and cross oceans at speed (attack and cruise-missile boats).', WIKI_SUBS,
             {i: sum(SNAP[k].get(i, 0) for k in ('ssn', 'ssgn') if k not in SUBS[i]['doubt']) for i in set(SNAP['ssn']) | set(SNAP['ssgn'])},
             note=lambda i: f"{sum(SNAP[k].get(i, 0) for k in ('ssn', 'ssgn') if k not in SUBS[i]['doubt'])} in service")
derived_club('carrier', 'Aircraft carriers that launch jets', 'Ships that launch fixed-wing jets with catapults or ski-jumps, or jump jets from a full flight deck. Amphibious assault ships and helicopter carriers are counted separately.', WIKI_CV,
             {i: SNAP['cv_large'].get(i, 0) + SNAP['cv_light'].get(i, 0) for i in set(SNAP['cv_large']) | set(SNAP['cv_light'])},
             note=lambda i: ', '.join(x for x in (f"{SNAP['cv_large'].get(i, 0)} catapult or ski-jump" if SNAP['cv_large'].get(i) else '', f"{SNAP['cv_light'].get(i, 0)} jump-jet" if SNAP['cv_light'].get(i) else '') if x))
derived_club('stealth', 'Stealth (fifth-generation) fighters', 'F-22, F-35, J-20, J-35 and Su-57 fighters in service.', WAF_SRC, SNAP['stealth'],
             note=lambda i: f"{SNAP['stealth'][i]:,} in service")
derived_club('tanker', 'Air-to-air refuelling', 'Tanker aircraft that let fighters and bombers fly far beyond their normal range.', WAF_SRC, SNAP['air_tanker'],
             note=lambda i: f"{SNAP['air_tanker'][i]:,} tankers")
derived_club('aew', 'Airborne early warning', 'Radar aircraft and helicopters that watch the sky and sea hundreds of kilometres away.', WAF_SRC, SNAP['air_aew'],
             note=lambda i: f"{SNAP['air_aew'][i]:,} aircraft")
derived_club('bomber', 'Long-range bombers', 'B-52, B-1, B-2, B-21, Tu-95, Tu-160, Tu-22M and H-6 bombers.', WAF_SRC, SNAP['bombers'],
             note=lambda i: f"{SNAP['bombers'][i]:,} in service")
derived_club('milsat', 'Military satellites', 'Countries with their own military satellites (count from the equipment table).',
             ('Wikipedia, List of countries by level of military equipment', CUR.WIKI + 'List_of_countries_by_level_of_military_equipment'),
             SNAP['milsat'], note=lambda i: f"{SNAP['milsat'][i]:,} satellites")
CLUB_IDS = ['nuke', 'ssbn', 'ssn', 'carrier', 'stealth', 'bomber', 'tanker', 'aew', 'launch', 'asat', 'milsat']
CLUBS.sort(key=lambda c: CLUB_IDS.index(c['id']))
HAS = defaultdict(list)
for c in CLUBS:
    for iso, (y, note) in c['members'].items():
        HAS[iso].append(c['id'])
for iso in COUNTRIES:
    SNAP['caps'][iso] = len(HAS.get(iso, []))

# ---------------------------------------------------------------- power score components (Model result)
def latest(ser, y=2025, back=3):
    for k in range(back + 1):
        if ser and (y - k) in ser:
            return ser[y - k]
    return None


ARMS5 = {iso: sum(v for y, v in ser.items() if 2021 <= y <= 2025) for iso, ser in S['arms_exp'].items()}
COMP = {  # id: (label, what, value(iso))
    'spend': ('Spending', 'Military spending in US dollars, latest year (SIPRI via World Bank)', lambda i: latest(S['milex_usd'].get(i))),
    'people': ('People', 'Active military personnel (IISS Military Balance 2025)', lambda i: SNAP['active'].get(i)),
    'air': ('Air power', 'Combat aircraft, helicopters, special-mission aircraft and tankers in service (FlightGlobal 2027)',
            lambda i: (SNAP['air_combat'].get(i, 0) + SNAP['air_heli'].get(i, 0) + SNAP['air_special'].get(i, 0) + SNAP['air_tanker'].get(i, 0)) if i in AIR else None),
    'navy': ('Sea power', 'Carriers, cruisers, destroyers, frigates, corvettes and submarines',
             lambda i: (SNAP['surface'].get(i, 0) + SNAP['subs'].get(i, 0) + SNAP['cv_large'].get(i, 0) + SNAP['cv_light'].get(i, 0) + SNAP['cv_amphib'].get(i, 0)) if (i in EQ or i in SUBS) else None),
    'land': ('Land power', 'Tanks (Wikipedia compilation, mostly IISS)', lambda i: SNAP['tanks'].get(i)),
    'nuke': ('Nuclear', 'Nuclear warheads, total inventory (FAS 2026)', lambda i: SNAP['warheads'].get(i, 0)),
    'reach': ('Reach and technology', 'Number of the 11 strategic capabilities on the Technology page', lambda i: SNAP['caps'].get(i, 0)),
    'industry': ('Industry', 'Arms exports 2021–2025 (SIPRI trend-indicator values; no transfers recorded counts as zero)', lambda i: ARMS5.get(i, 0)),
}
WEIGHTS = {'spend': 25, 'people': 10, 'air': 15, 'navy': 15, 'land': 5, 'nuke': 10, 'reach': 10, 'industry': 10}
INV = {}
for iso in COUNTRIES:
    raw_ = {k: f(iso) for k, (_, _, f) in COMP.items()}
    if raw_['spend'] is None and raw_['people'] is None and iso not in AIR:
        continue
    INV[iso] = raw_
MAXV = {k: max((r[k] or 0) for r in INV.values()) for k in COMP}


DECADES = 3  # log scale: the leader scores 100, a thousandth of the leader or less scores 0


def scaled(k, v):
    if v is None:
        return None
    if k == 'reach':
        return v / len(CLUB_IDS) * 100
    if v <= 0 or not MAXV[k]:
        return 0
    return 100 * max(0.0, min(1.0, (math.log10(v) - math.log10(MAXV[k]) + DECADES) / DECADES))


def score(parts, w=WEIGHTS):
    tw = sum(w[k] for k in parts if parts[k] is not None)
    return sum(parts[k] * w[k] for k in parts if parts[k] is not None) / tw if tw else None


for iso, r in INV.items():
    parts = {k: scaled(k, v) for k, v in r.items()}
    SNAP['score'][iso] = score(parts)
    r['_parts'] = parts

# ---------------------------------------------------------------- indicators
G_BUD, G_PEO, G_AIR, G_SEA, G_LAND, G_STRAT, G_IND, G_CON = ('Budgets', 'People', 'Air power', 'Sea power', 'Land power',
                                                               'Strategic', 'Industry and trade', 'Conflict')
IND = [  # id, label, unit, fmt, group, kind, scale, src keys, desc, snapshot year (None = time series)
    ('score', 'Power score', '0–100, this site’s calculation', 'n1', G_STRAT, 'mod', None, ['model'], 'Weighted average of eight parts (spending, people, air, sea, land, nuclear, reach and technology, industry), each scaled 0–100 on a log scale where the leader scores 100 and a thousandth of the leader scores 0. It counts quantities, not quality, training or readiness. Change the weights on the Rankings page.', 2026),
    ('milex_usd', 'Military spending', 'current US$', 'usd', G_BUD, 'obs', 'th:1e8,3e8,1e9,3e9,1e10,3e10,1e11', ['sipri', 'wdi'], 'SIPRI estimate of military expenditure, in US dollars at current prices and exchange rates.', None),
    ('milex_gdp', 'Military spending, share of GDP', '% of GDP', 'pct1', G_BUD, 'obs', 'th:0.5,1,1.5,2,3,4,6', ['sipri', 'wdi'], 'Military expenditure as a share of gross domestic product.', None),
    ('milex_gov', 'Military spending, share of government spending', '% of government spending', 'pct1', G_BUD, 'obs', None, ['sipri', 'wdi'], 'Military expenditure as a share of general government expenditure.', None),
    ('milex_pc', 'Military spending per person', 'US$ per person', 'money', G_BUD, 'obs', 'log', ['sipri', 'wdi', 'wpp'], 'Military spending divided by population (UN World Population Prospects 2024).', None),
    ('nato26', 'NATO core defence spending, 2026 estimate', '% of GDP', 'pct1', G_BUD, 'est', 'th:1.5,2,2.5,3,3.5,4.5', ['nato'], 'NATO’s own estimate of core defence expenditure for 2026, for its 32 members. The 2025 Hague summit goal is 3.5% by 2035, plus 1.5% for defence-related spending.', 2026),
    ('active', 'Active military personnel', 'people', 'big', G_PEO, 'est', 'log', ['iiss'], 'Active-duty armed forces, IISS The Military Balance 2025 (via Wikipedia).', 2025),
    ('reserve', 'Military reservists', 'people', 'big', G_PEO, 'est', 'log', ['iiss'], 'Reserve forces, IISS The Military Balance 2025 (via Wikipedia).', 2025),
    ('para', 'Paramilitary personnel', 'people', 'big', G_PEO, 'est', 'log', ['iiss'], 'Gendarmeries, border guards, coast guards and similar forces, IISS The Military Balance 2025 (via Wikipedia).', 2025),
    ('active_pk', 'Active military per 1,000 people', 'per 1,000 people', 'n1', G_PEO, 'est', 'log', ['iiss', 'wpp'], 'Active personnel per 1,000 inhabitants.', 2025),
    ('forces', 'Armed forces personnel (World Bank series)', 'people', 'big', G_PEO, 'obs', 'log', ['wdi'], 'Active-duty military and paramilitary personnel, 1985–2020 (World Bank, from IISS).', None),
    ('forces_lf', 'Armed forces, share of the labour force', '% of labour force', 'pct1', G_PEO, 'obs', 'log', ['wdi'], 'Armed forces personnel as a share of the total labour force, 1985–2020.', None),
    ('air_total', 'Military aircraft, all types', 'aircraft', 'n0', G_AIR, 'est', 'log', ['waf'], 'Aircraft and helicopters in active service with all branches (air force, army, navy).', 2026),
    ('air_combat', 'Combat aircraft', 'aircraft', 'n0', G_AIR, 'est', 'log', ['waf'], 'Fighters, attack aircraft and bombers in active service.', 2026),
    ('stealth', 'Stealth (fifth-generation) fighters', 'aircraft', 'n0', G_AIR, 'est', 'log', ['waf'], 'F-22, F-35, J-20, J-35 and Su-57 in service.', 2026),
    ('air_heli', 'Military helicopters', 'helicopters', 'n0', G_AIR, 'est', 'log', ['waf'], 'FlightGlobal’s “combat helicopters”, which includes armed utility and transport types.', 2026),
    ('air_tanker', 'Tanker aircraft', 'aircraft', 'n0', G_AIR, 'est', 'log', ['waf'], 'Air-to-air refuelling aircraft.', 2026),
    ('air_special', 'Special-mission aircraft', 'aircraft', 'n0', G_AIR, 'est', 'log', ['waf'], 'Early warning, maritime patrol, electronic warfare, reconnaissance and search-and-rescue aircraft.', 2026),
    ('air_transport', 'Transport aircraft', 'aircraft', 'n0', G_AIR, 'est', 'log', ['waf'], 'Military transport aircraft.', 2026),
    ('air_combat_ord', 'Combat aircraft on order or planned', 'aircraft', 'n0', G_AIR, 'est', 'log', ['waf'], 'Firm orders plus planned purchases of combat aircraft.', 2026),
    ('surface', 'Major surface warships', 'ships', 'n0', G_SEA, 'est', 'log', ['wikieq'], 'Cruisers, destroyers, frigates and corvettes (Wikipedia compilation, mostly IISS; dates vary by country).', 2025),
    ('destroyers', 'Destroyers', 'ships', 'n0', G_SEA, 'est', 'log', ['wikieq'], 'Destroyers in service.', 2025),
    ('frigates', 'Frigates', 'ships', 'n0', G_SEA, 'est', 'log', ['wikieq'], 'Frigates in service.', 2025),
    ('subs', 'Submarines', 'submarines', 'n0', G_SEA, 'est', 'log', ['wikisub'], 'Ballistic-missile, cruise-missile, attack and diesel-electric submarines (midget submarines not counted).', 2026),
    ('cv_large', 'Aircraft carriers (catapult or ski-jump)', 'ships', 'n0', G_SEA, 'est', None, ['wikicv'], 'Carriers that launch conventional jets: CATOBAR and STOBAR ships.', 2026),
    ('merchant', 'Merchant fleet', 'ships of 1,000 GT and over', 'n0', G_SEA, 'obs', 'log', ['factbook'], 'Ships registered under the country’s flag (CIA World Factbook, final edition; mostly 2023 data).', 2023),
    ('tanks', 'Tanks', 'tanks', 'n0', G_LAND, 'est', 'log', ['wikieq'], 'Main battle tanks, including stored ones in some countries. Mostly IISS Military Balance 2020, partly updated: old for countries at war.', 2020),
    ('warheads', 'Nuclear warheads', 'warheads', 'n0', G_STRAT, 'est', 'log', ['fas'], 'Total inventory of nuclear warheads, including retired ones awaiting dismantlement. FAS estimates, early 2026.', 2026),
    ('caps', 'Strategic capabilities', 'of 11', 'n0', G_STRAT, 'est', None, ['model'], 'How many of the 11 capabilities on the Technology page a country has (nuclear weapons, missile submarines, carriers, stealth fighters and so on).', 2026),
    ('milsat', 'Military satellites', 'satellites', 'n0', G_STRAT, 'est', 'log', ['wikieq'], 'Military satellites in orbit (Wikipedia compilation).', 2025),
    ('arms_exp', 'Arms exports', 'TIV, millions', 'n0', G_IND, 'obs', 'log', ['sipri', 'wdi'], 'SIPRI trend-indicator values: a measure of the military capability transferred, not the price paid. Compare countries and years, not money.', None),
    ('arms_imp', 'Arms imports', 'TIV, millions', 'n0', G_IND, 'obs', 'log', ['sipri', 'wdi'], 'SIPRI trend-indicator values of major arms received.', None),
    ('arms_rev', 'Arms sales of the biggest companies', 'US$, 2025', 'usd', G_IND, 'obs', 'log', ['sipritop'], 'Arms revenues in 2025 of the country’s companies in the SIPRI Top 100.', 2025),
    ('ship_gt', 'Shipbuilding', 'gross tonnage of ships built', 'big', G_IND, 'obs', 'log', ['unctad'], 'Merchant ships of 100 GT and over completed in the country’s yards. The best public measure of shipbuilding capacity, which also builds navies.', None),
    ('ship_share', 'Share of world shipbuilding', '% of world gross tonnage', 'pcts', G_IND, 'obs', 'log', ['unctad'], 'The country’s share of all merchant ships built worldwide that year.', None),
    ('port_teu', 'Container port traffic', 'TEU (20-foot containers)', 'big', G_IND, 'obs', 'log', ['wdi'], 'Containers handled by the country’s ports.', None),
    ('deaths', 'Deaths in organised violence', 'people', 'n0', G_CON, 'est', 'log', ['ucdp'], 'Deaths in state-based conflict, fighting between non-state groups and one-sided violence against civilians, on the country’s territory (UCDP best estimates). UCDP has no separate code for Palestine: deaths in Gaza and the West Bank are counted under Israel.', None),
    ('deaths_pc', 'Deaths in organised violence per 100,000 people', 'per 100,000', 'n1', G_CON, 'est', 'th:0.1,0.3,1,3,10,30,100', ['ucdp', 'wpp'], 'Deaths in organised violence relative to population. For Israel the count includes Gaza and the West Bank, so the rate uses the combined population of Israel and Palestine.', None),
]
SRC = {
    'sipri': {'name': 'SIPRI Military Expenditure Database and Arms Transfers Database', 'org': 'Stockholm International Peace Research Institute',
              'url': 'https://www.sipri.org/databases', 'license': 'SIPRI data, used here via the World Bank (CC BY 4.0)'},
    'wdi': DM['src']['wdi'],
    'wpp': DM['src']['wpp'],
    'sipritop': {'name': 'SIPRI Top 100 arms-producing and military services companies, 2025 (excerpt)', 'org': 'Stockholm International Peace Research Institute, December 2026',
                 'url': 'https://www.sipri.org/visualizations/2026/sipri-top-100-four-charts-arms-industry-revenues-2025', 'license': 'SIPRI terms: non-commercial use with attribution'},
    'iiss': {'name': 'The Military Balance 2025 (figures as compiled in Wikipedia’s list of countries by number of military and paramilitary personnel)', 'org': 'International Institute for Strategic Studies, via Wikipedia (revision 1388289679)',
             'url': CUR.WIKI + 'List_of_countries_by_number_of_military_and_paramilitary_personnel', 'license': 'CC BY-SA 4.0 (Wikipedia)'},
    'waf': {'name': 'World Air Forces 2027', 'org': 'FlightGlobal, with Cirium fleet data (published November 2026)', 'url': 'https://www.flightglobal.com/defence/world-air-forces-directory',
            'license': 'Free public directory; counts used with attribution'},
    'wikieq': {'name': 'List of countries by level of military equipment', 'org': 'Wikipedia (revision 1391526656), mostly from IISS The Military Balance 2020 and later edits',
               'url': CUR.WIKI + 'List_of_countries_by_level_of_military_equipment', 'license': 'CC BY-SA 4.0'},
    'wikisub': {'name': 'List of submarine classes in service (submarines by navy)', 'org': 'Wikipedia (revision 1388686151)', 'url': CUR.WIKI + 'List_of_submarine_classes_in_service', 'license': 'CC BY-SA 4.0'},
    'wikicv': {'name': 'List of aircraft carriers in service', 'org': 'Wikipedia (revision 1389452028)', 'url': CUR.WIKI + 'List_of_aircraft_carriers_in_service', 'license': 'CC BY-SA 4.0'},
    'fas': {'name': 'Status of World Nuclear Forces 2026', 'org': 'Federation of American Scientists (Kristensen, Korda, Johns and Knight)', 'url': 'https://fas.org/initiative/status-world-nuclear-forces/', 'license': 'Free to use with attribution'},
    'nato': {'name': 'Defence Expenditure of NATO Countries (2014–2026)', 'org': 'NATO Public Diplomacy Division, July 2026', 'url': 'https://www.nato.int/content/dam/nato/webready/documents/finance/def-exp-2026-en.pdf', 'license': 'NATO public information'},
    'ucdp': {'name': 'UCDP Organized Violence and Armed Conflict datasets, version 26.1', 'org': 'Uppsala Conflict Data Program and Peace Research Institute Oslo',
             'url': 'https://ucdp.uu.se/downloads/', 'license': 'CC BY 4.0',
             'cite': 'Davies, Shawn, Therése Pettersson and Magnus Öberg et al. (2026). Organized violence 1989–2025. Journal of Peace Research. Gleditsch, Nils Petter et al. (2002). Armed Conflict 1946–2001: A New Dataset. Journal of Peace Research 39(5).'},
    'unctad': {'name': 'Merchant fleet: Ship building, annual (US.ShipBuilding)', 'org': 'UN Trade and Development (UNCTADstat), updated June 2026', 'url': 'https://unctadstat.unctad.org/datacentre/dataviewer/US.ShipBuilding', 'license': 'UNCTADstat terms: free use with attribution'},
    'usgs': {'name': 'Mineral Commodity Summaries 2026 data release', 'org': 'US Geological Survey', 'url': 'https://doi.org/10.5066/P1WKQ63T', 'license': 'CC0 1.0 (public domain)'},
    'factbook': {'name': 'The World Factbook, final edition', 'org': 'US Central Intelligence Agency (public domain); publication ended in February 2026', 'url': 'https://www.cia.gov/the-world-factbook/', 'via': 'https://github.com/factbook/factbook.json', 'license': 'Public domain'},
    'intel': {'name': CUR.INTEL_SRC[0], 'org': 'Wikipedia (agency names); the one-line descriptions are this site’s own summaries', 'url': CUR.INTEL_SRC[1], 'license': 'CC BY-SA 4.0'},
    'model': {'name': 'This site’s own calculation', 'org': 'World in Numbers (method on the Sources page)', 'url': 'https://github.com/Zebromaestro/world-demographic-atlas/blob/main/build/mil.py', 'license': 'MIT'},
}

meta_ind = []
for i, label, unit, fmt, group, kind, scale, src, desc, snap in IND:
    if snap:
        vals = {k: v for k, v in SNAP[i].items() if k in COUNTRIES and v is not None}
        if not vals:
            sys.exit('no data for ' + i)
        S[i] = {iso: {snap: v} for iso, v in vals.items()}
    ser = S[i]
    ys = sorted({y for s in ser.values() for y in s})
    cnt = Counter(y for iso, s in ser.items() for y in s)
    best = max(cnt.values())
    dense = [y for y in ys if cnt[y] >= best / 3]
    m = dict(id=i, label=label, unit=unit, fmt=fmt, group=group, src=src, kind=kind, snap=snap,
             tier={'h': 0, 'o': ys[-1]}, y0=ys[0], y1=ys[-1], dy0=dense[0], dy1=dense[-1], desc=desc)
    if scale and scale.startswith('th:'):
        m['scale'] = 'th'
        m['th'] = [float(x) for x in scale[3:].split(',')]
    elif scale:
        m['scale'] = scale
    meta_ind.append(m)


def dense_series(ser, y0, y1, nd=4):
    return [sig(ser.get(y), nd) for y in range(y0, y1 + 1)]


def trim(arr):
    while arr and arr[-1] is None:
        arr.pop()
    return arr


for m in meta_ind:
    i = m['id']
    v = {iso: trim(dense_series(s, m['y0'], m['y1'])) for iso, s in S[i].items() if s}
    json.dump(dict(id=i, y0=m['y0'], y1=m['y1'], v=v), open(os.path.join(OUT, 'map', i + '.json'), 'w'), separators=(',', ':'))

# ---------------------------------------------------------------- inventory table + score components
inv = dict(comp=[dict(id=k, label=l, what=w, max=sig(MAXV[k])) for k, (l, w, _) in COMP.items()], weights=WEIGHTS,
           caps=len(CLUB_IDS), decades=DECADES, rows={})
for iso in sorted(set(INV) | set(AIR) | set(EQ) | set(PERS)):
    if iso not in COUNTRIES:
        continue
    a = AIR.get(iso)
    r = dict(
        p=PERS.get(iso),
        air=a['act'] if a else None, ao=[x + y for x, y in zip(a['ord'], a['plan'])] if a else None,
        st=SNAP['stealth'].get(iso), bo=SNAP['bombers'].get(iso), aew=SNAP['air_aew'].get(iso), mpa=SNAP['air_mpa'].get(iso),
        ew=SNAP['air_ew'].get(iso), mix=a['mix'] if a else None,
        nv=[SNAP[k].get(iso) for k in ('cv_large', 'cv_light', 'cv_amphib', 'cruisers', 'destroyers', 'frigates', 'corvettes', 'amphib')],
        sub=[SNAP[k].get(iso) for k in ('ssbn', 'ssgn', 'ssn', 'ssk')] if iso in SUBS else None, subt=SNAP['subs'].get(iso),
        tk=SNAP['tanks'].get(iso), wh=SNAP['warheads'].get(iso), sat=SNAP['milsat'].get(iso), caps=HAS.get(iso, []),
        mx=sig(latest(S['milex_usd'].get(iso))), mg=sig(latest(S['milex_gdp'].get(iso))))
    if iso in INV:
        r['raw'] = {k: sig(v) for k, v in INV[iso].items() if not k.startswith('_')}
        r['sc'] = {k: (None if v is None else round(v, 1)) for k, v in INV[iso]['_parts'].items()}
    inv['rows'][iso] = {k: v for k, v in r.items() if v is not None}
json.dump(inv, open(os.path.join(OUT, 'inv.json'), 'w'), separators=(',', ':'), ensure_ascii=False)

# ---------------------------------------------------------------- technology
tech = dict(clubs=CLUBS, cv=CV, nuke=NUKE, subs={i: dict(s, ssbn=s['ssbn'][0], ssgn=s['ssgn'][0], ssn=s['ssn'][0], ssk=s['ssk'][0],
                                                       unc=any(s[k][1] for k in ('ssbn', 'ssgn', 'ssn', 'ssk')), midget=s['midget'][0], doubt=sorted(s['doubt'])) for i, s in SUBS.items()},
            carriers=CARR)
json.dump(tech, open(os.path.join(OUT, 'tech.json'), 'w'), separators=(',', ':'), ensure_ascii=False)

# ---------------------------------------------------------------- industry
exp5 = sorted(((iso, v) for iso, v in ARMS5.items() if v), key=lambda x: -x[1])
imp5 = sorted(((iso, sum(v for y, v in ser.items() if 2021 <= y <= 2025)) for iso, ser in S['arms_imp'].items()), key=lambda x: -x[1])
ship_top = sorted(S['ship_gt'].items(), key=lambda kv: -sum(kv[1].values()))[:14]
industry = dict(
    top100=TOP, top100agg=TOPAGG,
    arms_exp=[[i, sig(v)] for i, v in exp5[:25]], arms_exp_total=sig(sum(v for _, v in exp5)),
    arms_imp=[[i, sig(v)] for i, v in imp5[:25] if v], arms_imp_total=sig(sum(v for _, v in imp5)),
    ship=dict(y0=2014, world=[SHIP_WORLD[y] for y in range(2014, 2026)], top=[[iso, [ser.get(y) for y in range(2014, 2026)]] for iso, ser in ship_top]),
    minerals={k: v for k, v in MIN.items()})
json.dump(industry, open(os.path.join(OUT, 'industry.json'), 'w'), separators=(',', ':'), ensure_ascii=False)

# ---------------------------------------------------------------- intelligence and alliances
intel = dict(roles=CUR.ROLES, agencies=CUR.INTEL, budgets=CUR.INTEL_BUDGET, pacts=CUR.PACTS, src=CUR.INTEL_SRC)
json.dump(intel, open(os.path.join(OUT, 'intel.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
PACTS_OF = defaultdict(list)
for p in CUR.PACTS:
    for iso in p['members']:
        PACTS_OF[iso].append(p['id'])

# ---------------------------------------------------------------- conflict
conflict = dict(
    world=dict(y0=1989, sb=[WORLD_DEATHS[y][0] for y in range(1989, 2026)], ns=[WORLD_DEATHS[y][1] for y in range(1989, 2026)],
               os=[WORLD_DEATHS[y][2] for y in range(1989, 2026)]),
    active=dict(y0=1946, t={t: [ACTIVE[y][t] for y in range(1946, 2026)] for t in '1234'},
                w={t: [WARS[y][t] for y in range(1946, 2026)] for t in '1234'}),
    types=TYPE, incomp=INCOMP,
    list=[{k: c[k] for k in ('id', 'loc', 'isos', 'pa', 'su', 'a', 'b', 't', 'inc', 'terr', 'y0', 'last', 'span', 'sup', 'd', 'd25')} for c in CONFLICTS])
json.dump(conflict, open(os.path.join(OUT, 'conflict.json'), 'w'), separators=(',', ':'), ensure_ascii=False)

# ---------------------------------------------------------------- budgets
wsum = {}
for y in range(1960, 2026):
    vals = [S['milex_usd'][i][y] for i in S['milex_usd'] if y in S['milex_usd'][i]]
    wsum[y] = (sum(vals), len(vals))
budget = dict(world=dict(y0=1960, v=[sig(wsum[y][0]) for y in range(1960, 2026)], n=[wsum[y][1] for y in range(1960, 2026)]),
              nato=NATO,
              top=[[i, sig(latest(S['milex_usd'].get(i)))] for i in sorted(S['milex_usd'], key=lambda i: -(latest(S['milex_usd'][i]) or 0))[:20]])
json.dump(budget, open(os.path.join(OUT, 'budget.json'), 'w'), separators=(',', ':'), ensure_ascii=False)

# ---------------------------------------------------------------- country dossiers
IDS = [m['id'] for m in meta_ind]
NAT = {r['iso']: r for r in NATO if r['iso']}
n_files = 0
for iso, C in COUNTRIES.items():
    s, snap = {}, {}
    for m in meta_ind:
        ser = S[m['id']].get(iso)
        if not ser:
            continue
        if m['snap']:
            snap[m['id']] = sig(ser[m['snap']])
        else:
            y0, y1 = min(ser), max(ser)
            s[m['id']] = dict(y0=y0, v=dense_series(ser, y0, y1))
    rec = dict(iso=iso, name=C['name'], s=s, snap=snap)
    if iso in AIR:
        a = AIR[iso]
        rec['air'] = dict(act=a['act'], ord=a['ord'], plan=a['plan'], svc=a['svc'], mix=a['mix'],
                          combat=[t + [origin(t[0])] for t in a['combat']], special=a['special'], tanker=a['tanker'], heli=a['heli'])
    if iso in EQ:
        rec['eq'] = {k: v[0] for k, v in EQ[iso].items() if v[0] is not None}
        rec['equnc'] = [k for k, v in EQ[iso].items() if v[1]]
    if iso in SUBS:
        rec['subs'] = {k: (v[0] if isinstance(v, tuple) else sorted(v) if isinstance(v, set) else v) for k, v in SUBS[iso].items()}
    cvs = [c for c in CV if c['iso'] == iso]
    if cvs:
        rec['cv'] = cvs
    if iso in CARR:
        rec['carr'] = CARR[iso]
    if iso in NUKE:
        rec['nuke'] = NUKE[iso]
    if iso in NAT:
        rec['nato'] = dict(gdp=NAT[iso]['gdp'], eq=NAT[iso]['eq'], join=CUR.NATO_JOIN.get(iso))
    if iso in FB:
        rec['fb'] = FB[iso]
    if iso in CUR.INTEL:
        rec['intel'] = CUR.INTEL[iso]
    if iso in CUR.INTEL_BUDGET:
        rec['ibud'] = CUR.INTEL_BUDGET[iso]
    if PACTS_OF.get(iso):
        rec['pacts'] = PACTS_OF[iso]
    if HAS.get(iso):
        rec['caps'] = {c['id']: c['members'][iso] for c in CLUBS if iso in c['members']}
    formers = {c['id']: c['former'][iso] for c in CLUBS if iso in c.get('former', {})}
    if formers:
        rec['formercaps'] = formers
    if iso in UCDP:
        rec['ucdp'] = dict(y0=1989, v=[list(UCDP[iso].get(y, (0, 0, 0, 0))[:3]) for y in range(1989, 2026)])
    cf = [c['id'] for c in CONFLICTS if iso in c['isos'] or iso in c['sides']]
    if cf:
        rec['cf'] = cf
    tops = [t for t in TOP if t['iso'] == iso]
    if tops:
        rec['top100'] = tops
    agg = next((a for a in TOPAGG if a['iso'] == iso), None)
    if agg:
        rec['top100agg'] = agg
    mins = []
    for com, m in MIN.items():
        P = m.get('P', {})
        w = (P.get('WLD') or [None])[0]
        v = (P.get(iso) or [None])[0]
        if w and v:
            mins.append([com, v, round(v / w * 100, 1), m['unit']])
    if mins:
        rec['minerals'] = sorted(mins, key=lambda x: -x[2])
    if iso in INV:
        rec['score'] = dict(raw={k: sig(v) for k, v in INV[iso].items() if not k.startswith('_')},
                            sc={k: (None if v is None else round(v, 1)) for k, v in INV[iso]['_parts'].items()})
    if len(rec) <= 4 and not s and not snap:
        continue
    json.dump(rec, open(os.path.join(OUT, 'c', iso + '.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
    n_files += 1
print('country files', n_files)

# ---------------------------------------------------------------- home page tile and meta
home = dict(milex=[[y, sig(wsum[y][0] / 1e9, 3)] for y in range(1993, 2026)])  # from 1993 Russia and the other ex-Soviet states are covered
json.dump(home, open(os.path.join(OUT, 'home.json'), 'w'), separators=(',', ':'))
countries = [dict(iso=iso, name=c['name'], reg=c['reg'], sub=c.get('sub'), inc=c.get('inc'), nato=CUR.NATO_JOIN.get(iso),
                  pacts=PACTS_OF.get(iso, []))
             for iso, c in COUNTRIES.items() if os.path.exists(os.path.join(OUT, 'c', iso + '.json'))]
meta = dict(built=__import__('datetime').date.today().isoformat(), countries=countries, aggs=[], ind=meta_ind, src=SRC,
            clubs=[dict(id=c['id'], name=c['name']) for c in CLUBS], pacts=[dict(id=p['id'], name=p['name']) for p in CUR.PACTS])
json.dump(meta, open(os.path.join(OUT, 'meta.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
print('indicators', len(meta_ind), 'countries', len(countries))
if UNRESOLVED:
    print('names not matched to a country:', sorted(UNRESOLVED))
