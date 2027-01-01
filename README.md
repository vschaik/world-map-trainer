# World map trainer

A small offline-capable web app for learning to recognise places on a world map.

**Use it here: https://vschaik.github.io/world-map-trainer/**

Choose what to learn:

- **Countries**: 202 countries, or 259 with the **Territories** switch turned on (it is off by default)
- **Seas**: 98 oceans, seas, gulfs and bays
- **Lakes**: 91 lakes
- **Mixed**: all of the above together

Practise the whole world, one continent, or the Arctic or Antarctic, in one of three modes. On either map, pinch to zoom, or press and hold to zoom in towards a spot (it keeps zooming until you lift your finger).

- **Find it**: tap the named place.
- **Name it**: pick the highlighted place from four nearby choices.
- **Explore**: tap anything to see its name and details. Zoomed in to about continent level, every capital in the region is marked with a small star; the tapped country's capital gets a larger star and its name.

Turn on **Globe** (off by default) to see the world as a globe, without the stretching of a flat map: drag to spin it, pinch to zoom, press and hold to zoom in on a spot, or twist two fingers to turn it. With a keyboard, the arrow keys turn it a quarter turn: left and right round the Earth, up and down an eighth of a turn (to 45° or the pole). Tap the selected region button again to return to that region's view, with north at the top, without changing the question. Choosing a region turns the globe to it, and *Name it* (or a wrong answer in *Find it*) turns it to the place in question. While the globe is moving it shows a simplified outline (`lite.json`), and redraws in full detail when it stops.

Turn on **Capitals** (off by default) to quiz capital cities instead of countries: *Find it* names a capital and you tap its country; *Name it* highlights a country and you pick its capital from four nearby ones. Places without a capital (a few uninhabited islands) are skipped, and capital progress is kept separately from country progress.

Turn on **Flags** (off by default) to quiz flags instead: *Find it* shows a flag and you tap its country; *Name it* highlights a country and you pick its flag from four. Flags and Capitals can't both be on. Flags have their own progress, like capitals.

Missed places come back more often until you get them right three times in a row.
Progress is stored in each person's own browser (localStorage) and never leaves their device.

## How the list of places was decided

### Countries and territories (259)

The starting point is every place that has its own ISO 3166-1 country code (the international standard behind codes like GB, FR or AW) **and** its own shape on the Natural Earth world map. Antarctica is drawn on the map but not asked, because it isn't a country.

That gives:

| Group | Count | Examples |
|---|---|---|
| UN member states | 193 | |
| UN observer state | 1 | Vatican City |
| Partially recognised states | 3 | Taiwan, Kosovo, Palestine |
| Disputed territory | 1 | Western Sahara |
| Constituent countries of the UK | 4 | England, Scotland, Wales, Northern Ireland |
| Dependent territories and other non-sovereign places | 57 | Gibraltar, Jersey, Aruba, Puerto Rico, Hong Kong, Réunion, Svalbard, Canary Islands |

Adjustments to that rule:

