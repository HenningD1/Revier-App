// Kachel-Mathematik (Web-Mercator, EPSG:3857) und Kachel-URLs.
//
// Wichtig für Offline-Pakete: Die Karte und der Vorab-Download müssen für dieselbe Kachel
// EXAKT dieselbe URL erzeugen, denn der Zwischenspeicher (Cache) findet Kacheln über die URL.
// Deshalb berechnet diese eine Funktion tileUrl() die URLs für beide Seiten.
// Keine Browser-APIs -> in Node testbar.

import { MASK_ZOOM, LAND_MASKS } from './laender.js';

const R = 6378137;
const HALF = Math.PI * R;                      // halbe Weltbreite in Metern (20037508,34 m)

/** Anzahl Kacheln je Achse bei Zoom z und Kachelgröße tileSize (256 oder 512) */
export const tilesPerAxis = (z, tileSize = 256) => Math.pow(2, z) * 256 / tileSize;

export function lng2x(lng, z, tileSize = 256) {
  return Math.floor((lng + 180) / 360 * tilesPerAxis(z, tileSize));
}

export function lat2y(lat, z, tileSize = 256) {
  const r = lat * Math.PI / 180;
  return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * tilesPerAxis(z, tileSize));
}

/** Kachelbereich, der ein Rechteck [[süd, west], [nord, ost]] abdeckt */
export function tileRange(bounds, z, tileSize = 256) {
  const [[s, w], [n, e]] = bounds;
  const max = tilesPerAxis(z, tileSize) - 1;
  const cl = v => Math.max(0, Math.min(max, v));
  return { x0: cl(lng2x(w, z, tileSize)), x1: cl(lng2x(e, z, tileSize)), y0: cl(lat2y(n, z, tileSize)), y1: cl(lat2y(s, z, tileSize)) };
}

export function countTiles(bounds, z, tileSize = 256) {
  const r = tileRange(bounds, z, tileSize);
  return (r.x1 - r.x0 + 1) * (r.y1 - r.y0 + 1);
}

/** Begrenzungsrechteck einer Kachel in Metern (EPSG:3857) */
export function bbox3857(z, x, y, tileSize = 256) {
  const size = 2 * HALF / tilesPerAxis(z, tileSize);
  const minx = -HALF + x * size, maxy = HALF - y * size;
  return [minx, maxy - size, minx + size, maxy];
}

/** Schnittmenge zweier Rechtecke [[s,w],[n,e]] oder null */
export function intersect(a, b) {
  const s = Math.max(a[0][0], b[0][0]), w = Math.max(a[0][1], b[0][1]);
  const n = Math.min(a[1][0], b[1][0]), e = Math.min(a[1][1], b[1][1]);
  return (s < n && w < e) ? [[s, w], [n, e]] : null;
}

/** Rechteck um einen Puffer in Metern erweitern */
export function buffer(bounds, meters) {
  const [[s, w], [n, e]] = bounds;
  const dLat = meters / 111320, dLng = meters / (111320 * Math.cos(((s + n) / 2) * Math.PI / 180));
  return [[s - dLat, w - dLng], [n + dLat, e + dLng]];
}

/** Begrenzungsrechteck einer GeoJSON-Geometrie (Polygon/MultiPolygon) */
export function geomBounds(g) {
  let s = 90, w = 180, n = -90, e = -180;
  const walk = c => {
    if (typeof c[0] === 'number') { w = Math.min(w, c[0]); e = Math.max(e, c[0]); s = Math.min(s, c[1]); n = Math.max(n, c[1]); }
    else c.forEach(walk);
  };
  walk(g.coordinates);
  return [[s, w], [n, e]];
}

// ---- Liegt eine Kachel in einem Bundesland? (Raster aus js/laender.js) ----
const maskCache = {};
const key = (x, y) => x * 65536 + y;
function landLevels(land) {
  if (maskCache[land]) return maskCache[land];
  const top = new Set();
  for (const row of LAND_MASKS[land].split(';')) {
    const [y, runs] = row.split(':');
    for (const r of runs.split(',')) {
      const [a, b = a] = r.split('-').map(Number);
      for (let x = a; x <= b; x++) top.add(key(x, +y));
    }
  }
  const levels = [];
  levels[MASK_ZOOM] = top;
  for (let z = MASK_ZOOM - 1; z >= 0; z--) {   // gröbere Stufen: Elternkachel belegt, wenn ein Kind belegt ist
    const s = new Set();
    for (const k of levels[z + 1]) s.add(key(Math.floor(k / 65536) >> 1, (k % 65536) >> 1));
    levels[z] = s;
  }
  return (maskCache[land] = levels);
}

