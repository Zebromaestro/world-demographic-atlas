"""Model-based analyses for the Analysis page (run after build_data.py).

  python3 -I build/analysis.py docs/data

Inputs: the country files that build_data.py writes (docs/data/c/*.json), docs/data/events.json,
and four more UN World Population Prospects 2024 tables from the same PPgp/wpp2024 download:
popAge1dt (population by single year of age), mx1dt (death rates by age), percentASFR1dt
(age pattern of fertility) and migprojAge1dt (age pattern of net migration).

Outputs:
  docs/data/sim/<ISO>.json  inputs for the what-if population simulator (cohort-component model)
  docs/data/analysis.json   crisis detector, generation echoes in births, fertility transition speed

Everything here is a calculation on published data. Nothing is filled in or adjusted by hand.
"""
import json, math, os, sys
import numpy as np
import pandas as pd
import pyreadr

RAW = os.environ.get('WDA_DOWNLOADS', 'downloads')
WPP = f'{RAW}/wpp2024/data/'
OUT = sys.argv[1] if len(sys.argv) > 1 else 'docs/data'
BASE = 2023  # last year of UN estimates

meta = json.load(open(f'{OUT}/meta.json'))
events = json.load(open(f'{OUT}/events.json'))
ENTS = meta['countries'] + meta['aggs']
COUNTRIES = {c['iso'] for c in meta['countries']}
C = {e['iso']: json.load(open(f"{OUT}/c/{e['iso']}.json")) for e in ENTS}


def sig(x, n=4):
    x = float(x)
    if x == 0 or not math.isfinite(x):
        return 0
    d = n - int(math.floor(math.log10(abs(x)))) - 1
    v = round(x, d)
    return int(v) if d <= 0 else v


def series(iso, ind, y0, y1):
    s = C[iso]['s'].get(ind)
    if not s:
        return None
    out = []
    for y in range(y0, y1 + 1):
        i = y - s['y0']
        out.append(s['v'][i] if 0 <= i < len(s['v']) else None)
    return out


def rd(name):
    df = list(pyreadr.read_r(WPP + name + '.rda').values())[0]
    df['year'] = df['year'].astype(int)
    df['age'] = df['age'].astype(int)
    return df


# =====================================================================
# 1. What-if simulator inputs (single-year cohort-component model)
# =====================================================================
code2iso = {e['m49']: e['iso'] for e in ENTS}
pop = rd('popAge1dt'); pop = pop[pop.year == BASE]
mx = rd('mx1dt'); mx = mx[mx.year == BASE]
fx = rd('percentASFR1dt'); fx = fx[fx.year == BASE]
mg = rd('migprojAge1dt'); mg = mg[mg.year == BASE + 1]


def by_age(df, code, col, ages):
    d = df[df.country_code == code].set_index('age')[col]
    return np.array([float(d.get(a, 0.0)) for a in ages])


AGES = list(range(101))
FAGES = list(range(10, 55))
# pooled age pattern of migration (all countries, absolute values) for places with almost no net migration
pool_m = np.zeros(101); pool_f = np.zeros(101)
for code in mg.country_code.unique():
    if code in code2iso and code2iso[code] in COUNTRIES:
        pool_m += np.abs(by_age(mg, code, 'migM', AGES)); pool_f += np.abs(by_age(mg, code, 'migF', AGES))
pool_t = pool_m.sum() + pool_f.sum()
pool_m /= pool_t; pool_f /= pool_t


def a0(m0, female):
    # Coale-Demeny separation factor for age 0 (Preston, Heuveline & Guillot 2001, table 3.3)
    if female:
        return 0.35 if m0 >= 0.107 else 0.053 + 2.8 * m0
    return 0.33 if m0 >= 0.107 else 0.045 + 2.684 * m0


