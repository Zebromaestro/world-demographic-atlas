// Every Japanese text the course plays from a fixed button, with its voice (f or m) and the clip name the page looks for.
// Usage: node build/japanese/clip_list.js > clips.json
const JP = require('./load.js')();
const out = new Map();
const add = (text, g) => {
  if (!text) return;
  const say = JP.sayText(text); if (!say) return;
  const v = g || 'f', h = JP.fnv(v + '|' + say);
  if (!out.has(h)) out.set(h, {h, v, say});
};
for (const w of JP.VL) { add(w.s || w.ja); if (w.x) add(w.x[1]); }
for (const g of JP.GRAMMAR) {
  for (const e of g.examples) add(e[1]);
  if (g.table) for (const r of g.table.rows) for (const c of r) if (typeof c === 'string' && c.includes('|')) add(c.split('|')[1].split(' / ')[0]);
}
for (const L of JP.LESSONS) { for (const e of L.ex) add(e[1]); for (const e of L.pron.say) add(e[3] || e[1]); }
for (const t of JP.TALKS) for (const ln of t.lines) add(ln[2], (t.roles[ln[0]] || [])[1]);
for (const s of JP.SOUNDS) for (const e of s.ex) add(e[3] || e[1]);
for (const r of JP.ROMAJI) add(r[4]);
add('こんにちは、よろしくお願いします。'); // the test button in Settings
console.log(JSON.stringify([...out.values()]));
