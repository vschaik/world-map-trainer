// Builds ../countries.json: every country and dependent territory with a map shape, plus the UK's four countries.
// Run after download.js. See the README for how the list was decided.
const fs = require('fs');
const path = require('path');
const topo = require('world-atlas/countries-50m.json');
const wc = require('world-countries');
const {feature, quantize} = require('topojson-client');
const {topology} = require('topojson-server');
const {presimplify, simplify, quantile} = require('topojson-simplify');

const by = {};
for (const c of wc) if (c.ccn3) by[c.ccn3] = c;
const kos = wc.find(c => c.cca3 === 'UNK');

// Status shown in Explore for anything that is not a fully independent, widely recognised state.
const ST = {};
const set = (s, ...codes) => codes.forEach(c => ST[c] = s);
set('British Overseas Territory', 'AIA', 'BMU', 'IOT', 'VGB', 'CYM', 'FLK', 'GIB', 'MSR', 'PCN', 'SHN', 'SGS', 'TCA');
set('Crown Dependency', 'GGY', 'JEY', 'IMN');
set('Part of the Kingdom of Denmark', 'FRO', 'GRL');
set('Constituent country of the Kingdom of the Netherlands', 'ABW', 'CUW', 'SXM');
set('French overseas territory', 'BLM', 'MAF', 'NCL', 'PYF', 'SPM', 'WLF', 'ATF');
set('US territory', 'ASM', 'GUM', 'MNP', 'PRI', 'VIR');
set('US territory (uninhabited)', 'UMI');
set('Overseas department of France', 'GUF', 'GLP', 'MTQ', 'REU', 'MYT');
set('Australian external territory', 'NFK', 'HMD', 'CXR', 'CCK');
set('Special municipality of the Netherlands', 'BES');
set('Self-governing, in free association with New Zealand', 'COK', 'NIU');
set('Special administrative region of China', 'HKG', 'MAC');
set('Autonomous region of Finland', 'ALA');
set('Disputed territory', 'ESH');
set('Partially recognised state', 'TWN', 'PSE', 'UNK');

const region = c => c.region === 'Americas' ? (c.subregion === 'South America' ? 'South America' : 'North America') : c.region;
// gaps in the countries dataset
const FIX = {MAC: {c: 'Macau'}, BES: {f: '\u{1F1F3}\u{1F1F1}'}};
const props = c => ({n: c.name.common, r: region(c), s: c.subregion || region(c), c: (c.capital || [])[0] || '', f: c.flag || '', q: 1,
  ...(FIX[c.cca3] || {}),
  ...(ST[c.cca3] ? {st: ST[c.cca3]} : {})});

// merge shapes that share a code (Australia + Ashmore and Cartier Is.)
let geoms = topo.objects.countries.geometries;
const mp = g => g.type === 'Polygon' ? [g.arcs] : g.arcs;
const seen = {};
geoms = geoms.filter(g => {
  if (!g.id) return true;
  const f = seen[g.id];
  if (!f) { seen[g.id] = g; return true; }
  const main = /Is\.|Ter\./.test(g.properties.name) ? f : g, other = main === f ? g : f;
  main.arcs = [...mp(main), ...mp(other)]; main.type = 'MultiPolygon'; seen[g.id] = main;
  if (main === g) f.drop = 1;
  return main === g;
});
geoms = geoms.filter(g => !g.drop);

const miss = [];
for (const g of geoms) {
  let c = by[g.id];
  if (!c && g.properties.name === 'Kosovo') c = kos;
  if (c && c.cca3 !== 'ATA') g.properties = props(c);
  else { miss.push(g.properties.name); g.properties = {n: g.properties.name, q: 0}; }
}
topo.objects.countries.geometries = geoms;
const fc = feature(topo, topo.objects.countries);

// Somaliland and Northern Cyprus are internationally part of Somalia and Cyprus: dissolve them into those shapes
{
  const {merge} = require('topojson-client');
  for (const [main, part] of [['Somalia', 'Somaliland'], ['Cyprus', 'N. Cyprus']]) {
    const gm = geoms.find(g => g.properties.n === main), gp = geoms.find(g => g.properties.n === part);
    const fm = fc.features.find(f => f.properties.n === main), fp = fc.features.find(f => f.properties.n === part);
    fm.geometry = merge(topo, [gm, gp]);
    fc.features.splice(fc.features.indexOf(fp), 1);
    miss.splice(miss.indexOf(part), 1);
  }
}

