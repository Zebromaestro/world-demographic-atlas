"""Data for the Migration and Cities pages.

Run from the repository root after build_data.py (it reads docs/data/meta.json for country codes):
    python3 -I build/features.py docs/data

Inputs
  downloads/international-migrant-stock/data/*.csv   UN DESA International Migrant Stock 2024 (CC BY 3.0 IGO),
                                                     long CSVs from github.com/datasets/international-migrant-stock
  raw/wup2025_cities.txt                              extract of UN DESA World Urbanization Prospects 2025 (see below)

Outputs
  docs/data/mig.json      migrant stocks by origin and destination, 1990-2024 (country corridors and regional totals)
  docs/data/cities.json   population of large cities 1975-2050 and the share of each country living in cities 1950-2050

raw/wup2025_cities.txt is a reduced copy of two WUP 2025 workbooks, made because population.un.org is not
reachable from every build machine:
  * File F21 (WUP2025-F21-DEGURBA-Cities_Pop.xlsx): every city that reaches 2 million inhabitants in any year,
    with the population-weighted centre, at 5-year steps 1975-2050 (thousands, rounded, stored as first value then
    differences). '#CLS' and '#CNT' give, for all 16,828 cities of 50,000+, the total population and the number of
    cities in each size class (50k-300k, 300k-1m, 1-5m, 5-10m, 10m+) at the same steps.
  * File F02, sheet 'Cities' (WUP2025-F02-Degree-of-Urbanization_percPop_by_category.xlsx): percentage of each
    country's population living in cities (degree of urbanisation), 1950-2050 at 5-year steps, tenths of a per
    cent, stored as differences ('#U' lines; 'x' = no value).
"""
import csv, json, os, sys
from collections import defaultdict

OUT = sys.argv[1] if len(sys.argv) > 1 else 'docs/data'
RAW = os.environ.get('WDA_DOWNLOADS', 'downloads')
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

meta = json.load(open(os.path.join(OUT, 'meta.json'), encoding='utf-8'))
m49 = {str(c['m49']): c['iso'] for c in meta['countries']}
REG = {c['iso']: c['reg'] for c in meta['countries']}
REGIONS = ['Africa', 'Asia', 'Europe', 'Latin America & Caribbean', 'Northern America', 'Oceania']


def num(s):
    try:
        return int(round(float(s)))
    except (TypeError, ValueError):
        return None


