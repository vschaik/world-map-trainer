// Adds each place's flag to ../countries.json (property fg: the file name in ../flags/) and copies the flag
// pictures there, from the flag-icons package (MIT). Run after countries.js.
// A place gets no flag when it has no flag of its own: Northern Ireland (no official flag since 1972), the Canary
// Islands and Saba (not in flag-icons), Antarctica, and places that fly another country's flag unchanged (Réunion,
// Svalbard, the US Minor Outlying Islands...): those would have two right answers.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const SRC = path.join(__dirname, 'node_modules/flag-icons/flags/4x3'), OUT = path.join(__dirname, '../flags');
const file = path.join(__dirname, '../countries.json'), topo = JSON.parse(fs.readFileSync(file));
const CODE = {'Azores': 'pt-20', 'Madeira': 'pt-30', 'Ascension Island': 'sh-ac', 'Tristan da Cunha': 'sh-ta', 'Saint Helena': 'sh-hl',
  'Bonaire': 'bq-bo', 'Sint Eustatius': 'bq-se', 'Saba': null, 'Canary Islands': null, 'Northern Ireland': null,
  'Svalbard': null, 'Jan Mayen': null, 'Antarctica': null, 'Siachen Glacier': null,
  // fly the flag of France, Australia or the US (found by rendering every flag small and comparing the pixels)
  'Saint Barthélemy': null, 'French Guiana': null, 'Guadeloupe': null, 'Saint Martin': null, 'Saint Pierre and Miquelon': null,
  'Réunion': null, 'Wallis and Futuna': null, 'Mayotte': null, 'Heard Island and McDonald Islands': null, 'US Minor Outlying Islands': null};
// flags that look almost the same when small: never offered side by side as choices (property fl: the look-alikes)
const ALIKE = [['eg', 'iq'], ['eg', 'ye'], ['ck', 'nz'], ['ai', 'nz'], ['mc', 'sg'], ['ro', 'td'], ['id', 'mc'], ['ms', 'sh-hl'], ['nl', 'lu']];
// the code in a flag emoji: two regional-indicator letters (🇫🇷 -> fr), or a tag sequence (England -> gb-eng)
const fromEmoji = f => {
  const cps = [...(f || '')].map(c => c.codePointAt(0));
  if (cps.length === 2 && cps.every(c => c >= 0x1F1E6 && c <= 0x1F1FF)) return cps.map(c => String.fromCharCode(c - 0x1F1E6 + 97)).join('');
  if (cps[0] === 0x1F3F4) { const s = cps.slice(1, -1).map(c => String.fromCharCode(c - 0xE0000)).join(''); return s.slice(0, 2) + '-' + s.slice(2); }
  return null;
};
const geoms = topo.objects.countries.geometries.filter(g => g.properties && g.properties.q);
// a country before its territories, so a territory flying the same flag is the one left without
geoms.sort((a, b) => (!!a.properties.tr - !!b.properties.tr));
fs.rmSync(OUT, {recursive: true, force: true}); fs.mkdirSync(OUT);
const byHash = {}, none = [], same = [];
for (const g of geoms) {
  const p = g.properties; delete p.fg; delete p.fl;
  const code = p.n in CODE ? CODE[p.n] : fromEmoji(p.f);
  const src = code && path.join(SRC, code + '.svg');
  if (!code || !fs.existsSync(src)) { none.push(p.n); continue; }
  const svg = fs.readFileSync(src), h = crypto.createHash('sha1').update(svg).digest('hex');
  if (byHash[h]) { same.push(`${p.n} (${byHash[h]})`); continue; }
  byHash[h] = p.n; p.fg = code; fs.writeFileSync(path.join(OUT, code + '.svg'), svg);
}
const byCode = Object.fromEntries(geoms.filter(g => g.properties.fg).map(g => [g.properties.fg, g.properties]));
for (const [a, b] of ALIKE) if (byCode[a] && byCode[b]) for (const [x, y] of [[a, b], [b, a]]) (byCode[x].fl = byCode[x].fl || []).push(byCode[y].n);
fs.writeFileSync(file, JSON.stringify(topo));
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(fs.readdirSync(OUT).filter(f => f.endsWith('.svg')).sort()));   // for the offline copy
const n = Object.keys(byHash).length;
console.log(`flags: ${n} places, ${(fs.readdirSync(OUT).reduce((s, f) => s + fs.statSync(path.join(OUT, f)).size, 0) / 1e6).toFixed(1)} MB`);
console.log('no flag of their own:', none.join(', '));
console.log('same flag as another place:', same.join(', '));
