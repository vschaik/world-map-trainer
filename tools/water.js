// Builds ../water.json (run after countries.js, which it uses to work out regions): curated oceans, seas, gulfs, bays (object "seas") and lakes (object "lakes").
// Each feature: {n: display name, k: 's'|'l', t: type label, r: [regions it borders]}.
const fs = require('fs');
const d3 = require('d3');
const {feature, quantize} = require('topojson-client');
const {topology} = require('topojson-server');
const {presimplify, simplify, quantile} = require('topojson-simplify');
const path = require('path');
const NE = path.join(__dirname, 'ne') + '/';
const read = f => JSON.parse(fs.readFileSync(NE + f));

// ---- seas ----
const marine = read('ne_10m_geography_marine_polys.geojson').features;
const KEEP = new Set(['ocean', 'sea', 'bay', 'gulf']);
const EXTRA = ['Gulf of Finland', 'Ionian Sea', 'Aegean Sea', 'Gulf of Saint Lawrence', 'Bay of Fundy', 'Gulf of Tonkin',
  'Río de la Plata', 'Bohai Sea', 'Gulf of Maine', 'Chesapeake Bay', 'Balearic Sea', 'Bismarck Sea', 'Solomon Sea',
  'Gulf of Panama', 'Bay of Plenty', 'Molucca Sea', 'Sea of Azov', 'East Siberian Sea', 'Kattegat', 'Gulf of Riga',
  'Ligurian Sea', 'Sea of Marmara', 'Gulf of Suez', 'Gulf of Sidra', 'Bight of Benin', 'Gulf of Papua', 'Sea of Crete',
  'English Channel', 'Mozambique Channel', 'Gulf of Ob', 'Ungava Bay', 'Celtic Sea', 'Gulf of Aqaba'];
const TYPE = {ocean: 'Ocean', sea: 'Sea', bay: 'Bay', gulf: 'Gulf', channel: 'Channel'};
const seaBy = {};
for (const f of marine) {
  const p = f.properties, n = (p.name_en || p.name || '').trim();
  if (!n) continue;
  const ok = (KEEP.has(p.featurecla) && p.scalerank <= 3) || EXTRA.includes(n);
  if (!ok) continue;
  const g = seaBy[n] || (seaBy[n] = {type: 'Feature', properties: {n, k: 's', t: TYPE[p.featurecla] || 'Sea'}, geometry: {type: 'MultiPolygon', coordinates: []}});
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  g.geometry.coordinates.push(...polys);
}
// Every other piece of sea (straits, sounds, the Seto Inland Sea, the smaller Indonesian seas...; not rivers or lagoons,
// except the Wadden Sea, which Natural Earth calls a lagoon) joins the kept sea it
// shares the longest border with, so the oceans have no holes. Pieces touching only other such pieces join on a later pass.
{
  const key = c => c[0].toFixed(5) + ',' + c[1].toFixed(5);
  const vertsOf = polys => { const v = new Set(); for (const p of polys) for (const ring of p) for (const c of ring) v.add(key(c)); return v; };
  const owner = new Map();   // vertex -> names of kept seas that have it
  const addOwner = (n, polys) => { for (const k of vertsOf(polys)) { if (!owner.has(k)) owner.set(k, new Set()); owner.get(k).add(n); } };
  for (const [n, g] of Object.entries(seaBy)) addOwner(n, g.geometry.coordinates);
  let left = marine.filter(f => { const p = f.properties, n = (p.name_en || p.name || '').trim(); return p.featurecla !== 'river' && (p.featurecla !== 'lagoon' || n === 'Wadden Sea') && !(n && seaBy[n] && ((KEEP.has(p.featurecla) && p.scalerank <= 3) || EXTRA.includes(n))); })
    .map(f => ({name: (f.properties.name_en || f.properties.name || '?').trim(), polys: f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates}));
  const joined = {};
  for (let pass = 0; pass < 10 && left.length; pass++) {
    const next = [];
    for (const piece of left) {
      const votes = {};
      for (const k of vertsOf(piece.polys)) for (const n of owner.get(k) || []) votes[n] = (votes[n] || 0) + 1;
      const best = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];
      if (!best) { next.push(piece); continue; }
      seaBy[best[0]].geometry.coordinates.push(...piece.polys);
      addOwner(best[0], piece.polys);
      (joined[best[0]] = joined[best[0]] || []).push(piece.name);
    }
    if (next.length === left.length) break;
    left = next;
  }
  console.log('pieces joined to a neighbour:', Object.values(joined).flat().length, '- left out (touch no sea):', left.map(p => p.name).join(', ') || 'none');
}
console.log('seas', Object.keys(seaBy).length, 'missing extras:', EXTRA.filter(n => !seaBy[n]).join(', '));