def life_table(m, k, female):
    m = m * k
    l = np.empty(102); L = np.empty(101); l[0] = 1.0
    for x in range(100):
        a = a0(m[0], female) if x == 0 else 0.5
        q = min(1.0, m[x] / (1 + (1 - a) * m[x]))
        l[x + 1] = l[x] * (1 - q)
        L[x] = l[x + 1] + a * (l[x] - l[x + 1])
    L[100] = l[100] / m[100] if m[100] > 0 else l[100] * 5
    T = np.cumsum(L[::-1])[::-1]
    return L, T


def e0_both(inp, k):
    Lm, Tm = life_table(inp['mxM'], k, False); Lf, Tf = life_table(inp['mxF'], k, True)
    s = inp['srb']
    return (s * Tm[0] + 100 * Tf[0]) / (100 + s)


def solve_k(inp, target):
    lo, hi = math.log(0.005), math.log(40)  # e0 falls as k rises
    for _ in range(50):
        mid = (lo + hi) / 2
        if e0_both(inp, math.exp(mid)) > target:
            lo = mid
        else:
            hi = mid
    return math.exp((lo + hi) / 2)


def project(inp, tfr_path, e0_path, mig_path):
    """tfr_path/e0_path/mig_path: functions of year (mig in thousands, given last total)."""
    Pm, Pf = inp['pm'].copy(), inp['pf'].copy()
    s = inp['srb']; sm, sf = s / (100 + s), 100 / (100 + s)
    e0m1 = e0_both(inp, 1.0)
    tot = {BASE: Pm.sum() + Pf.sum()}
    kc = {}
    for t in range(BASE + 1, 2101):
        tgt = round(e0m1 + (e0_path(t) - inp['e0un']), 3)
        if tgt not in kc:
            kc[tgt] = 1.0 if abs(tgt - e0m1) < 1e-9 else solve_k(inp, tgt)
        k = kc[tgt]
        Lm, Tm = life_table(inp['mxM'], k, False); Lf, Tf = life_table(inp['mxF'], k, True)
        nm, nf = np.empty(101), np.empty(101)
        nm[1:100] = Pm[:99] * Lm[1:100] / Lm[:99]; nf[1:100] = Pf[:99] * Lf[1:100] / Lf[:99]
        nm[100] = (Pm[99] + Pm[100]) * Tm[100] / Tm[99]; nf[100] = (Pf[99] + Pf[100]) * Tf[100] / Tf[99]
        B = tfr_path(t) * float(np.sum(inp['pat'] * (Pf[10:55] + nf[10:55]) / 2))
        nm[0] = B * sm * Lm[0]; nf[0] = B * sf * Lf[0]
        N = mig_path(t, Pm.sum() + Pf.sum())
        if N != 0:  # people moving in and out at each age: fixed turnover plus the net total spread by age
            nm += inp['cM'] + N * inp['migM']; nf += inp['cF'] + N * inp['migF']
        nm = np.maximum(0, nm); nf = np.maximum(0, nf)
        Pm, Pf = nm, nf
        tot[t] = Pm.sum() + Pf.sum()
    return tot