- **Added without an ISO code:** England, Scotland, Wales and Northern Ireland, from Natural Earth's map units layer; and the Canary Islands (out of Spain's shape) and Madeira and the Azores (out of Portugal's), Spain's and Portugal's autonomous island regions. The United Kingdom is still asked as a whole as well: when asked for the UK, a tap anywhere in it counts, and when asked to name the UK all four parts light up.
- **Split out of a larger shape:** Bonaire, Sint Eustatius and Saba (from the Netherlands, asked separately although they share one ISO code); Saint Helena, Ascension Island and Tristan da Cunha (one British Overseas Territory and one ISO code, but three islands up to 2,400 km apart, each with its own administration; the shape comes from the 1:10m map, as the 1:50m one lacks Tristan da Cunha); French Guiana, Guadeloupe, Martinique, Réunion and Mayotte (from France); Svalbard and Jan Mayen (from Norway, asked separately although they share one ISO code); Christmas Island and the Cocos (Keeling) Islands (stored together in Natural Earth).
- **Taken from the more detailed 1:10m map** because the 1:50m map has no shape for them: Tuvalu, Gibraltar and the US Minor Outlying Islands; and, because the 1:50m shape lacks the island with the capital, Pitcairn Island and Grand Turk.
- **Merged:** Ashmore and Cartier Islands are part of Australia's shape.
- **Renamed:** South Georgia is listed under its full name, South Georgia and the South Sandwich Islands, because its shape includes both.
- **Western Sahara redrawn on its recognised border:** Natural Earth's 1:50m shapes give Morocco everything west of the Moroccan-built wall (the de facto line of control). The app redraws the boundary on the 27°40′N parallel, as on UN maps and in most atlases, so Western Sahara has its full extent of about 266,000 km².
- **Merged into the internationally recognised country:** Somaliland is part of Somalia's shape and Northern Cyprus part of Cyprus's (Natural Earth draws them separately, but neither has an ISO code).
- **Not asked:** Tokelau and Bouvet Island (no shape in Natural Earth), and the Siachen Glacier (a small disputed area between India and Pakistan, drawn on the map but without an ISO code).

The **Territories** switch in the header turns the 57 dependent territories on or off (it is off by default). With it off, 202 are asked: the UN members, Vatican City, the partially recognised states, Western Sahara and the four UK nations. Overseas parts of a country (French Guiana and the other French overseas departments, Svalbard and Jan Mayen, Bonaire, Sint Eustatius and Saba, the Canary Islands, Madeira and the Azores) then simply count as part of France, Norway, the Netherlands, Spain or Portugal.

Every place that isn't a fully recognised independent state shows its status in Explore, for example "Crown Dependency", "British Overseas Territory" or "Special administrative region of China". The quiz calls these "this place" rather than "this country".

### Languages

The app speaks English, Dutch, French, German, Spanish and Italian. It starts in your device's language if it's one of these, and the menu next to the score changes it; the choice is remembered. Your progress is kept per place, not per name, so switching language loses nothing.

The app's own text is in `i18n/ui.js`.

Place names in each language are the titles of the places' Wikipedia articles in that language: Amerikaanse Kleinere Afgelegen Eilanden, République du Congo, See Genezareth, Mar Mediterráneo, Lago di Tiberiade. They were looked up through Wikidata, using each place's Wikidata ID from Natural Earth (or its English Wikipedia article), with disambiguation in brackets left off ("Lusaka (stad)" becomes Lusaka). A few titles are not used, and the name below is kept instead:

- titles that only add a formal word: Volksrepubliek China, Präfektur Tokio, Stadt Brüssel, Republik Zypern;
- Taiwan, whose German and Spanish titles are "Republic of China";
- titles that would give two places the same or nearly the same name: Sint Maarten and Saint Martin in French and Spanish (and in Dutch, where the titles differ only by a hyphen, so Saint Martin keeps its French name, Saint-Martin), the capitals of Hong Kong and the Seychelles (both Victoria) in French and Spanish, and Italian lakes whose title needs its bracket ("Ciad (lago)" would read as Chad);
- two places Natural Earth links to the wrong article (Niamey and Bosnia and Herzegovina).

Where a place has no Wikipedia title that is used, its name comes from the mledoze/countries translations (countries), Natural Earth's names in other languages (capitals, seas and lakes) or a short list written by hand (the parts of the UK, the Canary Islands and the other places this app names itself). Natural Earth often gives a lake's bare name ("Victoria"), so the build adds the word for lake (Lac Victoria, Victoriameer). A name with no translation at all (mostly small capitals such as Adamstown, which are the same in every language) is shown in English.

**Correcting a name.** The Wikipedia titles are in `tools/i18n-wikipedia.json`, one list per language, each entry the English name followed by the name to show: for example `"Isle of Man": "Man"` in the Dutch list. Change an entry, or add one for a place that isn't listed, then run `npm run data` in `tools/` (or just `node i18n.js` there) to rebuild `i18n/<language>.json`. An entry in this file always wins over the other sources. The build warns if two places end up looking alike in a language.

In English the app adds "the" where a name needs it ("the Netherlands"). The other languages are worded so that a name always stands on its own ("Votre réponse : Belgique", "Hauptstadt: Italien"), which avoids articles, genders and changing word endings.

### Flags

The flag pictures come from the flag-icons package and are built into `flags/` by `tools/flags.js`. A place is left out of the flags quiz when it has no flag of its own: Northern Ireland (no official flag since 1972), the Canary Islands and Saba (not in flag-icons), and places that fly another country's flag unchanged, which would give two right answers (Réunion, French Guiana and France's other overseas parts, Svalbard and Jan Mayen, Heard Island, the US Minor Outlying Islands). Flags that look almost the same when small (Romania and Chad, Indonesia and Monaco, Egypt and Iraq...) are never offered side by side as choices.

### Capitals

Capital names come from the mledoze/countries dataset (South Africa lists all three of its capitals; the quiz uses Pretoria). Their locations come from Natural Earth's populated places layer: a town with the capital's name lying in, or within 60 km of, the place itself, or failing that a town Natural Earth marks as a capital there. 27 small territories that Natural Earth doesn't cover, and Western Sahara, have their capital's location entered by hand in `tools/countries.js`, each checked to lie within 60 km of the place.

### Seas, gulfs and bays (98)

