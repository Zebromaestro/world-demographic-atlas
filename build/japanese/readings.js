// Every (romaji, Japanese, speech text) in the course, for check_readings.py. Usage: node build/japanese/readings.js > readings.json
const JP = require('./load.js')();
const out = [];
const add = (src, ro, ja, say) => { if (ro && ja) out.push({src, ro, ja, say: say || null}); };
for (const w of JP.VL) { add('vocab:' + w.cat, w.ro, w.ja, w.s); if (w.x) add('vocab-ex:' + w.id, w.x[0], w.x[1]); }
const cell = (src, c) => {
  if (typeof c !== 'string' || !c.includes('|')) return;
  const [ro, ja] = c.split('|'), ros = ro.split(/ \/ |, /), jas = ja.split(/ \/ |、/);
  if (ros.length === jas.length) ros.forEach((r, i) => add(src, r, jas[i])); else add(src, ro, ja);
};
for (const g of JP.GRAMMAR) { for (const e of g.examples) add('gram:' + g.id, e[0], e[1]); if (g.table) for (const r of g.table.rows) for (const c of r) cell('gtab:' + g.id, c); }
for (const L of JP.LESSONS) {
  for (const e of L.ex) add('lesson' + L.n, e[0], e[1]);
  for (const e of L.pron.say) { const ros = e[0].split(' → '), jas = e[1].split(' → '); if (ros.length === jas.length) ros.forEach((r, i) => add('pron' + L.n, r, jas[i], ros.length === 1 ? e[3] : null)); }
}
for (const t of JP.TALKS) for (const ln of t.lines) add('talk:' + t.id, ln[1], ln[2]);
for (const s of JP.SOUNDS) for (const e of s.ex) { const ros = e[0].split(', '), jas = e[1].split('、'); if (ros.length > 1 && ros.length === jas.length) ros.forEach((r, i) => add('sound:' + s.id, r, jas[i])); else add('sound:' + s.id, e[0], e[1], e[3]); }
for (const r of JP.ROMAJI) add('romaji', r[3], r[4]);
console.log(JSON.stringify({fix: JP.SAY_FIX, items: out}));