os.makedirs(f'{OUT}/sim', exist_ok=True)
check = []
for e in ENTS:
    iso, code = e['iso'], e['m49']
    pm = by_age(pop, code, 'popM', AGES); pf = by_age(pop, code, 'popF', AGES)
    if pm.sum() + pf.sum() <= 0:
        print('sim: no age data for', iso); continue
    mxM = by_age(mx, code, 'mxM', AGES); mxF = by_age(mx, code, 'mxF', AGES)
    pat = by_age(fx, code, 'pasfr', FAGES); pat = pat / pat.sum()
    gm, gf = by_age(mg, code, 'migM', AGES), by_age(mg, code, 'migF', AGES)
    tabs = np.abs(gm).sum() + np.abs(gf).sum()
    if tabs > 1e-5 * (pm.sum() + pf.sum()):  # enough migration in the UN data to take an age pattern from
        migM, migF = np.abs(gm) / tabs, np.abs(gf) / tabs
        # turnover: the part of the UN's 2024 migration by age that sums to zero (for example young workers
        # arriving while older ones leave), kept fixed; the net total is spread with the shape above
        n24 = gm.sum() + gf.sum()
        cM, cF = gm - n24 * migM, gf - n24 * migF
    else:
        migM, migF = pool_m.copy(), pool_f.copy()
        cM, cF = np.zeros(101), np.zeros(101)
    srb = series(iso, 'srb', BASE, BASE)[0] or 105.0
    tfr0 = series(iso, 'tfr', BASE, BASE)[0]; e0un = series(iso, 'lex', BASE, BASE)[0]
    out = dict(iso=iso, y=BASE, srb=srb, pm=[sig(v) for v in pm], pf=[sig(v) for v in pf],
               mxM=[sig(v) for v in mxM], mxF=[sig(v) for v in mxF], pat=[round(float(v), 5) for v in pat],
               migM=[sig(v, 3) for v in migM], migF=[sig(v, 3) for v in migF],
               cM=[sig(v, 3) for v in cM], cF=[sig(v, 3) for v in cF])
    json.dump(out, open(f'{OUT}/sim/{iso}.json', 'w'), separators=(',', ':'))
    # engine check: follow the UN's own fertility, life expectancy and migration path
    inp = dict(pm=np.array(out['pm'], float), pf=np.array(out['pf'], float), mxM=np.array(out['mxM'], float),
               mxF=np.array(out['mxF'], float), pat=np.array(out['pat'], float), migM=np.array(out['migM'], float),
               migF=np.array(out['migF'], float), cM=np.array(out['cM'], float), cF=np.array(out['cF'], float),
               srb=srb, e0un=e0un)
    tfr = series(iso, 'tfr', BASE, 2100); lex = series(iso, 'lex', BASE, 2100); nmg = series(iso, 'netmig', BASE, 2100)
    un = series(iso, 'pop', BASE, 2100)
    if None in tfr or None in lex or None in nmg or None in un:
        continue
    tot = project(inp, lambda t: tfr[t - BASE], lambda t: lex[t - BASE], lambda t, P: nmg[t - BASE] / 1000)
    check.append((iso, (tot[2050] * 1000 / un[2050 - BASE] - 1) * 100, (tot[2100] * 1000 / un[2100 - BASE] - 1) * 100))
cc = [c for c in check if c[0] in COUNTRIES and series(c[0], 'pop', BASE, BASE)[0] >= 1e6]
err50 = float(np.median([abs(c[1]) for c in cc])); err100 = float(np.median([abs(c[2]) for c in cc]))
w = [c for c in check if c[0] == 'WLD'][0]
print(f'sim engine check, countries 1m+ (n={len(cc)}): median |error| 2050 {err50:.1f}%, 2100 {err100:.1f}%; world 2050 {w[1]:+.1f}% 2100 {w[2]:+.1f}%')
worst = sorted(cc, key=lambda c: -abs(c[2]))[:6]
print('  largest 2100 gaps:', [(c[0], round(c[2], 1)) for c in worst])
SIM = dict(n=len(cc), med50=round(err50, 1), med100=round(err100, 1), w50=round(w[1], 1), w100=round(w[2], 1),
           within5=sum(1 for c in cc if abs(c[2]) <= 5), within10=sum(1 for c in cc if abs(c[2]) <= 10))

# =====================================================================
# 2. Crisis detector: unusual drops in life expectancy, 1950-2023
# =====================================================================
Z, DROP = -4.0, 1.0   # robust z-score threshold and minimum one-year fall (years of life expectancy)
YRS = list(range(1950, BASE + 1))