// Split shapes that hold more than one place: Bonaire, Sint Eustatius and Saba out of the Netherlands,
// and Christmas Island / Cocos (Keeling) Islands out of "Indian Ocean Ter."
{
  const polys = f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const part = (f, keep) => polys(f).filter(p => keep(p[0][0][0]));
  const nl = fc.features.find(f => f.properties.n === 'Netherlands');
  const bes = part(nl, x => x < -50);
  nl.geometry = {type: 'MultiPolygon', coordinates: part(nl, x => x >= -50)};
  // the three islands share ISO code BQ but are separate special municipalities, so each is its own entry
  const BES = [['Bonaire', 'Kralendijk', -68.3, 12.2], ['Sint Eustatius', 'Oranjestad', -63.0, 17.5], ['Saba', 'The Bottom', -63.2, 17.6]];
  const closest = poly => {
    const [x, y] = require('d3').geoCentroid({type: 'Polygon', coordinates: poly});
    return BES.reduce((a, b) => Math.hypot(b[2] - x, b[3] - y) < Math.hypot(a[2] - x, a[3] - y) ? b : a);
  };
  for (const [n, c] of BES) {
    fc.features.push({type: 'Feature', geometry: {type: 'MultiPolygon', coordinates: bes.filter(poly => closest(poly)[0] === n)},
      properties: {...props(by['535']), n, c}});
  }
  const iot = fc.features.find(f => f.properties.n === 'Indian Ocean Ter.');
  fc.features.splice(fc.features.indexOf(iot), 1);
  miss.splice(miss.indexOf('Indian Ocean Ter.'), 1);
  fc.features.push({type: 'Feature', geometry: {type: 'MultiPolygon', coordinates: part(iot, x => x > 100)}, properties: props(by['162'])});
  fc.features.push({type: 'Feature', geometry: {type: 'MultiPolygon', coordinates: part(iot, x => x <= 100)}, properties: props(by['166'])});
}

// Saint Helena, Ascension and Tristan da Cunha: the 1:50m shape lacks Tristan, so use the 1:10m one
{
  const t10 = require('world-atlas/countries-10m.json');
  const f10 = feature(t10, t10.objects.countries).features.find(f => f.id === '654');
  fc.features.find(f => f.properties.n === by['654'].name.common).geometry = f10.geometry;
}

// Overseas parts and distinct island groups drawn inside a larger shape get their own entries
{
  const polys = f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const ctr = p => require('d3').geoCentroid({type: 'Polygon', coordinates: p});
  const take = (from, test, properties) => {
    const f = fc.features.find(f => f.properties.n === from), all = polys(f);
    const out = all.filter(p => test(ctr(p))), rest = all.filter(p => !test(ctr(p)));
    f.geometry = {type: 'MultiPolygon', coordinates: rest};
    fc.features.push({type: 'Feature', geometry: {type: 'MultiPolygon', coordinates: out}, properties});
  };
  const near = (x, y, d = 2) => ([a, b]) => Math.abs(a - x) < d && Math.abs(b - y) < d;
  take('France', near(-53.2, 3.9, 4), props(by['254']));
  take('France', near(-61.5, 16.1, 1), props(by['312']));
  take('France', near(-61.0, 14.7, 0.5), props(by['474']));
  take('France', near(55.5, -21.1), props(by['638']));
  take('France', near(45.1, -12.8), props(by['175']));
  const sj = by['744'];
  take('Norway', ([x, y]) => y > 74, {n: 'Svalbard', r: 'Europe', s: 'Northern Europe', c: 'Longyearbyen', f: '\u{1F1F3}\u{1F1F4}', q: 1, st: 'Part of Norway (Svalbard Treaty)'});
  take('Norway', near(-8.4, 71.0), {n: 'Jan Mayen', r: 'Europe', s: 'Northern Europe', c: '', f: '\u{1F1F3}\u{1F1F4}', q: 1, st: 'Part of Norway'});

  // Canary Islands, Madeira and the Azores: autonomous regions without their own ISO code
  take('Spain', ([x, y]) => y < 31, {n: 'Canary Islands', r: 'Africa', s: 'Northern Africa', c: 'Santa Cruz de Tenerife and Las Palmas',
    f: '\u{1F1EE}\u{1F1E8}', q: 1, st: 'Autonomous community of Spain'});
  take('Portugal', near(-17.0, 32.8), {n: 'Madeira', r: 'Africa', s: 'Northern Africa', c: 'Funchal',
    f: '\u{1F1F5}\u{1F1F9}', q: 1, st: 'Autonomous region of Portugal'});
  take('Portugal', ([x, y]) => x < -20, {n: 'Azores', r: 'Europe', s: 'Southern Europe', c: 'Ponta Delgada',
    f: '\u{1F1F5}\u{1F1F9}', q: 1, st: 'Autonomous region of Portugal'});

  // Saint Helena, Ascension and Tristan da Cunha: three islands up to 2,400 km apart, each with its own administration
  const sh = by['654'].name.common, shp = props(by['654']);
  take(sh, near(-14.4, -7.9), {...shp, n: 'Ascension Island', c: 'Georgetown', f: '\u{1F1E6}\u{1F1E8}'});
  take(sh, ([x, y]) => y < -30, {...shp, n: 'Tristan da Cunha', c: 'Edinburgh of the Seven Seas', f: '\u{1F1F9}\u{1F1E6}'});
  const rest = fc.features.find(f => f.properties.n === sh);
  rest.properties = {...shp, n: 'Saint Helena', c: 'Jamestown'};
}