From Natural Earth's marine areas layer: all oceans, seas, gulfs and bays at the three most prominent map ranks, plus a hand-picked set of well-known smaller ones (for example the Aegean Sea, Gulf of Finland, Chesapeake Bay, Sea of Azov) and two channels (the English Channel and the Mozambique Channel). Pieces with the same name are merged, so each ocean is one entry. Every other piece of sea in that layer (straits, sounds, fjords and smaller seas such as the Seto Inland Sea, the Flores Sea or the Sibuyan Sea, but not rivers or lagoons, apart from the Wadden Sea) is joined to the kept sea it shares the longest border with, so there are no holes in the oceans.

Natural Earth cuts every sea out of the water around it, so on their own the Mediterranean would not include the Adriatic, nor the Atlantic the Sargasso Sea. The app treats them as wholes and parts, like the UK and England: each sea is part of the larger body around it, following the IHO's *Limits of oceans and seas* (1953), with the Southern Ocean as it is now usually drawn. So the Adriatic is part of the Mediterranean, which is part of the Atlantic; Hudson Bay and Baffin Bay are part of the Arctic Ocean; the Red Sea is part of the Indian Ocean. Asked to find a whole, a tap on any of its parts counts; asked to name it, all its parts light up. The Caspian Sea belongs to no ocean. The list is `PART_OF` in `tools/water.js`.

### Lakes (91)

From Natural Earth's 1:50m lakes layer: the largest lakes by area, plus well-known smaller ones (for example Lake Geneva, Lough Neagh, Lake Balaton, Lake Tahoe, the Dead Sea). A few large reservoirs are included (for example Volta, Kariba, Nasser). Natural Earth stores bare names ("Superior", "Nyanza"), so each has a display name ("Lake Superior", "Lake Victoria"); the Aral Sea and Lake Eyre, which Natural Earth stores in parts, are one entry each.

## How regions were decided

- **Countries and territories:** the continent comes from the mledoze/countries dataset, which follows the UN's regional groupings, with the Americas split into North America (including Central America and the Caribbean) and South America. The US Minor Outlying Islands are placed in Oceania because they are all in the Pacific: Navassa Island, the only one in the Caribbean (uninhabited, and claimed by Haiti), is left out. Places split out of a European country go in the region where they lie: French Guiana in South America, Réunion, the Canary Islands and Madeira in Africa, the Azores in Europe.
- **Seas:** each one is assigned to every continent whose coast is closest to at least a fifth of its outline. A sea can therefore belong to more than one region: the Mediterranean is in Europe and Africa, the Red Sea in Africa and Asia. Russia east of the Urals (60°E) counts as Asia for this. The five oceans are only in **World**.
- **Lakes:** the region of the country the lake lies in, with the same rule for Russia (so Lake Ladoga is in Europe and Lake Baikal in Asia).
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

## Getting updates

If you use the app, there's nothing to do: when a new version is released, opening the app while online loads it. If the app is still open in the background, it reloads itself with the new version when you switch back to it. Offline, it keeps working with the last version it downloaded.

## Making changes

The app is the static files at the top level (`index.html`, `sw.js`, the three data files and the `lib`, `fonts` and `icons` folders). GitHub Pages serves them as they are; there is no build step for the app itself.

### Rebuilding the map data

`countries.json`, `lite.json` and `water.json` are generated by the scripts in `tools/`. To rebuild them you need Node.js 18 or later:

```
cd tools
npm install
npm run data
```

This downloads the Natural Earth layers it needs into `tools/ne/` (pinned to one commit, so the result is repeatable), then runs:

- `countries.js`: chooses the countries and territories, splits and merges shapes, adds the UK's four countries, statuses, regions and capital locations, and writes `../countries.json`, plus `../lite.json`, a simplified outline of the countries drawn while the globe spins
- `water.js`: chooses the seas, gulfs, bays and lakes, gives lakes their display names, works out each one's regions from the country data, and writes `../water.json`

To change which places are included, edit the lists near the top of those two scripts and run `npm run data` again. The README sections above describe the rules they implement.

### Releasing a change

1. Change `VERSION` in `sw.js` (for example `map-trainer-v12` to `map-trainer-v13`). This is what tells installed copies that there's a new version.
2. Commit and push. GitHub Pages publishes it within a minute or two.

## Credits and licences

- Map shapes: Natural Earth (public domain): countries via the world-atlas package (ISC); England, Scotland, Wales and Northern Ireland from the map units layer; seas and lakes from the marine areas and lakes layers.
- Capital locations: Natural Earth populated places (public domain).
- Flag pictures: flag-icons by Panayiotis Lipiridis (MIT).
- Country names, regions, capitals and flag emoji: mledoze/countries (ODbL 1.0). If you redistribute `countries.json`, keep this attribution.
- d3 and topojson-client (ISC). Fonts: Outfit and Inter (SIL Open Font License).