def ev_match(iso, s, e):
    """The History entry for the same place and years, if any. Long entries (wars that ran for over a decade)
    only match crises in their first years, and worldwide entries (a pandemic) only crises that begin with them."""
    found = []
    for ev in events:
        if ev['cat'] not in ('war', 'disease', 'famine', 'economic'):
            continue
        a, b = ev['y']
        if b < s - 1 or a > e + 1:
            continue
        if ev['iso']:
            if iso not in ev['iso'] or (b - a > 10 and s > a + 2):
                continue
        elif b - a > 5 or not a <= s <= a + 1:
            continue
        found.append((0 if ev['iso'] else 1, abs(s - a), ev))
    return min(found, key=lambda q: q[:2])[2] if found else None


episodes, sens = [], {}
for iso in sorted(COUNTRIES):
    v = series(iso, 'lex', 1950, BASE)
    if not v or None in v:
        continue
    v = np.array(v, float); d = np.diff(v)
    med = float(np.median(d)); sd = 1.4826 * float(np.median(np.abs(d - med))) + 0.05
    z = (d - med) / sd
    for zt in (-4, -6, -8):
        sens[zt] = sens.get(zt, 0) + int(np.sum((z <= zt) & (d <= -DROP)))
    flag = [YRS[i + 1] for i in range(len(d)) if z[i] <= Z and d[i] <= -DROP]
    groups = []
    for y in flag:
        if groups and y - groups[-1][-1] == 1:
            groups[-1].append(y)
        else:
            groups.append([y])
    for g in groups:
        s, e = g[0], g[-1]
        pre = v[s - 1 - 1950]
        win = v[s - 1950:e - 1950 + 2] if e < BASE else v[s - 1950:]
        tr_i = int(np.argmin(win)); trough_y = s + tr_i; trough = float(win[tr_i])
        rec = next((y for y in range(trough_y + 1, BASE + 1) if v[y - 1950] >= pre), None)
        ev = ev_match(iso, s, e)
        episodes.append(dict(iso=iso, s=s, e=e, pre=round(float(pre), 1), low=round(trough, 1), ly=trough_y,
                             drop=round(float(pre - trough), 1), zmin=round(float(z[s - 1951:e - 1950].min()), 1),
                             rec=rec, ev=ev['id'] if ev else None, evt=ev['t'] if ev else None, evg=bool(ev and not ev['iso'])))
episodes.sort(key=lambda x: -x['drop'])
per_year = {y: 0 for y in range(1951, BASE + 1)}
for ep in episodes:
    for y in range(ep['s'], ep['e'] + 1):
        per_year[y] += 1
n_ev = sum(1 for ep in episodes if ep['ev'])
covid = [ep for ep in episodes if ep['s'] >= 2020 and ep['s'] <= 2021]
print(f'crises: {len(episodes)} episodes in {len({ep["iso"] for ep in episodes})} countries; {n_ev} match a History entry; '
      f'{len(covid)} start in 2020-21; flagged years by threshold {sens}')
print('  largest:', [(ep['iso'], ep['s'], ep['drop']) for ep in episodes[:10]])
CRISIS = dict(z=Z, drop=DROP, sens={str(k): v for k, v in sens.items()}, eps=episodes,
              per_year=[per_year[y] for y in range(1951, BASE + 1)], y0=1951,
              n=len(episodes), nc=len({ep['iso'] for ep in episodes}), nev=n_ev, ncovid=len(covid))

# =====================================================================
# 3. Generation echoes in births: periodogram tested against red noise, 1950-2023
# =====================================================================
# Births are detrended (quadratic in log births), tapered with a Hann window, and their power is computed at
# periods of 12 to 60 years. A rhythm counts only if its peak, between 20 and 40 years, is stronger than the
# strongest peak in that band in at least 95% of 2,000 random "red noise" series (AR(1)) with the same
# year-to-year persistence, detrended the same way. Testing the whole band at once avoids picking the best of many periods.
rng = np.random.default_rng(20241)
n = BASE - 1950 + 1; tt = np.arange(n) - (n - 1) / 2
Xq = np.vstack([np.ones(n), tt, tt * tt]).T; Hres = np.eye(n) - Xq @ np.linalg.pinv(Xq)
hann = np.hanning(n)
PERIODS = np.arange(12, 61); BAND = (PERIODS >= 20) & (PERIODS <= 40)
Edft = np.exp(-2j * np.pi * np.outer(1 / PERIODS, np.arange(n)))
NS = 2000


