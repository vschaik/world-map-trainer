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
  ...((c.capital || []).length > 1 ? {cs: c.capital} : {}),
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

// Western Sahara: Natural Earth's 1:50m shapes give Morocco everything west of the Moroccan-built wall (the de facto line
// of control). Redraw it on the internationally recognised border, the 27°40'N parallel: everything of Morocco's shape
// south of that line becomes part of Western Sahara, as on UN maps and in most atlases.
{
  const pc = require('polygon-clipping');
  const rw = mp => mp.map(poly => poly.map(ring => ring.slice().reverse()));  // d3 and polygon-clipping wind rings oppositely
  const mp = f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const ma = fc.features.find(f => f.properties.n === 'Morocco'), ws = fc.features.find(f => f.properties.n === 'Western Sahara');
  const south = [[[-20, 20], [-5, 20], [-5, 27.6667], [-20, 27.6667], [-20, 20]]];
  const strip = pc.intersection(rw(mp(ma)), south);
  ws.geometry = {type: 'MultiPolygon', coordinates: rw(pc.union(rw(mp(ws)), strip))};
  ma.geometry = {type: 'MultiPolygon', coordinates: rw(pc.difference(rw(mp(ma)), south))};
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
      properties: {...props(by['535']), n, c, cs: undefined}});
  }
  const iot = fc.features.find(f => f.properties.n === 'Indian Ocean Ter.');
  fc.features.splice(fc.features.indexOf(iot), 1);
  miss.splice(miss.indexOf('Indian Ocean Ter.'), 1);
  fc.features.push({type: 'Feature', geometry: {type: 'MultiPolygon', coordinates: part(iot, x => x > 100)}, properties: props(by['162'])});
  fc.features.push({type: 'Feature', geometry: {type: 'MultiPolygon', coordinates: part(iot, x => x <= 100)}, properties: props(by['166'])});
}

