"""Compute data-driven insights. Every number here comes straight from the built series."""
import pickle, json, math, sys
import numpy as np

d = pickle.load(open('build/S.pkl', 'rb'))
S, C = d['S'], d['countries']
OUT = sys.argv[1] if len(sys.argv) > 1 else 'docs/data'
names = {c['iso']: c['name'] for c in C}
names.update({'WLD': 'World', 'AFR': 'Africa', 'ASI': 'Asia', 'EUR': 'Europe', 'LAC': 'Latin America & Caribbean', 'NAC': 'Northern America', 'OCE': 'Oceania'})
ISO = [c['iso'] for c in C]
BIG = [i for i in ISO if S['pop'].get(i, {}).get(2023, 0) >= 1_000_000]  # countries with 1m+ people


def v(ind, iso, y):
    return S.get(ind, {}).get(iso, {}).get(y)


def fmt_pop(x):
    if x >= 1e9:
        return f'{x/1e9:.2f} billion'
    if x >= 1e6:
        return f'{x/1e6:.1f} million'
    return f'{round(x):,}'


def top(ind, y, n=10, rev=True, pool=BIG):
    arr = [(v(ind, i, y), i) for i in pool if v(ind, i, y) is not None]
    arr.sort(reverse=rev)
    return [[i, round(x, 3)] for x, i in arr[:n]]


ins = []


def andjoin(a):
    return ', '.join(a[:-1]) + ' and ' + a[-1] if len(a) > 1 else ''.join(a)


# 1 world peak
wp = max((x, y) for y, x in S['pop']['WLD'].items())
w23 = v('pop', 'WLD', 2023); w2100 = v('pop', 'WLD', 2100)
lo, hi = v('pop_95l', 'WLD', 2100), v('pop_95u', 'WLD', 2100)
ins.append(dict(id='world-peak', cat='Future', title=f'Humanity is projected to peak at {wp[0]/1e9:.1f} billion in {wp[1]}',
                text=f'The UN medium projection has world population rising from {w23/1e9:.2f} billion in 2023 to a peak of {wp[0]/1e9:.2f} billion in {wp[1]}, then edging down to {w2100/1e9:.2f} billion by 2100. The 95% prediction interval for 2100 runs from {lo/1e9:.1f} to {hi/1e9:.1f} billion.',
                chart=dict(kind='line', iso='WLD', ind='pop', y=[1950, 2100], band=True)))

# 2 countries already past peak
peaked = []
for i in ISO:
    p = S['pop'].get(i)
    if not p:
        continue
    m = max((x, y) for y, x in p.items() if 1950 <= y <= 2100)
    if m[1] <= 2023 and p[2023] < m[0] * 0.99:
        peaked.append((i, m[1], p[2023] / m[0] - 1))
peak_pop = sum(v('pop', i, 2023) for i, _, _ in peaked)
peaked_big = sorted([x for x in peaked if x[0] in BIG], key=lambda t: t[2])
ins.append(dict(id='past-peak', cat='Decline', title=f'{len(peaked)} countries and territories have already shrunk more than 1% from their peak',
                text=f'By 2023, {len(peaked)} places had at least 1% fewer people than at their post-1950 peak; together they are home to {fmt_pop(peak_pop)}. The steepest declines among countries with over a million people: ' +
                     ', '.join(f'{names[i]} ({100*r:.0f}% since {y})' for i, y, r in peaked_big[:5]) + '.',
                bars=[[i, round(100 * r, 1)] for i, y, r in peaked_big[:10]], unit='% change from peak'))

# 3 projected change to 2100
chg = sorted([(v('pop', i, 2100) / v('pop', i, 2023) - 1, i) for i in BIG if v('pop', i, 2100)])
ins.append(dict(id='shrink-2100', cat='Future', title='The biggest projected population losses by 2100',
                text='UN medium projections, change from 2023 to 2100: ' + ', '.join(f'{names[i]} {100*r:+.0f}%' for r, i in chg[:6]) + '. Most combine very low fertility with emigration or little immigration.',
                bars=[[i, round(100 * r, 1)] for r, i in chg[:12]], unit='% change 2023–2100'))
ins.append(dict(id='grow-2100', cat='Future', title='Where the next 80 years of growth will happen',
                text='The fastest projected growth, 2023 to 2100: ' + ', '.join(f'{names[i]} {100*r:+.0f}%' for r, i in chg[::-1][:6]) + '. All but a few are in sub-Saharan Africa.',
                bars=[[i, round(100 * r, 1)] for r, i in chg[::-1][:12]], unit='% change 2023–2100'))

