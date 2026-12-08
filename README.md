# Public Ground

A free, personal public-land map for hunting and fishing. Runs in any modern browser and installs as an app (PWA).

## Run it on your Mac
1. Open the `public-land-app` folder in Finder (in your Sites folder).
2. Double-click `start.command`. The first time, macOS may block it: right-click it, choose **Open**, then **Open** again.
3. Your browser opens http://localhost:8765. Leave the Terminal window open while you use it.

Opening `index.html` directly also works, but offline saving, GPS and **owner names** need the `start.command` route. `server.py` relays parcel owner lookups to OKMaps, which doesn't allow browsers on other sites to read it directly. On the GitHub Pages version, tapping a parcel links to the official record instead.

## Put it on your phone
A phone needs the app served over HTTPS. The simplest free route is GitHub Pages or Netlify Drop (drag this folder onto https://app.netlify.com/drop). Then open the link on your phone and use Share → **Add to Home Screen**.

## What it shows
| Layer | Source | Coverage |
|---|---|---|
| Public & protected land, colored by manager | USGS PAD-US (3.0 tiles, 4.0 for tap info) | Nationwide |
| Federal/state agency land | BLM Surface Management Agency | Nationwide (best in the West) |
| Oklahoma WMAs, PFAs, PHAs | ODWC Public_WMA_Boundaries | Oklahoma |
| OLAP walk-in hunting/fishing/stream areas | ODWC OLAP public view | Oklahoma |
| Rivers, streams, lakes | USGS NHD | Nationwide |
| Township/range/section lines | BLM PLSS CadNSDI | PLSS states incl. Oklahoma |
| Hillshade | USGS 3DEP shaded relief | Nationwide |
| Contour lines | USGS contours (carto.nationalmap.gov), zoom 11+ | Nationwide |
| Tree cover density | USFS / NLCD Tree Canopy Cover via GeoPlatform; tap shows % and elevation (USGS EPQS) | Lower 48 |
| Property lines + owner names | OKMaps statewide parcels (county tax rolls) | All 77 Oklahoma counties |
| Base maps | USGS Topo, USGS imagery, Esri imagery, OpenStreetMap | Nationwide |

Tap anywhere for: land name, manager, owner, public access status, county, township/section, nearby named water, and the Oklahoma licenses/permits that apply there.

## Files
- `index.html`, `styles.css`, `app.js`: the app
- `ok-rules.js`: Oklahoma fees and access rules (update this each season)
- `sw.js`, `manifest.webmanifest`, `icons/`: offline support and install

Fees were copied from ODWC's License Options & Fees page on Dec 3, 2026.