// ---- lakes ----
const L = read('ne_50m_lakes.geojson').features;
const LAKES = {Superior: 0, Nyanza: 'Lake Victoria', Huron: 0, Michigan: 0, Tanganyika: 0, Baikal: 0, 'Great Bear': 'Great Bear Lake', Malawi: 0,
  'Great Slave': 'Great Slave Lake', Erie: 0, Winnipeg: 0, Ontario: 0, Ladoga: 0, Balkhash: 0, Volta: 0, Onega: 0, Saimaa: 0, Zaysan: 0,
  'Eyre North': 'Lake Eyre', 'Eyre South': 'Lake Eyre', Athabasca: 0, Titicaca: 0, Nicaragua: 0, Turkana: 0, Reindeer: 'Reindeer Lake',
  'Issyk-Kul': 0, 'Vänern': 0, Winnipegosis: 0, Torrens: 0, Albert: 0, Nettilling: 'Nettilling Lake', Taymyr: 0, Mweru: 0, Kariba: 0,
  Manitoba: 0, 'Päijänne': 0, Nipigon: 0, Woods: 'Lake of the Woods', Urmia: 0, Qinghai: 0, 'Great Salt': 'Great Salt Lake',
  Nasser: 0, Khanka: 0, 'Lagoa Mirim': 'Lagoa Mirim', Van: 0, 'North Aral Sea': 'Aral Sea', 'South Aral Sea': 'Aral Sea',
  'Barsakelmes': 'Aral Sea', Uvs: 'Uvs Lake', Tana: 0, Mistassini: 0, Kivu: 0, 'Khövsgöl Nuur': 'Lake Khövsgöl', Peipus: 0,
  'Tonlé Sap': 'Tonlé Sap', Hulun: 0, Tai: 'Lake Tai', Poyang: 'Poyang Lake', Mead: 0, IJsselmeer: 'IJsselmeer', Edward: 0,
  Kyoga: 0, 'Vättern': 0, 'General Carrera/Buenos Aires': 'General Carrera Lake', 'Mälaren': 0, Namtso: 'Namtso', Inari: 0,
  Argentino: 0, Okeechobee: 0, Champlain: 0, Sevan: 0, Toba: 0, 'Dead Sea': 'Dead Sea', 'Sea of Galilee': 'Sea of Galilee',
  Geneva: 0, Constance: 0, Neagh: 'Lough Neagh', Balaton: 0, Tahoe: 0, 'Taupō': 'Lake Taupō', Taupo: 'Lake Taupō', Chad: 0,
  Chapala: 0, Managua: 0, Gatun: 'Gatun Lake', Llanquihue: 0, 'Salton Sea': 'Salton Sea', Bangweulu: 0, Rukwa: 0,
  Tuz: 0, Vygozero: 'Lake Vyg', 'Mar Chiquita': 'Mar Chiquita', Bratsk: 'Bratsk Reservoir', Kuybyshev: 'Kuybyshev Reservoir', Rybinsk: 'Rybinsk Reservoir'};
const lakeBy = {}, seenKeys = new Set();
for (const f of L) {
  const p = f.properties, key = p.name_en || p.name;
  const key2 = key in LAKES ? key : (p.name in LAKES ? p.name : null);
  if (!key2) continue;
  seenKeys.add(key2);
  const n = LAKES[key2] || 'Lake ' + key2;
  const t = p.featurecla === 'Reservoir' ? 'Reservoir' : (/Sea$/.test(n) ? 'Lake' : 'Lake');
  const g = lakeBy[n] || (lakeBy[n] = {type: 'Feature', properties: {n, k: 'l', t}, geometry: {type: 'MultiPolygon', coordinates: []}});
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  g.geometry.coordinates.push(...polys);
}
console.log('lakes', Object.keys(lakeBy).length, 'missing:', Object.keys(LAKES).filter(k => !seenKeys.has(k)).join(', '));

