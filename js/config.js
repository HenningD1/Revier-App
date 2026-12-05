// Zentrale Konfiguration: Kartenquellen, Typen, Farben.
// Alles, was man später anpassen möchte, steht hier – nicht verstreut im Code.

import { LAND_BOUNDS } from './laender.js';

export const APP_VERSION = '0.10.0';

// OneDrive: Anwendungs-ID (Client-ID) der eigenen App-Registrierung. Leer = in der App unter
// „Mehr → OneDrive-Abgleich → Einrichtung“ eintragen (wird dann pro Gerät gespeichert).
export const ONEDRIVE_CLIENT_ID = '';

// Startansicht, falls noch keine gespeicherte Ansicht existiert (ungefähr Mitte NRW)
export const DEFAULT_VIEW = { lat: 51.47, lng: 7.55, zoom: 8 };

// Grobe Grenzen von NRW (EPSG:4326) – die NRW-Dienste liefern außerhalb nur leere Kacheln
export const NRW_BOUNDS = [[50.30, 5.85], [52.55, 9.50]];

// ---------------------------------------------------------------------------
// Luftbilder (DOP) der Bundesländer – alle als Open Data, aber je Land ein eigener Dienst.
// Die Ebene „Luftbild Deutschland“ fragt für jede Kachel nur die Länder ab, die dort liegen (Raster der
// Ländergrenzen in js/laender.js). An den Grenzen sind es zwei Dienste; damit sie sich nicht gegenseitig
// verdecken, kommen die Bilder als PNG mit transparentem Hintergrund: außerhalb seines Landes liefert ein
// Dienst dann „nichts“ statt Weiß.
// Berlin steckt im Dienst von Brandenburg. Die letzte Zeile liegt oben (NRW, schärfste Auflösung).
// version: WMS-Version, falls der Dienst 1.3.0 nicht sauber kann (dann SRS statt CRS).
// ---------------------------------------------------------------------------
const dop = (id, land, url, layers, quelle, extra = {}) => ({
  id: 'dop_' + id, name: 'Luftbild ' + land, type: 'wms', url, layers, land: id,
  format: 'image/png', transparent: true, tileSize: 512, maxNativeZoom: 19,
  bounds: LAND_BOUNDS[id], attribution: 'Luftbild ' + land + ': © ' + quelle, estBytes: 300000, ...extra
});
export const DOP_LAENDER = [
  dop('sh', 'Schleswig-Holstein', 'https://dienste.gdi-sh.de/WMS_SH_DOP20col_OpenGBD', 'sh_dop20_rgb', 'GeoBasis-DE / LVermGeo SH'),
  dop('hh', 'Hamburg', 'https://geodienste.hamburg.de/wms_dop_zeitreihe_unbelaubt', 'dop_zeitreihe_unbelaubt', 'FHH, LGV', { format: 'image/vnd.jpeg-png' }),
  dop('mv', 'Mecklenburg-Vorpommern', 'https://www.geodaten-mv.de/dienste/adv_dop', 'mv_dop', 'GeoBasis-DE / LAiV-MV'),
  dop('ni', 'Niedersachsen', 'https://opendata.lgln.niedersachsen.de/doorman/noauth/dop_wms', 'ni_dop20', 'GeoBasis-DE / LGLN'),
  dop('hb', 'Bremen', 'https://geodienste.bremen.de/wms_dop10_2023', 'DOP10_2023_HB,DOP10_2023_BHV', 'GeoBasis-DE / LGBremen'),
  dop('bb', 'Brandenburg und Berlin', 'https://isk.geobasis-bb.de/mapproxy/dop20c/service/wms', 'bebb_dop20c', 'GeoBasis-DE / LGB'),
  dop('st', 'Sachsen-Anhalt', 'https://www.geodatenportal.sachsen-anhalt.de/wss/service/ST_LVermGeo_DOP_WMS_OpenData/guest', 'lsa_lvermgeo_dop20_2', 'GeoBasis-DE / LVermGeo LSA'),
  dop('sn', 'Sachsen', 'https://geodienste.sachsen.de/wms_geosn_dop-rgb/guest', 'sn_dop_020', 'GeoBasis-DE / GeoSN'),
  dop('th', 'Thüringen', 'https://www.geoproxy.geoportal-th.de/geoproxy/services/DOP20', 'th_dop', 'GeoBasis-DE / TLBG'),
  dop('he', 'Hessen', 'https://www.gds-srv.hessen.de/cgi-bin/lika-services/ogc-free-images.ows', 'he_dop_rgb', 'GeoBasis-DE / HVBG', { version: '1.1.1' }),
  dop('rp', 'Rheinland-Pfalz', 'https://www.geoportal.rlp.de/mapbender/php/wms.php?layer_id=61675', 'wms_rp_dop20', 'GeoBasis-DE / LVermGeoRP', { version: '1.1.1', format: 'image/vnd.jpeg-png' }),
  dop('sl', 'Saarland', 'https://geoportal.saarland.de/mapbender/php/wms.php?inspire=1&layer_id=46747&withChilds=1', 'sl_dop20_rgb', 'GeoBasis-DE / LVGL', { version: '1.1.1' }),
  dop('bw', 'Baden-Württemberg', 'https://owsproxy.lgl-bw.de/owsproxy/ows/WMS_INSP_BW_Orthofoto_DOP20', 'OI.OrthoimageCoverage', 'GeoBasis-DE / LGL-BW'),
  dop('by', 'Bayern', 'https://geoservices.bayern.de/od/wms/dop/v1/dop20', 'by_dop20c', 'GeoBasis-DE / LDBV'),
  dop('nw', 'NRW', 'https://www.wms.nrw.de/geobasis/wms_nw_dop', 'nw_dop_rgb', 'Geobasis NRW (dl-de/zero-2-0)', { maxNativeZoom: 20 })
];