/** true, wenn die Kachel (z, x, y) mit Kachelgröße ts das Land berührt (ohne land: immer true) */
export function tileInLand(land, z, x, y, ts = 256) {
  if (!land || !LAND_MASKS[land]) return true;
  const zz = z - Math.log2(ts / 256);           // 512er-Kachel bei z = 256er-Kachel bei z-1
  const lv = landLevels(land);
  if (zz <= MASK_ZOOM) return lv[Math.max(0, zz)].has(key(x, y));
  const sh = zz - MASK_ZOOM;
  return lv[MASK_ZOOM].has(key(x >> sh, y >> sh));
}

/** URL einer Kachel für eine Kartenquelle aus config.js */
export function tileUrl(cfg, z, x, y) {
  if (cfg.type === 'wms') {
    const ts = cfg.tileSize || 512;
    const b = bbox3857(z, x, y, ts).map(v => v.toFixed(2)).join(',');
    const v = cfg.version || '1.3.0';
    const sep = cfg.url.includes('?') ? '&' : '?';   // manche Dienste (Mapbender) haben schon Parameter
    return `${cfg.url}${sep}SERVICE=WMS&REQUEST=GetMap&VERSION=${v}&LAYERS=${encodeURIComponent(cfg.layers)}&STYLES=` +
      `&FORMAT=${encodeURIComponent(cfg.format)}&TRANSPARENT=${cfg.transparent ? 'TRUE' : 'FALSE'}` +
      `&${v === '1.3.0' ? 'CRS' : 'SRS'}=EPSG:3857&WIDTH=${ts}&HEIGHT=${ts}&BBOX=${b}`;
  }
  const subs = cfg.subdomains || 'abc';
  const s = subs[Math.abs(x + y) % subs.length];   // gleiche Auswahl wie Leaflet
  return cfg.url.replace('{s}', s).replace('{z}', z).replace('{x}', x).replace('{y}', y);
}

function countLand(land, area, z, ts) {
  const r = tileRange(area, z, ts);
  let n = 0;
  for (let x = r.x0; x <= r.x1; x++) for (let y = r.y0; y <= r.y1; y++) if (tileInLand(land, z, x, y, ts)) n++;
  return n;
}

/** Gruppen-Ebenen (z. B. Luftbild Deutschland) durch ihre Teil-Dienste ersetzen */
export function expandGroups(layers) {
  return layers.flatMap(l => l.cfg.type === 'group' ? l.cfg.parts.map(cfg => ({ ...l, cfg })) : [l]);
}

/**
 * Plan eines Offline-Pakets: alle Kacheln je Ebene und Zoomstufe.
 * @param bounds   Gebiet [[s,w],[n,e]]
 * @param layers   [{cfg, minZoom, maxZoom}]
 * @returns {{total:number, perLayer:object, *urls(): Generator<string>}}
 */
export function planPackage(bounds, layers) {
  const parts = [];
  for (const { cfg, minZoom, maxZoom } of expandGroups(layers)) {
    const area = cfg.bounds ? intersect(bounds, cfg.bounds) : bounds;
    if (!area) continue;
    const ts = cfg.type === 'wms' ? (cfg.tileSize || 512) : 256;
    for (let z = minZoom; z <= maxZoom; z++) {
      const n = cfg.land ? countLand(cfg.land, area, z, ts) : countTiles(area, z, ts);
      if (n) parts.push({ cfg, z, ts, area, n });
    }
  }
  const perLayer = {};
  for (const p of parts) perLayer[p.cfg.id] = (perLayer[p.cfg.id] || 0) + p.n;
  return {
    total: parts.reduce((a, p) => a + p.n, 0),
    perLayer,
    *urls() {
      for (const p of parts) {
        const r = tileRange(p.area, p.z, p.ts);
        for (let x = r.x0; x <= r.x1; x++) for (let y = r.y0; y <= r.y1; y++) {
          if (!p.cfg.land || tileInLand(p.cfg.land, p.z, x, y, p.ts)) yield tileUrl(p.cfg, p.z, x, y);
        }
      }
    }
  };
}
