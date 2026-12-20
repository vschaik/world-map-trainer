# World map trainer

A small offline-capable web app for learning to recognise the world's countries on a map.

- **Find it**: tap the named country.
- **Name it**: pick the highlighted country from four neighbours.
- **Explore**: tap any country to see its name, flag and capital.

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

- Map shapes: Natural Earth (public domain), via the world-atlas package (ISC).
- Country names, regions, capitals and flags: mledoze/countries (ODbL 1.0). If you redistribute `countries.json`, keep this attribution.
- d3 and topojson-client (ISC). Fonts: Outfit and Inter (SIL Open Font License).