// ---- regions: vote by nearest country along each water body's outline ----
const ct = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'countries.json')));
const cf = feature(ct, ct.objects.countries).features.filter(f => f.properties.q);
const pts = [];
for (const f of cf) {
  const rings = f.geometry.type === 'Polygon' ? f.geometry.coordinates : f.geometry.coordinates.flat();
  for (const ring of rings) for (let i = 0; i < ring.length; i += 2) pts.push([ring[i][0], ring[i][1], f.properties.n === 'Russia' && (ring[i][0] > 60 || ring[i][0] < -160) ? 'Asia' : f.properties.r]);
}
function regions(g, isLake) {
  const coords = g.geometry.coordinates.flat(2);
  const step = Math.max(1, Math.floor(coords.length / 160));
  const vote = {};
  let n = 0;
  for (let i = 0; i < coords.length; i += step) {
    const [x, y] = coords[i], c = Math.cos(y * Math.PI / 180);
    let best = Infinity, br = null;
    for (const q of pts) {
      let dx = Math.abs(q[0] - x); if (dx > 180) dx = 360 - dx;
      const d = (dx * c) ** 2 + (q[1] - y) ** 2;
      if (d < best) { best = d; br = q[2]; }
    }
    if (best < 36 || isLake) { vote[br] = (vote[br] || 0) + 1; n++; }
  }
  const r = Object.entries(vote).sort((a, b) => b[1] - a[1]);
  return r.filter(([k, v], i) => i === 0 || v / n >= 0.2).map(([k]) => k);
}
const seas = Object.values(seaBy), lakes = Object.values(lakeBy);
for (const g of seas) g.properties.r = g.properties.t === 'Ocean' ? [] : regions(g, false);
// A lake belongs to the region of the country it lies in (Russia east of 60°E counts as Asia);
// only if its centre is in no country does it fall back to the nearest-coast vote.
const regionAt = ([x, y]) => {
  const c = cf.find(f => d3.geoContains(f, [x, y]));
  if (!c) return null;
  return c.properties.n === 'Russia' && (x > 60 || x < -160) ? 'Asia' : c.properties.r;
};
for (const g of lakes) {
  const r = regionAt(d3.geoCentroid(g));
  g.properties.r = r ? [r] : regions(g, true);
}

// Which larger body of water each sea lies in (one step up; the app follows the chain, so the Adriatic is part of
// the Mediterranean, which is part of the Atlantic). Natural Earth cuts each sea out of the one around it, so a
// whole is drawn as its own leftover piece plus all its parts. Oceans follow the IHO's 'Limits of oceans and seas'
// (1953), with the Southern Ocean as it is now usually drawn.
const PART_OF = {
  // Atlantic
  'Sargasso Sea': 'Atlantic Ocean', 'Caribbean Sea': 'Atlantic Ocean', 'Gulf of Mexico': 'Atlantic Ocean', 'North Sea': 'Atlantic Ocean',
  'English Channel': 'Atlantic Ocean', 'Irish Sea': 'Atlantic Ocean', 'Bay of Biscay': 'Atlantic Ocean', 'Baltic Sea': 'Atlantic Ocean',
  'Kattegat': 'Atlantic Ocean', 'Mediterranean Sea': 'Atlantic Ocean', 'Black Sea': 'Atlantic Ocean', 'Sea of Marmara': 'Atlantic Ocean',
  'Gulf of Guinea': 'Atlantic Ocean', 'Labrador Sea': 'Atlantic Ocean', 'Gulf of Saint Lawrence': 'Atlantic Ocean',
  'Gulf of Maine': 'Atlantic Ocean', 'Chesapeake Bay': 'Atlantic Ocean', 'Río de la Plata': 'Atlantic Ocean',
  'Gulf of Honduras': 'Caribbean Sea', 'Bay of Campeche': 'Gulf of Mexico', 'Bight of Benin': 'Gulf of Guinea', 'Bay of Fundy': 'Gulf of Maine',
  'Gulf of Bothnia': 'Baltic Sea', 'Gulf of Finland': 'Baltic Sea', 'Gulf of Riga': 'Baltic Sea', 'Sea of Azov': 'Black Sea',
  'Adriatic Sea': 'Mediterranean Sea', 'Aegean Sea': 'Mediterranean Sea', 'Ionian Sea': 'Mediterranean Sea', 'Tyrrhenian Sea': 'Mediterranean Sea',
  'Ligurian Sea': 'Mediterranean Sea', 'Balearic Sea': 'Mediterranean Sea', 'Gulf of Sidra': 'Mediterranean Sea', 'Sea of Crete': 'Aegean Sea',
  // Arctic
  'Barents Sea': 'Arctic Ocean', 'Kara Sea': 'Arctic Ocean', 'Laptev Sea': 'Arctic Ocean', 'East Siberian Sea': 'Arctic Ocean',
  'Chukchi Sea': 'Arctic Ocean', 'Beaufort Sea': 'Arctic Ocean', 'Greenland Sea': 'Arctic Ocean', 'Norwegian Sea': 'Arctic Ocean',
  'White Sea': 'Arctic Ocean', 'Baffin Bay': 'Arctic Ocean', 'Hudson Bay': 'Arctic Ocean', 'Ungava Bay': 'Arctic Ocean',
  'Gulf of Ob': 'Kara Sea', 'James Bay': 'Hudson Bay',
  // Pacific
  'Bering Sea': 'Pacific Ocean', 'Gulf of Alaska': 'Pacific Ocean', 'Sea of Okhotsk': 'Pacific Ocean', 'Sea of Japan': 'Pacific Ocean',
  'Yellow Sea': 'Pacific Ocean', 'East China Sea': 'Pacific Ocean', 'South China Sea': 'Pacific Ocean', 'Philippine Sea': 'Pacific Ocean',
  'Celebes Sea': 'Pacific Ocean', 'Sulu Sea': 'Pacific Ocean', 'Molucca Sea': 'Pacific Ocean', 'Banda Sea': 'Pacific Ocean',
  'Java Sea': 'Pacific Ocean', 'Arafura Sea': 'Pacific Ocean', 'Coral Sea': 'Pacific Ocean', 'Tasman Sea': 'Pacific Ocean',
  'Solomon Sea': 'Pacific Ocean', 'Bismarck Sea': 'Pacific Ocean', 'Gulf of California': 'Pacific Ocean', 'Gulf of Panama': 'Pacific Ocean',
  'Bay of Plenty': 'Pacific Ocean', 'Bohai Sea': 'Yellow Sea', 'Gulf of Thailand': 'South China Sea', 'Gulf of Tonkin': 'South China Sea',
  'Gulf of Papua': 'Coral Sea', 'Gulf of Carpentaria': 'Arafura Sea',
  // Indian
  'Arabian Sea': 'Indian Ocean', 'Laccadive Sea': 'Indian Ocean', 'Bay of Bengal': 'Indian Ocean', 'Andaman Sea': 'Indian Ocean',
  'Red Sea': 'Indian Ocean', 'Gulf of Aden': 'Indian Ocean', 'Gulf of Oman': 'Indian Ocean', 'Persian Gulf': 'Indian Ocean',
  'Mozambique Channel': 'Indian Ocean', 'Great Australian Bight': 'Indian Ocean', 'Timor Sea': 'Indian Ocean',
  'Gulf of Aqaba': 'Red Sea', 'Gulf of Suez': 'Red Sea',
  // Southern
  'Weddell Sea': 'Southern Ocean', 'Ross Sea': 'Southern Ocean', 'Amundsen Sea': 'Southern Ocean', 'Bellingshausen Sea': 'Southern Ocean',
  'Scotia Sea': 'Southern Ocean',
};
for (const g of seas) if (PART_OF[g.properties.n]) g.properties.pa = PART_OF[g.properties.n];
const names = new Set(seas.map(g => g.properties.n));
console.log('part-of names not found:', Object.entries(PART_OF).flat().filter(n => !names.has(n)).join(', ') || 'none');
console.log('seas with no larger body:', seas.filter(g => !g.properties.pa).map(g => g.properties.n).join(', '));