// Use the 1:10m shape where the 1:50m one lacks islands: Tristan da Cunha (St Helena), Pitcairn Island, Grand Turk
{
  const t10 = require('world-atlas/countries-10m.json');
  for (const id of ['654', '612', '796']) {
    const f10 = feature(t10, t10.objects.countries).features.find(f => f.id === id);
    fc.features.find(f => f.properties.n === by[id].name.common).geometry = f10.geometry;
  }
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
  // leave out Navassa Island (uninhabited, claimed by Haiti): the only one of these islands in the Caribbean
  if (id === '581' && f.geometry.type === 'MultiPolygon')
    f.geometry.coordinates = f.geometry.coordinates.filter(poly => !(poly[0][0][0] > -90 && poly[0][0][0] < -60));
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

// Capital locations (cp: [lon, lat]) from Natural Earth's populated places: a town with the capital's name
// that lies in, or within 60 km of, the place itself. A few gaps are filled by hand below.
{
  const d3 = require('d3');
  const norm = t => (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
  const towns = JSON.parse(fs.readFileSync(path.join(__dirname, 'ne', 'ne_10m_populated_places_simple.geojson'))).features.map(f => f.properties);
  const byName = {};
  for (const t of towns) for (const n of new Set([t.name, t.nameascii, ...(t.namealt || '').split('|')].map(norm))) if (n) (byName[n] = byName[n] || []).push(t);
  const km = (f, pt) => {
    if (d3.geoContains(f, pt)) return 0;
    let best = Infinity;
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const poly of polys) for (const q of poly[0]) best = Math.min(best, d3.geoDistance(q, pt) * 6371);
    return best;
  };
  const HAND = {  // [lon, lat] where Natural Earth has no town of that name in the right place
    'Western Sahara': [-13.203, 27.154], 'United States Virgin Islands': [-64.931, 18.342], 'British Indian Ocean Territory': [72.411, -7.313],
    'Saint Helena': [-5.718, -15.925], 'Pitcairn Islands': [-130.101, -25.066], Anguilla: [-63.058, 18.217], 'British Virgin Islands': [-64.623, 18.426],
    'Turks and Caicos Islands': [-71.142, 21.461], Montserrat: [-62.215, 16.706], Jersey: [-2.105, 49.186], Guernsey: [-2.536, 49.456],
    Nauru: [166.920, -0.547], 'Saint Pierre and Miquelon': [-56.178, 46.780], 'Wallis and Futuna': [-176.174, -13.282], 'Saint Martin': [-63.083, 18.068],
    'Saint Barthélemy': [-62.849, 17.896], 'French Southern and Antarctic Lands': [70.219, -49.350], 'Norfolk Island': [167.955, -29.056],
    'Sint Maarten': [-63.047, 18.026], Bonaire: [-68.276, 12.150], 'Sint Eustatius': [-62.987, 17.482], Saba: [-63.232, 17.626],
    'Christmas Island': [105.668, -10.422], 'Cocos (Keeling) Islands': [96.828, -12.188], Mayotte: [45.227, -12.781],
    'Ascension Island': [-14.413, -7.926], 'Tristan da Cunha': [-12.311, -37.067]
  };
  const missing = [], used = [];
  for (const f of fc.features) {
    const p = f.properties;
    if (!p.q || !p.c) continue;
    if (HAND[p.n]) { p.cp = HAND[p.n]; if (km(f, p.cp) > 60) missing.push(p.n + ': hand location is ' + Math.round(km(f, p.cp)) + ' km away'); continue; }
    const name = p.c.split(' and ')[0];
    const cands = (byName[norm(name)] || []).map(t => ({t, d: km(f, [t.longitude, t.latitude])})).filter(x => x.d < 60)
      .sort((a, b) => (b.t.adm0cap - a.t.adm0cap) || (a.d - b.d) || (b.t.pop_max - a.t.pop_max));
    // otherwise: a town Natural Earth marks as a capital, lying in or right next to the place
    const capTowns = cands.length ? cands : towns.filter(t => /capital/i.test(t.featurecla))
      .map(t => ({t, d: km(f, [t.longitude, t.latitude])})).filter(x => x.d < 15).sort((a, b) => (b.t.adm0cap - a.t.adm0cap) || (b.t.pop_max - a.t.pop_max));
    if (capTowns.length) {
      p.cp = [+capTowns[0].t.longitude.toFixed(3), +capTowns[0].t.latitude.toFixed(3)];
      if (!cands.length) used.push(`${p.n}: ${p.c} = ${capTowns[0].t.name} [${capTowns[0].t.featurecla}]`);
    } else missing.push(p.n + ' (' + p.c + ')');
  }
  console.log('matched by capital status, check names:\n  ' + used.join('\n  '));
  console.log('capitals located', fc.features.filter(f => f.properties.cp).length, '| missing:', missing.join(', ') || 'none');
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

const fcLite = JSON.parse(JSON.stringify(fc));  // topology() rewrites its input, so keep a copy for the light outline
const nt = topology({countries: fc}, 1e6);
const p = presimplify(nt);
// keep every point of small islands, so tiny places keep their outline instead of collapsing to a dot
for (const arc of p.arcs) {
  const xs = arc.map(q => q[0]), ys = arc.map(q => q[1]);
  if (Math.max(...xs) - Math.min(...xs) < 1 && Math.max(...ys) - Math.min(...ys) < 1) for (const q of arc) q[2] = Infinity;
}
const out = quantize(simplify(p, quantile(p, 0.5)), 1e5);
fs.writeFileSync(path.join(__dirname, '..', 'countries.json'), JSON.stringify(out));

// A light outline of the same countries, drawn while the globe is being spun (redrawing every detail each frame is too slow)
{
  const {filter, filterWeight} = require('topojson-simplify');
  const pl = presimplify(topology({countries: fcLite}, 1e5));
  const minW = quantile(pl, 0.08);  // keep about 8% of points
  // drop tiny islands, but never a country that borders another (Belgium, Moldova): a hole would show through the land
  const uses = new Map(), arcsOf = g => g.type === 'Polygon' ? g.arcs : g.type === 'MultiPolygon' ? g.arcs.flat() : [];
  for (const g of pl.objects.countries.geometries) for (const ring of arcsOf(g)) for (const i of ring) { const k = i < 0 ? ~i : i; uses.set(k, (uses.get(k) || 0) + 1); }
  const small = filterWeight(pl, minW * 40);
  const flat = filterWeight(pl, minW * 0.5);  // ...but not one squashed flat by the simplification, which would fill the whole globe
  const keep = (ring, interior) => (ring.some(i => uses.get(i < 0 ? ~i : i) > 1) && flat(ring, interior)) || small(ring, interior);
  const lite = quantize(filter(simplify(pl, minW), keep), 1e4);
  for (const g of lite.objects.countries.geometries) g.properties = {};
  fs.writeFileSync(path.join(__dirname, '..', 'lite.json'), JSON.stringify(lite));
}


const q = fc.features.filter(f => f.properties.q);
console.log('quiz', q.length, 'of which with status', q.filter(f => f.properties.st).length, '| not quizzed:', miss.join(', '));
const regs = {};
q.forEach(f => regs[f.properties.r] = (regs[f.properties.r] || 0) + 1);
console.log(regs);
console.log('territories', q.filter(f => f.properties.tr).length, 'without', q.filter(f => !f.properties.tr).length);
console.log('names unique:', new Set(q.map(f => f.properties.n)).size === q.length);