# 4 below replacement
below = [i for i in ISO if v('tfr', i, 2023) is not None and v('tfr', i, 2023) < 2.1]
share = sum(v('pop', i, 2023) for i in below) / w23
ins.append(dict(id='below-replacement', cat='Fertility', title=f'{100*share:.0f}% of humanity lives where fertility is below replacement',
                text=f'In 2023, {len(below)} of {len(ISO)} countries and territories had fertility below 2.1 births per woman, the level that keeps a population stable in the long run without migration. World fertility fell from {v("tfr","WLD",1963):.1f} in 1963 to {v("tfr","WLD",2023):.2f} in 2023 and is projected at {v("tfr","WLD",2100):.2f} by 2100.',
                chart=dict(kind='line', iso='WLD', ind='tfr', y=[1950, 2100], band=True)))

# 5 lowest / highest fertility
ratio = top('tfr', 2023, 1, True, ISO)[0][1] / top('tfr', 2023, 1, False, ISO)[0][1]
ins.append(dict(id='tfr-extremes', cat='Fertility', title=f'A {ratio:.0f}-fold gap in fertility between countries',
                text='Lowest fertility in 2023: ' + ', '.join(f'{names[i]} {x:.2f}' for i, x in top('tfr', 2023, 5, False, ISO)) + '. Highest: ' + ', '.join(f'{names[i]} {x:.2f}' for i, x in top('tfr', 2023, 5, True, ISO)) + '.',
                bars=top('tfr', 2023, 8, False, ISO) + top('tfr', 2023, 8, True, ISO)[::-1], unit='births per woman, 2023'))

# 6 ageing: median age
ins.append(dict(id='median-age', cat='Ageing', title=f'The world\'s median age: {v("median_age","WLD",1950):.0f} in 1950, {v("median_age","WLD",2023):.0f} today, {v("median_age","WLD",2100):.0f} by 2100',
                text='Oldest in 2023 (median age): ' + ', '.join(f'{names[i]} {x:.1f}' for i, x in top('median_age', 2023, 5, True, ISO)) + '. Youngest: ' + ', '.join(f'{names[i]} {x:.1f}' for i, x in top('median_age', 2023, 5, False, ISO)) + '.',
                chart=dict(kind='line', iso='WLD', ind='median_age', y=[1950, 2100])))

# 7 65+ vs children crossover
u15 = {y: v('pct_u15', 'WLD', y) for y in range(1950, 2101)}
o65 = {y: v('pct65', 'WLD', y) for y in range(1950, 2101)}
cross = next((y for y in range(1950, 2101) if o65[y] >= u15[y]), None)
cross5 = next((y for y in range(1950, 2101) if v('o65n', 'WLD', y) >= v('u5', 'WLD', y)), None)
ins.append(dict(id='old-young', cat='Ageing', title=f'More grandparents than toddlers since {cross5}',
                text=f'People aged 65 and over first outnumbered children under 5 worldwide in {cross5} (UN estimates). '
                     + (f'On current projections they will outnumber all children under 15 by {cross}.' if cross else 'On current projections children under 15 still outnumber the over-65s in 2100.')
                     + f' The 65+ share of the world rises from {o65[1950]:.1f}% (1950) to {o65[2023]:.1f}% (2023) and {o65[2100]:.1f}% (2100).',
                chart=dict(kind='multi', iso='WLD', inds=['pct_u15', 'pct65'], y=[1950, 2100])))

# 8 sex ratio anomalies
ins.append(dict(id='sex-ratio', cat='Anomalies', title='Countries with far more men than women',
                text='Labour migration to the Gulf creates the most lopsided populations on Earth. Men per 100 women in 2023: ' + ', '.join(f'{names[i]} {x:.0f}' for i, x in top('sexratio', 2023, 5, True, ISO)) + '. At the other end are ' + ', '.join(f'{names[i]} ({x:.0f})' for i, x in top('sexratio', 2023, 4, False, BIG)) + ', for reasons ranging from high male mortality and male emigration to female labour migration.',
                bars=top('sexratio', 2023, 10, True, ISO), unit='men per 100 women, 2023'))
srb_top = top('srb', 2023, 6, True, BIG)
srb_hist = max(((x, y, i) for i in BIG for y, x in S['srb'].get(i, {}).items() if y <= 2023))
ins.append(dict(id='srb', cat='Anomalies', title='Missing girls: sex ratios at birth',
                text=f'Without intervention about 104 to 106 boys are born per 100 girls. Son preference with sex-selective abortion pushed this to {srb_hist[0]:.0f} in {names[srb_hist[2]]} ({srb_hist[1]}). Highest in 2023: ' + ', '.join(f'{names[i]} {x:.1f}' for i, x in srb_top) + '.',
                chart=dict(kind='multi2', isos=['CHN', 'IND', 'AZE', 'KOR'], ind='srb', y=[1950, 2050])))