// ---------------------------------------------------------------------------
// Grundkarten (genau eine aktiv). type: 'xyz' = Kachel-URL, 'wms' = WMS-Dienst
// ---------------------------------------------------------------------------
export const BASE_LAYERS = [
  {
    id: 'basemap',
    name: 'Topo Deutschland (basemap.de)',
    type: 'xyz',
    url: 'https://sgx.geodatenzentrum.de/wmts_basemapde/tile/1.0.0/de_basemapde_web_raster_farbe/default/GLOBAL_WEBMERCATOR/{z}/{y}/{x}.png',
    maxNativeZoom: 18,
    offline: { minZoom: 10, maxZoom: 17 },   // für Offline-Pakete (Lizenz CC BY 4.0 erlaubt Speichern)
    attribution: '© <a href="https://basemap.de" target="_blank">GeoBasis-DE / BKG</a> (CC BY 4.0)'
  },
  {
    id: 'osm',
    name: 'OpenStreetMap',
    type: 'xyz',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    maxNativeZoom: 19,
    attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap-Mitwirkende</a>'
  },
  {
    id: 'otm',
    name: 'OpenTopoMap (Höhenlinien)',
    type: 'xyz',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    subdomains: 'abc',
    maxNativeZoom: 17,
    attribution: 'Kartendaten: © <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap-Mitwirkende</a>, SRTM | Darstellung: © <a href="https://opentopomap.org" target="_blank">OpenTopoMap</a> (CC-BY-SA)'
  },
  {
    id: 'dop_nrw',
    name: 'Luftbild NRW (DOP 20 cm)',
    type: 'wms',
    url: 'https://www.wms.nrw.de/geobasis/wms_nw_dop',
    layers: 'nw_dop_rgb',
    format: 'image/jpeg',
    transparent: false,
    tileSize: 512,
    maxNativeZoom: 20,
    offline: { minZoom: 13, maxZoom: 19 },   // z19 ≈ 0,2 m/Pixel = volle DOP-Auflösung
    bounds: NRW_BOUNDS,
    attribution: 'Luftbild: <a href="https://www.bezreg-koeln.nrw.de/geobasis-nrw" target="_blank">Geobasis NRW</a> (dl-de/zero-2-0)'
  },
  {
    id: 'dop_de',
    name: 'Luftbild Deutschland (Länderdienste)',
    type: 'group',
    parts: DOP_LAENDER,
    offline: { minZoom: 13, maxZoom: 19, off: true }   // im Offline-Formular nicht vorausgewählt (in NRW reicht „Luftbild NRW“)
  }
];

