/* Analysis view: what-if population simulator, crisis detector, generation echoes, fertility transition speed.
   The simulator runs in the browser; the other three are computed at build time by build/analysis.py. */
(function (A) {
  const d3 = window.d3;
  const BASE = 2023, END = 2100;
  const MODEL = 'var(--c7)';
  A.analysisData = () => A.once('analysis', () => A.fetchJSON('data/analysis.json'));
  const simCache = {};
  const loadSim = iso => { if (!simCache[iso]) simCache[iso] = A.fetchJSON('data/sim/' + iso + '.json').catch(e => { delete simCache[iso]; throw e; }); return simCache[iso]; };
  A.loadSim = loadSim;

  /* =================== cohort-component engine (mirrors build/analysis.py) =================== */
  const a0 = (m0, fem) => fem ? (m0 >= 0.107 ? 0.35 : 0.053 + 2.8 * m0) : (m0 >= 0.107 ? 0.33 : 0.045 + 2.684 * m0);
  function lifeTable(mx, k, fem) {
    const L = new Float64Array(101), T = new Float64Array(101), lx = new Float64Array(101);
    const m0 = mx[0] * k; let l = 1;
    for (let x = 0; x < 100; x++) {
      lx[x] = l;
      const m = mx[x] * k, a = x === 0 ? a0(m0, fem) : 0.5;
      const q = Math.min(1, m / (1 + (1 - a) * m)), l1 = l * (1 - q);
      L[x] = l1 + a * (l - l1); l = l1;
    }
    const m100 = mx[100] * k; L[100] = m100 > 0 ? l / m100 : l * 5; lx[100] = l;
    let s = 0; for (let x = 100; x >= 0; x--) { s += L[x]; T[x] = s; }
    return { L, T, lx };
  }
  A.lifeTable = lifeTable; // also used by the Tools page (remaining life expectancy)
  const e0Both = (inp, k) => (inp.srb * lifeTable(inp.mxM, k, false).T[0] + 100 * lifeTable(inp.mxF, k, true).T[0]) / (100 + inp.srb);
  function solveK(inp, target) {
    let lo = Math.log(0.005), hi = Math.log(40);
    for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (e0Both(inp, Math.exp(mid)) > target) lo = mid; else hi = mid; }
    return Math.exp((lo + hi) / 2);
  }
  /* sc: { tfr(t), e0(t), mig(t, total) } with migration in thousands per year; returns totals and age data */
  function project(inp, sc) {
    let Pm = Float64Array.from(inp.pm), Pf = Float64Array.from(inp.pf);
    const s = inp.srb, sm = s / (100 + s), sf = 100 / (100 + s);
    const e0m1 = inp.e0m1 != null ? inp.e0m1 : (inp.e0m1 = e0Both(inp, 1));
    const tot = { [BASE]: sum(Pm) + sum(Pf) }, ages = { [BASE]: [Pm, Pf] }, kc = {}, k2100 = { k: 1, tfr: 0 };
    for (let t = BASE + 1; t <= END; t++) {
      const tgt = Math.round((e0m1 + (sc.e0(t) - inp.e0un)) * 1000) / 1000;
      if (!(tgt in kc)) kc[tgt] = Math.abs(tgt - e0m1) < 1e-9 ? 1 : solveK(inp, tgt);
      const k = kc[tgt];
      const M = lifeTable(inp.mxM, k, false), F = lifeTable(inp.mxF, k, true);
      const nm = new Float64Array(101), nf = new Float64Array(101);
      for (let x = 1; x < 100; x++) { nm[x] = Pm[x - 1] * M.L[x] / M.L[x - 1]; nf[x] = Pf[x - 1] * F.L[x] / F.L[x - 1]; }
      nm[100] = (Pm[99] + Pm[100]) * M.T[100] / M.T[99]; nf[100] = (Pf[99] + Pf[100]) * F.T[100] / F.T[99];
      const tfr = sc.tfr(t); let B = 0;
      for (let x = 10; x <= 54; x++) B += inp.pat[x - 10] * (Pf[x] + nf[x]) / 2;
      B *= tfr;
      nm[0] = B * sm * M.L[0]; nf[0] = B * sf * F.L[0];
      const N = sc.mig(t, sum(Pm) + sum(Pf));
      for (let x = 0; x <= 100; x++) {
        if (N !== 0) { nm[x] += inp.cM[x] + N * inp.migM[x]; nf[x] += inp.cF[x] + N * inp.migF[x]; }
        if (nm[x] < 0) nm[x] = 0; if (nf[x] < 0) nf[x] = 0;
      }
      Pm = nm; Pf = nf; tot[t] = sum(Pm) + sum(Pf); ages[t] = [Pm, Pf];
      if (t === END) { k2100.k = k; k2100.tfr = tfr; }
    }
    return { tot, ages, k2100 };
  }
  function sum(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
  /* the long run: female Leslie matrix (birth-flow), dominant eigenvalue from the Euler-Lotka equation */
  function longRun(inp, tfr, k) {
    const Lf = lifeTable(inp.mxF, k, true).L, Lm = lifeTable(inp.mxM, k, false).L;
    const ff = 100 / (100 + inp.srb), fm = inp.srb / (100 + inp.srb);
    const asfr = x => x >= 10 && x <= 54 ? tfr * inp.pat[x - 10] : 0;
    const F = [], ls = [1];
    for (let x = 0; x < 99; x++) { const S = Lf[x + 1] / Lf[x]; F.push(ff * Lf[0] * (asfr(x) + asfr(x + 1) * S) / 2); ls.push(ls[x] * S); }
    const phi = lam => { let s = 0; for (let x = 0; x < 99; x++) s += F[x] * ls[x] * Math.pow(lam, -(x + 1)); return s; };
    const R0 = phi(1);
    let lo = 0.3, hi = 2;
    for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (phi(mid) > 1) lo = mid; else hi = mid; }
    const lam = (lo + hi) / 2, r = Math.log(lam);
    let mean = 0, w = 0; for (let x = 0; x < 99; x++) { const v = F[x] * ls[x] * Math.pow(lam, -(x + 1)); mean += (x + 1) * v; w += v; }
    // stable population: people aged x in proportion to survivors L(x) discounted by growth, both sexes
    const c = []; for (let x = 0; x <= 100; x++) c.push((ff * Lf[x] + fm * Lm[x]) * Math.pow(lam, -x));
    const T = sum(c); let acc = 0, med = null; for (let x = 0; x <= 100; x++) { if (med == null && acc + c[x] >= T / 2) med = x + (T / 2 - acc) / c[x]; acc += c[x]; }
    return { R0, r, gen: w ? mean / w : null, u15: sum(c.slice(0, 15)) / T * 100, o65: sum(c.slice(65)) / T * 100, med };
  }
  function ageStats(Pm, Pf) {
    const t = []; for (let x = 0; x <= 100; x++) t.push(Pm[x] + Pf[x]);
    const T = sum(t); let acc = 0, med = null; for (let x = 0; x <= 100; x++) { if (med == null && acc + t[x] >= T / 2) med = x + (T / 2 - acc) / t[x]; acc += t[x]; }
    return { med, o65: sum(t.slice(65)) / T * 100, u15: sum(t.slice(0, 15)) / T * 100 };
  }
  const groups5 = a => { const g = []; for (let i = 0; i < 20; i++) { let s = 0; for (let x = i * 5; x < i * 5 + 5; x++) s += a[x]; g.push(s); } g.push(a[100]); return g; };

  /* =================== small helpers =================== */
  const fmtPop = v => A.bigLong(v);
  const pv = p => p < 0.001 ? '< 0.001' : p.toFixed(3);
  function bars(el, opts) {
    // simple column chart: opts.x (labels), opts.v (values), opts.tip(i)
    el.classList.add('chart'); el.textContent = '';
    const svg = d3.select(el).append('svg');
    let W = 0;
    const draw = () => {
      if (!W) return;
      const H = opts.height || 220, m = { t: 12, r: 10, b: 26, l: 38 };
      svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H); svg.selectAll('*').remove();
      const x = d3.scaleBand().domain(opts.x).range([m.l, W - m.r]).paddingInner(0.15);
      const y = d3.scaleLinear().domain([0, d3.max(opts.v) || 1]).nice().range([H - m.b, m.t]);
      svg.append('g').attr('class', 'gridl').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickSize(-(W - m.l - m.r)).tickFormat(''));
      svg.append('g').attr('class', 'ax').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickSize(0).tickPadding(6)).select('.domain').remove();
      svg.append('g').attr('class', 'ax').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickValues(opts.x.filter(v => v % (W < 560 ? 20 : 10) === 0)).tickSizeOuter(0));
      svg.append('g').selectAll('rect').data(opts.v).join('rect').attr('x', (v, i) => x(opts.x[i])).attr('width', x.bandwidth()).attr('y', v => y(v)).attr('height', v => y(0) - y(v))
        .attr('fill', (v, i) => opts.color ? opts.color(i) : 'var(--c8)').attr('rx', 1)
        .on('pointermove', (ev, v) => { const i = opts.v.indexOf(v); A.tipShow(ev, opts.tip(i, ev)); })
        .on('pointerleave', A.tipHide);
      // invisible hit areas so thin or empty years still show a tooltip
      svg.append('g').selectAll('rect').data(opts.x).join('rect').attr('x', d => x(d)).attr('width', x.step()).attr('y', m.t).attr('height', H - m.t - m.b).attr('fill', 'transparent')
        .on('pointermove', (ev, d) => A.tipShow(ev, opts.tip(opts.x.indexOf(d), ev))).on('pointerleave', A.tipHide);
    };
    const ro = new ResizeObserver(() => { const w = el.clientWidth; if (w && Math.abs(w - W) > 2) { W = w; draw(); } }); ro.observe(el);
  }

  /* =================== the view =================== */
  A.renderAnalysis = async function (root, arg) {
    const [an] = await Promise.all([A.analysisData()]);
    let iso = (arg || '').toUpperCase();
    if (!A.ents[iso]) iso = 'JPN';
    const S = an.sim, CR = an.crisis, EC = an.echo, TR = an.trans;
    const nClear = EC.clear.length, expect = Math.round(EC.nbig * 0.05);
    root.innerHTML = `
    <div class="hero band"><div class="wrap">
      <h1>Models and detectors built on the atlas's data</h1>
      <p class="lede muted">Four tools that go beyond the published numbers: a population simulator you can steer, a detector that finds demographic crises, a test for generation-long echoes in births, and a measure of how fast fertility fell. All of them run on the UN and Gapminder data used everywhere else on this site. Their results are <b>model results</b>, calculated here, and are never mixed into the data series.</p>
      <div class="row" style="margin-top:14px"><label class="small" for="a-iso" style="color:var(--onDeepMuted)">Country or region</label><select id="a-iso">${A.entOptions(iso, true)}</select>
        <a class="btn" href="#a-sim" data-go="a-sim">Simulator</a><a class="btn" href="#a-crisis" data-go="a-crisis">Crises</a><a class="btn" href="#a-echo" data-go="a-echo">Echoes</a><a class="btn" href="#a-trans" data-go="a-trans">Fertility fall</a></div>
    </div></div>

    <section class="band" id="a-sim"><div class="wrap">
      <span class="tier mod">Model result</span>
      <h2 style="margin-top:8px">What if? A population simulator</h2>
      <p class="intro">Start from the population of <b class="a-name"></b> by age and sex in 2023 and move it forward one year at a time: people age and some die, women have children, migrants arrive or leave. Change fertility, life expectancy or migration and see what follows. This is the cohort-component method demographers use, in simplified form.</p>
      <div class="simgrid">
        <div class="card simctl">
          <div class="filters" id="s-pre" role="group" aria-label="Scenario presets">
            <button type="button" data-p="today" aria-pressed="true">2023 rates continue</button>
            <button type="button" data-p="un" aria-pressed="false">UN assumptions</button>
            <button type="button" data-p="repl" aria-pressed="false">2.1 children</button>
            <button type="button" data-p="nomig" aria-pressed="false">No migration</button>
          </div>
          <div class="srow"><div class="sh"><label for="s-tfr">Children per woman</label><b id="s-tfr-v" class="num"></b></div>
            <div class="range"><div class="track"><b class="t-obs" style="width:100%"></b></div><input type="range" id="s-tfr" min="0.5" max="8" step="0.05"></div><div class="tiny muted" id="s-tfr-n"></div></div>
          <div class="srow"><div class="sh"><label for="s-e0">Life expectancy at birth</label><b id="s-e0-v" class="num"></b></div>
            <div class="range"><div class="track"><b class="t-obs" style="width:100%"></b></div><input type="range" id="s-e0" min="30" max="95" step="0.5"></div><div class="tiny muted" id="s-e0-n"></div></div>
          <div class="srow"><div class="sh"><label for="s-mig">Net migration per 1,000 people a year</label><b id="s-mig-v" class="num"></b></div>
            <div class="range"><div class="track"><b class="t-obs" style="width:100%"></b></div><input type="range" id="s-mig" min="-20" max="20" step="0.5"></div><div class="tiny muted" id="s-mig-n"></div></div>
          <p class="tiny muted" style="margin:6px 0 0">A slider holds its value from 2024 to 2100. "UN assumptions" follows the UN's own year-by-year path for all three instead.</p>
        </div>
        <div>
          <div class="stats" id="s-stats"></div>
          <div id="s-chart" style="margin-top:12px"></div>
          <div class="keyrow"><span><i style="border-top-style:solid"></i>UN estimates</span><span><i style="border-top-style:dashed"></i>UN medium projection, with its 95% range</span><span><i style="border-top:3px solid ${MODEL}"></i>Your scenario (model)</span></div>
        </div>
      </div>
      <div class="grid g2" style="margin-top:22px">
        <div><div class="row" style="justify-content:space-between"><h3 style="margin:0">Age structure in <span id="s-py-y">2100</span></h3>
          <div class="seg" id="s-py" role="group" aria-label="Pyramid year"><button type="button" data-y="2050" aria-pressed="false">2050</button><button type="button" data-y="2075" aria-pressed="false">2075</button><button type="button" data-y="2100" aria-pressed="true">2100</button></div></div>
          <div id="s-pyr" style="margin-top:8px"></div><p class="cap">Bars: your scenario. Black outline: UN medium projection for the same year.</p></div>
        <div class="card"><h3>If these rates held for ever</h3><div id="s-long"></div><h3 style="margin-top:16px">How close is the model to the UN?</h3><div id="s-check" class="small"></div></div>
      </div>
      <details class="method"><summary>How the simulator works</summary>
        <p class="small">Inputs, all from UN World Population Prospects 2024: population by single year of age and sex in 2023, death rates by age and sex in 2023, the age pattern of childbearing in 2023, and the age pattern of net migration the UN projects for 2024. Each year the model ages everyone by one year using a life table built from the death rates (a Coale–Demeny factor for deaths in the first year of life), adds births from the fertility rate applied to women aged 10 to 54, splits births by the 2023 sex ratio at birth, and adds net migrants by age. A life-expectancy setting is reached by raising or lowering death rates at all ages by the same proportion. Migrants follow the UN's age pattern: a fixed turnover (in some countries young workers arrive while older ones leave) plus the net total spread by age; with net migration at zero, nobody moves.</p>
        <p class="small">The ages at which women have children, the shape of mortality by age and the age pattern of migration stay as they were in 2023, while the UN lets all three shift. That is why the model and the UN differ a little even with the UN's own assumptions: across ${S.n} countries of over a million people, the median gap is ${S.med50}% in 2050 and ${S.med100}% in 2100 (world: ${A.signed(S.w100, 1)}% in 2100); ${S.within5} of ${S.n} are within 5% in 2100. The largest gaps are in Gulf states, where migration dominates.</p>
        <p class="small">"For ever" uses the female projection matrix (a Leslie matrix) with the scenario's 2100 rates and no migration. Its dominant eigenvalue gives the long-run growth rate, and its eigenvector the stable age structure that any starting population converges to. References: P. H. Leslie (1945), <i>Biometrika</i> 33; S. Preston, P. Heuveline and M. Guillot (2001), <i>Demography: Measuring and Modeling Population Processes</i>.</p>
      </details>
    </div></section>

    <section class="band sec" id="a-crisis"><div class="wrap">
      <span class="tier mod">Calculated from UN data</span>
      <h2 style="margin-top:8px">Crisis detector: when life expectancy collapsed</h2>
      <p class="intro">A year is flagged when a country's life expectancy fell far more than it normally moves from one year to the next: by more than ${CR.drop} year, and at least ${-CR.z} times the country's own typical variation (a robust z-score that ignores the crises themselves). The detector is told nothing about wars, famines or epidemics. It then checks whether the atlas's History page already covers each crisis.</p>
      <div class="stats" id="c-stats"></div>
      <h3 style="margin-top:20px">Countries in a life-expectancy crisis, by year</h3>
      <div id="c-year"></div>
      <p class="cap">UN WPP 2024 estimates, 1951–2023. A country counts in every flagged year of an episode.</p>
      <div class="grid g2" style="margin-top:18px">
        <div><h3>The largest collapses</h3><div class="tablewrap" style="max-height:440px"><table><thead><tr><th>Country</th><th class="n">Years</th><th class="n">Fall</th><th>Back to the pre-crisis level</th></tr></thead><tbody id="c-tab"></tbody></table></div>
          <p class="cap">Fall: life expectancy before the crisis minus its lowest point, in years. Click a row to see the country.</p></div>
        <div><h3>Life expectancy in <span class="a-name"></span></h3><div id="c-chart"></div><div id="c-list"></div></div>
      </div>
      <details class="method"><summary>Method and caveats</summary>
        <p class="small">For each country the year-to-year changes in life expectancy, 1950–2023, give a median and a median absolute deviation (MAD), which crises barely move. A change is flagged when (change − median) / (1.4826 × MAD + 0.05) is ${CR.z} or lower and the fall exceeds ${CR.drop} year. Consecutive flagged years form one episode. Raising or lowering the threshold changes how many years are flagged: ${CR.sens['-4']} at −4, ${CR.sens['-6']} at −6, ${CR.sens['-8']} at −8. Matching with History entries uses the place and the years only; a worldwide entry such as the COVID-19 pandemic is matched to crises that begin in its first two years and is labelled "same years as", because the timing alone cannot say what caused a crisis.</p>
        <p class="small">The detector reports what the UN series says. For countries with little registration data, crisis years are the UN's own estimates; a few spikes, such as several in the Central African Republic, are very large and poorly documented, so check the UN's notes before quoting a single year.</p>
      </details>
    </div></section>

    <section class="band sec" id="a-echo"><div class="wrap">
      <span class="tier mod">Calculated from UN data</span>
      <h2 style="margin-top:8px">Generation echoes in births</h2>
      <p class="intro">A baby boom, or a hole in births from a war or a famine, returns about one generation later, when those children have children of their own. Spectral analysis looks for such a rhythm in each country's births since 1950, and a test against random fluctuations says whether it is stronger than chance.</p>
      <p class="note">${nClear} of ${EC.nbig} countries with over a million people show a rhythm of 20 to 40 years that is stronger than chance at the 5% level, and ${EC.border.length} more are borderline (5–10%). By luck alone about ${expect} would pass the 5% test, so a single result is a pointer, not proof; the pattern is most convincing where a known event started the wave.</p>
      <div class="grid g2" style="margin-top:16px">
        <div><h3>Births in <span class="a-name"></span>: above or below the long-run trend</h3><div id="e-wave"></div><div class="keyrow"><span><i style="border-top-color:var(--c1)"></i>Births, % above or below trend (UN estimates)</span><span><i style="border-top:3px solid ${MODEL}"></i>Fitted cycle at the peak period (model)</span></div><p class="cap" id="e-cap"></p></div>
        <div><h3>Strength of each rhythm</h3><div id="e-spec"></div><p class="cap">Power at each period, relative to random fluctuations with the same year-to-year persistence (1 = typical of chance). A peak above the dashed line, between 20 and 40 years, is stronger than chance at the 5% level.</p></div>
      </div>
      <h3 style="margin-top:18px">Countries with a clear or borderline echo</h3>
      <div class="tablewrap" style="max-height:360px"><table><thead><tr><th>Country</th><th class="n">Period</th><th class="n">Size of swing</th><th class="n">p-value</th><th>Result</th></tr></thead><tbody id="e-tab"></tbody></table></div>
      <details class="method"><summary>Method and caveats</summary>
        <p class="small">Log births 1950–2023 are detrended with a quadratic fitted by least squares, tapered with a Hann window, and their power is computed at periods of 12 to 60 years (a periodogram). The test compares the highest peak between 20 and 40 years with the highest peak in the same band of ${EC.ns.toLocaleString('en-US')} random AR(1) series that have the country's year-to-year persistence and are detrended the same way; the p-value is the share of random series with a peak as strong. "Size of swing" is the amplitude of the fitted cycle. With only 74 years, a 25-year rhythm repeats about three times, so periods are approximate (±3 years or so). UN births for countries without full registration are partly modelled and smooth, which can hide echoes; in countries with heavy migration, swings in migration can produce waves too.</p>
      </details>
    </div></section>

    <section class="band sec" id="a-trans"><div class="wrap">
      <span class="tier mod">Calculated from UN and Gapminder data</span>
      <h2 style="margin-top:8px">How fast did fertility fall?</h2>
      <p class="intro">Almost every country has gone, or is going, from large families to small ones. Fitting an S-shaped curve to each country's fertility since 1800 measures when the fall happened and how long it took: the years from 10% to 90% of the way down.</p>
      <div class="stats" id="t-stats"></div>
      <div class="grid g2" style="margin-top:18px">
        <div><h3>Later transitions were faster</h3><div id="t-sc"></div><div class="keyrow" id="t-leg"></div><p class="cap">Each bubble is a country of over a million people whose fall is complete, sized by population. Click one to see its curve.</p></div>
        <div><h3>Fertility in <span class="a-name"></span></h3><div id="t-chart"></div><div class="keyrow"><span><i style="border-top-style:dotted;border-top-width:3px"></i>Historical estimate (Gapminder)</span><span><i style="border-top-style:solid"></i>UN estimates</span><span><i style="border-top:3px solid ${MODEL}"></i>Fitted S-curve (model)</span></div><p class="small" id="t-text"></p></div>
      </div>
      <div class="grid g2" style="margin-top:18px"><div><h3>Fastest falls</h3><div id="t-fast"></div></div><div><h3>Slowest falls</h3><div id="t-slow"></div></div></div>
      <p class="cap">Years from 10% to 90% of the fitted fall, countries over a million people. Falls that began before 1950 rest on historical estimates.</p>
      <details class="method"><summary>Method and caveats</summary>
        <p class="small">For each country, fertility (births per woman) from 1800 to 2023 is fitted by least squares with a four-parameter logistic curve, TFR(t) = low + (high − low) / (1 + exp((t − midpoint) / w)), searching the midpoint and w on a grid and solving for the two levels exactly. The fall takes 2 × ln 9 × w years from 10% to 90%. A fall counts as complete when the curve fits well (R² of at least 0.8), drops at least 1.5 children, has reached 90% by 2023, and levels off at 2.6 children or fewer; one that levels off higher is shown as stalled. Before 1950 the data are Gapminder reconstructions, often interpolated, so early transitions are less certain; for some, such as the United States, the fall was already under way in 1800, so their length is a lower bound. Baby booms and recent rebounds are not part of an S-curve and lower the fit.</p>
      </details>
    </div></section>`;

    const $ = id => root.querySelector('#' + id);
    root.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); const t = root.querySelector('#' + a.dataset.go); if (t) t.scrollIntoView({ behavior: A.reduced ? 'auto' : 'smooth' }); }));

    /* ---------- shared country selection ---------- */
    let cur = null;
    async function select(i, opts) {
      if (!A.ents[i]) return;
      cur = i; $('a-iso').value = i;
      root.querySelectorAll('.a-name').forEach(e => { e.textContent = A.name(i); });
      if (!opts || !opts.keepUrl) history.replaceState(null, '', '#analysis-' + i.toLowerCase());
      const c = await A.loadCountry(i);
      if (cur !== i) return;
      await Promise.all([simCountry(i, c), crisisCountry(i, c), echoCountry(i), transCountry(i, c)]);
      if (opts && opts.scroll) { const t = $(opts.scroll); if (t) t.scrollIntoView({ behavior: A.reduced ? 'auto' : 'smooth', block: 'start' }); }
    }
    $('a-iso').onchange = e => select(e.target.value);
    A.analysisSelect = a => { const i = (a || '').toUpperCase(); if (A.ents[i] && i !== cur) select(i, { keepUrl: true }); };

    /* ---------- 1. simulator ---------- */
    let inp = null, cty = null, mode = { tfr: 'c', e0: 'c', mig: 'c' }, val = {}, pyY = 2100, popCh = null, pyr = null, unPyr = null, raf = 0;
    const unAt = (ind, t) => A.at(cty.s[ind], t);
    async function simCountry(i, c) {
      const sim = await loadSim(i).catch(() => null);
      if (cur !== i) return;
      if (!sim) { $('s-stats').innerHTML = '<p class="muted">No age data for this place.</p>'; return; }
      cty = c;
      inp = { pm: sim.pm, pf: sim.pf, mxM: sim.mxM, mxF: sim.mxF, pat: sim.pat, migM: sim.migM, migF: sim.migF, cM: sim.cM, cF: sim.cF, srb: sim.srb, e0un: unAt('lex', BASE) };
      unPyr = c.pyr;
      preset('today');
      // engine check: the UN's own path
      const r = project(inp, { tfr: t => unAt('tfr', t), e0: t => unAt('lex', t), mig: t => (unAt('netmig', t) || 0) / 1000 });
      const u50 = unAt('pop', 2050), u100 = unAt('pop', 2100), m50 = r.tot[2050] * 1000, m100 = r.tot[2100] * 1000;
      $('s-check').innerHTML = `<p>Given the UN's own fertility, life expectancy and migration path, this model gives <b>${A.esc(fmtPop(m100))}</b> people in 2100, against the UN's <b>${A.esc(fmtPop(u100))}</b> (${A.signed((m100 / u100 - 1) * 100, 1)}%; 2050: ${A.signed((m50 / u50 - 1) * 100, 1)}%). The gap comes from keeping 2023's age patterns of births, deaths and migration fixed.</p>`;
    }
    function preset(p) {
      root.querySelectorAll('#s-pre button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === p));
      const tfr0 = unAt('tfr', BASE), e00 = unAt('lex', BASE), nmr0 = unAt('nmr', BASE) || 0;
      mode = { tfr: 'c', e0: 'c', mig: 'c' }; val = { tfr: tfr0, e0: e00, mig: nmr0 };
      if (p === 'un') mode = { tfr: 'un', e0: 'un', mig: 'un' };
      if (p === 'repl') val.tfr = 2.1;
      if (p === 'nomig') val.mig = 0;
      syncSliders(); run();
    }
    function syncSliders() {
      const show = (k, v, txt) => { $('s-' + k).value = v; $('s-' + k + '-v').textContent = txt; };
      const un = (ind, d) => `${(+unAt(ind, BASE)).toFixed(d)} in 2023 → ${(+unAt(ind, END)).toFixed(d)} in 2100`;
      if (mode.tfr === 'un') { show('tfr', unAt('tfr', BASE), 'UN path'); $('s-tfr-n').textContent = 'UN medium path: ' + un('tfr', 2); }
      else { show('tfr', val.tfr, val.tfr.toFixed(2)); $('s-tfr-n').textContent = `2023: ${unAt('tfr', BASE).toFixed(2)}. Replacement level is about 2.1 where few children die.`; }
      if (mode.e0 === 'un') { show('e0', unAt('lex', BASE), 'UN path'); $('s-e0-n').textContent = 'UN medium path: ' + un('lex', 1) + ' years'; }
      else { show('e0', val.e0, val.e0.toFixed(1) + ' yrs'); $('s-e0-n').textContent = `2023: ${unAt('lex', BASE).toFixed(1)} years.`; }
      if (mode.mig === 'un') { const n24 = unAt('netmig', 2024) || 0; show('mig', unAt('nmr', BASE) || 0, 'UN path'); $('s-mig-n').textContent = `UN medium path: ${A.big(n24)} net migrants in 2024, ${A.big(unAt('netmig', END) || 0)} in 2100.`; }
      else { show('mig', val.mig, A.signed(val.mig, 1)); $('s-mig-n').textContent = `2023: ${A.signed(unAt('nmr', BASE) || 0, 1)} per 1,000. Zero means nobody moves in or out.`; }
    }
    ['tfr', 'e0', 'mig'].forEach(k => $('s-' + k).addEventListener('input', e => {
      mode[k] = 'c'; val[k] = +e.target.value;
      root.querySelectorAll('#s-pre button').forEach(b => b.setAttribute('aria-pressed', false));
      syncSliders(); cancelAnimationFrame(raf); raf = requestAnimationFrame(run);
    }));
    root.querySelectorAll('#s-pre button').forEach(b => b.onclick = () => preset(b.dataset.p));
    root.querySelectorAll('#s-py button').forEach(b => b.onclick = () => { pyY = +b.dataset.y; root.querySelectorAll('#s-py button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('s-py-y').textContent = pyY; if (pyr) pyr.set(pyY); });
    function run() {
      if (!inp) return;
      const sc = {
        tfr: mode.tfr === 'un' ? (t => unAt('tfr', t)) : (() => val.tfr),
        e0: mode.e0 === 'un' ? (t => unAt('lex', t)) : (() => val.e0),
        mig: mode.mig === 'un' ? (t => (unAt('netmig', t) || 0) / 1000) : ((t, P) => val.mig / 1000 * P)
      };
      const r = project(inp, sc);
      const pts = []; for (let t = BASE; t <= END; t++) pts.push([t, r.tot[t] * 1000]);
      const pk = pts.reduce((a, b) => b[1] > a[1] ? b : a);
      const st = ageStats(r.ages[END][0], r.ages[END][1]), st0 = ageStats(r.ages[BASE][0], r.ages[BASE][1]);
      const p23 = pts[0][1], u100 = unAt('pop', END);
      $('s-stats').innerHTML = `
        <div class="stat key"><div class="k">Population, 2100</div><div class="v">${A.esc(A.big(r.tot[END] * 1000))}</div><div class="d">${A.signed((r.tot[END] * 1000 / p23 - 1) * 100, 0)}% vs 2023 · UN: <b>${A.esc(A.big(u100))}</b></div></div>
        <div class="stat"><div class="k">Population, 2050</div><div class="v">${A.esc(A.big(r.tot[2050] * 1000))}</div><div class="d">UN: <b>${A.esc(A.big(unAt('pop', 2050)))}</b></div></div>
        <div class="stat"><div class="k">Peak</div><div class="v">${pk[0] === BASE ? 'Now' : pk[0] === END ? '2100+' : pk[0]}</div><div class="d">${pk[0] === BASE ? 'falls from 2023' : pk[0] === END ? 'still growing' : A.esc(A.big(pk[1]))}</div></div>
        <div class="stat"><div class="k">Median age, 2100</div><div class="v">${st.med.toFixed(0)}</div><div class="d">2023: <b>${st0.med.toFixed(0)}</b></div></div>
        <div class="stat"><div class="k">Aged 65+, 2100</div><div class="v">${st.o65.toFixed(0)}%</div><div class="d">2023: <b>${st0.o65.toFixed(0)}%</b></div></div>`;
      // population chart
      const s = cty.s;
      const o = {
        height: 320, x: [1950, END], fmt: (v, sh) => sh ? A.bigAx(v) : A.bigLong(v),
        series: [{ name: 'UN (estimates, then medium projection)', color: 'var(--c1)', pts: A.pts(s.pop, 1950, END), tierInd: 'pop' },
                 { name: 'Your scenario (model)', color: MODEL, pts, tierFn: () => 'mod', w: 3 }],
        bands: s.pop_95l ? [{ name: 'UN 95% range', cls: 'band95', color: 'var(--c1)', lo: A.pts(s.pop_95l, BASE, END), hi: A.pts(s.pop_95u, BASE, END) }] : [], tierInd: 'pop'
      };
      if (!popCh) popCh = A.lineChart($('s-chart'), o); else popCh.update(o);
      // pyramid (5-year groups, thousands) with the UN medium as outline
      const m = [], f = [];
      for (let t = BASE; t <= END; t++) { m.push(...groups5(r.ages[t][0])); f.push(...groups5(r.ages[t][1])); }
      const P = { y0: BASE, m, f };
      if (!pyr) pyr = A.pyramid($('s-pyr'), { pyr: P, ghostPyr: unPyr, year: pyY, model: true, height: 380 });
      else pyr.setData(P, { ghostPyr: unPyr, year: pyY });
      // the long run
      const L = longRun(inp, r.k2100.tfr, r.k2100.k);
      const pct = L.r * 100, yrs = Math.abs(pct) > 0.005 ? Math.log(2) / Math.abs(L.r) : null;
      $('s-long').innerHTML = `<p class="small">With this scenario's 2100 rates (${r.k2100.tfr.toFixed(2)} children per woman) kept for ever and no migration:</p>
        <div class="stats" style="grid-template-columns:repeat(auto-fit,minmax(120px,1fr))">
          <div class="stat"><div class="k">Each generation</div><div class="v">${L.R0 >= 1 ? '+' : '−'}${Math.abs((L.R0 - 1) * 100).toFixed(0)}%</div><div class="d">vs the one before</div></div>
          <div class="stat"><div class="k">Long-run change</div><div class="v">${A.signed(pct, 2)}%</div><div class="d">a year${yrs ? `, ${pct < 0 ? 'halving' : 'doubling'} every <b>${yrs >= 1000 ? 'thousand+' : Math.round(yrs)}</b> years` : ''}</div></div>
          <div class="stat"><div class="k">Settles at</div><div class="v">${L.o65.toFixed(0)}%</div><div class="d">aged 65+ (median age <b>${L.med.toFixed(0)}</b>)</div></div>
        </div>
        <p class="tiny muted" style="margin-top:8px">Any population held at fixed rates ends up growing or shrinking at one steady rate with one fixed age structure: the dominant eigenvalue and eigenvector of its projection matrix. A generation here is about ${L.gen ? L.gen.toFixed(0) : '–'} years.</p>`;
    }

    /* ---------- 2. crisis detector ---------- */
    const eps = CR.eps;
    $('c-stats').innerHTML = `
      <div class="stat key"><div class="k">Crises found</div><div class="v">${CR.n}</div><div class="d">in <b>${CR.nc}</b> countries, 1951–2023</div></div>
      <div class="stat"><div class="k">Already on the History page</div><div class="v">${CR.nev}</div><div class="d"><b>${CR.n - CR.nev}</b> not covered there yet</div></div>
      <div class="stat"><div class="k">Began in 2020–21</div><div class="v">${CR.ncovid}</div><div class="d">the COVID-19 years</div></div>`;
    const yrs = CR.per_year.map((_, i) => CR.y0 + i);
    bars($('c-year'), {
      x: yrs, v: CR.per_year, color: i => yrs[i] >= 2020 ? 'var(--c4)' : 'var(--c8)',
      tip: i => { const y = yrs[i]; const who = eps.filter(e => y >= e.s && y <= e.e).sort((a, b) => b.drop - a.drop); return { h: String(y), rows: [{ k: 'Countries in crisis', v: String(CR.per_year[i]) }].concat(who.slice(0, 6).map(e => ({ k: A.name(e.iso), v: '−' + e.drop.toFixed(1) + ' yrs' }))), f: who.length > 6 ? `and ${who.length - 6} more` : '' }; }
    });
    const tab = eps.slice(0, 40);
    $('c-tab').innerHTML = tab.map(e => `<tr class="click" data-i="${A.esc(e.iso)}"><td>${A.esc(A.name(e.iso))}${e.ev ? `<div class="tiny muted">${e.evg ? 'Same years as' : 'History'}: ${A.esc(e.evt)}</div>` : '<div class="tiny muted">Not on the History page yet</div>'}</td><td class="n">${e.s}${e.e !== e.s ? '–' + e.e : ''}</td><td class="n">${e.drop.toFixed(1)}</td><td class="small">${e.rec ? e.rec : 'not by 2023'}</td></tr>`).join('');
    $('c-tab').querySelectorAll('tr').forEach(tr => tr.onclick = () => select(tr.dataset.i, { scroll: 'c-chart' }));
    let crCh = null;
    async function crisisCountry(i, c) {
      const mine = eps.filter(e => e.iso === i).sort((a, b) => a.s - b.s);
      if (!c.s.lex || A.isAgg(i)) { $('c-chart').innerHTML = ''; crCh = null; $('c-list').innerHTML = '<p class="muted small">The detector runs on countries. Pick a country to see its life expectancy.</p>'; return; }
      const o = { height: 260, x: [1950, BASE], series: [{ name: 'Life expectancy', color: 'var(--c1)', pts: A.pts(c.s.lex, 1950, BASE), tierInd: 'lex' }], fmt: v => (+v).toFixed(1), yMin0: false,
        events: mine.map(e => ({ x0: e.s, x1: e.e, t: `Crisis: −${e.drop.toFixed(1)} years`, go: e.ev ? () => { A.pendingEvent = e.ev; location.hash = 'history'; } : null })) };
      if (!crCh) crCh = A.lineChart($('c-chart'), o); else crCh.update(o);
      $('c-list').innerHTML = mine.length ? mine.map(e => `<div class="shock"><b>${e.s}${e.e !== e.s ? '–' + e.e : ''}</b>: life expectancy fell from ${e.pre.toFixed(1)} to ${e.low.toFixed(1)} years (${e.ly}), ${e.rec ? 'back to its earlier level by ' + e.rec : 'not back to its earlier level by 2023'}.${e.ev ? ` <span class="muted">${e.evg ? 'Same years as' : 'History'}: <a href="#history" data-ev="${A.esc(e.ev)}">${A.esc(e.evt)}</a>.</span>` : ' <span class="muted">Not on the History page yet.</span>'}</div>`).join('')
        : `<p class="muted small">No crisis found for ${A.esc(A.name(i))}: life expectancy never fell sharply against its own normal year-to-year changes in the UN estimates.</p>`;
      $('c-list').querySelectorAll('a[data-ev]').forEach(a => a.onclick = () => { A.pendingEvent = a.dataset.ev; });
    }

    /* ---------- 3. echoes ---------- */
    const rows = EC.clear.concat(EC.border);
    $('e-tab').innerHTML = rows.map(i => { const e = EC.c[i]; return `<tr class="click" data-i="${A.esc(i)}"><td>${A.esc(A.name(i))}</td><td class="n">${e.p} yrs</td><td class="n">±${e.amp.toFixed(1)}%</td><td class="n">${pv(e.pv)}</td><td class="small">${e.pv <= 0.05 ? 'Clear' : 'Borderline'}</td></tr>`; }).join('');
    $('e-tab').querySelectorAll('tr').forEach(tr => tr.onclick = () => select(tr.dataset.i, { scroll: 'e-wave' }));
    let wCh = null, sCh = null;
    async function echoCountry(i) {
      const e = EC.c[i];
      if (!e) { $('e-wave').innerHTML = ''; $('e-spec').innerHTML = ''; wCh = sCh = null; $('e-cap').textContent = A.isAgg(i) ? 'Echoes are tested for countries. Pick a country.' : 'No annual births series for this place.'; return; }
      const wave = e.wave.map((v, k) => [EC.y0 + k, v]);
      const fit = e.wave.map((v, k) => [EC.y0 + k, (e.ab[0] * Math.cos(2 * Math.PI * k / e.p) + e.ab[1] * Math.sin(2 * Math.PI * k / e.p)) * 100]);
      const o1 = { height: 250, x: [EC.y0, EC.y1], zones: false, fmt: (v, sh) => A.signed(+v, sh ? 0 : 1) + '%', yMin0: false, refLine: 0,
        series: [{ name: 'Births vs trend', color: 'var(--c1)', pts: wave, tier: 'obs' }, { name: `Fitted ${e.p}-year cycle`, color: MODEL, pts: fit, tierFn: () => 'mod' }] };
      const o2 = { height: 250, x: [12, 60], zones: false, xfmt: v => v + ' yrs', fmt: v => (+v).toFixed(1), refLine: e.thr, refLabel: '95% chance level',
        series: [{ name: 'Power vs chance', color: 'var(--c7)', pts: EC.periods.map((p, k) => [p, e.sp[k]]), tierFn: () => 'mod', dots: false }] };
      if (!wCh) wCh = A.lineChart($('e-wave'), o1); else wCh.update(o1);
      if (!sCh) sCh = A.lineChart($('e-spec'), o2); else sCh.update(o2);
      const verdict = !e.inner ? 'no distinct peak between 20 and 40 years' : e.pv <= 0.05 ? `a clear ${e.p}-year rhythm (p = ${pv(e.pv)})` : e.pv <= 0.10 ? `a borderline ${e.p}-year rhythm (p = ${pv(e.pv)})` : `no rhythm stronger than chance (strongest: ${e.p} years, p = ${pv(e.pv)})`;
      $('e-cap').textContent = `${A.name(i)}: ${verdict}. The fitted cycle swings births about ±${e.amp.toFixed(1)}% around the trend.`;
    }

    /* ---------- 4. transition speed ---------- */
    const T = TR.c;
    const done = Object.keys(T).filter(i => T[i].st === 'done' && A.ents[i]);
    const md = await A.loadMap('pop');
    const popOf = i => { const r = A.mval(md, i, BASE); return r ? r.v : 0; };
    const big = done.filter(i => popOf(i) >= 1e6);
    $('t-stats').innerHTML = `
      <div class="stat key"><div class="k">Falls centred before 1950</div><div class="v">${Math.round(TR.med_early)} yrs</div><div class="d">median length, <b>${TR.n_early}</b> countries</div></div>
      <div class="stat key"><div class="k">Falls centred after 1980</div><div class="v">${Math.round(TR.med_late)} yrs</div><div class="d">median length, <b>${TR.n_late}</b> countries</div></div>
      <div class="stat"><div class="k">Later means faster</div><div class="v">ρ = ${TR.rho.toFixed(2)}</div><div class="d">rank correlation of midpoint and length, <b>${TR.n}</b> countries</div></div>`;
    let tsc = null;
    const scPts = () => big.map(i => ({ iso: i, name: A.name(i), reg: A.ents[i].reg, x: T[i].t0, y: T[i].span, s: popOf(i) }));
    function drawScatter() {
      const o = { points: scPts, allX: big.map(i => T[i].t0), allY: big.map(i => T[i].span), xLabel: 'Midpoint of the fall', yLabel: 'Years from 10% to 90%', fx: v => String(Math.round(v)), fy: v => Math.round(v) + ' yrs', hl: cur && T[cur] && T[cur].st === 'done' && big.includes(cur) ? [cur] : [], maxSize: 1.45e9, height: 380, click: i => select(i, { scroll: 't-chart' }) };
      if (!tsc) tsc = A.scatter($('t-sc'), o); else tsc.update(o);
    }
    $('t-leg').innerHTML = (A.REG || ['Africa', 'Asia', 'Europe', 'Latin America & Caribbean', 'Northern America', 'Oceania']).map((r, k) => `<span><i class="box" style="background:${A.CAT[k]}"></i>${A.esc(r)}</span>`).join('');
    const ranked = big.slice().sort((a, b) => T[a].span - T[b].span);
    const barRows = list => A.barsHTML(list.map(i => ({ iso: i, name: A.name(i), v: T[i].span })), { fmt: v => v + ' yrs', max: Math.max(...big.map(i => T[i].span)) });
    $('t-fast').innerHTML = barRows(ranked.slice(0, 10));
    $('t-slow').innerHTML = barRows(ranked.slice(-10).reverse());
    root.querySelectorAll('#t-fast .br, #t-slow .br').forEach(b => b.onclick = () => select(b.dataset.iso, { scroll: 't-chart' }));
    let tCh = null;
    async function transCountry(i, c) {
      drawScatter();
      const t = T[i];
      if (!t || !c.s.tfr) { $('t-chart').innerHTML = ''; tCh = null; $('t-text').textContent = A.isAgg(i) ? 'The fit is made for countries. Pick a country.' : 'No fertility series for this place.'; return; }
      const data = A.pts(c.s.tfr, 1800, BASE);
      const series = [{ name: 'Births per woman', color: 'var(--c1)', pts: data, tierInd: 'tfr' }];
      if (t.st !== 'under way' && t.st !== 'not started') {
        const fit = []; for (let y = 1800; y <= BASE; y++) fit.push([y, t.lo + (t.hi - t.lo) / (1 + Math.exp((y - t.t0) / t.w))]);
        series.push({ name: 'Fitted S-curve', color: MODEL, pts: fit, tierFn: () => 'mod' });
      }
      const ev = t.st === 'done' || t.st === 'stalled' ? [{ x0: Math.max(1800, t.a), x1: Math.max(1800, t.a), t: '10% of the fall' + (t.pre ? ' (before 1800)' : '') }, { x0: t.b, x1: t.b, t: '90% of the fall' }] : [];
      const o = { height: 260, x: [1800, BASE], series, fmt: (v, sh) => sh ? String(+(+v).toFixed(1)) : (+v).toFixed(2), events: ev };
      if (!tCh) tCh = A.lineChart($('t-chart'), o); else tCh.update(o);
      const nm = A.name(i), poss = /s$/.test(nm) ? nm + "'" : nm + "'s"; let txt;
      if (t.st === 'done') txt = `${poss} fertility fell from about ${t.hi.toFixed(1)} to ${t.lo.toFixed(1)} children per woman. The middle 80% of the fall took ${t.span} years, ${t.pre ? 'from before 1800' : 'from ' + t.a} to ${t.b}, centred on ${Math.round(t.t0)} (fit R² = ${t.r2.toFixed(2)}).${t.est ? ' Part of the fall is in years covered only by historical estimates.' : ''}${t.pre ? ' The fall had already begun when the series starts, so it lasted longer than this.' : ''}`;
      else if (t.st === 'stalled') txt = `${poss} fertility fell from about ${t.hi.toFixed(1)} and then levelled off near ${t.lo.toFixed(1)} children per woman, well above two (fit R² = ${t.r2.toFixed(2)}). It is ${t.now.toFixed(2)} in 2023, ${t.prog}% of the way from its peak of ${t.pk.toFixed(1)} (${t.pky}) to 2.1.`;
      else if (t.st === 'under way') txt = `${poss} fall is still under way: ${t.now.toFixed(2)} children per woman in 2023, ${t.prog}% of the way from its peak of ${t.pk.toFixed(1)} (${t.pky}) to 2.1. A finished S-curve cannot be fitted yet.`;
      else if (t.st === 'irregular') txt = `${poss} fertility (${t.now.toFixed(2)} in 2023) did not follow one S-shaped path: baby booms, rebounds or a very long, uneven fall make the fit poor (R² = ${t.r2.toFixed(2)}), so no length is given.`;
      else txt = `${poss} fertility (${t.now.toFixed(2)} in 2023) has not yet fallen much from its peak of ${t.pk.toFixed(1)} (${t.pky}).`;
      $('t-text').textContent = txt;
    }

    await select(iso, { keepUrl: true });
  };
})(window.A);
