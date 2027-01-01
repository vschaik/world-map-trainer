// Place names in other languages, for the language picker: writes ../i18n/<lang>.json, each {"English name": "name"},
// for countries, capitals, seas and lakes. Run after countries.js and water.js.
// Countries: the mledoze/countries translations, then Natural Earth's map units (England, Scotland...), then HAND.
// Capitals: Natural Earth's populated places (the admin-0 capitals first). Seas and lakes: Natural Earth.
// A name with no translation is left out, and the app shows it in English.
const fs = require('fs'), path = require('path');
const wc = require('world-countries');
const LANGS = {nl: 'nld', fr: 'fra', de: 'deu', es: 'spa', it: 'ita'};   // app code -> mledoze code
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, f)));
const countries = read('../countries.json').objects.countries.geometries.map(g => g.properties).filter(p => p && p.n);
const water = read('../water.json');
const seas = water.objects.seas.geometries.map(g => g.properties), lakes = water.objects.lakes.geometries.map(g => g.properties);
const units = read('ne/ne_50m_admin_0_map_units.geojson').features.map(f => f.properties);
const marine = read('ne/ne_10m_geography_marine_polys.geojson').features.map(f => f.properties);
const nelakes = read('ne/ne_50m_lakes.geojson').features.map(f => f.properties);
const places = read('ne/ne_10m_populated_places.geojson').features.map(f => f.properties)
  .sort((a, b) => (b.FEATURECLA === 'Admin-0 capital') - (a.FEATURECLA === 'Admin-0 capital') || (b.POP_MAX || 0) - (a.POP_MAX || 0));
// places this app names itself, and corrections
const HAND = {
  nl: {'US Minor Outlying Islands': 'Kleine afgelegen eilanden van de Verenigde Staten', 'Canary Islands': 'Canarische Eilanden', 'Azores': 'Azoren', 'Madeira': 'Madeira', 'Saint Helena': 'Sint-Helena', 'Ascension Island': 'Ascension', 'Tristan da Cunha': 'Tristan da Cunha', 'Bonaire': 'Bonaire', 'Saba': 'Saba', 'Sint Eustatius': 'Sint Eustatius', 'Svalbard': 'Spitsbergen', 'Jan Mayen': 'Jan Mayen', 'South Georgia and the South Sandwich Islands': 'Zuid-Georgia en de Zuidelijke Sandwicheilanden', 'England': 'Engeland', 'Scotland': 'Schotland', 'Wales': 'Wales', 'Northern Ireland': 'Noord-Ierland'},
  fr: {'Sint Maarten': 'Sint Maarten', 'US Minor Outlying Islands': 'Îles mineures éloignées des États-Unis', 'Canary Islands': 'Îles Canaries', 'Azores': 'Açores', 'Madeira': 'Madère', 'Saint Helena': 'Sainte-Hélène', 'Ascension Island': 'Île de l’Ascension', 'Tristan da Cunha': 'Tristan da Cunha', 'Bonaire': 'Bonaire', 'Saba': 'Saba', 'Sint Eustatius': 'Saint-Eustache', 'Svalbard': 'Svalbard', 'Jan Mayen': 'Jan Mayen', 'South Georgia and the South Sandwich Islands': 'Géorgie du Sud-et-les îles Sandwich du Sud', 'England': 'Angleterre', 'Scotland': 'Écosse', 'Wales': 'Pays de Galles', 'Northern Ireland': 'Irlande du Nord'},
  de: {'US Minor Outlying Islands': 'Kleinere Amerikanische Überseeinseln', 'Canary Islands': 'Kanarische Inseln', 'Azores': 'Azoren', 'Madeira': 'Madeira', 'Saint Helena': 'St. Helena', 'Ascension Island': 'Ascension', 'Tristan da Cunha': 'Tristan da Cunha', 'Bonaire': 'Bonaire', 'Saba': 'Saba', 'Sint Eustatius': 'St. Eustatius', 'Svalbard': 'Spitzbergen', 'Jan Mayen': 'Jan Mayen', 'South Georgia and the South Sandwich Islands': 'Südgeorgien und die Südlichen Sandwichinseln', 'England': 'England', 'Scotland': 'Schottland', 'Wales': 'Wales', 'Northern Ireland': 'Nordirland'},
  es: {'US Minor Outlying Islands': 'Islas Ultramarinas Menores de Estados Unidos', 'Canary Islands': 'Islas Canarias', 'Azores': 'Azores', 'Madeira': 'Madeira', 'Saint Helena': 'Santa Elena', 'Ascension Island': 'Isla Ascensión', 'Tristan da Cunha': 'Tristán de Acuña', 'Bonaire': 'Bonaire', 'Saba': 'Saba', 'Sint Eustatius': 'San Eustaquio', 'Svalbard': 'Svalbard', 'Jan Mayen': 'Jan Mayen', 'South Georgia and the South Sandwich Islands': 'Islas Georgias del Sur y Sandwich del Sur', 'England': 'Inglaterra', 'Scotland': 'Escocia', 'Wales': 'Gales', 'Northern Ireland': 'Irlanda del Norte'},
  it: {'US Minor Outlying Islands': 'Isole minori esterne degli Stati Uniti', 'Canary Islands': 'Isole Canarie', 'Azores': 'Azzorre', 'Madeira': 'Madera', 'Saint Helena': 'Sant’Elena', 'Ascension Island': 'Isola di Ascensione', 'Tristan da Cunha': 'Tristan da Cunha', 'Bonaire': 'Bonaire', 'Saba': 'Saba', 'Sint Eustatius': 'Sint Eustatius', 'Svalbard': 'Svalbard', 'Jan Mayen': 'Jan Mayen', 'South Georgia and the South Sandwich Islands': 'Georgia del Sud e isole Sandwich Australi', 'England': 'Inghilterra', 'Scotland': 'Scozia', 'Wales': 'Galles', 'Northern Ireland': 'Irlanda del Nord'},
};
// Natural Earth often gives a lake's bare name ("Victoria", "Titicaca"): add the word for lake where it's missing
const LAKEWORD = {fr: [/\b(lac|mer|réservoir|étang)\b/i, x => 'Lac ' + x], es: [/\b(lago|mar|embalse|laguna)\b/i, x => 'Lago ' + x],
  it: [/\b(lago|mar|bacino|laguna)\b/i, x => 'Lago ' + x], de: [/(see|meer|stausee|järvi|nuur|\bhu|\bco)$/i, x => /(en|ern)$/.test(x) ? x : x + 'see'],
  nl: [/(meer|zee|järvi|nuur|hu)$/i, x => /(en|ern)$/.test(x) ? x : x + 'meer']};
