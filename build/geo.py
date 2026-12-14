import json, sys
src = json.load(open('node_modules/world-atlas/countries-50m.json'))
num2iso = {}
import csv
for f in ['downloads/ddf--open_numbers--world_development_indicators/ddf--entities--geo--country.csv', 'downloads/ddf--gapminder--fasttrack/ddf--entities--geo--country.csv']:
    for r in csv.DictReader(open(f)):
        if r.get('iso3166_1_numeric') and r.get('iso3166_1_alpha3'):
            num2iso.setdefault(int(float(r['iso3166_1_numeric'])), r['iso3166_1_alpha3'])
num2iso.update({158: 'TWN', 275: 'PSE', 531: 'CUW', 534: 'SXM', 652: 'BLM', 663: 'MAF', 729: 'SDN', 728: 'SSD', 831: 'GGY', 832: 'JEY'})
byname = {'Somaliland': 'SOM', 'Kosovo': 'XKX', 'N. Cyprus': 'CYP', 'Siachen Glacier': None, 'Indian Ocean Ter.': None}
miss = []
for g in src['objects']['countries']['geometries']:
    i = g.get('id')
    iso = byname.get(g['properties']['name']) if not i else num2iso.get(int(i))
    if i and not iso:
        miss.append((i, g['properties']['name']))
    g['id'] = iso or ('X' + (i or 'NA'))
    g['properties'] = {'n': g['properties']['name']}
print('unmatched', miss)
json.dump(src, open('build/world50_iso.json', 'w'))