# 9 life expectancy gains
gain = sorted([(v('lex', i, 2023) - v('lex', i, 1965), i) for i in BIG if v('lex', i, 1965) and v('lex', i, 2023)], reverse=True)
lx1800 = max((v('lex', i, 1800), i) for i in ISO if v('lex', i, 1800))
ins.append(dict(id='lex-gain', cat='Health', title=f'Global life expectancy rose by {v("lex","WLD",2023)-v("lex","WLD",1950):.0f} years since 1950',
                text=f'From {v("lex","WLD",1950):.1f} years in 1950 to {v("lex","WLD",2023):.1f} in 2023. The biggest gains since 1965: ' + ', '.join(f'{names[i]} +{g:.0f} years' for g, i in gain[:5]) + f'. In 1800, Gapminder\'s estimates put no country above {lx1800[0]:.0f} years at birth, mostly because so many children died.',
                bars=[[i, round(g, 1)] for g, i in gain[:12]], unit='years gained, 1965–2023'))
gap = top('lexgap', 2023, 6, True, BIG)
ins.append(dict(id='lex-gap', cat='Health', title='Where men die youngest relative to women',
                text='Women outlive men almost everywhere. The widest gaps in 2023, often a sign of war deaths or very high male mortality from alcohol, smoking and violence: ' + ', '.join(f'{names[i]} {x:.1f} years' for i, x in gap) + '. World average: ' + f'{v("lexgap","WLD",2023):.1f} years.',
                bars=gap, unit='female minus male life expectancy, years'))

# 10 Africa's share
ins.append(dict(id='africa-share', cat='Future', title=f'Africa: {100*v("pop","AFR",1950)/v("pop","WLD",1950):.0f}% of humanity in 1950, {100*v("pop","AFR",2100)/v("pop","WLD",2100):.0f}% by 2100',
                text=f'Africa\'s population was {fmt_pop(v("pop","AFR",1950))} in 1950 and {fmt_pop(v("pop","AFR",2023))} in 2023; the UN projects {fmt_pop(v("pop","AFR",2100))} by 2100. Europe\'s share moves the other way, from {100*v("pop","EUR",1950)/v("pop","WLD",1950):.0f}% to {100*v("pop","EUR",2100)/v("pop","WLD",2100):.0f}%.',
                chart=dict(kind='share', isos=['ASI', 'AFR', 'EUR', 'LAC', 'NAC', 'OCE'], y=[1950, 2100])))

# 11 deaths exceed births
nd = [i for i in ISO if v('deaths', i, 2023) and v('births', i, 2023) and v('deaths', i, 2023) > v('births', i, 2023)]
nd_pop = sum(v('pop', i, 2023) for i in nd)
nd50 = [i for i in ISO if v('deaths', i, 2050) and v('births', i, 2050) and v('deaths', i, 2050) > v('births', i, 2050)]
ww = next((y for y in range(2024, 2101) if v('deaths', 'WLD', y) > v('births', 'WLD', y)), None)
ins.append(dict(id='deaths-births', cat='Decline', title=f'Deaths already outnumber births in {len(nd)} countries',
                text=f'In 2023, {len(nd)} countries and territories, home to {fmt_pop(nd_pop)}, recorded more deaths than births, including {andjoin([names[i] for i in sorted([i for i in nd if i in BIG], key=lambda i: -v('pop', i, 2023))[:5]])}. By 2050 the UN projects {len(nd50)}. ' + (f'Worldwide, deaths are projected to exceed births from {ww}.' if ww else ''),
                chart=dict(kind='multi', iso='WLD', inds=['births', 'deaths'], y=[1950, 2100])))

# 12 migrants share
im = top('immig_pc', 2024, 8, True, ISO)
ins.append(dict(id='immigrants', cat='Migration', title='Places where most residents were born abroad',
                text='Foreign-born share of the population, 2024 (UN DESA via Gapminder): ' + ', '.join(f'{names[i]} {x:.0f}%' for i, x in im[:6]) + '.',
                bars=im, unit='% of population born abroad, 2024'))
em = top('emig_pc', 2024, 8, True, [i for i in BIG])
ins.append(dict(id='emigrants', cat='Migration', title='Countries with the largest diasporas',
                text='Emigrants living abroad as a share of the home population, 2024 (countries over 1 million): ' + ', '.join(f'{names[i]} {x:.0f}%' for i, x in em[:6]) + '.',
                bars=em, unit='% of home population living abroad, 2024'))