const lakeName = (lang, x) => !x ? x : LAKEWORD[lang][0].test(x) ? x : LAKEWORD[lang][1](x);
const LAKE_HAND = {
  fr: {'Great Bear Lake': 'Grand lac de l’Ours', 'Great Slave Lake': 'Grand lac des Esclaves', 'Great Salt Lake': 'Grand Lac Salé', 'Lake of the Woods': 'Lac des Bois', 'Lake Superior': 'Lac Supérieur', 'Lake Geneva': 'Lac Léman', 'Lake Constance': 'Lac de Constance', 'Aral Sea': 'Mer d’Aral', 'Lake Eyre': 'Lac Eyre', 'Lake Taupō': 'Lac Taupo', 'Reindeer Lake': 'Lac du Renne'},
  es: {'Great Bear Lake': 'Gran Lago del Oso', 'Great Slave Lake': 'Gran Lago del Esclavo', 'Great Salt Lake': 'Gran Lago Salado', 'Lake of the Woods': 'Lago de los Bosques', 'Lake Constance': 'Lago de Constanza', 'Aral Sea': 'Mar de Aral', 'Lake Eyre': 'Lago Eyre', 'Lake Taupō': 'Lago Taupo', 'Lake Nicaragua': 'Lago de Nicaragua'},
  it: {'Great Bear Lake': 'Grande lago degli Orsi', 'Great Slave Lake': 'Grande lago degli Schiavi', 'Great Salt Lake': 'Gran Lago Salato', 'Lake of the Woods': 'Lago dei Boschi', 'Lake Peipus': 'Lago dei Ciudi', 'Lake Tuz': 'Lago Salato', 'Reindeer Lake': 'Lago delle Renne', 'Lake Constance': 'Lago di Costanza', 'Aral Sea': 'Lago d’Aral', 'Lake Eyre': 'Lago Eyre', 'Lake Taupō': 'Lago Taupo'},
  de: {'Lake Superior': 'Oberer See', 'Lake of the Woods': 'Lake of the Woods', 'Reindeer Lake': 'Reindeer Lake', 'Nettilling Lake': 'Nettilling-See', 'Lake Tahoe': 'Lake Tahoe', 'Lake Constance': 'Bodensee', 'Aral Sea': 'Aralsee', 'Lake Eyre': 'Eyresee', 'Lake Taupō': 'Lake Taupo', 'Lake Geneva': 'Genfersee'},
  nl: {'Great Slave Lake': 'Great Slave Lake', 'Great Salt Lake': 'Great Salt Lake', 'Lake of the Woods': 'Lake of the Woods', 'Reindeer Lake': 'Reindeer Lake', 'Nettilling Lake': 'Nettillingmeer', 'Lake Tahoe': 'Lake Tahoe', 'Lake Constance': 'Bodenmeer', 'Aral Sea': 'Aralmeer', 'Lake Eyre': 'Eyremeer', 'Lake Taupō': 'Taupomeer', 'Salton Sea': 'Salton Sea'},
};
// Wikipedia's article titles, where they differ from the names above: looked up through Wikidata (31 Dec 2026) by each
// place's Wikidata ID (from Natural Earth) or English article, with disambiguation in brackets removed ("Lusaka (stad)").
// Left out: titles that only add a formal word (Volksrepubliek China, Präfektur Tokio, Stadt Brüssel), a lake whose title
// needs its bracket ("Ciad (lago)"), Taiwan (de/es titles say Republic of China), wrong IDs in Natural Earth (Niamey,
// Bosnia), Sint Maarten in French and Spanish, whose title is the same as Saint Martin's, and Hong Kong's
// capital in French and Spanish, whose title is the same as the Seychelles' (Victoria). In Dutch, Saint Martin is
// Saint-Martin: its title, Sint-Maarten, differs from Sint Maarten's only by a hyphen. The build warns of any such pair.
const WIKI = read('i18n-wikipedia.json');
const out = path.join(__dirname, '../i18n');
fs.mkdirSync(out, {recursive: true});
for (const [lang, wl] of Object.entries(LANGS)) {
  const L = lang.toUpperCase(), names = {}, missing = [];
  const put = (en, x) => { if (x) x = x.charAt(0).toUpperCase() + x.slice(1); if (x && x !== en) names[en] = x; };   // labels start with a capital: 'mer du Nord' -> 'Mer du Nord'
  for (const p of countries) {
    const c = wc.find(c => c.name.common === p.n || c.name.official === p.n);
    const u = units.find(u => u.NAME_EN === p.n || u.NAME === p.n || u.GEOUNIT === p.n);
    const x = (HAND[lang] || {})[p.n] || (c && c.translations[wl] && c.translations[wl].common) || (u && u['NAME_' + L]);
    if (x) put(p.n, x); else missing.push(p.n);
    if (p.c) {
      const norm = x => (x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/gi, '').toLowerCase();
      // by name, allowing for spelling (Sana'a/Sanaa, Washington D.C./Washington, D.C.); else the country's one admin-0 capital
      const caps = c ? places.filter(q => q.FEATURECLA === 'Admin-0 capital' && (q.ADM0_A3 === c.cca3 || q.SOV_A3 === c.cca3)) : [];
      const inC = q => c && (q.ADM0_A3 === c.cca3 || q.SOV_A3 === c.cca3);
      const pl = places.find(q => inC(q) && [q.NAME, q.NAMEASCII, q.NAME_EN].includes(p.c))
        || places.find(q => inC(q) && [q.NAME, q.NAMEASCII, q.NAME_EN].some(x => norm(x) === norm(p.c)))
        || places.find(q => q.FEATURECLA === 'Admin-0 capital' && [q.NAME, q.NAMEASCII, q.NAME_EN].includes(p.c))
        || (caps.length === 1 ? caps[0] : null);
      const y = pl && pl['NAME_' + L];
      if (y) put(p.c, y); else missing.push(p.c);
    }
  }
  for (const s of seas) { const m = marine.find(m => (m.name_en || m.name) === s.n); const x = m && m['name_' + lang]; if (x) put(s.n, x); else missing.push(s.n); }
  for (const s of lakes) {
    const bare = s.n.replace(/^Lake /, '').replace(/ Lake$/, '');
    const m = nelakes.find(m => m.name === s.n || m.name_en === s.n || m.name_en === bare || m.name === bare);
    const x = (LAKE_HAND[lang] || {})[s.n] || lakeName(lang, m && m['name_' + lang]);
    if (x) put(s.n, x); else missing.push(s.n);
  }
  // last, the titles of the places' Wikipedia articles in this language where they differ (i18n-wikipedia.json)
  for (const [en, x] of Object.entries(WIKI[lang] || {})) put(en, x);
  fs.writeFileSync(path.join(out, lang + '.json'), JSON.stringify(names));
  // no two places may look alike in a language (Sint Maarten and Sint-Maarten): compare without accents, spaces or hyphens
  const seen = {}, key = x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/gi, '').toLowerCase();
  for (const p of [...countries.filter(p => p.q), ...seas, ...lakes]) { const x = names[p.n] || p.n, k = key(x); if (seen[k] && seen[k] !== p.n) console.log(`  WARNING ${lang}: "${x}" (${p.n}) looks the same as ${seen[k]}`); else seen[k] = p.n; }
  console.log(`${lang}: ${Object.keys(names).length} names, ${(fs.statSync(path.join(out, lang + '.json')).size / 1024).toFixed(0)} KB; no translation (shown in English): ${missing.length}`);
  if (process.argv[2]) console.log('  ' + missing.join(', '));
}
