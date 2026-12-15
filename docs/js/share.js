/* Download and share: every chart and map gets a small menu to save it as PNG or SVG, download its data as CSV,
   copy a link to the exact view, or get embed code. Links carry the view's state in the URL hash (A.setQS). */
(function (A) {
  const ESC = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PROPS = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-opacity', 'stroke-linejoin', 'stroke-linecap', 'opacity', 'font-family', 'font-size', 'font-weight', 'text-anchor', 'dominant-baseline', 'paint-order', 'display', 'visibility'];
  const slug = s => (String(s || 'chart').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'chart');

  /* nearest heading before the chart, and the caption after it */
  function findTitle(el) {
    let n = el;
    for (let up = 0; up < 4 && n; up++) {
      let p = n.previousElementSibling;
      while (p) { if (/^H[1-4]$/.test(p.tagName)) return p.textContent.trim(); const h = p.querySelector && p.querySelector('h1,h2,h3,h4'); if (h && p.tagName !== 'DIV') return h.textContent.trim(); p = p.previousElementSibling; }
      n = n.parentElement;
    }
    return document.title.replace(/ · [^·]+ · [^·]+$/, '').replace(/ · [^·]+$/, '');
  }
  function findCaption(el) {
    let n = el;
    for (let up = 0; up < 3 && n; up++) {
      let p = n.nextElementSibling;
      while (p) { if (p.classList && (p.classList.contains('cap') || p.classList.contains('tiny'))) return p.textContent.trim(); p = p.nextElementSibling; }
      n = n.parentElement;
    }
    return '';
  }

  function inlineClone(svg) {
    const clone = svg.cloneNode(true);
    const src = svg.querySelectorAll('*'), dst = clone.querySelectorAll('*');
    src.forEach((s, i) => {
      const cs = getComputedStyle(s); let st = '';
      PROPS.forEach(p => { const v = cs.getPropertyValue(p); if (v) st += p + ':' + v + ';'; });
      dst[i].setAttribute('style', st);
      dst[i].removeAttribute('class');
    });
    return clone;
  }
  function svgDoc(el, spec) {
    const svg = el.querySelector(':scope > svg') || el.querySelector('svg:not(.xbtn svg)'); if (!svg) return null;
    const vb = svg.viewBox && svg.viewBox.baseVal;
    const w = vb && vb.width ? vb.width : svg.clientWidth, h = vb && vb.height ? vb.height : svg.clientHeight;
    const clone = inlineClone(svg);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const body = getComputedStyle(document.body);
    const bg = body.backgroundColor || '#fff', ink = body.color || '#111';
    const elBg = getComputedStyle(el).backgroundColor;
    const title = (typeof spec.title === 'function' ? spec.title() : spec.title) || findTitle(el);
    const src = ((typeof spec.source === 'function' ? spec.source() : spec.source) || findCaption(el) || '').replace(/\s+/g, ' ');
    const foot = A.BRAND + ' · ' + A.EXPLORER + ' · ' + location.host + location.pathname.replace(/index\.html$/, '') + (src ? ' · ' + (src.length > 170 ? src.slice(0, 167) + '…' : src) : '');
    const pad = 16, th = 34, fh = 26, W = Math.round(w + pad * 2), H = Math.round(h + th + fh + pad);
    clone.setAttribute('x', pad); clone.setAttribute('y', pad + th); clone.setAttribute('width', w); clone.setAttribute('height', h);
    clone.setAttribute('viewBox', `0 0 ${w} ${h}`);
    clone.removeAttribute('style');
    const inner = new XMLSerializer().serializeToString(clone);
    const font = 'Inter, Helvetica, Arial, sans-serif';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${bg}"/>` +
      (elBg && elBg !== 'rgba(0, 0, 0, 0)' && elBg !== 'transparent' ? `<rect x="${pad}" y="${pad + th}" width="${w}" height="${h}" rx="10" fill="${elBg}"/>` : '') +
      `<text x="${pad}" y="${pad + 18}" font-family="${font}" font-size="18" font-weight="700" fill="${ink}">${ESC(title)}</text>` + inner +
      `<text x="${pad}" y="${H - 9}" font-family="${font}" font-size="11" fill="${ink}" opacity=".65">${ESC(foot)}</text></svg>`;
  }
  function download(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function toast(msg) {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2200);
  }
  A.toast = toast;
  async function copy(text, what) {
    try { await navigator.clipboard.writeText(text); toast(what + ' copied'); }
    catch (e) { openShare(); }
  }
  function csvText(rows, title) {
    const q = v => { const s = v == null ? '' : String(v); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const head = [`# ${title}`, `# ${A.BRAND} · ${A.EXPLORER}: ${A.shareURL(false)}`, '# Status: ' + (A.STATUS_NOTE || 'Official data = UN/World Bank estimates; Historical estimate = reconstruction; Projection = UN medium scenario; Model result = this site\'s own calculation')];
    return head.join('\n') + '\n' + rows.map(r => r.map(q).join(',')).join('\n') + '\n';
  }
  A.exportCSV = (rows, title) => download(new Blob([csvText(rows, title)], { type: 'text/csv;charset=utf-8' }), slug(title) + '.csv');

  async function act(kind, el) {
    const spec = el.__exp || {}; const title = (typeof spec.title === 'function' ? spec.title() : spec.title) || findTitle(el);
    if (kind === 'png' || kind === 'svg') {
      const s = svgDoc(el, spec); if (!s) return;
      if (kind === 'svg') return download(new Blob([s], { type: 'image/svg+xml' }), slug(title) + '.svg');
      const img = new Image();
      img.onload = () => {
        const k = 2, c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k;
        const ctx = c.getContext('2d'); ctx.scale(k, k); ctx.drawImage(img, 0, 0);
        c.toBlob(b => download(b, slug(title) + '.png'), 'image/png');
      };
      img.onerror = () => toast('Could not render the image in this browser');
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
    } else if (kind === 'csv') {
      if (!spec.csv) return; A.exportCSV(spec.csv(), title);
    } else if (kind === 'link') copy(A.shareURL(false), 'Link');
    else if (kind === 'embed') openShare(true);
  }

  /* one shared pop-up menu */
  let menu = null, menuFor = null;
  function closeMenu() { if (menu) menu.hidden = true; menuFor = null; }
  function openMenu(btn, el) {
    if (!menu) {
      menu = document.createElement('div'); menu.className = 'xmenu'; menu.setAttribute('role', 'menu'); menu.hidden = true;
      document.body.appendChild(menu);
      document.addEventListener('pointerdown', e => { if (menu && !menu.hidden && !menu.contains(e.target) && !e.target.closest('.xbtn')) closeMenu(); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
      window.addEventListener('scroll', closeMenu, { passive: true });
    }
    if (menuFor === el && !menu.hidden) return closeMenu();
    menuFor = el;
    const has = el.__exp && el.__exp.csv;
    menu.innerHTML = [['png', 'Download image (PNG)'], ['svg', 'Download vector (SVG)'], has ? ['csv', 'Download data (CSV)'] : null, ['link', 'Copy link to this view'], ['embed', 'Embed this view…']].filter(Boolean)
      .map(([k, t]) => `<button type="button" role="menuitem" data-k="${k}">${t}</button>`).join('');
    menu.querySelectorAll('button').forEach(b => b.onclick = () => { const e = menuFor; closeMenu(); act(b.dataset.k, e); });
    menu.hidden = false;
    const r = btn.getBoundingClientRect(), mw = menu.offsetWidth;
    menu.style.top = (r.bottom + 6) + 'px'; menu.style.left = Math.max(8, Math.min(window.innerWidth - mw - 8, r.right - mw)) + 'px';
    const first = menu.querySelector('button'); if (first) first.focus();
  }

  /* register a chart or map element; call again to update the spec */
  A.exportable = function (el, spec) {
    el.__exp = Object.assign(el.__exp || {}, spec || {});
    if (el.querySelector(':scope > .xbtn')) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'xbtn'; b.setAttribute('aria-label', 'Download or share this chart'); b.title = 'Download or share';
    b.innerHTML = '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M10 3v9m0 0l-3.5-3.5M10 12l3.5-3.5M4 14v2.5h12V14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    b.onclick = e => { e.stopPropagation(); openMenu(b, el); };
    el.appendChild(b);
  };

  /* Share dialog: link and embed code for the current view */
  let dlg = null;
  function openShare(focusEmbed) {
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.className = 'sharedlg';
      dlg.innerHTML = `<form method="dialog"><div class="row"><h2 style="margin:0;font-size:24px">Share this view</h2><span class="spacer"></span><button class="btn ghost" value="close" aria-label="Close">✕</button></div>
        <p class="small muted">The link opens the atlas at exactly what you see now: page, country, indicator and year.</p>
        <label class="small" for="sh-link"><b>Link</b></label><div class="row"><input id="sh-link" class="plain" readonly><button type="button" class="btn" data-c="sh-link">Copy</button></div>
        <label class="small" for="sh-embed" style="display:block;margin-top:14px"><b>Embed code</b> <span class="muted">for a blog or website; shows this view without the site's header and footer</span></label>
        <textarea id="sh-embed" rows="3" readonly></textarea><div class="row" style="margin-top:6px"><button type="button" class="btn" data-c="sh-embed">Copy embed code</button><a class="btn ghost" id="sh-prev" target="_blank" rel="noopener">Preview embed ↗</a></div>
        <p class="tiny muted" style="margin-top:12px">Data are free to reuse with attribution to their original publishers (see Sources). Please keep the atlas credit on embeds.</p></form>`;
      document.body.appendChild(dlg);
      dlg.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const t = dlg.querySelector('#' + b.dataset.c); t.select(); copy(t.value, b.dataset.c === 'sh-link' ? 'Link' : 'Embed code'); });
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    }
    const url = A.shareURL(false), emb = A.shareURL(true);
    const title = document.title;
    dlg.querySelector('#sh-link').value = url;
    dlg.querySelector('#sh-embed').value = `<iframe src="${emb}" title="${ESC(title)}" width="100%" height="680" style="border:0;max-width:100%" loading="lazy"></iframe>`;
    dlg.querySelector('#sh-prev').href = emb;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    const f = dlg.querySelector(focusEmbed ? '#sh-embed' : '#sh-link'); f.focus(); f.select();
  }
  A.openShare = openShare;

  A.setupShare = function () {
    const b = document.getElementById('share'); if (b) b.onclick = () => openShare(false);
  };
  /* embed mode: no header or footer, plus a small credit link */
  A.applyEmbed = function () {
    const on = A.qs.embed === '1';
    document.documentElement.classList.toggle('embed', on);
    let c = document.getElementById('embed-credit');
    if (on) {
      if (!c) { c = document.createElement('a'); c.id = 'embed-credit'; c.className = 'embedcredit'; c.target = '_blank'; c.rel = 'noopener'; document.body.appendChild(c); }
      c.textContent = A.BRAND + ' · ' + A.EXPLORER + ' ↗'; c.href = A.shareURL(false);
    } else if (c) c.remove();
  };
})(window.A);
