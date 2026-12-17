// Load the Japanese course scripts in Node with a few browser stand-ins, and return the JP object.
const vm = require('vm'), fs = require('fs'), path = require('path');
const JS = path.join(__dirname, '../../docs/projects/japanese/js/');
module.exports = function (extra = []) {
  const files = ['data/vocab.js', 'data/grammar.js', 'data/lessons.js', 'data/talks.js', 'data/sounds.js', 'core.js', ...extra];
  const store = {};
  const ctx = {console, setTimeout, clearTimeout, TextEncoder, location: {reload() {}, hash: ''},
    localStorage: {getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; }},
    document: {addEventListener() {}, getElementById() { return null; }, createElement() { return {setAttribute() {}, classList: {add() {}, remove() {}}}; }, body: {appendChild() {}}, documentElement: {dataset: {}}},
    navigator: {}, CustomEvent: function () {}, Audio: function () {}};
  ctx.window = ctx; vm.createContext(ctx);
  for (const f of files) vm.runInContext(fs.readFileSync(JS + f, 'utf8'), ctx, {filename: f});
  return ctx.JP;
};
