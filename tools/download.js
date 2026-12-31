// Downloads the Natural Earth layers the build needs into tools/ne/ (skipped if already there).
// Pinned to one commit of github.com/nvkelso/natural-earth-vector so rebuilds give the same result.
const fs = require('fs');
const path = require('path');

const COMMIT = 'ca96624a56bd078437bca8184e78163e5039ad19';
const FILES = [
  'ne_10m_geography_marine_polys.geojson', // seas, gulfs, bays, oceans
  'ne_50m_lakes.geojson',                  // lakes
  'ne_50m_admin_0_map_units.geojson',      // England, Scotland, Wales, Northern Ireland
  'ne_10m_populated_places_simple.geojson', // capital cities
  'ne_10m_populated_places.geojson'        // the same with names in other languages (for i18n.js)
];
const dir = path.join(__dirname, 'ne');

(async () => {
  fs.mkdirSync(dir, {recursive: true});
  for (const f of FILES) {
    const out = path.join(dir, f);
    if (fs.existsSync(out)) { console.log('have', f); continue; }
    const url = `https://raw.githubusercontent.com/nvkelso/natural-earth-vector/${COMMIT}/geojson/${f}`;
    console.log('downloading', f);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${res.status} for ${url}`);
    fs.writeFileSync(out, Buffer.from(await res.arrayBuffer()));
  }
})().catch(e => { console.error(e.message); process.exit(1); });
