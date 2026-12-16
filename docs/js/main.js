/* Boot, routing and search */
(function (A) {
  const views = ['explore', 'country', 'compare', 'rankings', 'tools', 'migration', 'cities', 'history', 'future', 'analysis', 'insights', 'sources'];
  const rendered = {};
  const bar = document.getElementById('loadbar'), msg = document.getElementById('loadmsg');

  async function boot() {
    try {
      let got = 0; const prog = () => { bar.style.width = Math.min(98, 4 + got / 9e3) + '%'; };
      const [meta, geo] = await Promise.all([
        A.fetchJSON('data/meta.json', n => { got += 0; prog(); }),
        A.fetchJSON('data/geo/world.json', n => { got = n; msg.textContent = 'world map (' + Math.round(n / 1024) + ' KB)'; prog(); })
      ]);
      A.setMeta(meta); A.geo = geo;
      A.geoFeats = A.rewind(topojson.feature(geo, geo.objects.countries)).features.filter(f => f.id !== 'ATA' && f.properties.n !== 'Antarctica');
      document.getElementById('loading').remove();
      setupSearch();
      A.setupShare();
      window.addEventListener('hashchange', route);
      route();
    } catch (e) {
      document.getElementById('loading').innerHTML = '<p>The atlas could not load its data. Please reload the page; if that does not help, hold Shift while you reload.</p>';
      console.error(e);
    }
  }

  function stopAll() { ['stopExplore', 'stopCountry', 'stopCompare', 'stopHistory', 'stopInsights', 'stopTools', 'stopMigration', 'stopCities'].forEach(f => A[f] && A[f]()); A.tipHide(); }

  async function route() {
    stopAll();
    const { path, qs } = A.parseHash();
    A.qs = qs; A.applyEmbed();
    const h = (path || 'explore').toLowerCase();
    const query = new URLSearchParams(Object.entries(qs).filter(([k]) => k !== 'embed')).toString().replace(/%2C/gi, ',');
    let v = h, arg = null;
    if (h.startsWith('country-')) { v = 'country'; arg = h.slice(8); }
    if (h.startsWith('analysis-')) { v = 'analysis'; arg = h.slice(9); }
    if (h.startsWith('tools-')) { v = 'tools'; arg = h.slice(6); }
    if (!views.includes(v)) { v = 'explore'; if (path && path !== 'explore') history.replaceState(null, '', '#explore'); }
    views.forEach(n => { document.getElementById('v-' + n).hidden = n !== v; });
    document.querySelectorAll('#nav a').forEach(a => {
      const t = a.getAttribute('href').slice(1); const cur = t === v || (v === 'country' && t.startsWith('country-'));
      if (cur) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    const root = document.getElementById('v-' + v);
    const key = v + ':' + (arg || '');
    document.title = (v === 'country' && arg ? A.name(arg.toUpperCase()) + ' · ' : (v !== 'explore' ? v[0].toUpperCase() + v.slice(1) + ' · ' : '')) + A.EXPLORER + ' · ' + A.BRAND;
    window.scrollTo(0, 0);
    // returning to a view already on screen keeps its state; a link with different settings in the URL re-renders it
    const P = path || 'explore', last = A.lastQS[P] || '';
    if (rendered[v] === key && (!query || query === last) && v !== 'compare' && v !== 'history') {
      if (!query && last) history.replaceState(null, '', '#' + P + '?' + last + (qs.embed ? '&embed=' + qs.embed : ''));
      A.qs = Object.assign(Object.fromEntries(new URLSearchParams(last)), qs.embed ? { embed: qs.embed } : {});
      return;
    }
    if (v === 'analysis' && rendered[v] && rendered[v] !== key && A.analysisSelect) { rendered[v] = key; A.analysisSelect(arg); return; }
    if (v === 'tools' && rendered[v] && rendered[v] !== key && A.toolsSelect && !query) { rendered[v] = key; A.toolsSelect(arg); return; }
    rendered[v] = key;
    try {
      if (v === 'explore') await A.renderExplore(root);
      else if (v === 'country') await A.renderCountry(root, arg || 'wld');
      else if (v === 'compare') await A.renderCompare(root);
      else if (v === 'rankings') await A.renderRankings(root);
      else if (v === 'tools') await A.renderTools(root, arg);
      else if (v === 'migration') await A.renderMigration(root);
      else if (v === 'cities') await A.renderCities(root);
      else if (v === 'history') await A.renderHistory(root);
      else if (v === 'future') await A.renderFuture(root);
      else if (v === 'analysis') await A.renderAnalysis(root, arg);
      else if (v === 'insights') await A.renderInsights(root);
      else if (v === 'sources') await A.renderSources(root);
    } catch (e) {
      console.error(e); rendered[v] = null;
      root.innerHTML = '<div class="err"><h2>Something went wrong</h2><p>This view failed to load. Try reloading the page.</p></div>';
    }
  }

  function setupSearch() {
    const q = document.getElementById('q'), list = document.getElementById('qlist');
    const all = A.meta.countries.map(c => ({ iso: c.iso, name: c.name, sub: c.reg })).concat(A.meta.aggs.map(c => ({ iso: c.iso, name: c.name, sub: 'Region' })));
    let items = [], sel = 0;
    const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    function show() {
      const t = norm(q.value.trim());
      if (!t) { list.hidden = true; return; }
      items = all.filter(c => norm(c.name).includes(t) || c.iso.toLowerCase() === t).sort((a, b) => norm(a.name).indexOf(t) - norm(b.name).indexOf(t)).slice(0, 10);
      sel = 0;
      list.innerHTML = items.map((c, i) => `<li role="option" data-iso="${c.iso}" aria-selected="${i === sel}">${A.esc(c.name)} <small>${A.esc(c.sub || '')}</small></li>`).join('') || '<li class="muted">No match</li>';
      list.hidden = false;
      list.querySelectorAll('li[data-iso]').forEach(li => li.onmousedown = e => { e.preventDefault(); go(li.dataset.iso); });
    }
    function go(iso) { q.value = ''; list.hidden = true; q.blur(); location.hash = 'country-' + iso.toLowerCase(); }
    q.addEventListener('input', show);
    q.addEventListener('keydown', e => {
      if (list.hidden) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; list.querySelectorAll('li').forEach((li, i) => li.setAttribute('aria-selected', i === sel)); }
      if (e.key === 'Enter' && items[sel]) { e.preventDefault(); go(items[sel].iso); }
      if (e.key === 'Escape') { list.hidden = true; }
    });
    q.addEventListener('blur', () => setTimeout(() => list.hidden = true, 150));
  }
  boot();
})(window.A);