// ---------------------------------------------------------------------------
// Fachliche Overlays aus amtlichen Diensten (mehrere gleichzeitig möglich)
// ---------------------------------------------------------------------------
export const OVERLAY_LAYERS = [
  {
    // Hybrid überall: die Topokarte halb durchsichtig über dem Luftbild (Straßennamen, Hausnummern ab Zoom 17).
    // Gleiche Kachel-URL wie die Grundkarte -> Offline-Pakete der Topokarte gelten hier mit.
    id: 'hybrid_topo',
    name: 'Hybrid: Topokarte durchscheinend (ganz D)',
    type: 'xyz',
    url: 'https://sgx.geodatenzentrum.de/wmts_basemapde/tile/1.0.0/de_basemapde_web_raster_farbe/default/GLOBAL_WEBMERCATOR/{z}/{y}/{x}.png',
    maxNativeZoom: 18,
    hybrid: true,          // Deckkraft per Schieberegler (#hybrid-ctl)
    attribution: '© <a href="https://basemap.de" target="_blank">GeoBasis-DE / BKG</a> (CC BY 4.0)'
  },
  {
    // Amtliches Luftbild-Overlay NRW: Straßen, Straßennamen, Orts- und Flurnamen, für Luftbilder gestaltet.
    // Die Hausnummern-Ebene des Dienstes gibt es nicht in EPSG:3857, darum fehlt sie hier.
    id: 'dop_overlay_nrw',
    name: 'Hybrid: Straßen & Namen NRW (amtlich)',
    type: 'wms',
    url: 'https://www.wms.nrw.de/geobasis/wms_nw_dop_overlay',
    layers: ['unbefahrbare_wege', 'strassen_bau', 'ortsstrassen', 'kreisstrassen', 'landstrassen', 'bundesstrassen',
      'autobahn', 'faehren', 'Bahnhoefe', 'Stadt-Bahn-Haltestellen', 'ortsstrassen_beschriftung',
      'kreisstrassen_beschriftung', 'landstrassen_beschriftung', 'bundesstrassen_beschriftung_1',
      'bundesstrassen_beschriftung_2', 'autobahn_beschriftung_1', 'autobahn_beschriftung_2',
      'bab_anschlussstellen', 'geonamen', 'gem_namen', 'krs_namen'].map(n => 'nw_dop_overlay_' + n).join(','),
    format: 'image/png',
    transparent: true,
    tileSize: 512,
    maxNativeZoom: 20,
    land: 'nw',
    bounds: NRW_BOUNDS,
    estBytes: 15000,
    offline: { minZoom: 13, maxZoom: 18 },
    attribution: 'Straßen/Namen: Geobasis NRW (dl-de/zero-2-0)'
  },
  {
    id: 'alkis_nrw',
    name: 'Flurstücke NRW (ab Zoom 16)',
    type: 'wms',
    url: 'https://www.wms.nrw.de/geobasis/wms_nw_alkis',
    layers: 'adv_alkis_flurstuecke',
    format: 'image/png',
    transparent: true,
    minZoom: 16, // Der Dienst zeichnet Flurstücke erst ab ca. 1:5.500
    tileSize: 512,
    maxNativeZoom: 20,
    offline: { minZoom: 16, maxZoom: 18 },
    bounds: NRW_BOUNDS,
    attribution: 'Flurstücke: Geobasis NRW (dl-de/zero-2-0)'
  }
];