// South Georgia: use the territory's full name, as its shape includes the South Sandwich Islands
fc.features.find(f => f.properties.n === by['239'].name.common).properties.n = 'South Georgia and the South Sandwich Islands';

// Tuvalu, Gibraltar and the US Minor Outlying Islands are only in the 10m data
const t10 = require('world-atlas/countries-10m.json');
for (const id of ['798', '292', '581']) {
  const f = feature(t10, t10.objects.countries).features.find(f => f.id === id);
  f.properties = props(by[id]);
  if (id === '581') Object.assign(f.properties, {n: 'US Minor Outlying Islands', r: 'Oceania', s: 'Polynesia'});
  fc.features.push(f);
}

// England, Scotland, Wales, Northern Ireland from Natural Earth map units, drawn on top of the UK
const mu = JSON.parse(fs.readFileSync(path.join(__dirname, 'ne', 'ne_50m_admin_0_map_units.geojson'))).features;
const UK = {
  England: {c: 'London', f: '\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}'},
  Scotland: {c: 'Edinburgh', f: '\u{1F3F4}\u{E0067}\u{E0062}\u{E0073}\u{E0063}\u{E0074}\u{E007F}'},
  Wales: {c: 'Cardiff', f: '\u{1F3F4}\u{E0067}\u{E0062}\u{E0077}\u{E006C}\u{E0073}\u{E007F}'},
  'Northern Ireland': {c: 'Belfast', f: ''}
};
for (const [n, x] of Object.entries(UK)) {
  const f = mu.find(f => f.properties.GEOUNIT === n);
  fc.features.push({type: 'Feature', geometry: f.geometry,
    properties: {n, r: 'Europe', s: 'Northern Europe', c: x.c, f: x.f, q: 1, pa: 'United Kingdom', st: 'Constituent country of the United Kingdom'}});
}

// tr: dependent territory (hidden when the Territories switch is off); pa: the country it is part of
const SOVEREIGNISH = ['Partially recognised state', 'Disputed territory', 'Constituent country of the United Kingdom'];
const PART_OF = {'Canary Islands': 'Spain', Madeira: 'Portugal', Azores: 'Portugal', 'French Guiana': 'France', Guadeloupe: 'France', Martinique: 'France', 'Réunion': 'France', Mayotte: 'France',
  Svalbard: 'Norway', 'Jan Mayen': 'Norway', Bonaire: 'Netherlands', 'Sint Eustatius': 'Netherlands', Saba: 'Netherlands'};
for (const f of fc.features) {
  const p = f.properties;
  if (p.st && !SOVEREIGNISH.includes(p.st)) p.tr = 1;
  if (PART_OF[p.n]) p.pa = PART_OF[p.n];
}

const nt = topology({countries: fc}, 1e6);
const p = presimplify(nt);
// keep every point of small islands, so tiny places keep their outline instead of collapsing to a dot
for (const arc of p.arcs) {
  const xs = arc.map(q => q[0]), ys = arc.map(q => q[1]);
  if (Math.max(...xs) - Math.min(...xs) < 1 && Math.max(...ys) - Math.min(...ys) < 1) for (const q of arc) q[2] = Infinity;
}
const out = quantize(simplify(p, quantile(p, 0.5)), 1e5);
fs.writeFileSync(path.join(__dirname, '..', 'countries.json'), JSON.stringify(out));

const q = fc.features.filter(f => f.properties.q);
console.log('quiz', q.length, 'of which with status', q.filter(f => f.properties.st).length, '| not quizzed:', miss.join(', '));
const regs = {};
q.forEach(f => regs[f.properties.r] = (regs[f.properties.r] || 0) + 1);
console.log(regs);
console.log('territories', q.filter(f => f.properties.tr).length, 'without', q.filter(f => !f.properties.tr).length);
console.log('names unique:', new Set(q.map(f => f.properties.n)).size === q.length);
