/* Public Ground: a free public-land map.
   Data: USGS PAD-US, BLM, USGS National Map (topo, imagery, NHD hydrography), ODWC (WMAs, OLAP), Census TIGERweb. */
(function () {
  "use strict";
  const R = window.OK_RULES;
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem("pg." + k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem("pg." + k, JSON.stringify(v)); } catch {} },
  };

  const SRC = {
    topo: "https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/{z}/{y}/{x}",
    usgsImg: "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}",
    esriImg: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    osm: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    padusTiles: "https://services.arcgis.com/v01gqwM5QqNysAAi/ArcGIS/rest/services/PADUS3_0Manager_Type/MapServer/tile/{z}/{y}/{x}",
    padusQuery: "https://services.arcgis.com/v01gqwM5QqNysAAi/ArcGIS/rest/services/Manager_Type_PADUS/FeatureServer/0/query",
    blmSma: "https://gis.blm.gov/arcgis/rest/services/lands/BLM_Natl_SMA_Cached_without_PriUnk/MapServer/tile/{z}/{y}/{x}",
    hydroTiles: "https://basemap.nationalmap.gov/arcgis/rest/services/USGSHydroCached/MapServer/tile/{z}/{y}/{x}",
    nhd: "https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer",
    plss: "https://gis.blm.gov/arcgis/rest/services/Cadastral/BLM_Natl_PLSS_CadNSDI/MapServer",
    wma: "https://services1.arcgis.com/jRf8jjFwxedITdFe/arcgis/rest/services/Public_WMA_Boundaries/FeatureServer/1",
    olap: "https://services1.arcgis.com/jRf8jjFwxedITdFe/arcgis/rest/services/OLAP_UpdatedLayers_062626_PublicView/FeatureServer/7",
    wilma: "https://www.wildlifedepartment.com/server/rest/services/PublicWILMA/WILMAFeatures/MapServer",
    olapPoints: "https://services1.arcgis.com/jRf8jjFwxedITdFe/arcgis/rest/services/OLAP_UpdatedLayers_062626_PublicView/FeatureServer/6",
    usfsRec: "https://apps.fs.usda.gov/arcx/rest/services/EDW/EDW_RecreationOpportunities_01/MapServer/0",
    parcelsWms: "https://ogidev.okmaps.org/geoserver/wms",
    shade: "https://basemap.nationalmap.gov/arcgis/rest/services/USGSShadedReliefOnly/MapServer/tile/{z}/{y}/{x}",
    contours: "https://carto.nationalmap.gov/arcgis/rest/services/contours/MapServer",
    canopy: "https://imagery.geoplatform.gov/iipp/rest/services/Vegetation/USFS_EDW_NLCD_TCC_CONUS/ImageServer",
    elevation: "https://epqs.nationalmap.gov/v1/json",
    county: "https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/State_County/MapServer/1/query",
  };

  // PAD-US legend swatches (from the service's own legend).
  const PAD_LEGEND = [
    ["Federal", "iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAACXBIWXMAAA7EAAAOxAGVKw4bAAAAOUlEQVQ4je3MMREAMAgDQLiLI0ShqaKiqZ2Zk628gEedumHCZiLMsKEMejFtqIPhGDbU4cOQzXSOD12mBlOYeyZ4AAAAAElFTkSuQmCC"],
    ["State", "iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAACXBIWXMAAA7EAAAOxAGVKw4bAAAAO0lEQVQ4jWOZt1X8PwOVQJL3S0YWBioDllEDKQYslBuBCkYNpBywUMEMFDBqIOWAZQQamOT9kpGaJgIAW94F6HykuswAAAAASUVORK5CYII="],
    ["Tribal", "iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAACXBIWXMAAA7EAAAOxAGVKw4bAAAAOklEQVQ4jWO5cnLrfwYqAR1zb0YWBioDllEDKQYslBuBCkYNpBywUMEMFDBqIOWAZQQaqGPuzUhNEwFZjgUAg5yYAQAAAABJRU5ErkJggg=="],
    ["Local government", "iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAACXBIWXMAAA7EAAAOxAGVKw4bAAAAO0lEQVQ4jWPRD53+n4FK4OLqTEYWBioDllEDKQYslBuBCkYNpBywUMEMFDBqIOWAZQQaeHF1JiM1TQQAXboGN1LBK1QAAAAASUVORK5CYII="],
    ["Special district", "iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAACXBIWXMAAA7EAAAOxAGVKw4bAAAAOklEQVQ4jWPpLy7/z0AlUNjbycjCQGXAMmogxYCFciNQwaiBlAMWKpiBAkYNpBywjEADC3s7GalpIgBcIAXZZ7YQ7gAAAABJRU5ErkJggg=="],
    ["Non-profit", "iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAACXBIWXMAAA7EAAAOxAGVKw4bAAAAO0lEQVQ4jWN5linyn4FKQGr6G0YWBioDllEDKQYslBuBCkYNpBywUMEMFDBqIOWAZQQaKDX9DSM1TQQAW6gF72uEnvAAAAAASUVORK5CYII="],
    ["Private (protected)", "iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAACXBIWXMAAA7EAAAOxAGVKw4bAAAAO0lEQVQ4jWNpseH5z0AlUHPkCyMLA5UBy6iBFAMWyo1ABaMGUg5YqGAGChg1kHLAMgINrDnyhZGaJgIAXccGhiYK3bsAAAAASUVORK5CYII="],
    ["Joint", "iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAACXBIWXMAAA7EAAAOxAGVKw4bAAAAOklEQVQ4jWN5vGH9fwYqAdmAQEYWBioDllEDKQYslBuBCkYNpBywUMEMFDBqIOWAZQQaKBsQyEhNEwFZqQUQERQFpAAAAABJRU5ErkJggg=="],
  ];
  const OLAP_COLORS = {
    "Walk-In Hunting Archery & Shotgun": "#e65100",
    "Limited Access": "#6a1b9a",
    "Walk-In Fishing Annual": "#0277bd",
    "Walk-In Fishing Seasonal": "#26a69a",
    "Stream Access": "#1565c0",
  };

  // ---------- Map ----------
  const start = store.get("view", { c: [35.5, -97.5], z: 7 });
  const map = L.map("map", { zoomControl: false, center: start.c, zoom: start.z, maxZoom: 18, worldCopyJump: true });
  L.control.zoom({ position: "bottomright" }).addTo(map);
  L.control.scale({ imperial: true, metric: false, position: "bottomleft" }).addTo(map);
  map.on("moveend", () => store.set("view", { c: [map.getCenter().lat, map.getCenter().lng], z: map.getZoom() }));

  const usgsAttr = '<a href="https://www.usgs.gov/programs/national-geospatial-program/national-map" target="_blank">USGS The National Map</a>';
  const basemaps = {
    topo: { name: "Topo (USGS)", desc: "Contours, trails, roads", layer: L.tileLayer(SRC.topo, { maxNativeZoom: 16, maxZoom: 18, attribution: usgsAttr }) },
    sat: { name: "Satellite (Esri)", desc: "Highest-detail imagery", layer: L.layerGroup([
      L.tileLayer(SRC.esriImg, { maxNativeZoom: 19, maxZoom: 18, attribution: "Imagery © Esri, Maxar, Earthstar Geographics" }),
    ]) },
    usgsSat: { name: "Satellite (USGS)", desc: "Public-domain imagery", layer: L.tileLayer(SRC.usgsImg, { maxNativeZoom: 16, maxZoom: 18, attribution: usgsAttr }) },
    streets: { name: "Streets (OpenStreetMap)", desc: "Roads and towns", layer: L.tileLayer(SRC.osm, { maxZoom: 18, maxNativeZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors' }) },
  };

  map.createPane("land"); map.getPane("land").style.zIndex = 350;
  map.createPane("lines"); map.getPane("lines").style.zIndex = 420;
  // Shading and canopy are drawn with "multiply" so white areas vanish and the map below shows through.
  map.createPane("shade"); map.getPane("shade").style.zIndex = 330; map.getPane("shade").style.mixBlendMode = "multiply";
  map.createPane("canopy"); map.getPane("canopy").style.zIndex = 340; map.getPane("canopy").style.mixBlendMode = "multiply";

  const wmaLayer = L.esri.featureLayer({
    url: SRC.wma, pane: "overlayPane", minZoom: 6, simplifyFactor: 0.4, precision: 5,
    style: () => ({ color: "#ad1457", weight: 2, fillColor: "#ad1457", fillOpacity: 0.08, dashArray: "6 4" }),
    onEachFeature: (f, l) => l.bindTooltip(esc(f.properties.SHORTNAME || f.properties.WMANAME), { sticky: true, className: "measure-label" }),
  });
  const olapLayer = L.esri.featureLayer({
    url: SRC.olap, minZoom: 7, simplifyFactor: 0.4, precision: 5,
    where: "AccessType IS NULL OR AccessType <> 'Property Removed from OLAP'",
    style: (f) => { const c = OLAP_COLORS[f.properties.WIACAT] || "#455a64"; return { color: c, weight: 2, fillColor: c, fillOpacity: 0.28 }; },
    onEachFeature: (f, l) => l.bindTooltip("OLAP: " + esc(f.properties.WIACAT), { sticky: true, className: "measure-label" }),
  });

  // ---------- Oklahoma parcels (owner lookup) ----------
  const PARCEL_LAYER = "ogi_wms:current_statewide_parcels";
  // Lines only: OKMaps' default style prints owner names on the map, which we only show on tap.
  const PARCEL_SLD = `<?xml version="1.0"?><StyledLayerDescriptor version="1.0.0" xmlns="http://www.opengis.net/sld"><NamedLayer><Name>${PARCEL_LAYER}</Name><UserStyle><FeatureTypeStyle><Rule><LineSymbolizer><Stroke><CssParameter name="stroke">#9900ff</CssParameter><CssParameter name="stroke-width">1.5</CssParameter></Stroke></LineSymbolizer></Rule></FeatureTypeStyle></UserStyle></NamedLayer></StyledLayerDescriptor>`;
  function parcelInfoUrl(lat, lng, fmt) {
    const d = 0.0005;
    const p = new URLSearchParams({ SERVICE: "WMS", VERSION: "1.1.1", REQUEST: "GetFeatureInfo", LAYERS: PARCEL_LAYER, QUERY_LAYERS: PARCEL_LAYER, STYLES: "",
      SRS: "EPSG:4326", BBOX: `${lng - d},${lat - d},${lng + d},${lat + d}`, WIDTH: 11, HEIGHT: 11, X: 5, Y: 5, INFO_FORMAT: fmt, FEATURE_COUNT: 1 });
    return `${SRC.parcelsWms}?${p}`;
  }
  // OKMaps doesn't allow other websites to read parcel data directly, so the Mac launcher
  // (server.py) relays the lookup. Elsewhere the panel links to the official record instead.
  async function fetchParcel(lat, lng) {
    if (lat < 33.6 || lat > 37.1 || lng < -103.1 || lng > -94.4) return null;
    const tries = [];
    if (/^https?:$/.test(location.protocol)) tries.push(() => getJSON(new URL(`api/parcel?lat=${lat}&lon=${lng}`, location.href).href, {}, 10000));
    tries.push(() => getJSON(parcelInfoUrl(lat, lng, "application/json"), {}, 8000));
    for (const t of tries) { try { const j = await t(); if (j && Array.isArray(j.features)) return j; } catch {} }
    throw new Error("parcel lookup unavailable");
  }

  // ---------- Recreation points ----------
  const pinIcon = (cls, txt) => L.divIcon({ className: "", html: `<div class="poi ${cls}">${txt}</div>`, iconSize: [22, 22], iconAnchor: [11, 11] });
  const clean = (v) => (v && String(v).trim() && String(v).trim() !== "Null" ? String(v).trim() : "");
  // Official ODWC access points: WMA parking, entrances and boat ramps (WILMA) plus OLAP walk-in parking.
  const yes = (v) => !/^no$/i.test(clean(v));
  const wilmaLayer = (id, make) => L.esri.featureLayer({ url: `${SRC.wilma}/${id}`, minZoom: 10, useCors: false, pointToLayer: make.marker, onEachFeature: (f, l) => l.bindPopup(make.popup(f.properties)) });
  const accessLayer = L.layerGroup([
    wilmaLayer(2, {
      marker: (f, ll) => L.marker(ll, { icon: pinIcon(yes(f.properties.OPENTOPUBL) ? "odwc" : "closed", "P"), title: "WMA parking" }),
      popup: (a) => `<b>${esc(clean(a.DESCRIPTIO) || "WMA parking")}</b>${yes(a.OPENTOPUBL) ? "" : ' <span class="chip bad">Not public</span>'}<br>${esc(a.WMANAME)}
        ${clean(a.OPENHOURS) ? "<br>Hours: " + esc(a.OPENHOURS) : ""}${clean(a.COMMENTS) ? "<br>" + esc(a.COMMENTS) : ""}<br><span class="small muted">ODWC</span>`,
    }),
    wilmaLayer(1, {
      marker: (f, ll) => L.marker(ll, { icon: pinIcon(yes(f.properties.OPENTOPUBL) ? "entry" : "closed", "E"), title: "WMA entrance" }),
      popup: (a) => `<b>WMA entrance</b>${yes(a.OPENTOPUBL) ? "" : ' <span class="chip bad">Not public</span>'}<br>${esc(a.WMANAME)}<br><span class="small muted">ODWC</span>`,
    }),
    wilmaLayer(5, {
      marker: (f, ll) => L.marker(ll, { icon: pinIcon("ramp", "⛵"), title: f.properties.RAMPNAME || "Boat ramp" }),
      popup: (a) => `<b>${esc(clean(a.RAMPNAME) || "Boat ramp")}</b><br>${esc(a.WMANAME)}${clean(a.COMMENTS) ? "<br>" + esc(a.COMMENTS) : ""}<br><span class="small muted">ODWC</span>`,
    }),
    L.esri.featureLayer({
      url: SRC.olapPoints, minZoom: 10,
      pointToLayer: (f, ll) => { const a = f.properties; const alert = a.PointType === "Alert";
        return L.marker(ll, { icon: alert ? pinIcon("alert", "!") : pinIcon(a.OpenToPublic === "No" ? "closed" : "olap", "P"), title: alert ? "OLAP alert" : "OLAP parking" }); },
      onEachFeature: (f, l) => { const a = f.properties; const alert = a.PointType === "Alert";
        l.bindPopup(`<b>${alert ? "OLAP alert" : "OLAP walk-in parking"}</b>${a.OpenToPublic === "No" ? ' <span class="chip bad">Closed</span>' : ""}
          ${clean(a.Comments) ? "<br>" + esc(a.Comments) : ""}${clean(a.Description) ? "<br>" + esc(a.Description) : ""}${clean(a.DatesOpen) ? "<br>Open: " + esc(a.DatesOpen) : ""}
          <br><span class="small muted">ODWC</span>`); },
    }),
  ]);
  const rangeYes = (v) => /^yes$/i.test(clean(v));
  const rangesLayer = L.esri.featureLayer({
    url: `${SRC.wilma}/3`, useCors: false,
    pointToLayer: (f, ll) => L.marker(ll, { icon: pinIcon(rangeYes(f.properties.OPENTOPUBL) ? "range" : "closed", "◎"), title: f.properties.RANGENAME || "Shooting range" }),
    onEachFeature: (f, l) => { const a = f.properties;
      const types = [["Rifle", a.RIFLE], ["Handgun", a.HANDGUN], ["Shotgun", a.SHOTGUN], ["Skeet/clays", a.SKEETCLAYT], ["Archery", a.ARCHERY]].filter(([, v]) => rangeYes(v)).map(([n]) => n);
      const facts = [
        a.RANGELENGT > 0 && `Longest lane: ${a.RANGELENGT} yards`,
        a.NUMBERSTAL > 0 && `${a.NUMBERSTAL} shooting stations`,
        rangeYes(a.COVER) && "Covered benches",
        rangeYes(a.PARKING) && "Parking on site",
        rangeYes(a.INSTRUCTIO) && "Instruction offered",
        clean(a.OPENHOURS) && "Hours: " + clean(a.OPENHOURS),
      ].filter(Boolean);
      l.bindPopup(`<b>${esc(clean(a.RANGENAME) || "Shooting range")}</b>${rangeYes(a.OPENTOPUBL) ? "" : ' <span class="chip bad">Not public</span>'}<br>${esc(a.WMANAME)}
        ${types.length ? `<br><b>${esc(types.join(" · "))}</b>` : ""}${facts.map((x) => "<br>" + esc(x)).join("")}
        ${clean(a.COMMENTS) ? "<br>" + esc(a.COMMENTS) : ""}
        <br><span class="small">${esc(/must have/i.test(a.FEES || "") ? "Requires a valid Oklahoma hunting or combination license (unless exempt)" : clean(a.FEES) && clean(a.FEES) !== "NA" ? clean(a.FEES) : "No fee listed")}</span>
        <br><span class="small muted">ODWC</span>`); },
  });
  const usfsRec = L.esri.featureLayer({
    url: SRC.usfsRec, minZoom: 9, where: "markeractivitygroup <> 'Forest Service Shield'",
    fields: ["objectid", "recareaname", "markeractivity", "markeractivitygroup", "recareaurl", "feedescription", "operational_hours", "openstatus"],
    pointToLayer: (f, ll) => L.marker(ll, { icon: pinIcon("usfs", /camp/i.test(f.properties.markeractivitygroup) ? "▲" : "●"), title: f.properties.recareaname }),
    onEachFeature: (f, l) => { const a = f.properties;
      l.bindPopup(`<b>${esc(a.recareaname)}</b><br>${esc(a.markeractivity)}${clean(a.operational_hours) ? "<br>" + esc(a.operational_hours) : ""}
        ${/^https:\/\//.test(a.recareaurl || "") ? `<br><a href="${esc(a.recareaurl)}" target="_blank" rel="noopener">Forest Service page</a>` : ""}<br><span class="small muted">U.S. Forest Service</span>`); },
  });

  // ---------- Weather ----------
  map.createPane("wx"); map.getPane("wx").style.zIndex = 430;
  const IEM = "https://mesonet.agron.iastate.edu/cache/tile.py/1.0.0/";
  const RADAR_FRAMES = ["-m50m", "-m45m", "-m40m", "-m35m", "-m30m", "-m25m", "-m20m", "-m15m", "-m10m", "-m05m", ""];
  let wxStamp = Date.now();
  const radarTile = (suffix) => L.tileLayer(`${IEM}nexrad-n0q-900913${suffix}/{z}/{x}/{y}.png?t={t}`, {
    t: () => wxStamp, pane: "wx", opacity: 0, maxNativeZoom: 12, maxZoom: 18, attribution: "Radar: NWS NEXRAD via Iowa Environmental Mesonet" });
  const radarFrames = RADAR_FRAMES.map(radarTile);
  const radarLayer = L.layerGroup([radarFrames[radarFrames.length - 1]]);
  let radarOpacity = 0.7, loopTimer = null, loopIdx = RADAR_FRAMES.length - 1;
  radarFrames[radarFrames.length - 1].setOpacity(radarOpacity);
  radarLayer.setOpacity = (o) => { radarOpacity = o; radarFrames.forEach((f, i) => f.setOpacity(loopTimer ? (i === loopIdx ? o : 0) : (i === radarFrames.length - 1 ? o : 0))); };
  function stopLoop() {
    clearInterval(loopTimer); loopTimer = null;
    radarFrames.forEach((f, i) => { if (i < radarFrames.length - 1) radarLayer.removeLayer(f); });
    radarFrames[radarFrames.length - 1].setOpacity(radarOpacity); updateLoopUI();
  }
  function startLoop() {
    radarFrames.forEach((f) => { f.setOpacity(0); radarLayer.addLayer(f); });
    loopIdx = 0;
    loopTimer = setInterval(() => {
      radarFrames[loopIdx].setOpacity(0);
      loopIdx = (loopIdx + 1) % radarFrames.length;
      radarFrames[loopIdx].setOpacity(radarOpacity); updateLoopUI();
    }, 600);
    updateLoopUI();
  }
  function updateLoopUI() {
    const box = $("#radarCtl"); if (!box) return;
    box.hidden = !map.hasLayer(radarLayer);
    $("#radarPlay").textContent = loopTimer ? "❚❚ Pause" : "▶ Play loop";
    const mins = loopTimer ? (RADAR_FRAMES.length - 1 - loopIdx) * 5 : 0;
    const t = new Date(Date.now() - mins * 60000);
    $("#radarTime").textContent = `Radar ${mins ? mins + " min ago" : "now"} · ${t.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
  }
  radarLayer.on("add", () => setTimeout(updateLoopUI)); radarLayer.on("remove", () => { if (loopTimer) stopLoop(); setTimeout(updateLoopUI); });

  const warnLayer = L.esri.dynamicMapLayer({
    url: "https://mapservices.weather.noaa.gov/eventdriven/rest/services/WWA/watch_warn_adv/MapServer",
    layers: [1], opacity: 0.55, pane: "wx", attribution: "NWS watches & warnings" });
  const satColor = L.tileLayer("https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/GOES-East_ABI_GeoColor/default/default/GoogleMapsCompatible_Level7/{z}/{y}/{x}.jpg", {
    pane: "wx", opacity: 0.75, maxNativeZoom: 7, maxZoom: 18, attribution: "GOES-East GeoColor: NASA GIBS / NOAA" });
  const satIR = L.tileLayer(`${IEM}goes_east_fulldisk_ch13/{z}/{x}/{y}.png?t={t}`, {
    t: () => wxStamp, pane: "wx", opacity: 0.6, maxNativeZoom: 9, maxZoom: 18, attribution: "GOES-East infrared via Iowa Environmental Mesonet" });

  // Refresh live weather every 5 minutes while the app is open.
  setInterval(() => {
    wxStamp = Date.now();
    [radarFrames[radarFrames.length - 1], satIR].forEach((l) => map.hasLayer(l) && l.redraw());
    if (map.hasLayer(warnLayer)) warnLayer.refresh();
    updateLoopUI();
  }, 5 * 60000);

  async function loadElevation(latlng, seq) {
    let txt = "Not available";
    try {
      const r = await getJSON(SRC.elevation, { x: latlng.lng, y: latlng.lat, units: "Feet", wkid: 4326, includeDate: false }, 20000);
      const v = Number(r?.value);
      if (isFinite(v) && v > -1000) txt = `${Math.round(v).toLocaleString()} ft`;
    } catch {}
    if (seq !== idSeq) return;
    const el = document.getElementById("elevBox"); if (el) el.textContent = txt;
  }

  async function loadWeather(latlng, seq) {
    const box = $("#wxBox"); if (!box) return;
    const { lat, lng } = latlng;
    const [alerts, fc] = await Promise.allSettled([
      getJSON("https://mapservices.weather.noaa.gov/eventdriven/rest/services/WWA/watch_warn_adv/MapServer/1/query", pointQuery(lng, lat, { outFields: "prod_type,expiration,url,sig" })),
      getJSON(`https://api.weather.gov/points/${lat.toFixed(4)},${lng.toFixed(4)}`).then((p) => getJSON(p.properties.forecast)),
    ]);
    if (seq !== idSeq || !document.body.contains(box)) return;
    const al = alerts.status === "fulfilled" ? alerts.value.features.map((f) => f.attributes) : [];
    const periods = fc.status === "fulfilled" ? fc.value.properties.periods.slice(0, 4) : [];
    const sevCls = (a) => (a.sig === "W" ? "bad" : a.sig === "A" ? "warn" : "info");
    const nwsPage = `https://forecast.weather.gov/MapClick.php?lat=${lat.toFixed(4)}&lon=${lng.toFixed(4)}`;
    box.innerHTML = `
      ${al.length ? al.map((a) => `<div class="card"><span class="chip ${sevCls(a)}">${esc(a.prod_type)}</span>
        <div class="sub" style="margin-top:4px">Until ${esc(new Date(a.expiration).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" }))}</div></div>`).join("")
        : `<p class="small muted">No active NWS watches or warnings here.</p>`}
      ${periods.length ? `<div class="card">${periods.map((p) => `<div class="fc"><b>${esc(p.name)}</b><span>${esc(p.temperature)}°${esc(p.temperatureUnit)} · ${esc(p.shortForecast)}${p.windSpeed ? " · Wind " + esc(p.windSpeed) + " " + esc(p.windDirection || "") : ""}</span></div>`).join("")}</div>`
        : fc.status === "rejected" ? `<p class="small muted">Forecast unavailable right now.</p>` : ""}
      <div class="btnrow"><a class="btn" href="${nwsPage}" target="_blank" rel="noopener">Full NWS forecast</a></div>`;
  }

  const overlays = {
    padus: { name: "Public & protected land", desc: "USGS PAD-US, nationwide, colored by who manages it", on: true, opacity: 0.5, legend: "pad",
      layer: L.tileLayer(SRC.padusTiles, { pane: "land", opacity: 0.5, maxNativeZoom: 16, maxZoom: 18, attribution: "PAD-US, USGS GAP" }) },
    blm: { name: "Federal & state agency land (BLM)", desc: "BLM surface management map, agency colors. Best in the West.", on: false, opacity: 0.5,
      layer: L.tileLayer(SRC.blmSma, { pane: "land", opacity: 0.5, maxNativeZoom: 16, maxZoom: 18, attribution: "BLM" }) },
    wma: { name: "Oklahoma WMAs", desc: "ODWC wildlife management areas, public fishing and hunting areas", on: true, legend: "wma", layer: wmaLayer },
    olap: { name: "Oklahoma walk-in areas (OLAP)", desc: "Private land leased for public hunting and fishing. Land Access Permit required.", on: true, legend: "olap", layer: olapLayer },
    water: { name: "Rivers, streams & lakes", desc: "USGS National Hydrography Dataset", on: true, opacity: 0.9,
      layer: L.tileLayer(SRC.hydroTiles, { pane: "lines", opacity: 0.9, maxNativeZoom: 16, maxZoom: 18, attribution: "USGS NHD" }) },
    access: { name: "Oklahoma parking, entrances & boat ramps", desc: "Official ODWC points for WMAs and OLAP walk-in areas. Zoom in to see them.", on: true, legend: "access", layer: accessLayer },
    ranges: { name: "Oklahoma public shooting ranges", desc: "22 ODWC ranges on WMAs. Tap one for range types, lane length and license rules.", on: true, legend: "ranges", layer: rangesLayer },
    usfs: { name: "Forest Service trailheads & campgrounds", desc: "USFS recreation sites, nationwide", on: false, legend: "usfs", layer: usfsRec },
    radar: { name: "Weather radar", desc: "Live NEXRAD radar, updates every 5 minutes. Use the loop button to see the last hour.", on: false, opacity: 0.7, group: "Weather", layer: radarLayer },
    warn: { name: "Weather watches & warnings", desc: "Active National Weather Service alerts (red = warning, yellow/orange = watch, others = advisories)", on: false, opacity: 0.55, group: "Weather", layer: warnLayer },
    satColor: { name: "Satellite clouds (color)", desc: "GOES-East GeoColor from NASA, about hourly", on: false, opacity: 0.75, group: "Weather", layer: satColor },
    satIR: { name: "Satellite clouds (infrared)", desc: "GOES-East infrared, every 10 to 15 minutes, works at night", on: false, opacity: 0.6, group: "Weather", layer: satIR },
    parcels: { name: "Property lines & owners (Oklahoma)", desc: "County tax parcels for all 77 counties, from OKMaps. Lines show at zoom 13 and closer. Tap a parcel for the owner.", on: true, opacity: 0.8, legend: "parcels",
      layer: L.tileLayer.wms(SRC.parcelsWms, { layers: PARCEL_LAYER, SLD_BODY: PARCEL_SLD, format: "image/png", transparent: true, minZoom: 13, maxZoom: 18, opacity: 0.8, pane: "lines", attribution: "Parcels: county assessors via OKMaps / Property Records Preservation" }) },
    hillshade: { name: "Hillshade (terrain relief)", desc: "USGS 3DEP shaded relief: ridges, draws and benches stand out on any base map", on: false, opacity: 0.5, group: "Terrain",
      layer: L.tileLayer(SRC.shade, { pane: "shade", opacity: 0.5, maxNativeZoom: 16, maxZoom: 18, attribution: "USGS 3DEP" }) },
    contours: { name: "Contour lines", desc: "USGS elevation contours with labels, in feet. Shows at zoom 11 and closer, finer lines as you zoom in.", on: false, opacity: 0.85, group: "Terrain", legend: "contours",
      layer: L.esri.dynamicMapLayer({ url: SRC.contours, opacity: 0.85, minZoom: 11, pane: "lines", format: "png32", attribution: "USGS contours" }) },
    canopy: { name: "Tree cover density", desc: "Percent of ground covered by tree canopy, from the USFS / NLCD tree canopy map (2025). Darker green = thicker timber. Tap a spot for its %.", on: false, opacity: 0.65, group: "Terrain", legend: "canopy",
      layer: L.esri.imageMapLayer({ url: SRC.canopy, renderingRule: { rasterFunction: "NLCDTCC_noBkgrd" }, format: "png", opacity: 0.65, pane: "canopy", attribution: "USFS / MRLC NLCD Tree Canopy Cover" }) },
    plss: { name: "Township & section lines", desc: "BLM PLSS grid, shows at zoom 11 and closer", on: false, opacity: 0.8,
      layer: L.esri.dynamicMapLayer({ url: SRC.plss, layers: [1, 2], opacity: 0.8, minZoom: 11, pane: "lines", attribution: "BLM CadNSDI" }) },
  };

  const prefs = store.get("layers", null);
  let currentBase = (prefs && prefs.base) || "topo";
  if (!basemaps[currentBase]) currentBase = "topo";
  basemaps[currentBase].layer.addTo(map);
  for (const [k, o] of Object.entries(overlays)) {
    if (prefs && prefs.on && k in prefs.on) o.on = prefs.on[k];
    if (prefs && prefs.op && k in prefs.op) { o.opacity = prefs.op[k]; o.layer.setOpacity && o.layer.setOpacity(o.opacity); }
    if (o.on) o.layer.addTo(map);
  }
  const saveLayers = () => store.set("layers", {
    base: currentBase,
    on: Object.fromEntries(Object.entries(overlays).map(([k, o]) => [k, o.on])),
    op: Object.fromEntries(Object.entries(overlays).filter(([, o]) => o.opacity != null).map(([k, o]) => [k, o.opacity])),
  });

  // ---------- Layers sheet ----------
  function renderLayers() {
    const legendHtml = (kind) => {
      if (kind === "pad") return `<div class="legend">${PAD_LEGEND.map(([n, d]) => `<span><img alt="" src="data:image/png;base64,${d}">${esc(n)}</span>`).join("")}</div>`;
      if (kind === "olap") return `<div class="legend">${Object.entries(OLAP_COLORS).map(([n, c]) => `<span><i style="background:${c}"></i>${esc(n.replace("Walk-In ", ""))}</span>`).join("")}</div>`;
      if (kind === "access") return `<div class="legend"><span><i class="poi odwc">P</i>WMA parking</span><span><i class="poi olap">P</i>OLAP parking</span><span><i class="poi entry">E</i>WMA entrance</span><span><i class="poi ramp">⛵</i>Boat ramp</span><span><i class="poi alert">!</i>OLAP alert</span><span><i class="poi closed">P</i>Closed / not public</span></div>`;
      if (kind === "ranges") return `<div class="legend"><span><i class="poi range">◎</i>Public range</span><span><i class="poi closed">◎</i>Not public</span></div>`;
      if (kind === "parcels") return `<div class="legend"><span><i style="border:2px solid #9900ff"></i>Parcel line</span><span><i style="background:transparent"></i>Unshaded land = private</span></div>`;
      if (kind === "usfs") return `<div class="legend"><span><i class="poi usfs">●</i>Trailhead / day use</span><span><i class="poi usfs">▲</i>Campground</span></div>`;
      if (kind === "canopy") return `<div class="legend"><span><i style="background:linear-gradient(90deg,#f4faf3,#9ed08f,#2e7d32,#0b3d12);width:72px"></i>0% → 100% tree cover</span></div>`;
      if (kind === "contours") return `<div class="legend"><span><i style="border-top:2px solid #a0522d;height:0"></i>Index line (labeled)</span><span><i style="border-top:1px solid #c4865a;height:0"></i>Intermediate</span></div>`;
      if (kind === "wma") return `<div class="legend"><span><i style="border:2px dashed #ad1457"></i>WMA boundary</span></div>`;
      return "";
    };
    $("#layersBody").innerHTML = `
      <div class="group"><div class="label">Base map</div>
        ${Object.entries(basemaps).map(([k, b]) => `
          <label class="opt"><input type="radio" name="base" value="${k}" ${k === currentBase ? "checked" : ""}>
            <span><span class="name">${esc(b.name)}</span><br><span class="desc">${esc(b.desc)}</span></span></label>`).join("")}
      </div>
      ${[["Land, water & access", (o) => !o.group], ["Terrain & forest", (o) => o.group === "Terrain"], ["Weather", (o) => o.group === "Weather"]].map(([label, pick]) => `
      <div class="group"><div class="label">${label}</div>
        ${Object.entries(overlays).filter(([, o]) => pick(o)).map(([k, o]) => `
          <label class="opt"><input type="checkbox" data-ov="${k}" ${o.on ? "checked" : ""}>
            <span><span class="name">${esc(o.name)}</span><br><span class="desc">${esc(o.desc)}</span></span></label>
          ${o.on && o.legend ? legendHtml(o.legend) : ""}
          ${o.on && o.opacity != null ? `<div class="slider"><span>Opacity</span><input type="range" min="0.1" max="1" step="0.05" value="${o.opacity}" data-op="${k}" aria-label="${esc(o.name)} opacity"></div>` : ""}
        `).join("")}
      </div>`).join("")}
      <div class="group"><div class="label">Offline</div>
        <p class="small muted">Saves the base map and public-land shading for the area on screen (and 3 zoom levels closer) so it works without signal.</p>
        <div class="btnrow"><button class="btn primary" id="saveOffline">Save this area for offline</button><button class="btn" id="clearOffline">Clear saved maps</button></div>
        <p class="small muted" id="offlineStatus"></p>
      </div>
      <p class="small muted">Not affiliated with any commercial mapping app. Public land lines can be wrong or out of date. Look for posted boundary signs.</p>`;
    $("#layersBody").querySelectorAll('input[name="base"]').forEach((el) => el.addEventListener("change", () => {
      map.removeLayer(basemaps[currentBase].layer); currentBase = el.value; basemaps[currentBase].layer.addTo(map); saveLayers();
    }));
    $("#layersBody").querySelectorAll("input[data-ov]").forEach((el) => el.addEventListener("change", () => {
      const o = overlays[el.dataset.ov]; o.on = el.checked; o.on ? o.layer.addTo(map) : map.removeLayer(o.layer); saveLayers(); renderLayers();
    }));
    $("#layersBody").querySelectorAll("input[data-op]").forEach((el) => el.addEventListener("input", () => {
      const o = overlays[el.dataset.op]; o.opacity = +el.value; o.layer.setOpacity(o.opacity); saveLayers();
    }));
    $("#saveOffline").addEventListener("click", saveOffline);
    $("#clearOffline").addEventListener("click", async () => {
      if ("caches" in window) await caches.delete("pg-tiles");
      $("#offlineStatus").textContent = "Saved maps cleared.";
    });
  }
  $("#layersBtn").addEventListener("click", () => { const p = $("#layersPanel"); p.hidden = !p.hidden; if (!p.hidden) renderLayers(); });
  document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => ($("#" + b.dataset.close).hidden = true)));

  // ---------- Helpers ----------
  function toast(msg, ms = 2600) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), ms); }
  async function getJSON(url, params, timeout = 12000) {
    const u = new URL(url); Object.entries(params || {}).forEach(([k, v]) => u.searchParams.set(k, v));
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeout);
    try { const r = await fetch(u, { signal: ctl.signal }); if (!r.ok) throw new Error("HTTP " + r.status); const j = await r.json(); if (j.error) throw new Error(j.error.message || "Service error"); return j; }
    finally { clearTimeout(t); }
  }
  const pointQuery = (lng, lat, extra) => ({
    f: "json", geometry: `${lng},${lat}`, geometryType: "esriGeometryPoint", inSR: 4326, outSR: 4326,
    spatialRel: "esriSpatialRelIntersects", outFields: "*", returnGeometry: false, ...extra,
  });
  const fmtAcres = (a) => (a ? Math.round(a).toLocaleString() + " acres" : "");
  const fmtLL = (ll) => `${ll.lat.toFixed(5)}, ${ll.lng.toFixed(5)}`;

  // ---------- Panel ----------
  const panel = $("#panel");
  function openPanel(html) { $("#panelBody").innerHTML = html; panel.hidden = false; panel.scrollTop = 0; $("#layersPanel").hidden = true; }
  function closePanel() { panel.hidden = true; panel.classList.remove("expanded"); highlight.clearLayers(); tapMarker.remove(); }
  $("#panelClose").addEventListener("click", closePanel);
  $("#panelHandle").addEventListener("click", () => panel.classList.toggle("expanded"));

  // ---------- Tap to identify ----------
  const highlight = L.geoJSON(null, { style: { color: "#ffd600", weight: 4, fill: false } }).addTo(map);
  const tapMarker = L.circleMarker([0, 0], { radius: 7, color: "#fff", weight: 3, fillColor: "#16302b", fillOpacity: 1 });
  let idSeq = 0;

  async function identify(latlng) {
    const seq = ++idSeq;
    highlight.clearLayers(); tapMarker.setLatLng(latlng).addTo(map);
    openPanel(`<h2>Looking up this spot <span class="spinner"></span></h2><div class="coords">${fmtLL(latlng)}</div>`);
    const { lat, lng } = latlng;
    const size = map.getSize(); const b = map.getBounds();
    const offset = Math.max(0.00001, (b.getEast() - b.getWest()) / size.x);

    const jobs = {
      padus: getJSON(SRC.padusQuery, pointQuery(lng, lat, {
        where: "Category IN ('Fee','Easement')", returnGeometry: true, geometryPrecision: 5, maxAllowableOffset: offset,
        orderByFields: "GIS_Acres ASC",
      })),
      wma: getJSON(SRC.wma + "/query", pointQuery(lng, lat, { returnGeometry: true, geometryPrecision: 5, maxAllowableOffset: offset })),
      olap: getJSON(SRC.olap + "/query", pointQuery(lng, lat, { returnGeometry: true, geometryPrecision: 5 })),
      county: getJSON(SRC.county, pointQuery(lng, lat, { outFields: "NAME,BASENAME,STATE" })),
      parcel: fetchParcel(lat, lng),
      water: getJSON(SRC.nhd + "/identify", {
        f: "json", geometry: `${lng},${lat}`, geometryType: "esriGeometryPoint", sr: 4326, layers: "all:6,12",
        tolerance: 6, mapExtent: `${b.getWest()},${b.getSouth()},${b.getEast()},${b.getNorth()}`, imageDisplay: `${size.x},${size.y},96`, returnGeometry: false,
      }),
      canopy: getJSON(SRC.canopy + "/identify", {
        f: "json", geometry: JSON.stringify({ x: lng, y: lat, spatialReference: { wkid: 4326 } }), geometryType: "esriGeometryPoint",
        returnGeometry: false, returnCatalogItems: false,
      }),
      plss: map.getZoom() >= 9 ? getJSON(SRC.plss + "/identify", {
        f: "json", geometry: `${lng},${lat}`, geometryType: "esriGeometryPoint", sr: 4326, layers: "all:1,2", tolerance: 0,
        mapExtent: `${b.getWest()},${b.getSouth()},${b.getEast()},${b.getNorth()}`, imageDisplay: `${size.x},${size.y},96`, returnGeometry: false,
      }) : Promise.resolve(null),
    };
    const keys = Object.keys(jobs);
    const settled = await Promise.allSettled(Object.values(jobs));
    if (seq !== idSeq) return;
    const res = {}; const failed = [];
    settled.forEach((s, i) => { if (s.status === "fulfilled") res[keys[i]] = s.value; else { res[keys[i]] = null; failed.push(keys[i]); } });

    const padus = (res.padus?.features || []);
    const wmaF = res.wma?.features?.[0]; const olapF = res.olap?.features?.[0];
    const wma = wmaF?.attributes; const olap = olapF && olapF.attributes.AccessType !== "Property Removed from OLAP" ? olapF.attributes : null;
    const county = res.county?.features?.[0]?.attributes;
    const wres = res.water?.results || [];
    const nm = (a) => { const n = a.GNIS_NAME || a.gnis_name || a["GNIS Name"]; return n && n !== "Null" ? n : null; };
    const named = [...new Set(wres.map((r) => nm(r.attributes)).filter(Boolean))];
    const streamHit = wres.some((r) => r.layerId === 6);
    const water = named.length || streamHit ? (named.length ? named : ["Unnamed stream or pond"]) : null;
    let tw = null, sec = null;
    (res.plss?.results || []).forEach((r) => { const a = r.attributes;
      if (r.layerId === 1) tw = a.TWNSHPLAB || a["Township Label"] || tw;
      if (r.layerId === 2) sec = a["First Division Label"] || a.FRSTDIVLAB || sec; });
    const canopyPct = /^\d+$/.test(res.canopy?.value ?? "") && +res.canopy.value <= 100 ? +res.canopy.value : null;
    const coverWord = canopyPct == null ? "" : canopyPct >= 70 ? "Thick timber" : canopyPct >= 40 ? "Open woods" : canopyPct >= 10 ? "Scattered trees" : "Open ground";
    const plssLabels = tw ? ["T" + tw.replace(/\s+/, " R") + (sec ? " Sec " + sec : "")] : [];

    // Highlight the most specific boundary
    const parcelF = res.parcel?.features?.[0] || null;
    const parcel = parcelF?.properties || null;
    const parcelLookupFailed = failed.includes("parcel");
    const hl = olapF || wmaF || padus[0];
    if (hl?.geometry?.rings) highlight.addData({ type: "Feature", geometry: { type: "Polygon", coordinates: hl.geometry.rings } });

    const rules = R.requirementsFor({ padus: padus.map((f) => f.attributes), wma, olap, water: streamHit });

    // Title
    let title, subtitle, chip = "";
    if (olap) { title = `OLAP ${olap.WIACAT}`; subtitle = `${olap.OLAPID || ""} · ${fmtAcres(olap.Acres)}`; chip = `<span class="chip warn">Land Access Permit</span>`; }
    else if (wma) { title = wma.WMANAME || wma.SHORTNAME; subtitle = `${(wma.OWNERSHIP || "").trim() || "ODWC"} · ${fmtAcres(wma.ACRES)}`; chip = `<span class="chip info">${esc(wma.WMATYPE)}</span>`; }
    else if (padus[0]) { const a = padus[0].attributes; title = a.Unit_Nm || a.Loc_Nm || "Public land"; subtitle = R.MANAGERS[a.Mang_Name] || a.Mang_Name;
      const acc = R.ACCESS[a.Pub_Access]; if (acc) chip = `<span class="chip ${acc.cls}">${acc.label}</span>`; }
    else if (parcel?.owner) { title = "Private land"; subtitle = "Owner: " + parcel.owner; chip = `<span class="chip bad">Permission needed</span>`; }
    else { title = "Private or unmapped land"; subtitle = "No public land found at this spot"; chip = `<span class="chip bad">Permission needed</span>`; }
    if (!hl && parcelF?.geometry) highlight.addData(parcelF);

    const padusCards = padus.slice(0, 3).map((f) => {
      const a = f.attributes; const acc = R.ACCESS[a.Pub_Access];
      return `<div class="card"><div class="title">${esc(a.Unit_Nm || a.Loc_Nm)}</div>
        <dl class="kv">
          <dt>Managed by</dt><dd>${esc(R.MANAGERS[a.Mang_Name] || a.Mang_Name)}${a.Loc_Mang && a.Loc_Mang !== a.Unit_Nm ? " · " + esc(a.Loc_Mang) : ""}</dd>
          <dt>Owner</dt><dd>${esc(R.MANAGERS[a.Own_Name] || a.Own_Name)}</dd>
          <dt>Type</dt><dd>${esc(a.Category)}${a.Des_Tp ? " · " + esc(a.Des_Tp) : ""}</dd>
          <dt>Access</dt><dd>${acc ? `<span class="chip ${acc.cls}">${acc.label}</span>` : esc(a.Pub_Access)}</dd>
          ${a.GIS_Acres ? `<dt>Size</dt><dd>${fmtAcres(a.GIS_Acres)}</dd>` : ""}
        </dl></div>`;
    }).join("");

    const olapCard = olap ? `<div class="card"><div class="title">${esc(olap.WIACAT)}</div><dl class="kv">
        ${olap.Cover && olap.Cover.trim() ? `<dt>Cover</dt><dd>${esc(olap.Cover)}</dd>` : ""}
        ${olap.Species && olap.Species.trim() ? `<dt>Species</dt><dd>${esc(olap.Species)}</dd>` : ""}
        ${olap.WIASeason && olap.WIASeason.trim() ? `<dt>Open</dt><dd>${esc(olap.WIASeason)}</dd>` : ""}
        ${olap.Comment ? `<dt>Notes</dt><dd>${esc(olap.Comment)}</dd>` : ""}
        <dt>Size</dt><dd>${fmtAcres(olap.Acres)}</dd></dl></div>` : "";
    const wmaCard = wma ? `<div class="card"><div class="title">${esc(wma.WMANAME)}</div><dl class="kv">
        <dt>Type</dt><dd>${esc(wma.WMATYPE)}</dd><dt>Region</dt><dd>${esc(wma.REGION)}</dd><dt>Owner</dt><dd>${esc((wma.OWNERSHIP || "").trim() || "ODWC")}</dd>
        <dt>Size</dt><dd>${fmtAcres(wma.ACRES)}</dd></dl></div>` : "";

    const reqHtml = rules.items.map((r) => `<li class="${r.level}"><span>${esc(r.text)}${r.price ? `<br><span class="price small">${esc(r.price)}</span>` : ""}</span></li>`).join("");
    const linkHtml = rules.links.map(([n, u]) => `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join("");

    const countyName = county ? county.NAME || county.BASENAME : null;
    const ownerSearch = countyName ? `https://www.google.com/search?q=${encodeURIComponent(countyName + " Oklahoma county assessor parcel map")}` : null;

    openPanel(`
      <h2>${esc(title)}</h2>
      <div class="muted">${esc(subtitle || "")}</div>
      <div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">${chip}</div>
      <div class="coords" style="margin-top:8px">${fmtLL(latlng)}${countyName ? " · " + esc(countyName) : ""}${plssLabels.length ? " · " + esc(plssLabels.join(" · ")) : ""}</div>
      <div class="btnrow"><button class="btn" id="pinHere">Save waypoint</button><button class="btn" id="copyLL">Copy coordinates</button>
        <a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}">Directions</a></div>

      <h3>What you need here (Oklahoma)</h3>
      <ul class="req">${reqHtml}</ul>
      <div class="btnrow">${linkHtml}</div>
      <p class="small muted">Fees checked against ODWC on ${R.CHECKED}. Seasons and area rules change; confirm before you go.</p>

      ${olapCard || wmaCard ? `<h3>Area details</h3>${olapCard}${wmaCard}` : ""}
      ${padusCards ? `<h3>Land ownership (PAD-US)</h3>${padusCards}` : ""}
      ${water ? `<h3>Water nearby</h3><div class="card"><div class="title">${water.map(esc).join(", ")}</div><div class="sub">USGS National Hydrography Dataset</div></div>` : ""}
      ${parcel ? `<h3>Property record</h3><div class="card"><div class="title">${esc(parcel.owner || "Owner not listed")}</div>
        <dl class="kv">
          <dt>County</dt><dd>${esc(parcel.county)}</dd>
          ${parcel.acres ? `<dt>Size</dt><dd>${esc(Number(parcel.acres).toLocaleString())} acres</dd>` : ""}
          ${parcel.trs ? `<dt>Twp-Rng-Sec</dt><dd>${esc(parcel.trs)}</dd>` : ""}
          ${parcel.parcelid ? `<dt>Parcel ID</dt><dd>${esc(parcel.parcelid)}</dd>` : ""}
          ${parcel.dataupdate ? `<dt>Record date</dt><dd>${esc(new Date(parcel.dataupdate).toLocaleDateString())}</dd>` : ""}
        </dl>
        ${/^https:\/\//.test(parcel.iproplogiclink || "") ? `<div class="btnrow"><a class="btn" href="${esc(parcel.iproplogiclink)}" target="_blank" rel="noopener">County record</a></div>` : ""}
        <div class="sub small" style="margin-top:6px">From county tax rolls via OKMaps. Owner names can be out of date.</div></div>`
      : parcelLookupFailed ? `<h3>Who owns it?</h3><p class="small">Owner lookup works when the app runs from your Mac's launcher. Here you can <a href="${esc(parcelInfoUrl(lat, lng, "text/html"))}" target="_blank" rel="noopener">open the official parcel record</a>.</p>`
      : !padus.length && !wma && !olap && ownerSearch ? `<h3>Who owns it?</h3><p>Owner names are only available in Oklahoma. Try the <a href="${ownerSearch}" target="_blank" rel="noopener">${esc(countyName)} assessor's map</a>.</p>` : ""}
      <h3>Terrain &amp; cover</h3><div class="card"><dl class="kv">
        <dt>Elevation</dt><dd id="elevBox"><span class="spinner"></span></dd>
        ${canopyPct != null ? `<dt>Tree cover</dt><dd>${canopyPct}% · ${coverWord}</dd>` : ""}
      </dl><div class="sub small" style="margin-top:6px">USGS 3DEP elevation${canopyPct != null ? " · USFS/NLCD tree canopy (30 m cells)" : ""}</div></div>
      <h3>Weather here</h3><div id="wxBox"><p class="small muted"><span class="spinner"></span> Checking NWS alerts and forecast…</p></div>
      ${failed.filter((f) => f !== "parcel").length ? `<p class="small muted">Some sources didn't answer (${failed.filter((f) => f !== "parcel").map(esc).join(", ")}). Results may be incomplete.</p>` : ""}
    `);
    $("#pinHere").addEventListener("click", () => addWaypoint(latlng, title));
    loadWeather(latlng, seq);
    loadElevation(latlng, seq);
    $("#copyLL").addEventListener("click", async () => { try { await navigator.clipboard.writeText(fmtLL(latlng)); toast("Coordinates copied"); } catch { toast(fmtLL(latlng)); } });
  }

  // ---------- Measure ----------
  let measuring = false; const mPts = []; const mLine = L.polyline([], { color: "#d84315", weight: 3, dashArray: "6 6" }); const mDots = L.layerGroup();
  function updateMeasure() {
    mLine.setLatLngs(mPts); mDots.clearLayers();
    mPts.forEach((p) => L.circleMarker(p, { radius: 4, color: "#d84315", fillOpacity: 1 }).addTo(mDots));
    let d = 0; for (let i = 1; i < mPts.length; i++) d += mPts[i - 1].distanceTo(mPts[i]);
    const mi = d / 1609.344;
    $("#measureText").textContent = mPts.length < 2 ? "Tap the map to add points" : `${mi < 0.25 ? Math.round(d * 3.28084).toLocaleString() + " ft" : mi.toFixed(2) + " mi"}  (${(d / 1000).toFixed(2)} km)`;
  }
  function setMeasure(on) {
    measuring = on; $("#measureBtn").classList.toggle("active", on); $("#measureBar").hidden = !on;
    if (on) { closePanel(); mLine.addTo(map); mDots.addTo(map); } else { mPts.length = 0; updateMeasure(); mLine.remove(); mDots.remove(); }
  }
  $("#measureBtn").addEventListener("click", () => setMeasure(!measuring));
  $("#measureDone").addEventListener("click", () => setMeasure(false));
  $("#measureUndo").addEventListener("click", () => { mPts.pop(); updateMeasure(); });

  map.on("click", (e) => { if (measuring) { mPts.push(e.latlng); updateMeasure(); } else identify(e.latlng); });

  // ---------- Waypoints ----------
  let waypoints = store.get("waypoints", []);
  const wpLayer = L.layerGroup().addTo(map);
  const wpIcon = L.divIcon({ className: "", html: '<div class="wp-icon" style="width:18px;height:18px"></div>', iconSize: [18, 18], iconAnchor: [9, 18] });
  function drawWaypoints() {
    wpLayer.clearLayers();
    waypoints.forEach((w) => {
      L.marker([w.lat, w.lng], { icon: wpIcon, title: w.name }).addTo(wpLayer).on("click", (e) => { L.DomEvent.stopPropagation(e); showWaypoints(w.id); });
    });
  }
  function addWaypoint(ll, name) {
    const w = { id: Date.now().toString(36), lat: +ll.lat.toFixed(6), lng: +ll.lng.toFixed(6), name: (name || "Waypoint").slice(0, 60), note: "", t: new Date().toISOString() };
    waypoints.push(w); store.set("waypoints", waypoints); drawWaypoints(); toast("Waypoint saved");
  }
  function showWaypoints(focusId) {
    tapMarker.remove(); highlight.clearLayers();
    openPanel(`<h2>Waypoints</h2><div class="muted">${waypoints.length} saved on this device</div>
      ${waypoints.slice().reverse().map((w) => `
        <div class="card" ${w.id === focusId ? 'style="border-color:var(--accent)"' : ""}>
          <input class="wpname" data-id="${w.id}" value="${esc(w.name)}" aria-label="Waypoint name" style="width:100%;font:600 15px var(--font);border:0;background:none;color:inherit;padding:0">
          <div class="coords">${w.lat.toFixed(5)}, ${w.lng.toFixed(5)} · ${new Date(w.t).toLocaleDateString()}</div>
          <div class="btnrow"><button class="btn" data-go="${w.id}">Go to</button><button class="btn" data-del="${w.id}">Delete</button></div>
        </div>`).join("") || '<p class="muted">Tap the pin button or "Save waypoint" on any spot to add one.</p>'}
      <div class="btnrow"><button class="btn primary" id="gpxOut">Export GPX</button>
        <label class="btn" style="cursor:pointer">Import GPX<input type="file" id="gpxIn" accept=".gpx,application/gpx+xml" hidden></label></div>`);
    $("#panelBody").querySelectorAll(".wpname").forEach((el) => el.addEventListener("change", () => {
      const w = waypoints.find((x) => x.id === el.dataset.id); if (w) { w.name = el.value.slice(0, 60); store.set("waypoints", waypoints); }
    }));
    $("#panelBody").querySelectorAll("[data-go]").forEach((el) => el.addEventListener("click", () => {
      const w = waypoints.find((x) => x.id === el.dataset.go); map.setView([w.lat, w.lng], Math.max(map.getZoom(), 14));
    }));
    $("#panelBody").querySelectorAll("[data-del]").forEach((el) => el.addEventListener("click", () => {
      waypoints = waypoints.filter((x) => x.id !== el.dataset.del); store.set("waypoints", waypoints); drawWaypoints(); showWaypoints();
    }));
    $("#gpxOut").addEventListener("click", exportGPX);
    $("#gpxIn").addEventListener("change", importGPX);
  }
  function exportGPX() {
    const x = (s) => esc(s);
    const gpx = `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Public Ground" xmlns="http://www.topografix.com/GPX/1/1">\n` +
      waypoints.map((w) => `  <wpt lat="${w.lat}" lon="${w.lng}"><time>${w.t}</time><name>${x(w.name)}</name>${w.note ? `<desc>${x(w.note)}</desc>` : ""}</wpt>`).join("\n") + "\n</gpx>\n";
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([gpx], { type: "application/gpx+xml" }));
    a.download = "public-ground-waypoints.gpx"; document.body.appendChild(a); a.click(); a.remove();
  }
  function importGPX(e) {
    const f = e.target.files[0]; if (!f) return;
    f.text().then((t) => {
      const doc = new DOMParser().parseFromString(t, "application/xml"); let n = 0;
      doc.querySelectorAll("wpt").forEach((p) => {
        const lat = +p.getAttribute("lat"), lng = +p.getAttribute("lon"); if (!isFinite(lat) || !isFinite(lng)) return;
        waypoints.push({ id: (Date.now() + n).toString(36), lat, lng, name: (p.querySelector("name")?.textContent || "Imported").slice(0, 60), note: "", t: new Date().toISOString() }); n++;
      });
      store.set("waypoints", waypoints); drawWaypoints(); showWaypoints(); toast(`Imported ${n} waypoints`);
    });
  }
  $("#pinBtn").addEventListener("click", () => {
    const c = map.getCenter(); addWaypoint(c, "Waypoint " + (waypoints.length + 1));
  });
  $("#pinBtn").addEventListener("contextmenu", (e) => { e.preventDefault(); showWaypoints(); });
  map.on("contextmenu", (e) => addWaypoint(e.latlng, "Waypoint " + (waypoints.length + 1)));
  drawWaypoints();

  // ---------- Location ----------
  let watchId = null; let meMarker = null; let meCircle = null; let follow = true; let lastFix = null;
  function stopLocate() {
    if (watchId !== null) navigator.geolocation.clearWatch(watchId);
    watchId = null; meMarker?.remove(); meCircle?.remove(); $("#locateBtn").classList.remove("active");
  }
  function startLocate(auto) {
    if (!("geolocation" in navigator)) { if (!auto) toast("This browser can't share location"); return; }
    $("#locateBtn").classList.add("active"); follow = true;
    if (!auto) toast("Finding you…");
    watchId = navigator.geolocation.watchPosition((p) => {
      const ll = L.latLng(p.coords.latitude, p.coords.longitude); lastFix = ll;
      if (!meMarker) {
        meMarker = L.marker(ll, { icon: L.divIcon({ className: "", html: '<div class="me-dot" style="width:18px;height:18px"></div>', iconSize: [18, 18] }), interactive: false, zIndexOffset: 1000 });
        meCircle = L.circle(ll, { radius: p.coords.accuracy, color: "#1a73e8", weight: 1, fillOpacity: 0.1, interactive: false });
      } else { meMarker.setLatLng(ll); meCircle.setLatLng(ll).setRadius(p.coords.accuracy); }
      if (!meMarker._map) { meCircle.addTo(map); meMarker.addTo(map); }
      if (follow) { map.setView(ll, Math.max(map.getZoom(), 13)); follow = false; }
    }, (err) => {
      if (err.code === 1) { stopLocate(); if (!auto) toast("Location is blocked. Allow it in your browser's site settings to see where you are."); }
      else if (!lastFix) { stopLocate(); if (!auto) toast("Couldn't get your location"); }
    }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
  }
  $("#locateBtn").addEventListener("click", () => {
    if (watchId === null) return startLocate(false);
    // Already tracking: first tap re-centers on you, a tap while centered turns tracking off.
    if (lastFix && map.latLngToContainerPoint(lastFix).distanceTo(map.getSize().divideBy(2)) > 30) { map.setView(lastFix, Math.max(map.getZoom(), 13)); return; }
    stopLocate();
  });
  // Ask for location as soon as the app opens, unless the person already said no.
  (async () => {
    try { if (navigator.permissions) { const s = await navigator.permissions.query({ name: "geolocation" }); if (s.state === "denied") return; } } catch {}
    startLocate(true);
  })();

  $("#radarPlay").addEventListener("click", () => (loopTimer ? stopLoop() : startLoop()));
  updateLoopUI();

  // ---------- Search ----------
  $("#searchForm").addEventListener("submit", async (e) => {
    e.preventDefault(); const q = $("#searchInput").value.trim(); if (!q) return;
    const m = q.match(/^\s*(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)\s*$/);
    if (m) { const ll = L.latLng(+m[1], +m[2]); map.setView(ll, 14); identify(ll); return; }
    try {
      const r = await getJSON("https://nominatim.openstreetmap.org/search", { q, format: "json", limit: 5, countrycodes: "us" });
      if (!r.length) return toast("No match found");
      const best = r[0]; const bb = best.boundingbox.map(Number);
      map.fitBounds([[bb[0], bb[2]], [bb[1], bb[3]]], { maxZoom: 14 }); $("#searchInput").blur();
    } catch { toast("Search is offline right now"); }
  });

  // ---------- Rules panel ----------
  $("#rulesBtn").addEventListener("click", () => {
    tapMarker.remove(); highlight.clearLayers();
    openPanel(`<h2>Oklahoma licenses & access</h2><div class="muted">Fees from ODWC, checked ${R.CHECKED}</div>
      <h3>Licenses and permits</h3>
      <div style="overflow-x:auto"><table class="fees"><thead><tr><th>License</th><th class="n">Resident</th><th class="n">Nonres.</th></tr></thead><tbody>
      ${R.FEES.map(([n, r, nr, note]) => `<tr><td>${esc(n)}${note ? `<br><span class="small muted">${esc(note)}</span>` : ""}</td><td class="n">${R.usd(r)}</td><td class="n">${R.usd(nr)}</td></tr>`).join("")}
      </tbody></table></div>
      <h3>Where you can go</h3>
      <ul class="req">
        <li class="must"><span><b>Private land:</b> you need the landowner's permission to hunt, fish or trap.</span></li>
        <li><span><b>WMAs:</b> open to the public with a hunting or fishing license or a Wildlife Conservation Passport. Each area has its own seasons, methods and sign-in rules.</span></li>
        <li class="must"><span><b>OLAP walk-in areas:</b> private land open to the public through ODWC. Land Access Permit required (residents 18 to 63, all nonresidents). Walk-in hunting is archery and shotgun only. Limited Access areas require online check-in.</span></li>
        <li><span><b>Corps of Engineers lakes and national forest:</b> generally open under state rules, except parks, campgrounds and posted safety zones.</span></li>
        <li class="must"><span><b>State school land (Land Office):</b> leased to private lessees. Not open to public hunting.</span></li>
        <li class="note"><span><b>Streams:</b> on most Oklahoma streams the bed and banks belong to the adjacent landowner.</span></li>
      </ul>
      <div class="btnrow">
        <a class="btn" target="_blank" rel="noopener" href="${R.LINKS.fees}">All license fees</a>
        <a class="btn" target="_blank" rel="noopener" href="${R.LINKS.seasons}">Hunting regulations</a>
        <a class="btn" target="_blank" rel="noopener" href="${R.LINKS.fishing}">Fishing regulations</a>
        <a class="btn" target="_blank" rel="noopener" href="${R.LINKS.wmaRegs}">WMA rules by area</a>
        <a class="btn primary" target="_blank" rel="noopener" href="${R.LINKS.buy}">Buy a license</a>
      </div>
      <h3>Your waypoints</h3><button class="btn" id="openWps">Open waypoints (${waypoints.length})</button>`);
    $("#openWps").addEventListener("click", () => showWaypoints());
  });

  // ---------- Offline ----------
  function tileList(bounds, z0, z1, limit) {
    const out = [];
    for (let z = z0; z <= z1; z++) {
      const nw = map.project(bounds.getNorthWest(), z).divideBy(256).floor();
      const se = map.project(bounds.getSouthEast(), z).divideBy(256).floor();
      for (let x = nw.x; x <= se.x; x++) for (let y = nw.y; y <= se.y; y++) { out.push({ z, x, y }); if (out.length > limit) return null; }
    }
    return out;
  }
  async function saveOffline() {
    const st = $("#offlineStatus");
    if (!navigator.serviceWorker?.controller) { st.textContent = "Offline saving needs the app opened from its local web address (run start.command), not as a file."; return; }
    const z = map.getZoom(); const z1 = Math.min(z + 3, 16);
    const tiles = tileList(map.getBounds(), Math.max(z, 8), z1, 3000);
    if (!tiles) { st.textContent = "That's a big area. Zoom in a bit and try again."; return; }
    const templates = [currentBase === "topo" ? SRC.topo : currentBase === "usgsSat" ? SRC.usgsImg : currentBase === "sat" ? SRC.esriImg : SRC.topo, SRC.padusTiles, SRC.hydroTiles];
    const urls = tiles.flatMap((t) => templates.map((tpl) => tpl.replace("{z}", t.z).replace("{x}", t.x).replace("{y}", t.y)));
    let done = 0, bad = 0; const conc = 8; let i = 0;
    st.textContent = `Saving 0 of ${urls.length} map tiles…`;
    await Promise.all(Array.from({ length: conc }, async () => {
      while (i < urls.length) { const u = urls[i++]; try { await fetch(u, { mode: "cors" }); } catch { bad++; } done++; if (done % 25 === 0) st.textContent = `Saving ${done} of ${urls.length} map tiles…`; }
    }));
    st.textContent = `Saved ${done - bad} tiles for offline use${bad ? ` (${bad} failed)` : ""}. WMA, OLAP and tap-for-info still need signal.`;
  }

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }

  // Open with the rules panel the very first time so the app explains itself.
  if (!store.get("seen", false)) { store.set("seen", true); setTimeout(() => $("#rulesBtn").click(), 400); }
})();
