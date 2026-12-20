# World map trainer

A small offline-capable web app for learning to recognise places on a world map:
252 countries and territories (all 193 UN members, England, Scotland, Wales and Northern Ireland alongside the UK, and 55 dependent territories and partially recognised states), 98 oceans, seas, gulfs and bays, and 90 lakes.
Each category, or all of them mixed, can be practised for the whole world, one continent, or the Arctic or Antarctic.

- **Find it**: tap the named place.
- **Name it**: pick the highlighted place from four nearby choices.
- **Explore**: tap anything to see its name and details.

Missed countries come back more often until you get them right three times in a row.
Progress is stored in each person's own browser (localStorage) and never leaves their device.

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

If you change any file, also change `VERSION` in `sw.js`, so that installed copies pick up the new files.

## Credits and licences

- Map shapes: Natural Earth (public domain): countries via the world-atlas package (ISC); seas and lakes from Natural Earth's marine areas and lakes layers.
- Country names, regions, capitals and flags: mledoze/countries (ODbL 1.0). If you redistribute `countries.json`, keep this attribution.
- d3 and topojson-client (ISC). Fonts: Outfit and Inter (SIL Open Font License).