def pgram(R):
    Zr = (R - R.mean(1, keepdims=True)) * hann
    return np.abs(Zr @ Edft.T) ** 2 / (Zr ** 2).sum(1, keepdims=True)


echo = {}
for iso in sorted(COUNTRIES):
    bth = series(iso, 'births', 1950, BASE)
    if not bth or None in bth or min(bth) <= 0:
        continue
    x = np.log(np.array(bth, float)); r = Hres @ x
    if r.std() < 1e-5:
        continue
    phi = float(min(0.995, max(0.0, np.corrcoef(r[:-1], r[1:])[0, 1])))
    e = rng.standard_normal((NS, n + 100)); sim = np.zeros_like(e)
    for k in range(1, n + 100):
        sim[:, k] = phi * sim[:, k - 1] + e[:, k]
    Ss = pgram((Hres @ sim[:, 100:].T).T); bg = Ss.mean(0)
    ratio = pgram(r[None, :])[0] / bg
    nullmax = (Ss / bg)[:, BAND].max(1)
    i = int(np.argmax(np.where(BAND, ratio, -1))); pk = int(PERIODS[i])
    pval = float((np.sum(nullmax >= ratio[i]) + 1) / (NS + 1))
    inner = bool(ratio[i] > ratio[i - 1] and ratio[i] > ratio[i + 1])
    # least-squares sine wave at the peak period, for drawing
    cs = np.vstack([np.cos(2 * np.pi * np.arange(n) / pk), np.sin(2 * np.pi * np.arange(n) / pk)]).T
    ab = np.linalg.lstsq(cs, r - r.mean(), rcond=None)[0]
    echo[iso] = dict(p=pk, pv=round(pval, 3), inner=inner, phi=round(phi, 3), thr=round(float(np.quantile(nullmax, 0.95)), 2),
                     amp=round(float(np.hypot(*ab)) * 100, 1), ab=[round(float(q), 5) for q in ab],
                     wave=[round(float(q) * 100, 1) for q in r], sp=[round(float(q), 2) for q in ratio])
big = [i for i in echo if (series(i, 'pop', BASE, BASE)[0] or 0) >= 1e6]
clear = sorted([i for i in big if echo[i]['pv'] <= 0.05 and echo[i]['inner']], key=lambda i: echo[i]['pv'])
border = sorted([i for i in big if 0.05 < echo[i]['pv'] <= 0.10 and echo[i]['inner']], key=lambda i: echo[i]['pv'])
print(f'echoes: {len(echo)} countries; 1m+: {len(big)}; clear (p<=0.05): {len(clear)}', [(i, echo[i]['p'], echo[i]['pv']) for i in clear],
      f'; borderline: {len(border)}', [(i, echo[i]['p'], echo[i]['pv']) for i in border])
ECHO = dict(periods=PERIODS.tolist(), c=echo, y0=1950, y1=BASE, nbig=len(big), clear=clear, border=border, ns=NS)