# 13 crossings
def crossing(a, b):
    for y in range(1951, 2101):
        pa, pb = v('pop', a, y), v('pop', b, y)
        qa, qb = v('pop', a, y - 1), v('pop', b, y - 1)
        if pa and pb and qa and qb and qa <= qb and pa > pb:
            return y
    return None


pairs = [('IND', 'CHN'), ('NGA', 'USA'), ('PAK', 'USA'), ('COD', 'RUS'), ('ETH', 'JPN'), ('NGA', 'CHN'), ('IDN', 'USA'), ('EGY', 'JPN'), ('TZA', 'DEU'), ('BGD', 'RUS')]
cr = [(a, b, crossing(a, b)) for a, b in pairs]
cr = [x for x in cr if x[2]]
ins.append(dict(id='crossings', cat='Future', title='The great overtakings',
                text='Years in which one country\'s population passes another\'s (UN estimates and medium projection): ' + '; '.join(f'{names[a]} passes {names[b]} in {y}' for a, b, y in cr) + '.',
                chart=dict(kind='multi2', isos=['IND', 'CHN', 'NGA', 'USA', 'PAK'], ind='pop', y=[1950, 2100])))

# 14 peak years of big countries
pk = []
for i in BIG:
    p = S['pop'][i]
    m = max((x, y) for y, x in p.items() if 1950 <= y <= 2100)
    if v('pop', i, 2023) > 50e6:
        pk.append((i, m[1], m[0]))
pk.sort(key=lambda t: t[1])
ins.append(dict(id='peak-years', cat='Future', title='When the largest countries peak',
                text='Year of maximum population for countries with over 50 million people (UN estimates and medium projection; 2100 means still growing): ' + ', '.join(f'{names[i]} {y}' for i, y, _ in pk) + '.',
                peaks=[[i, y, round(x)] for i, y, x in pk]))


# 15 correlations
def corr(xi, yi, y, logx=False, logy=False):
    xs, ys = [], []
    for i in ISO:
        a, b = latest(xi, i, y), latest(yi, i, y)
        if a is None or b is None or (logx and a <= 0) or (logy and b <= 0):
            continue
        xs.append(math.log(a) if logx else a); ys.append(math.log(b) if logy else b)
    if len(xs) < 30:
        return None
    r = float(np.corrcoef(xs, ys)[0, 1])
    rx = np.argsort(np.argsort(xs)); ry = np.argsort(np.argsort(ys))
    rho = float(np.corrcoef(rx, ry)[0, 1])
    return dict(r=round(r, 2), rho=round(rho, 2), n=len(xs))


def latest(ind, i, y, back=5):
    for k in range(back + 1):
        x = v(ind, i, y - k)
        if x is not None:
            return x
    return None


C_LIST = [('gdp', 'lex', 2023, True, False, 'Richer countries live longer, with diminishing returns (the Preston curve).'),
          ('gdp', 'tfr', 2023, True, False, 'Fertility falls as incomes rise, but the relationship flattens at the top.'),
          ('school', 'tfr', 2017, False, False, 'More schooling, especially for women, is one of the strongest predictors of lower fertility.'),
          ('u5mr', 'tfr', 2023, True, False, 'Where children survive, parents have fewer of them: the core of the demographic transition.'),
          ('urban', 'tfr', 2023, False, False, 'Cities tend to mean smaller families, but the link is weaker than for schooling or child survival.'),
          ('contra', 'tfr', 2020, False, False, 'Contraceptive use and fertility move in opposite directions.'),
          ('flfp', 'tfr', 2023, False, False, 'Women\'s labour-force participation alone says little about fertility across countries.'),
          ('median_age', 'cdr', 2023, False, False, 'Older countries have higher crude death rates even when health is excellent.'),
          ('gdp', 'median_age', 2023, True, False, 'Wealth and ageing go together.'),
          ('gini', 'lex', 2022, False, False, 'Unequal countries tend to have shorter lives, though many other factors are involved.')]
cors = []
for xi, yi, y, lx, ly, note in C_LIST:
    r = corr(xi, yi, y, lx, ly)
    if r:
        cors.append(dict(x=xi, y=yi, year=y, logx=lx, logy=ly, note=note, **r))
json.dump({'insights': ins, 'corr': cors}, open(f'{OUT}/insights.json', 'w'), separators=(',', ':'), ensure_ascii=False)
for i in ins:
    print('-', i['title']); print('   ', i['text'][:300])
for c in cors:
    print(c)
