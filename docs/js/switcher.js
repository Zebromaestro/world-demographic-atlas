/* Explorer switcher: the logo at the top left opens a panel of tiles, one per explorer.
   A plain click opens the panel; Cmd/Ctrl/Shift-click or middle-click still follow the link to the home page. */
(function () {
  const EXPLORERS = [
    { id: 'Demographics', path: 'demographics/', color: 'var(--c1)', text: 'Population, ages, births, deaths, migration and cities, from 10,000 BCE to 2100.',
      icon: '<path d="M7 22h3v-6H7zM12.5 22h3V11h-3zM18 22h3v-9h-3z" fill="currentColor"/>' },
    { id: 'Economics', path: 'economics/', color: 'var(--c6)', text: 'Every economy, from state-run to market-led, and where each is heading to 2031.',
      icon: '<path d="M6 21l5-6 4 3 7-8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' },
    { id: 'Military & Security', path: 'military/', color: 'var(--c7)', text: 'Budgets, forces, fleets, nuclear weapons, arms industry, intelligence and conflict.',
      icon: '<path d="M14 5l7.5 2.8v5.6c0 4.7-3.3 7.6-7.5 9.1-4.2-1.5-7.5-4.4-7.5-9.1V7.8z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>' },
    { id: 'Personal projects', path: 'projects/', color: 'var(--c8)', text: 'Side projects to learn and practise. First up: a 30-day Japanese course.',
      icon: '<rect x="5" y="7" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="14" cy="14" r="3.4" fill="currentColor"/>' }
  ];
  const root = document.documentElement.dataset.root || '';
  const here = document.documentElement.dataset.explorer || '';
  const brand = document.querySelector('.top .brand');
  if (!brand) return;
  let dlg = null;
  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'switcher';
    dlg.setAttribute('aria-label', 'World in Numbers explorers');
    dlg.innerHTML = `<div class="swhead"><b>World in Numbers</b><span class="spacer"></span><a href="${root || './'}">Home page</a><button type="button" class="swclose" aria-label="Close">✕</button></div>
      <div class="swtiles">${EXPLORERS.map(e => `<a class="swtile${e.id === here ? ' here' : ''}" href="${root}${e.path}"${e.id === here ? ' aria-current="page"' : ''}>
        <span class="swicon" style="color:${e.color}"><svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">${e.icon}</svg></span>
        <span class="swtext"><b>${e.id}</b><small>${e.text}</small>${e.id === here ? '<em>You are here</em>' : ''}</span></a>`).join('')}
        <div class="swtile soon"><span class="swtext"><b>More explorers</b><small>New subjects will appear here.</small></span></div></div>`;
    document.body.appendChild(dlg);
    dlg.querySelector('.swclose').onclick = () => dlg.close();
    // a click on the backdrop (the dialog element itself, outside its content) closes it
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => brand.setAttribute('aria-expanded', 'false'));
    // choosing the explorer you are on just closes the panel
    dlg.querySelectorAll('.swtile.here').forEach(a => a.addEventListener('click', e => { e.preventDefault(); dlg.close(); }));
  }
  brand.setAttribute('aria-haspopup', 'dialog');
  brand.setAttribute('aria-expanded', 'false');
  brand.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (!dlg) build();
    if (dlg.open) { dlg.close(); return; }
    dlg.showModal();
    brand.setAttribute('aria-expanded', 'true');
  });
})();