# =====================================================================
# 4. Speed of the fertility transition (S-curve fitted by least squares), 1800-2023
# =====================================================================
Y = np.arange(1800, BASE + 1)
T0 = np.arange(1800, 2031, 1.0)
W = np.arange(1.0, 60.01, 0.25)
trans = {}
for iso in sorted(COUNTRIES):
    v = series(iso, 'tfr', 1800, BASE)
    if not v:
        continue
    yy = np.array([y for y, q in zip(Y, v) if q is not None], float)
    vv = np.array([q for q in v if q is not None], float)
    if len(vv) < 60:
        continue
    peak_i = int(np.argmax(vv)); peak, peak_y = float(vv[peak_i]), int(yy[peak_i])
    now = float(vv[-1])
    # all candidate curves at once: s(t) = 1 / (1 + exp((t - t0) / w)); TFR = lo + (hi - lo) s
    best = None
    for w in W:
        S = 1 / (1 + np.exp((yy[None, :] - T0[:, None]) / w))          # (nt0, n)
        sm, s2 = S.mean(1), (S * S).mean(1); vm = vv.mean(); sv = (S * vv[None, :]).mean(1)
        var = s2 - sm ** 2
        amp = np.where(var > 1e-9, (sv - sm * vm) / np.where(var > 1e-9, var, 1), 0)   # hi - lo
        lo = vm - amp * sm
        sse = ((lo[:, None] + amp[:, None] * S - vv[None, :]) ** 2).sum(1)
        sse = np.where(amp > 0, sse, np.inf)
        i = int(np.argmin(sse))
        if best is None or sse[i] < best[0]:
            best = (float(sse[i]), float(T0[i]), float(w), float(lo[i]), float(lo[i] + amp[i]))
    sse, t0, w, lo, hi = best
    r2 = 1 - sse / float(((vv - vv.mean()) ** 2).sum())
    start, end = t0 - math.log(9) * w, t0 + math.log(9) * w      # 10% and 90% of the fitted fall
    if hi - lo >= 1.5 and r2 >= 0.8 and end <= BASE and now <= lo + 0.25 * (hi - lo) + 0.3 and w < 59:
        status = 'done' if lo <= 2.6 else 'stalled'   # levelled off well above two children per woman
    elif peak - now >= 0.5 and now > 2.1:
        status = 'under way'
    elif now <= 2.1 and peak - now >= 1.5:
        status = 'irregular'   # fell, but not along one S-shaped path
    else:
        status = 'not started'
    trans[iso] = dict(st=status, t0=round(t0, 1), w=round(w, 2), lo=round(lo, 2), hi=round(hi, 2), r2=round(r2, 3),
                      a=round(start), b=round(end), span=round(end - start), pk=round(peak, 2), pky=peak_y, now=round(now, 2),
                      prog=round(max(0.0, min(1.0, (peak - now) / (peak - 2.1))) * 100) if peak > 2.1 else None,
                      est=bool(start < 1950), pre=bool(start < 1800))
done = [i for i in trans if trans[i]['st'] == 'done' and (series(i, 'pop', BASE, BASE)[0] or 0) >= 1e6]
mid = np.array([trans[i]['t0'] for i in done]); spn = np.array([trans[i]['span'] for i in done])
rk = lambda a: np.argsort(np.argsort(a))
rho = float(np.corrcoef(rk(mid), rk(spn))[0, 1])
early = [trans[i]['span'] for i in done if trans[i]['t0'] < 1950]; late = [trans[i]['span'] for i in done if trans[i]['t0'] >= 1980]
fast = sorted(done, key=lambda i: trans[i]['span'])
print(f'transitions: fitted {len(trans)}; done (1m+) {len(done)}, rho(midpoint, span) {rho:.2f}; median span before 1950 '
      f'{np.median(early) if early else None}, from 1980 {np.median(late) if late else None}; fastest {[(i, trans[i]["span"]) for i in fast[:8]]}; '
      f'slowest {[(i, trans[i]["span"]) for i in fast[-5:]]}; status counts {pd.Series([t["st"] for t in trans.values()]).value_counts().to_dict()}')
TRANS = dict(c=trans, rho=round(rho, 2), n=len(done), med_early=float(np.median(early)) if early else None,
             n_early=len(early), med_late=float(np.median(late)) if late else None, n_late=len(late))

json.dump(dict(built=meta.get('built'), sim=SIM, crisis=CRISIS, echo=ECHO, trans=TRANS),
          open(f'{OUT}/analysis.json', 'w'), separators=(',', ':'), ensure_ascii=False)
print('analysis.json', os.path.getsize(f'{OUT}/analysis.json') // 1024, 'KB; sim files', len(os.listdir(f'{OUT}/sim')))