// No inside-out or crumb-sized pieces: a ring wound the wrong way is the whole globe minus that ring, and would
// paint every ocean when its sea is highlighted. Turn such rings round, and drop pieces too small to matter (under ~4 km²).
for (const g of [...seas, ...lakes]) {
  const geom = g.geometry, polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
  const ok = [];
  for (const p of polys) {
    let q = p;
    if (d3.geoArea({type: 'Polygon', coordinates: q}) > 2 * Math.PI) q = q.map(r => r.slice().reverse());
    const a = d3.geoArea({type: 'Polygon', coordinates: q});
    if (a > 1e-7 && a < 2 * Math.PI) ok.push(q);
  }
  if (ok.length < polys.length) console.log(`  ${g.properties.n}: ${polys.length - ok.length} crumb(s) dropped`);
  g.geometry = ok.length === 1 ? {type: 'Polygon', coordinates: ok[0]} : {type: 'MultiPolygon', coordinates: ok};
}
const topo = topology({seas: {type: 'FeatureCollection', features: seas}, lakes: {type: 'FeatureCollection', features: lakes}}, 1e6);
const p = presimplify(topo);
const s = quantize(simplify(p, quantile(p, 0.8)), 1e5);
fs.writeFileSync(path.join(__dirname, '..', 'water.json'), JSON.stringify(s));
const byR = {};
for (const g of [...seas, ...lakes]) for (const r of g.properties.r.length ? g.properties.r : ['(world only)']) byR[g.properties.k + ' ' + r] = (byR[g.properties.k + ' ' + r] || 0) + 1;
console.log(byR);
console.log(seas.map(g => g.properties.n + ':' + g.properties.r.join('/')).join(', '));