def migration():
    d = os.path.join(RAW, 'international-migrant-stock', 'data')
    years = [1990, 1995, 2000, 2005, 2010, 2015, 2020, 2024]
    yi = {y: i for i, y in enumerate(years)}
    pair = defaultdict(lambda: [0] * len(years))
    skipped = set()
    with open(os.path.join(d, 'destination-origin.csv'), encoding='utf-8') as f:
        for r in csv.DictReader(f):
            if r['destination_is_aggregate'] == 'true' or r['origin_is_aggregate'] == 'true' or r['origin_code'] == '2003':
                continue
            o, de = m49.get(r['origin_code']), m49.get(r['destination_code'])
            if not o or not de:
                skipped.add(r['origin'] if not o else r['destination'])
                continue
            v = num(r['migrants'])
            if v:
                pair[(o, de)][yi[int(r['year'])]] = v
    # totals per country, from the single-location tables (these include unallocated origins)
    tot = {}
    def load(fn, key):
        with open(os.path.join(d, fn), encoding='utf-8') as f:
            for r in csv.DictReader(f):
                if r['loc_type'] != 'Country/Area':
                    continue
                iso = m49.get(r['location_code'])
                if not iso:
                    continue
                t = tot.setdefault(iso, {'imm': [None] * len(years), 'emi': [None] * len(years)})
                t[key][yi[int(r['year'])]] = num(r['migrants'])
                if key == 'imm':
                    t['pop'] = t.get('pop') or [None] * len(years)
                    t['pop'][yi[int(r['year'])]] = num(r['population'])
                    if r['year'] == '2024':
                        t['basis'] = r['estimate_basis']
                        t['ref'] = r['refugees_added'] == 'true'
    load('by-destination.csv', 'imm')
    load('by-origin.csv', 'emi')
    world = None
    with open(os.path.join(d, 'by-destination.csv'), encoding='utf-8') as f:
        for r in csv.DictReader(f):
            if r['location_code'] == '900':
                world = world or [None] * len(years)
                world[yi[int(r['year'])]] = num(r['migrants'])
    # regional matrix from all country pairs (origin region -> destination region)
    reg = [[[0] * len(years) for _ in REGIONS] for _ in REGIONS]
    for (o, de), v in pair.items():
        if REG.get(o) in REGIONS and REG.get(de) in REGIONS:
            a, b = REGIONS.index(REG[o]), REGIONS.index(REG[de])
            for i, x in enumerate(v):
                reg[a][b][i] += x
    # corridors kept for the map: at least 1,000 people in some year
    isos = sorted({k for p in pair for k in p})
    ix = {k: i for i, k in enumerate(isos)}
    cor = [[ix[o], ix[de]] + v for (o, de), v in sorted(pair.items(), key=lambda kv: -max(kv[1])) if max(v) >= 1000]
    out = {
        'years': years, 'iso': isos, 'c': cor, 'tot': tot, 'world': world,
        'regions': REGIONS, 'reg': reg,
        'src': 'United Nations Department of Economic and Social Affairs, Population Division (2024). International Migrant Stock 2024.'
    }
    with open(os.path.join(OUT, 'mig.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, separators=(',', ':'), ensure_ascii=False)
    print('mig.json:', len(cor), 'corridors of', len(pair), 'pairs;', 'not mapped:', ', '.join(sorted(skipped)) or 'none')


def cities():
    cs, urb, cls, cnt, nall = [], {}, None, None, None
    with open(os.path.join(ROOT, 'raw', 'wup2025_cities.txt'), encoding='utf-8') as f:
        for line in f.read().split('\n'):
            if not line:
                continue
            p = line.split('|')
            if p[0] == '#CLS':
                cls = [[int(x) for x in s.split(',')] for s in p[1].split(';')]
            elif p[0] == '#CNT':
                cnt = [[int(x) for x in s.split(',')] for s in p[1].split(';')]
            elif p[0] == '#NALL':
                nall = int(p[1])
            elif p[0] == '#U':
                vals, prev = [], None
                for t in p[2].split(','):
                    if t == 'x':
                        vals.append(None); prev = None; continue
                    v = int(t) if prev is None else prev + int(t)
                    vals.append(v / 10); prev = v
                urb[p[1]] = vals
            else:
                iso, name, cap, lon, lat, first, ds = p
                v, acc = [], 0
                for i, t in enumerate(ds.split(',')):
                    acc = int(t) if i == 0 else acc + int(t)
                    v.append(acc)
                cs.append({'n': name, 'iso': iso, 'cap': int(cap), 'lon': float(lon), 'lat': float(lat), 'f': int(first), 'v': v})
    cs.sort(key=lambda c: -max(c['v']))
    out = {
        'y0': 1975, 'step': 5, 'n': 16, 'cities': cs,
        'cls': {'lo': [50, 300, 1000, 5000, 10000], 'sum': cls, 'cnt': cnt}, 'nAll': nall,
        'urb': {'y0': 1950, 'step': 5, 'v': urb},
        'src': 'United Nations Department of Economic and Social Affairs, Population Division (2025). World Urbanization Prospects: The 2025 Revision.'
    }
    with open(os.path.join(OUT, 'cities.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, separators=(',', ':'), ensure_ascii=False)
    print('cities.json:', len(cs), 'cities;', len(urb), 'places with city shares')


if __name__ == '__main__':
    migration()
    cities()
