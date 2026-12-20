# World map trainer

A small offline-capable web app for learning to recognise places on a world map.

**Use it here: https://vschaik.github.io/world-map-trainer/**

Choose what to learn:

- **Countries**: 202 countries, or 252 with the **Territories** switch turned on (it is off by default)
- **Seas**: 98 oceans, seas, gulfs and bays
- **Lakes**: 91 lakes
- **Mixed**: all of the above together

Practise the whole world, one continent, or the Arctic or Antarctic, in one of three modes:

- **Find it**: tap the named place.
- **Name it**: pick the highlighted place from four nearby choices.
- **Explore**: tap anything to see its name and details.

Missed places come back more often until you get them right three times in a row.
Progress is stored in each person's own browser (localStorage) and never leaves their device.

## How the list of places was decided

### Countries and territories (252)

The starting point is every place that has its own ISO 3166-1 country code (the international standard behind codes like GB, FR or AW) **and** its own shape on the Natural Earth world map. Antarctica is drawn on the map but not asked, because it isn't a country.

That gives:

| Group | Count | Examples |
|---|---|---|
| UN member states | 193 | |
| UN observer state | 1 | Vatican City |
| Partially recognised states | 3 | Taiwan, Kosovo, Palestine |
| Disputed territory | 1 | Western Sahara |
| Constituent countries of the UK | 4 | England, Scotland, Wales, Northern Ireland |
| Dependent territories and other non-sovereign places | 50 | Gibraltar, Jersey, Aruba, Puerto Rico, Hong Kong, Réunion, Svalbard |

Adjustments to that rule:

- **Added without an ISO code:** England, Scotland, Wales and Northern Ireland, from Natural Earth's map units layer. The United Kingdom is still asked as a whole as well: when asked for the UK, a tap anywhere in it counts, and when asked to name the UK all four parts light up.
- **Split out of a larger shape:** the Caribbean Netherlands (from the Netherlands); French Guiana, Guadeloupe, Martinique, Réunion and Mayotte (from France); Svalbard and Jan Mayen (from Norway, asked separately although they share one ISO code); Christmas Island and the Cocos (Keeling) Islands (stored together in Natural Earth).
- **Taken from the more detailed 1:10m map** because the 1:50m map has no shape for them: Tuvalu, Gibraltar and the US Minor Outlying Islands.
- **Merged:** Ashmore and Cartier Islands are part of Australia's shape.
- **Merged into the internationally recognised country:** Somaliland is part of Somalia's shape and Northern Cyprus part of Cyprus's (Natural Earth draws them separately, but neither has an ISO code).
- **Not asked:** Tokelau and Bouvet Island (no shape in Natural Earth), and the Siachen Glacier (a small disputed area between India and Pakistan, drawn on the map but without an ISO code).

The **Territories** switch in the header turns the 50 dependent territories on or off (it is off by default). With it off, 202 are asked: the UN members, Vatican City, the partially recognised states, Western Sahara and the four UK nations. Overseas parts of a country (French Guiana and the other French overseas departments, Svalbard and Jan Mayen, the Caribbean Netherlands) then simply count as part of France, Norway or the Netherlands.

Every place that isn't a fully recognised independent state shows its status in Explore, for example "Crown Dependency", "British Overseas Territory" or "Special administrative region of China". The quiz calls these "this place" rather than "this country".

### Seas, gulfs and bays (98)

From Natural Earth's marine areas layer: all oceans, seas, gulfs and bays at the three most prominent map ranks, plus a hand-picked set of well-known smaller ones (for example the Aegean Sea, Gulf of Finland, Chesapeake Bay, Sea of Azov) and two channels (the English Channel and the Mozambique Channel). Pieces with the same name are merged, so each ocean is one entry.

### Lakes (91)

From Natural Earth's 1:50m lakes layer: the largest lakes by area, plus well-known smaller ones (for example Lake Geneva, Lough Neagh, Lake Balaton, Lake Tahoe, the Dead Sea). A few large reservoirs are included (for example Volta, Kariba, Nasser). Natural Earth stores bare names ("Superior", "Nyanza"), so each has a display name ("Lake Superior", "Lake Victoria"); the Aral Sea and Lake Eyre, which Natural Earth stores in parts, are one entry each.

## How regions were decided

- **Countries and territories:** the continent comes from the mledoze/countries dataset, which follows the UN's regional groupings, with the Americas split into North America (including Central America and the Caribbean) and South America. The US Minor Outlying Islands are placed in Oceania because almost all of them are in the Pacific.
- **Seas and lakes:** each one is assigned to every continent whose coast or land is closest to at least a fifth of its outline. A sea can therefore belong to more than one region: the Mediterranean is in Europe and Africa, the Red Sea in Africa and Asia. Russia east of the Urals counts as Asia for this. The five oceans are only in **World**.
- **Arctic:** the countries with land inside the Arctic Circle (Russia, Canada, the United States, Norway, Sweden, Finland and Iceland), plus Greenland, Svalbard and Jan Mayen, and any sea or lake whose centre lies north of 64°N.
- **Antarctic:** places the countries dataset assigns to the Antarctic (South Georgia, the French Southern and Antarctic Lands, Heard Island and McDonald Islands), plus any sea whose centre lies south of 55°S.
- **World** includes everything in the selected category.

Places can therefore appear in both a continent and a polar region; Greenland, for example, is in North America and the Arctic.

## Putting it online

It's a plain static site with no build step and no server code. Upload the whole folder to any static host, for example:

- **Netlify Drop**: drag the folder onto https://app.netlify.com/drop
- **GitHub Pages**: push the folder to a repository and turn on Pages in its settings
- **Cloudflare Pages**, or any web server

It must be served over https (or from localhost). Opening `index.html` directly from disk won't load the map.

## Installing on a phone

- **iPhone/iPad (Safari)**: Share → Add to Home Screen.
- **Android (Chrome)**: menu → Install app (or Add to Home screen).

After the first visit it works offline.

## Updating

The app loads its files from the network first and falls back to its offline copy, so a single launch while online picks up the latest release. If you change any file, also change `VERSION` in `sw.js`: an app that is already open then reloads itself with the new version when the person comes back to it.

## Credits and licences

- Map shapes: Natural Earth (public domain): countries via the world-atlas package (ISC); seas and lakes from Natural Earth's marine areas and lakes layers.
- Country names, regions, capitals and flags: mledoze/countries (ODbL 1.0). If you redistribute `countries.json`, keep this attribution.
- d3 and topojson-client (ISC). Fonts: Outfit and Inter (SIL Open Font License).