// ---------------------------------------------------------------------------
// Einrichtungen im Revier. glyph = kurzer Text im Kartensymbol
// ---------------------------------------------------------------------------
export const EINRICHTUNG_TYPEN = [
  { id: 'hochsitz',     name: 'Hochsitz (offen)',   glyph: 'H',  color: '#7a4a1f' },
  { id: 'kanzel',       name: 'Kanzel (geschlossen)', glyph: 'K', color: '#5b3412' },
  { id: 'drueckjagdbock', name: 'Drückjagdbock',   glyph: 'D',  color: '#b0601e' },
  { id: 'bodensitz',    name: 'Bodensitz / Schirm', glyph: 'B',  color: '#8c7a3c' },
  { id: 'kirrung',      name: 'Kirrung',            glyph: 'Ki', color: '#c08a00' },
  { id: 'salzlecke',    name: 'Salzlecke',          glyph: 'S',  color: '#7f8c8d' },
  { id: 'suhle',        name: 'Suhle',              glyph: 'Su', color: '#6d4c41' },
  { id: 'fuetterung',   name: 'Fütterung',          glyph: 'F',  color: '#a0522d' },
  { id: 'wildacker',    name: 'Wildacker',          glyph: 'WA', color: '#2e7d32' },
  { id: 'wildkamera',   name: 'Wildkamera',         glyph: 'C',  color: '#37474f' },
  { id: 'falle',        name: 'Falle',              glyph: 'Fa', color: '#6a1b9a' },
  { id: 'parkplatz',    name: 'Parkplatz / Anfahrt', glyph: 'P', color: '#1565c0' },
  { id: 'sonstiges',    name: 'Sonstiges',          glyph: '•',  color: '#455a64' }
];

// ---------------------------------------------------------------------------
// Ereignisse (Sichtungen, Abschüsse, ...)
// ---------------------------------------------------------------------------
export const EREIGNIS_TYPEN = [
  { id: 'sichtung',   name: 'Sichtung',    color: '#1e88e5' },
  { id: 'abschuss',   name: 'Abschuss',    color: '#c62828' },
  { id: 'fehlschuss', name: 'Fehlschuss / Nachsuche', color: '#ef6c00' },
  { id: 'fallwild',   name: 'Fallwild',    color: '#6d4c41' },
  { id: 'wildunfall', name: 'Wildunfall',  color: '#8e24aa' },
  { id: 'wildschaden', name: 'Wildschaden', color: '#f9a825' },
  { id: 'spur',       name: 'Fährte / Spur / Losung', color: '#00897b' },
  { id: 'sonstiges',  name: 'Sonstiges',   color: '#546e7a' }
];

export const WILDARTEN = [
  'Rehwild', 'Schwarzwild', 'Rotwild', 'Damwild', 'Sikawild', 'Muffelwild', 'Gamswild',
  'Fuchs', 'Dachs', 'Waschbär', 'Marderhund', 'Steinmarder', 'Baummarder', 'Iltis',
  'Feldhase', 'Wildkaninchen', 'Fasan', 'Rebhuhn', 'Ringeltaube',
  'Wildgans', 'Stockente', 'Rabenkrähe', 'Elster', 'Nutria', 'Wolf', 'Sonstige'
];

export const GESCHLECHT = ['unbekannt', 'männlich', 'weiblich', 'gemischt'];

export const ALTERSKLASSEN = ['unbekannt', 'Jungtier / Kitz / Frischling', 'Jährling / Überläufer', 'mittelalt', 'alt'];

// Farben, die beim Anlegen eines Reviers zur Wahl stehen
export const REVIER_FARBEN = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#00acc1', '#1e88e5', '#8e24aa', '#ffffff'];

// Offline-Paket: Puffer um ein Revier in Metern, Warnschwelle für die Kachelzahl
export const OFFLINE_BUFFER_M = 300;
export const OFFLINE_WARN_TILES = 4000;
export const OFFLINE_MAX_TILES = 25000;

// Übersichtskarte NRW für unterwegs (nur Topokarte, grob)
export const NRW_OVERVIEW = { minZoom: 6, maxZoom: 12 };

// Kachel-Cache im Service Worker (angesehene Kacheln für Offline-Nutzung)
export const TILE_CACHE_MAX_ENTRIES = 6000;
