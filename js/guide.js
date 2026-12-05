// Animierte Anleitung: kurze, sich wiederholende Szenen auf einem gezeichneten Handy.
//
// Jede Szene ist ein SVG. Alle Bewegungen sind reine CSS-Animationen (Keyframes), die hier im Code
// erzeugt werden: ein Zeitstrahl pro Szene (Dauer in s), Zeitpunkte in Prozent dieser Dauer.
//  * show(von, bis)         Element nur in diesem Abschnitt sichtbar
//  * finger([...])          Finger fährt Punkte an und tippt (Kreiswelle)
//  * typing(text, x, y, …)  Text erscheint Buchstabe für Buchstabe
// Bei „Bewegung reduzieren“ (Systemeinstellung) wird jede Szene im Endzustand angehalten.
// Keine Netzabhängigkeit: funktioniert auch offline.

import { EINR, ANIMALS } from './icons.js';

const C = {
  green: '#24352a', green2: '#33493a', accent: '#d9822b', bg: '#f4f2ec', text: '#1d231f', muted: '#5d6a61',
  blue: '#1976d2', red: '#c62828', rv: '#e53935', line: '#c9cec8', brown: '#7a4a1f'
};
const W = 200, H = 380;        // Bildschirm des gezeichneten Handys
const TAB_Y = 344;              // Oberkante der unteren Leiste
const FONT = '-apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, sans-serif';

let uid = 0;

// ---------------------------------------------------------------------------
// Zeitstrahl
// ---------------------------------------------------------------------------

class Timeline {
  constructor(dur) { this.dur = dur; this.kf = []; }

  /** frames: [[prozent, 'css'], ...] -> style-Attribut mit passender Animation */
  anim(frames, ease = 'ease-in-out') {
    const id = 'gk' + (++uid);
    const body = frames
      .map(([p, css]) => [Math.min(100, Math.max(0, p)), css])
      .sort((a, b) => a[0] - b[0])
      .map(([p, css]) => `${+p.toFixed(2)}%{${css}}`).join('');
    this.kf.push(`@keyframes ${id}{${body}}`);
    return `style="animation:${id} ${this.dur}s ${ease} infinite both"`;
  }

  /** sichtbar von..bis (Prozent); kurzes Ein-/Ausblenden */
  show(from, to = 100, fade = 1.2) {
    const f = [];
    if (from <= 0) f.push([0, 'opacity:1']);
    else f.push([0, 'opacity:0'], [Math.max(0, from - fade), 'opacity:0'], [from, 'opacity:1']);
    if (to >= 100) f.push([100, 'opacity:1']);
    else f.push([to, 'opacity:1'], [Math.min(100, to + fade), 'opacity:0'], [100, 'opacity:0']);
    return this.anim(f, 'linear');
  }

  /** Bewegung (translate) über mehrere Stützpunkte [[p, x, y], ...] */
  move(points, ease = 'ease-in-out') {
    return this.anim(points.map(([p, x, y]) => [p, `transform:translate(${x}px,${y}px)`]), ease);
  }

  /** Element springt von oben auf seinen Platz (z. B. Kartensymbol) */
  drop(at, to = 100) {
    return this.anim([
      [0, 'opacity:0;transform:translateY(-26px)'], [at - 0.1, 'opacity:0;transform:translateY(-26px)'],
      [at + 2, 'opacity:1;transform:translateY(2px)'], [at + 3, 'opacity:1;transform:translateY(0)'],
      [Math.min(to, 99.9), 'opacity:1;transform:translateY(0)'],
      [100, to >= 100 ? 'opacity:1;transform:translateY(0)' : 'opacity:0']
    ]);
  }

  /** von unten hereinschieben (Liste) */
  slideUp(at, to, dy = 260) {
    return this.anim([
      [0, `transform:translateY(${dy}px)`], [at, `transform:translateY(${dy}px)`],
      [at + 4, 'transform:translateY(0)'], [to, 'transform:translateY(0)'], [to + 3, `transform:translateY(${dy}px)`],
      [100, `transform:translateY(${dy}px)`]
    ]);
  }

  /** Pulsierender Hervorhebungsring in einem Zeitfenster */
  pulse(from, to) {
    const f = [[0, 'opacity:0;transform:scale(.6)'], [from - 0.1, 'opacity:0;transform:scale(.6)']];
    for (let p = from; p < to - 3; p += 7) f.push([p + 0.5, 'opacity:1;transform:scale(.95)'], [p + 3.5, 'opacity:.55;transform:scale(1.15)'], [p + 7, 'opacity:1;transform:scale(.95)']);
    f.push([to, 'opacity:1;transform:scale(1)'], [to + 1, 'opacity:0;transform:scale(1)'], [100, 'opacity:0']);
    return this.anim(f, 'ease-in-out');
  }

  css() { return this.kf.join('\n'); }
}

// ---------------------------------------------------------------------------
// Bausteine (SVG)
// ---------------------------------------------------------------------------

const t = (x, y, s, { size = 8, weight = 400, fill = C.text, anchor = 'start', extra = '' } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" ${extra}>${s}</text>`;

/** Knopf mit Text; primary = orange */
function btn(x, y, w, label, { primary = false, h = 15, size = 7, danger = false } = {}) {
  const fill = primary ? C.accent : '#fff';
  const stroke = primary ? C.accent : danger ? '#e8b4b4' : C.line;
  const col = primary ? '#fff' : danger ? C.red : C.text;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${fill}" stroke="${stroke}" stroke-width=".8"/>` +
    t(x + w / 2, y + h / 2 + size * 0.36, label, { size, fill: col, anchor: 'middle', weight: primary ? 600 : 400 });
}

function mapBg(aerial = false) {
  const c = aerial
    ? { base: '#6d7a4c', f1: '#8b955f', f2: '#5f6f3c', f3: '#a29a6a', wood: '#3c5030', tree: '#2f4026', road: '#d2cbb8', edge: '#8e8775', water: '#4f6f80' }
    : { base: '#e9ecdf', f1: '#dfe7cf', f2: '#e6e1cc', f3: '#edf0e2', wood: '#cbd9b5', tree: '#b7c99e', road: '#fff', edge: '#d8d2bf', water: '#9cc3e0' };
  const trees = [];
  for (let i = 0; i < 34; i++) {
    const x = 112 + (i * 37 % 86), y = 214 + (i * 53 % 92);
    trees.push(`<circle cx="${x}" cy="${y}" r="${2.4 + (i % 3) * 0.6}" fill="${c.tree}"/>`);
  }
  for (let i = 0; i < 16; i++) {
    const x = 6 + (i * 29 % 52), y = 18 + (i * 41 % 70);
    trees.push(`<circle cx="${x}" cy="${y}" r="${2.2 + (i % 2) * 0.7}" fill="${c.tree}"/>`);
  }
  return `<rect x="-40" y="-60" width="${W + 80}" height="${H + 120}" fill="${c.base}"/>
    <path d="M-40 -60 L62 -60 L70 100 L-40 112Z" fill="${c.wood}"/>
    <path d="M70 100 L160 86 L176 150 L84 168Z" fill="${c.f1}"/>
    <path d="M160 86 L240 70 L240 160 L176 150Z" fill="${c.f2}"/>
    <path d="M-40 112 L70 100 L84 168 L-40 190Z" fill="${c.f3}"/>
    <path d="M100 200 C140 190 200 196 240 186 L240 330 L100 330Z" fill="${c.wood}"/>
    <path d="M-40 230 L90 214 L96 300 L-40 320Z" fill="${c.f1}"/>
    ${trees.join('')}
    <path d="M-40 182 C40 176 110 196 240 168" stroke="${c.edge}" stroke-width="8" fill="none"/>
    <path d="M-40 182 C40 176 110 196 240 168" stroke="${c.road}" stroke-width="5.5" fill="none"/>
    <path d="M150 -60 C135 20 160 60 140 110 S 120 170 132 200" stroke="${c.edge}" stroke-width="3.5" fill="none" stroke-dasharray="5 3"/>
    <path d="M34 -60 C46 40 18 110 40 180 S 74 300 52 440" stroke="${c.water}" stroke-width="3" fill="none"/>`;
}

const RV = [[45, 80], [150, 66], [165, 200], [55, 215]];   // Beispielrevier (Bildschirmkoordinaten)
const pts = a => a.map(p => p.join(',')).join(' ');

function revier(name = 'Eigenjagd Nord', label = true) {
  return `<polygon points="${pts(RV)}" fill="${C.rv}" fill-opacity=".1" stroke="${C.rv}" stroke-width="2.2"/>` +
    (label ? `<rect x="68" y="133" width="62" height="12" rx="3" fill="#fff" fill-opacity=".9"/>` + t(99, 141.6, name, { size: 6.5, weight: 600, anchor: 'middle' }) : '');
}

/** Einrichtungssymbol (brauner Kreis mit Hochsitz) an x,y, optional mit Blickrichtung */
function pin(x, y, { typ = 'hochsitz', blick = null, color = C.brown } = {}) {
  const cone = blick === null ? '' :
    `<path d="M0 0 L-7 -20 A21 21 0 0 1 7 -20Z" fill="${C.text}" fill-opacity=".35" transform="rotate(${blick})"/>`;
  return `<g transform="translate(${x} ${y})">${cone}<circle r="8.5" fill="${color}" stroke="#fff" stroke-width="1.6"/>` +
    `<svg x="-6" y="-6" width="12" height="12" viewBox="0 0 24 24" color="#fff">${EINR[typ] || EINR.hochsitz}</svg></g>`;
}

/** Ereignissymbol (farbiger Kreis mit Tier) */
function eventIcon(x, y, { color = C.red, tier = 'reh' } = {}) {
  return `<g transform="translate(${x} ${y})"><circle r="7.5" fill="${color}" stroke="#fff" stroke-width="1.5"/>` +
    `<svg x="-6" y="-6" width="12" height="12" viewBox="0 0 100 100" color="#fff" fill="currentColor">${ANIMALS[tier]}</svg></g>`;
}

const FAB = { layers: [183, 19], compass: [178, 262], locate: [178, 290], add: [178, 322] };

function fabs(tl, { hideAddFrom = null, hideAddTo = null, locateOn = null, compassOn = null } = {}) {
  const [cx, cy] = FAB.compass, [lx, ly] = FAB.locate, [ax, ay] = FAB.add;
  const shadow = 'filter="url(#g-shadow)"';
  const addStyle = hideAddFrom === null ? '' : tl.anim([[0, 'opacity:1'], [hideAddFrom - 0.5, 'opacity:1'], [hideAddFrom, 'opacity:0'],
    [hideAddTo - 0.5, 'opacity:0'], [hideAddTo, 'opacity:1'], [100, 'opacity:1']], 'linear');
  const on = (x, y, from) => from === null ? '' : `<circle cx="${x}" cy="${y}" r="11" fill="${C.blue}" ${tl.show(from)}/>`;
  return `
    <rect x="172" y="8" width="22" height="22" rx="4" fill="#fff" stroke="rgba(0,0,0,.25)" ${shadow}/>
    <path d="M183 13 L190 17 L183 21 L176 17Z M176 20 L183 24 L190 20" fill="none" stroke="#666" stroke-width="1.2" stroke-linejoin="round"/>
    <circle cx="${cx}" cy="${cy}" r="11" fill="#fff" ${shadow}/>${on(cx, cy, compassOn)}
    <g transform="translate(${cx} ${cy})"><circle r="6.5" fill="none" stroke="${compassOn === null ? C.green : C.green}" stroke-width="1.4"/><path d="M0 -4.5 L2 0 H-2Z" fill="#d32f2f"/><path d="M0 4.5 L-2 0 H2Z" fill="${C.green}"/></g>
    <circle cx="${lx}" cy="${ly}" r="11" fill="#fff" ${shadow}/>${on(lx, ly, locateOn)}
    <g transform="translate(${lx} ${ly})" ${locateOn === null ? '' : tl.anim([[0, 'color:' + C.green], [locateOn - 0.5, 'color:' + C.green], [locateOn, 'color:#fff'], [100, 'color:#fff']], 'linear')} color="${C.green}">
      <circle r="2.4" fill="currentColor"/><circle r="5.2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M0 -8.5V-6M0 6V8.5M-8.5 0H-6M6 0H8.5" stroke="currentColor" stroke-width="1.3"/></g>
    <g ${addStyle}><circle cx="${ax}" cy="${ay}" r="13" fill="${C.accent}" ${shadow}/>
      <path d="M${ax} ${ay - 5.5}V${ay + 5.5}M${ax - 5.5} ${ay}H${ax + 5.5}" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></g>`;
}

const TABS = ['Karte', 'Reviere', 'Ereignisse', 'Mehr'];
/** untere Leiste; active: [[vonProzent, tabIndex], ...] */
function tabs(tl, active = [[0, 0]], visible = null) {
  const marks = TABS.map((_, i) => {
    const f = [];
    active.forEach(([p, idx], k) => {
      const v = idx === i ? 1 : 0;
      if (k === 0) f.push([0, `opacity:${v}`]);
      else f.push([p - 0.2, `opacity:${active[k - 1][1] === i ? 1 : 0}`], [p, `opacity:${v}`]);
    });
    f.push([100, `opacity:${active[active.length - 1][1] === i ? 1 : 0}`]);
    return `<g ${tl.anim(f, 'linear')}><rect x="${i * 50 + 4}" y="${TAB_Y}" width="42" height="2.4" fill="${C.accent}"/>` +
      t(i * 50 + 25, TAB_Y + 22, TABS[i], { size: 8.2, weight: 700, fill: '#fff', anchor: 'middle' }) + '</g>';
  }).join('');
  const base = TABS.map((n, i) => t(i * 50 + 25, TAB_Y + 22, n, { size: 8.2, fill: 'rgba(255,255,255,.62)', anchor: 'middle' })).join('');
  const vis = visible ? tl.anim(visible, 'linear') : '';
  return `<g ${vis}><rect x="0" y="${TAB_Y}" width="${W}" height="${H - TAB_Y}" fill="${C.green}"/>${base}${marks}</g>`;
}

/** Sichtbarkeit „versteckt zwischen a und b“ als Keyframes */
const hiddenBetween = (a, b) => [[0, 'opacity:1'], [a - 0.5, 'opacity:1'], [a, 'opacity:0'], [b - 0.5, 'opacity:0'], [b, 'opacity:1'], [100, 'opacity:1']];

function addMenu(tl, from, to) {
  const items = ['Ereignis (Sichtung …)', 'Einrichtung (Hochsitz …)', 'Revier zeichnen'];
  return `<g ${tl.show(from, to, 0.8)}>${items.map((s, i) =>
    `<rect x="64" y="${276 + i * 18}" width="98" height="15" rx="5" fill="#fff" stroke="${C.line}" stroke-width=".8" filter="url(#g-shadow)"/>` +
    t(70, 286 + i * 18, s, { size: 7 })).join('')}</g>`;
}
const MENU_Y = { ereignis: 283, einrichtung: 301, revier: 319 };

/** Dialog (Formular) mit Titel; inner = SVG-Inhalt relativ zum Dialog (Breite 172) */
function dialog(tl, from, to, title, inner, { y = 96, h = 168, submit = 'Speichern' } = {}) {
  return `<g ${tl.show(from, to, 1)}>
    <rect x="0" y="0" width="${W}" height="${H}" fill="rgba(0,0,0,.42)"/>
    <g transform="translate(14 ${y})">
      <rect width="172" height="${h}" rx="10" fill="${C.bg}"/>
      ${t(10, 17, title, { size: 9.5, weight: 700 })}
      ${inner}
      <line x1="0" x2="172" y1="${h - 26}" y2="${h - 26}" stroke="#e2e2dc"/>
      ${btn(60, h - 21, 52, 'Abbrechen')}${btn(116, h - 21, 48, submit, { primary: true })}
    </g></g>`;
}
/** Feld mit Beschriftung (im Dialog) */
const field = (y, label, value = '', w = 152) =>
  t(10, y, label, { size: 6.5, fill: C.muted }) +
  `<rect x="10" y="${y + 3}" width="${w}" height="15" rx="4" fill="#fff" stroke="${C.line}" stroke-width=".8"/>` +
  (value ? t(15, y + 13.2, value, { size: 7.5 }) : '');
const select = (y, label, value, w = 152) => field(y, label, value, w) + t(10 + w - 6, y + 13.2, '▾', { size: 7, fill: C.muted, anchor: 'end' });

/** Text, der Buchstabe für Buchstabe erscheint (im Zeitfenster from..to, bleibt bis until) */
function typing(tl, text, x, y, from, to, until, opt = {}) {
  const n = text.length;
  return Array.from({ length: n }, (_, i) => {
    const a = from + (to - from) * i / n;
    const b = i === n - 1 ? until : from + (to - from) * (i + 1) / n;
    return `<g ${tl.show(a, b, 0.05)}>${t(x, y, text.slice(0, i + 1), opt)}</g>`;
  }).join('');
}

/**
 * Finger: punkte = [[prozent, x, y, tippen?], ...]. Vor dem ersten und nach dem letzten Punkt außerhalb.
 * hold = [[von, bis], ...]: Finger gedrückt (z. B. beim Ziehen der Karte)
 */
function finger(tl, points, hold = []) {
  const first = points[0], last = points[points.length - 1];
  const path = [[0, 215, 420], [Math.max(0, first[0] - 6), 215, 420], ...points.map(p => [p[0], p[1], p[2]]),
    [Math.min(100, last[0] + 6), 230, 420], [100, 230, 420]];
  const taps = points.filter(p => p[3]).map(p => p[0]);
  const ring = [[0, 'opacity:0;transform:scale(.3)']];
  const press = [[0, 'transform:scale(1)']];
  for (const p of taps) {
    ring.push([p - 0.1, 'opacity:0;transform:scale(.3)'], [p, 'opacity:.85;transform:scale(.4)'], [p + 3.5, 'opacity:0;transform:scale(1.9)']);
    press.push([p - 1, 'transform:scale(1)'], [p, 'transform:scale(.8)'], [p + 1.5, 'transform:scale(1)']);
  }
  for (const [a, b] of hold) press.push([a - 0.5, 'transform:scale(1)'], [a, 'transform:scale(.8)'], [b, 'transform:scale(.8)'], [b + 0.8, 'transform:scale(1)']);
  ring.push([100, 'opacity:0;transform:scale(.3)']);
  press.push([100, 'transform:scale(1)']);
  press.sort((x, y) => x[0] - y[0]);
  return `<g class="g-finger" ${tl.move(path)}>
    <circle r="11" fill="none" stroke="#fff" stroke-width="2.4" class="g-c" ${tl.anim(ring, 'ease-out')}/>
    <g class="g-c" ${tl.anim(press, 'ease-out')}>
      <circle r="8" fill="rgba(30,30,30,.38)" stroke="#fff" stroke-width="1.6"/>
      <circle r="3" fill="#fff" fill-opacity=".9"/>
    </g></g>`;
}

/** Schwarze Hinweisblase mit Text (x = Mitte) */
function callout(tl, x, y, text, from, to, { anchor = 'middle', size = 7.2 } = {}) {
  const w = text.length * size * 0.52 + 12;
  const rx = anchor === 'end' ? x - w : anchor === 'start' ? x : x - w / 2;
  return `<g ${tl.show(from, to)}><rect x="${rx}" y="${y - 10}" width="${w}" height="15" rx="7" fill="rgba(20,28,22,.9)"/>` +
    t(rx + w / 2, y + 0.4, text, { size, fill: '#fff', anchor: 'middle', weight: 600 }) + '</g>';
}

function toast(tl, text, from, to, y = 318) {
  const w = text.length * 4 + 18;
  return `<g ${tl.show(from, to)}><rect x="${92 - w / 2}" y="${y}" width="${w}" height="16" rx="6" fill="#1d231f" fill-opacity=".92"/>` +
    t(92, y + 10.8, text, { size: 7.2, fill: '#fff', anchor: 'middle' }) + '</g>';
}

// ---------------------------------------------------------------------------
// Szenen
// ---------------------------------------------------------------------------

function sceneUeberblick() {
  const tl = new Timeline(13);
  const ring = (x, y, r, from, to) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${C.accent}" stroke-width="3" class="g-c" ${tl.pulse(from, to)}/>`;
  const body = `
    <g>${mapBg()}${revier()}${pin(80, 112, { blick: 120 })}${pin(140, 175, { typ: 'kanzel' })}${eventIcon(112, 100)}${eventIcon(70, 190, { color: '#1e88e5', tier: 'sau' })}</g>
    ${fabs(tl)}
    ${tabs(tl)}
    ${ring(183, 19, 16, 4, 20)}${callout(tl, 164, 23, 'Kartenart & Ebenen', 5, 20, { anchor: 'end' })}
    ${ring(...FAB.compass, 15, 21, 35)}${callout(tl, 160, 266, 'Kompass', 22, 35, { anchor: 'end' })}
    ${ring(...FAB.locate, 15, 36, 50)}${callout(tl, 160, 294, 'GPS: meine Position', 37, 50, { anchor: 'end' })}
    ${ring(...FAB.add, 17, 51, 66)}${callout(tl, 156, 326, 'Neu: Revier, Einrichtung, Ereignis', 52, 66, { anchor: 'end', size: 6.8 })}
    <rect x="2" y="${TAB_Y + 2}" width="196" height="32" rx="6" fill="none" stroke="${C.accent}" stroke-width="3" ${tl.show(67, 90)}/>
    ${callout(tl, 90, 330, 'Listen, Auswertung, Daten & Einstellungen', 68, 90, { size: 6.2 })}
    ${callout(tl, 100, 240, 'Lang drücken: Schnellmenü an dieser Stelle', 76, 90, { size: 6.8 })}`;
  return { tl, body };
}

function sceneRevier() {
  const tl = new Timeline(13);
  const [p1, p2, p3, p4] = RV;
  const vx = (p, from) => `<circle cx="${p[0]}" cy="${p[1]}" r="4.2" fill="#fff" stroke="${C.rv}" stroke-width="2" ${tl.show(from, 80, 0.4)}/>`;
  const dash = `stroke="${C.rv}" stroke-width="2" stroke-dasharray="5 3" fill="${C.rv}" fill-opacity=".14"`;
  const counter = [['0 Punkte', 16, 25], ['1 Punkt', 25, 34], ['2 Punkte', 34, 43], ['3 Punkte', 43, 52], ['4 Punkte', 52, 80]]
    .map(([s, a, b]) => `<g ${tl.show(a, b, 0.1)}>${t(10, 316, s, { size: 8, weight: 700 })}</g>`).join('');
  const drawbar = `<g ${tl.show(16, 80, 0.6)}>
    <rect x="0" y="302" width="${W}" height="${H - 302}" fill="#fff"/><rect x="0" y="301" width="${W}" height="1.5" fill="rgba(0,0,0,.12)"/>
    ${counter}${t(50, 316, 'Auf die Karte tippen …', { size: 7, fill: C.muted })}
    ${btn(8, 326, 44, '↶ Zurück')}${btn(56, 326, 46, 'GPS-Punkt')}${btn(8, 346, 50, 'Punkt löschen')}${btn(62, 346, 48, 'Abbrechen')}
    ${btn(150, 346, 42, 'Fertig', { primary: true })}</g>`;
  const inner = `${t(10, 36, 'Name', { size: 6.5, fill: C.muted })}
    <rect x="10" y="39" width="152" height="15" rx="4" fill="#fff" stroke="${C.line}" stroke-width=".8"/>
    ${typing(tl, 'Eigenjagd Nord', 15, 49.2, 64, 71, 80, { size: 7.5 })}
    ${t(10, 70, 'Farbe', { size: 6.5, fill: C.muted })}
    ${['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa'].map((c, i) => `<circle cx="${18 + i * 18}" cy="82" r="6" fill="${c}"/>`).join('')}
    <circle cx="18" cy="82" r="8.5" fill="none" stroke="${C.text}" stroke-width="1.4"/>
    ${t(10, 106, 'Fläche: 142,6 ha', { size: 6.8, fill: C.muted })}`;
  const body = `
    <g>${mapBg()}</g>
    <g ${tl.show(35, 44, 0.3)}><line x1="${p1[0]}" y1="${p1[1]}" x2="${p2[0]}" y2="${p2[1]}" ${dash}/></g>
    <g ${tl.show(44, 53, 0.3)}><polygon points="${pts([p1, p2, p3])}" ${dash}/></g>
    <g ${tl.show(53, 80, 0.3)}><polygon points="${pts(RV)}" ${dash}/></g>
    ${vx(p1, 25)}${vx(p2, 34)}${vx(p3, 43)}${vx(p4, 52)}
    <g ${tl.show(79)}>${revier()}</g>
    ${fabs(tl, { hideAddFrom: 16, hideAddTo: 80 })}
    ${tabs(tl, [[0, 0]], hiddenBetween(16, 80))}
    ${addMenu(tl, 9, 16)}
    ${drawbar}
    ${dialog(tl, 61, 78, 'Neues Revier', inner, { y: 104, h: 150 })}
    ${toast(tl, 'Revier gespeichert', 80, 92)}
    ${finger(tl, [[7, ...FAB.add, true], [13, 112, MENU_Y.revier, true],
      [24, ...p1, true], [33, ...p2, true], [42, ...p3, true], [51, ...p4, true],
      [59, 171, 353, true], [66, 90, 151, true], [74, 154, 241, true]])}`;
  return { tl, body };
}

function sceneEinrichtung() {
  const tl = new Timeline(13);
  const pan = tl.move([[0, 0, 0], [28, 0, 0], [40, -30, -40], [100, -30, -40]]);
  const inner = `${select(36, 'Art', 'Hochsitz (offen)')}
    ${t(10, 66, 'Name / Nummer', { size: 6.5, fill: C.muted })}
    <rect x="10" y="69" width="152" height="15" rx="4" fill="#fff" stroke="${C.line}" stroke-width=".8"/>
    ${typing(tl, 'Kanzel Eiche', 15, 79.2, 55, 61, 72, { size: 7.5 })}
    ${t(10, 96, 'Blickrichtung in Grad (optional)', { size: 6.5, fill: C.muted })}
    <rect x="10" y="99" width="70" height="15" rx="4" fill="#fff" stroke="${C.line}" stroke-width=".8"/>
    <g ${tl.show(62, 72, 0.1)}>${t(15, 109.2, '120', { size: 7.5 })}</g>
    ${btn(86, 99, 76, 'Kompass übernehmen')}
    ${t(10, 130, '51.6123, 8.3301 · Revier: Eigenjagd Nord', { size: 6, fill: C.muted })}`;
  const placebar = `<g ${tl.show(16, 50, 0.6)}>
    <rect x="0" y="318" width="${W}" height="${H - 318}" fill="#fff"/><rect x="0" y="317" width="${W}" height="1.5" fill="rgba(0,0,0,.12)"/>
    ${t(10, 332, 'Einrichtung: Fadenkreuz auf die Stelle schieben', { size: 6.8, fill: C.muted })}
    ${btn(8, 346, 46, 'Abbrechen')}${btn(58, 346, 54, 'Meine Position')}${btn(116, 346, 76, 'Hier (Fadenkreuz)', { primary: true })}</g>`;
  const body = `
    <g ${pan}>
      ${mapBg()}${revier()}
      <circle cx="130" cy="198" r="4" fill="none" stroke="#fff" stroke-width="1.2" stroke-dasharray="2 2" ${tl.show(16, 68)}/>
      <g class="g-c" ${tl.drop(70)}>${pin(130, 198, { blick: 120 })}</g>
    </g>
    <g ${tl.show(16, 50, 0.4)}>
      <circle cx="100" cy="158" r="13" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="2"/>
      <path d="M100 145V171M87 158H113" stroke="#d32f2f" stroke-width="1.6"/></g>
    ${fabs(tl, { hideAddFrom: 16, hideAddTo: 50 })}
    ${tabs(tl, [[0, 0]], hiddenBetween(16, 50))}
    ${addMenu(tl, 9, 16)}
    ${placebar}
    ${callout(tl, 100, 120, 'Karte verschieben, bis das Fadenkreuz passt', 24, 42, { size: 6.6 })}
    ${dialog(tl, 51, 69, 'Neue Einrichtung', inner, { y: 92, h: 176 })}
    ${toast(tl, 'Einrichtung gespeichert', 72, 90)}
    ${finger(tl, [[7, ...FAB.add, true], [13, 112, MENU_Y.einrichtung, true],
      [27, 150, 250], [40, 120, 210], [48, 154, 354, true], [56, 90, 168, true], [64, 154, 255, true]], [[28, 40]])}`;
  return { tl, body };
}

function sceneEreignis() {
  const tl = new Timeline(14);
  const PIN = [100, 158];
  const popup = `<g ${tl.show(10, 22, 0.8)}>
    <rect x="26" y="88" width="148" height="56" rx="7" fill="#fff" filter="url(#g-shadow)"/>
    <path d="M94 144 L100 150 L106 144Z" fill="#fff"/>
    ${t(34, 102, 'Kanzel Eiche', { size: 8.5, weight: 700 })}
    ${t(34, 112, 'Hochsitz · Eigenjagd Nord · Blick SO', { size: 6.3, fill: C.muted })}
    ${btn(34, 120, 78, '+ Ereignis von hier', { primary: true })}${btn(116, 120, 50, 'Bearbeiten')}</g>`;
  const inner = `
    <g transform="translate(0 0)">
      ${t(10, 36, 'Ereignis', { size: 6.5, fill: C.muted })}${t(90, 36, 'Wildart', { size: 6.5, fill: C.muted })}
      <rect x="10" y="39" width="74" height="15" rx="4" fill="#fff" stroke="${C.line}" stroke-width=".8"/>
      <rect x="90" y="39" width="72" height="15" rx="4" fill="#fff" stroke="${C.line}" stroke-width=".8"/>
      <g ${tl.show(22, 29, 0.1)}>${t(15, 49.2, 'Sichtung', { size: 7.5 })}</g>
      <g ${tl.show(29, 46, 0.1)}>${t(15, 49.2, 'Abschuss', { size: 7.5, weight: 600, fill: C.red })}</g>
      ${t(95, 49.2, 'Rehwild', { size: 7.5 })}
      ${t(10, 66, 'Anzahl', { size: 6.5, fill: C.muted })}${t(90, 66, 'Gewicht kg', { size: 6.5, fill: C.muted })}
      <rect x="10" y="69" width="74" height="15" rx="4" fill="#fff" stroke="${C.line}" stroke-width=".8"/>${t(15, 79.2, '1', { size: 7.5 })}
      <rect x="90" y="69" width="72" height="15" rx="4" fill="#fff" stroke="${C.line}" stroke-width=".8"/>
      ${typing(tl, '14,5', 95, 79.2, 32, 35, 46, { size: 7.5 })}
      ${field(96, 'Datum und Uhrzeit', '05.12.2026, 07:40')}
      ${select(126, 'Beobachtet von (Einrichtung)', 'Kanzel Eiche (0 m)')}
    </g>`;
  const sheetList = [
    ['Abschuss: Rehwild', '05.12.26, 07:40 · Eigenjagd Nord', C.red, 'reh'],
    ['Sichtung: Schwarzwild (3)', '03.12.26, 17:15 · Eigenjagd Nord', '#1e88e5', 'sau'],
    ['Sichtung: Rehwild (2)', '28.11.26, 16:50 · Eigenjagd Nord', '#1e88e5', 'reh']
  ].map(([a, b, c, tier], i) => `<g transform="translate(10 ${150 + i * 30})">
      <rect width="180" height="26" rx="6" fill="#fff"/>${eventIcon(13, 13, { color: c, tier })}
      ${t(27, 11, a, { size: 7.4, weight: 700 })}${t(27, 20.5, b, { size: 6.2, fill: C.muted })}</g>`).join('');
  const sheet = `<g ${tl.slideUp(56, 90, 320)}>
    <rect x="0" y="40" width="${W}" height="${TAB_Y - 40}" rx="12" fill="${C.bg}" filter="url(#g-shadow)"/>
    ${t(12, 60, 'Ereignisse', { size: 11, weight: 700 })}
    ${t(12, 74, 'Jagdjahr', { size: 6, fill: C.muted })}${t(102, 74, 'Revier', { size: 6, fill: C.muted })}
    <rect x="12" y="77" width="84" height="14" rx="4" fill="#fff" stroke="${C.line}" stroke-width=".8"/>${t(16, 86.5, '2026/27', { size: 7 })}
    <rect x="102" y="77" width="86" height="14" rx="4" fill="#fff" stroke="${C.line}" stroke-width=".8"/>${t(106, 86.5, 'alle', { size: 7 })}
    ${btn(12, 96, 50, '+ Ereignis', { primary: true, h: 14 })}${btn(66, 96, 84, 'Als Excel-Liste (CSV)', { h: 14 })}
    <rect x="64" y="94" width="88" height="18" rx="7" fill="none" stroke="${C.accent}" stroke-width="2" ${tl.show(72, 88)}/>
    <rect x="12" y="118" width="110" height="26" rx="5" fill="#fff"/>
    ${t(18, 128, 'Strecke', { size: 6.6, weight: 700 })}${t(116, 128, 'Stück', { size: 6.6, weight: 700, anchor: 'end' })}
    ${t(18, 139, 'Rehwild', { size: 6.6 })}${t(116, 139, '1', { size: 6.6, anchor: 'end' })}
    ${sheetList}</g>`;
  const body = `
    <g>${mapBg()}${revier()}${pin(...PIN, { blick: 120, typ: 'kanzel' })}
      <g class="g-c" ${tl.drop(44)}>${eventIcon(128, 186)}</g></g>
    ${fabs(tl)}
    ${popup}
    ${dialog(tl, 21, 43, 'Neues Ereignis', inner, { y: 82, h: 196 })}
    ${toast(tl, 'Ereignis gespeichert', 45, 54)}
    ${sheet}
    ${tabs(tl, [[0, 0], [56, 2], [92, 0]])}
    ${finger(tl, [[8, ...PIN, true], [16, 72, 128, true], [27, 50, 128, true], [33, 126, 158, true], [41, 154, 265, true],
      [54, 125, 364, true], [70, 108, 103]])}`;
  return { tl, body };
}

function sceneGps() {
  const tl = new Timeline(14);
  const ME = [92, 172];
  // Kompass-Skala (halbrund, wie in der App), Mittelpunkt unterhalb des sichtbaren Bereichs
  const R = 100, CY = 402;
  const ticks = [];
  for (let d = 0; d < 360; d += 5) {
    const major = d % 45 === 0;
    ticks.push(`<line x1="0" y1="${-R}" x2="0" y2="${-R + (major ? 10 : d % 15 === 0 ? 7 : 4)}" stroke="#fff" stroke-width="${major ? 1.7 : 0.9}" transform="rotate(${d})"/>`);
    if (major) ticks.push(`<text x="0" y="${-R - 3}" font-size="8" font-weight="800" fill="${d === 0 ? '#ff5a4a' : '#fff'}" text-anchor="middle" transform="rotate(${d})">${['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'][d / 45]}</text>`);
  }
  const headings = [[38, 0], [48, 60], [58, 60], [68, 20], [78, 20], [88, 95], [100, 95]];
  const dialRot = tl.anim([[0, 'transform:rotate(0deg)'], ...headings.map(([p, h]) => [p, `transform:rotate(${-h}deg)`])]);
  const coneRot = tl.anim([[0, 'transform:rotate(0deg)'], ...headings.map(([p, h]) => [p, `transform:rotate(${h}deg)`])]);
  const reads = [['60° ONO', 48, 58], ['20° NNO', 68, 78], ['95° O', 88, 100]]
    .map(([s, a, b]) => `<g ${tl.show(a, b, 0.6)}>${t(100, 339, s, { size: 9, weight: 800, fill: '#fff', anchor: 'middle' })}</g>`).join('');
  const dial = `<g ${tl.show(38)} filter="url(#g-dark)">
    <clipPath id="g-dialclip"><rect x="26" y="280" width="134" height="64"/></clipPath>
    <g clip-path="url(#g-dialclip)"><g transform="translate(100 ${CY})"><g class="g-c" ${dialRot}><circle r="${R + 14}" fill="transparent"/>${ticks.join('')}</g></g></g>
    <path d="M100 ${CY - R - 2}V${CY - R + 12}" stroke="${C.accent}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M100 ${CY - R + 16}l5 7h-10z" fill="${C.accent}" stroke="#fff" stroke-width=".8"/>
    ${reads}</g>`;
  const status = [['GPS: suche Position …', 10, 16], ['GPS ±35 m · Im Revier: Eigenjagd Nord', 16, 22], ['GPS ±6 m · Im Revier: Eigenjagd Nord', 22, 100]]
    .map(([s, a, b]) => `<g ${tl.show(a, b, 0.3)}><rect x="${100 - s.length * 2.05 - 8}" y="10" width="${s.length * 4.1 + 16}" height="16" rx="8" fill="rgba(36,53,42,.92)"/>` +
      t(100, 20.8, s, { size: 7.2, fill: '#fff', anchor: 'middle' }) + '</g>').join('');
  const acc = tl.anim([[0, 'transform:scale(1);opacity:0'], [9.9, 'transform:scale(1);opacity:0'], [10, 'transform:scale(1);opacity:1'],
    [16, 'transform:scale(.55);opacity:1'], [22, 'transform:scale(.16);opacity:1'], [100, 'transform:scale(.16);opacity:1']]);
  const body = `
    <g>${mapBg()}${revier()}${pin(140, 120, { blick: 200 })}</g>
    <g ${tl.show(10)}>
      <g transform="translate(${ME[0]} ${ME[1]})">
        <circle r="70" fill="${C.blue}" fill-opacity=".12" stroke="${C.blue}" stroke-width="1.4" class="g-c" ${acc}/>
        <g ${tl.show(38)}><g class="g-c" ${coneRot}><circle r="33" fill="transparent"/><path d="M0 0 L-12 -30 A32 32 0 0 1 12 -30Z" fill="${C.blue}" fill-opacity=".35"/></g></g>
        <circle r="5.5" fill="${C.blue}" stroke="#fff" stroke-width="2"/></g></g>
    ${status}
    ${fabs(tl, { locateOn: 10, compassOn: 38 })}
    ${callout(tl, 160, 294, '1× an · 2× zentrieren · 3× aus', 12, 30, { anchor: 'end', size: 6.8 })}
    ${dial}
    ${tabs(tl)}
    ${finger(tl, [[8, ...FAB.locate, true], [36, ...FAB.compass, true]])}`;
  return { tl, body };
}

function sceneKarten() {
  const tl = new Timeline(14);
  const L = ['Topo Deutschland (basemap.de)', 'OpenStreetMap', 'OpenTopoMap (Höhenlinien)', 'Luftbild NRW (DOP 20 cm)', 'Luftbild Deutschland'];
  const O = ['Hybrid: Topo durchscheinend', 'Hybrid: Straßen & Namen NRW', 'Flurstücke NRW (ab Zoom 16)'];
  const radio = (y, from, to) => `<circle cx="66" cy="${y}" r="3.4" fill="#fff" stroke="#777" stroke-width=".8"/><circle cx="66" cy="${y}" r="2" fill="${C.blue}" ${tl.show(from, to, 0.2)}/>`;
  const panel = `<g ${tl.show(9, 24, 0.8)}>
    <rect x="58" y="8" width="136" height="118" rx="5" fill="#fff" stroke="rgba(0,0,0,.25)" filter="url(#g-shadow)"/>
    ${L.map((s, i) => `<circle cx="66" cy="${21 + i * 13}" r="3.4" fill="#fff" stroke="#777" stroke-width=".8"/>` + t(73, 23.5 + i * 13, s, { size: 6.6 })).join('')}
    <circle cx="66" cy="21" r="2" fill="${C.blue}" ${tl.show(0, 16, 0.2)}/>
    <circle cx="66" cy="60" r="2" fill="${C.blue}" ${tl.show(16, 100, 0.2)}/>
    <line x1="62" x2="190" y1="83" y2="83" stroke="#ddd"/>
    ${O.map((s, i) => `<rect x="63" y="${89 + i * 12}" width="6" height="6" rx="1" fill="#fff" stroke="#777" stroke-width=".8"/>` + t(73, 94.5 + i * 12, s, { size: 6.6 })).join('')}</g>`;
  const popup = `<g ${tl.show(34, 44, 0.8)}>
    <rect x="22" y="70" width="156" height="66" rx="7" fill="#fff" filter="url(#g-shadow)"/>
    <path d="M84 136 L90 142 L96 136Z" fill="#fff"/>
    <rect x="30" y="78" width="7" height="7" rx="1.5" fill="${C.rv}"/>${t(41, 85, 'Eigenjagd Nord', { size: 8.5, weight: 700 })}
    ${t(30, 95, '142,6 ha · 4 Einrichtungen · 12 Ereignisse', { size: 6.2, fill: C.muted })}
    ${btn(30, 101, 44, 'Bearbeiten', { h: 13, size: 6.4 })}${btn(77, 101, 32, 'Teilen', { h: 13, size: 6.4 })}${btn(112, 101, 58, 'Grenze ändern', { h: 13, size: 6.4 })}
    ${btn(30, 117, 62, 'Offline speichern', { h: 13, size: 6.4 })}${btn(95, 117, 36, 'Löschen', { h: 13, size: 6.4, danger: true })}
    <rect x="28" y="115" width="66" height="17" rx="6" fill="none" stroke="${C.accent}" stroke-width="2" ${tl.show(36, 42)}/></g>`;
  const chk = (y, s, on = true) => `<rect x="10" y="${y - 6}" width="8" height="8" rx="1.5" fill="${on ? C.blue : '#fff'}" stroke="${on ? C.blue : '#777'}" stroke-width=".8"/>` +
    (on ? `<path d="M11.8 ${y - 2.2}l1.8 1.8 3-3.4" stroke="#fff" stroke-width="1.2" fill="none"/>` : '') + t(22, y + 1, s, { size: 7 });
  const inner = `${select(36, 'Gebiet', 'Revier: Eigenjagd Nord (+300 m)')}
    ${t(10, 66, 'Ebenen', { size: 6.5, fill: C.muted })}
    ${chk(78, 'Topo Deutschland (basemap.de)')}${chk(92, 'Luftbild NRW (DOP 20 cm)')}${chk(106, 'Hybrid: Straßen & Namen NRW')}${chk(120, 'Flurstücke NRW')}
    ${t(10, 138, '3.412 Kacheln, ca. 96 MB', { size: 7.2, weight: 700, fill: '#c25e00' })}`;
  const bar = tl.anim([[0, 'transform:scaleX(0)'], [58, 'transform:scaleX(0)'], [78, 'transform:scaleX(1)'], [100, 'transform:scaleX(1)']], 'linear');
  const counts = [['0 / 3.412', 58, 64], ['1.180 / 3.412', 64, 70], ['2.560 / 3.412', 70, 76], ['3.412 / 3.412', 76, 80]]
    .map(([s, a, b]) => `<g ${tl.show(a, b, 0.1)}>${t(20, 76, s, { size: 6.6, fill: C.muted })}</g>`).join('');
  const progress = `<g ${tl.show(57, 80)}>
    <rect x="12" y="38" width="176" height="44" rx="8" fill="#fff" filter="url(#g-shadow)"/>
    ${t(20, 52, 'Lade „Eigenjagd Nord“ …', { size: 7.4 })}
    <rect x="20" y="58" width="160" height="6" rx="3" fill="#e4e7e1"/>
    <rect x="20" y="58" width="160" height="6" rx="3" fill="${C.accent}" class="g-l" ${bar}/>
    ${counts}</g>`;
  const body = `
    <g>${mapBg()}</g>
    <g ${tl.show(17, 100, 2.5)}>${mapBg(true)}</g>
    <g>${revier()}${pin(80, 112, { blick: 120 })}${pin(140, 175, { typ: 'kanzel' })}</g>
    ${fabs(tl)}
    ${panel}
    ${popup}
    ${dialog(tl, 45, 57, 'Offline-Paket laden', inner, { y: 92, h: 176, submit: 'Herunterladen' })}
    ${progress}
    ${toast(tl, 'Offline-Paket gespeichert: 3.412 Kacheln', 81, 94)}
    ${tabs(tl)}
    ${finger(tl, [[7, 183, 19, true], [15, 100, 60, true], [22, 40, 250, true], [32, 92, 160, true], [39, 61, 123, true], [53, 156, 255, true]])}`;
  return { tl, body };
}

function sceneAbgleich() {
  const tl = new Timeline(16);
  const PH = [52, 100], CL = [100, 200], MAC = [148, 278];
  const phone = `<g transform="translate(${PH[0] - 22} ${PH[1] - 42})">
    <rect width="44" height="84" rx="8" fill="${C.text}"/><rect x="3" y="4" width="38" height="76" rx="5" fill="#e9ecdf"/>
    <polygon points="9,20 33,16 36,46 12,50" fill="${C.rv}" fill-opacity=".15" stroke="${C.rv}" stroke-width="1.2"/>
    <circle cx="20" cy="30" r="3" fill="${C.brown}"/><rect x="3" y="70" width="38" height="10" rx="0" fill="${C.green}"/></g>
    ${t(PH[0], PH[1] + 54, 'iPhone', { size: 8, weight: 700, anchor: 'middle', fill: C.text })}`;
  const mac = `<g transform="translate(${MAC[0] - 40} ${MAC[1] - 30})">
    <rect width="80" height="52" rx="4" fill="${C.text}"/><rect x="3" y="3" width="74" height="44" rx="2" fill="#e9ecdf"/>
    <polygon points="14,12 50,9 54,36 18,40" fill="${C.rv}" fill-opacity=".15" stroke="${C.rv}" stroke-width="1.2"/>
    <rect x="57" y="3" width="20" height="44" fill="${C.bg}"/><rect x="59" y="8" width="16" height="3" fill="#ccc"/><rect x="59" y="14" width="16" height="3" fill="#ccc"/>
    <path d="M-8 52 H88 L84 58 H-4Z" fill="#9aa09b"/></g>
    ${t(MAC[0], MAC[1] + 42, 'Mac', { size: 8, weight: 700, anchor: 'middle', fill: C.text })}`;
  const cloud = `<g transform="translate(${CL[0]} ${CL[1]})">
    <path d="M-30 12 C-44 12 -44 -8 -28 -8 C-26 -24 -4 -26 2 -14 C10 -24 30 -18 28 -4 C42 -4 42 12 28 12Z" fill="#fff" stroke="#9cc3e0" stroke-width="2"/>
    ${t(0, 6, 'iCloud Drive', { size: 7.4, weight: 700, anchor: 'middle', fill: C.blue })}</g>`;
  const file = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-8 -10 H4 L8 -6 V10 H-8Z" fill="#fff" stroke="${C.accent}" stroke-width="1.4"/>
    <path d="M4 -10 V-6 H8" fill="none" stroke="${C.accent}" stroke-width="1.2"/>${t(0, 4, '{ }', { size: 6, weight: 700, anchor: 'middle', fill: C.accent })}</g>`;
  // Weg der Datei: Handy -> Wolke -> Mac -> Wolke -> Handy
  const fly = tl.anim([
    [0, `transform:translate(${PH[0]}px,${PH[1]}px);opacity:0`], [6, `transform:translate(${PH[0]}px,${PH[1]}px);opacity:0`],
    [8, `transform:translate(${PH[0]}px,${PH[1]}px);opacity:1`], [20, `transform:translate(${CL[0]}px,${CL[1] - 22}px);opacity:1`],
    [30, `transform:translate(${CL[0]}px,${CL[1] - 22}px);opacity:1`], [42, `transform:translate(${MAC[0]}px,${MAC[1] - 40}px);opacity:1`],
    [52, `transform:translate(${MAC[0]}px,${MAC[1] - 40}px);opacity:1`], [62, `transform:translate(${CL[0]}px,${CL[1] - 22}px);opacity:1`],
    [70, `transform:translate(${CL[0]}px,${CL[1] - 22}px);opacity:1`], [82, `transform:translate(${PH[0]}px,${PH[1]}px);opacity:1`],
    [86, `transform:translate(${PH[0]}px,${PH[1]}px);opacity:0`], [100, `transform:translate(${PH[0]}px,${PH[1]}px);opacity:0`]]);
  const steps = [
    ['1  iPhone: Mehr → „Nur speichern“', '→ In Dateien sichern → iCloud Drive', 4, 28],
    ['2  Mac: „Mit iCloud-Datei abgleichen“', '→ Revier-Daten.json wählen', 28, 50],
    ['3  Neues vom Mac zurückspeichern', '→ gleiche Stelle, „Ersetzen“', 50, 70],
    ['4  iPhone: wieder abgleichen', 'Beide Geräte haben denselben Stand', 70, 96]
  ].map(([a, b, from, to]) => `<g ${tl.show(from, to)}>${t(100, 350, a, { size: 7.6, weight: 700, anchor: 'middle', fill: C.text })}${t(100, 362, b, { size: 7, anchor: 'middle', fill: C.muted })}</g>`).join('');
  const badge = (x, y, s, from, to) => `<g ${tl.show(from, to)}><rect x="${x - s.length * 2 - 6}" y="${y - 9}" width="${s.length * 4 + 12}" height="13" rx="6.5" fill="${C.accent}"/>${t(x, y, s, { size: 6.6, weight: 700, fill: '#fff', anchor: 'middle' })}</g>`;
  const body = `
    <rect x="0" y="0" width="${W}" height="${H}" fill="${C.bg}"/>
    ${t(100, 24, 'Abgleich iPhone ↔ Mac', { size: 10, weight: 800, anchor: 'middle' })}
    ${t(100, 36, 'über eine Datei in iCloud Drive', { size: 7.4, anchor: 'middle', fill: C.muted })}
    <path d="M${PH[0] + 12} ${PH[1] + 40} C 70 150, 80 160, ${CL[0] - 10} ${CL[1] - 26}" stroke="#c9cec8" stroke-width="1.5" stroke-dasharray="3 3" fill="none"/>
    <path d="M${CL[0] + 10} ${CL[1] + 14} C 130 230, 140 240, ${MAC[0]} ${MAC[1] - 34}" stroke="#c9cec8" stroke-width="1.5" stroke-dasharray="3 3" fill="none"/>
    ${phone}${cloud}${mac}
    ${t(CL[0] + 34, CL[1] - 26, 'Revier-Daten.json', { size: 6.4, fill: C.muted })}
    <g ${fly}>${file(0, 0)}</g>
    ${badge(MAC[0], MAC[1] - 46, '+2 neue Einträge', 42, 52)}
    ${badge(PH[0] + 56, PH[1] - 20, 'aktuell ✓', 84, 96)}
    ${badge(MAC[0], MAC[1] - 46, 'aktuell ✓', 62, 96)}
    <line x1="10" x2="190" y1="334" y2="334" stroke="#dcdfd8"/>
    ${steps}`;
  return { tl, body };
}

// ---------------------------------------------------------------------------
// Kapitel (Text + Szene)
// ---------------------------------------------------------------------------

export const CHAPTERS = [
  {
    title: 'Überblick', scene: sceneUeberblick,
    steps: [
      'Die Karte zeigt deine <b>Reviere</b>, <b>Einrichtungen</b> (Hochsitze, Kirrungen …) und <b>Ereignisse</b> (Sichtungen, Abschüsse …).',
      'Rechts unten: <b>Kompass</b>, <b>GPS</b> und <b>+</b> zum Anlegen. Oben rechts wählst du die <b>Kartenart</b>.',
      'Unten: <b>Reviere</b> und <b>Ereignisse</b> als Listen, unter <b>Mehr</b> Abgleich, Sicherung und Offline-Karten.',
      'Tipp: <b>Lange auf die Karte drücken</b> (am PC Rechtsklick) öffnet ein Schnellmenü genau an dieser Stelle.'
    ]
  },
  {
    title: 'Revier einzeichnen', scene: sceneRevier,
    steps: [
      '<b>+</b> → <b>Revier zeichnen</b>.',
      'Nacheinander die <b>Ecken der Reviergrenze</b> antippen. <b>↶ Zurück</b> nimmt den letzten Punkt weg.',
      '<b>Fertig</b> → Namen und Farbe wählen → <b>Speichern</b>. Die Fläche in ha rechnet die App aus.',
      'Grenze ablaufen: an jeder Ecke <b>GPS-Punkt</b> tippen. Später ändern: Revier antippen → <b>Grenze ändern</b> (Punkte ziehen, ⊕ in der Kantenmitte fügt einen Punkt ein).'
    ]
  },
  {
    title: 'Einrichtung setzen', scene: sceneEinrichtung,
    steps: [
      '<b>+</b> → <b>Einrichtung</b>. In der Mitte erscheint ein Fadenkreuz.',
      '<b>Karte verschieben</b>, bis das Fadenkreuz auf der Stelle liegt – oder <b>Meine Position</b>, wenn du davor stehst.',
      '<b>Hier</b> → Art, Name/Nummer und optional die <b>Blickrichtung</b> (auch per Kompass) → <b>Speichern</b>.',
      'Verschieben oder bearbeiten: Symbol antippen. <b>Route</b> öffnet die Navigation dorthin.'
    ]
  },
  {
    title: 'Ereignis erfassen', scene: sceneEreignis,
    steps: [
      'Am schnellsten über die Einrichtung: Symbol antippen → <b>+ Ereignis von hier</b>. Sonst <b>+</b> → <b>Ereignis</b>.',
      'Ereignis (Sichtung, Abschuss …), Wildart, Anzahl, ggf. Geschlecht, Alter und Gewicht eintragen → <b>Speichern</b>.',
      'Unter <b>Ereignisse</b>: Filter nach Jagdjahr, Revier, Ereignis und Wildart, dazu die <b>Streckenübersicht</b>.',
      '<b>Als Excel-Liste (CSV)</b> gibt die gefilterte Liste für Excel aus.'
    ]
  },
  {
    title: 'GPS & Kompass', scene: sceneGps,
    steps: [
      'GPS-Knopf: <b>1×</b> einschalten und folgen, <b>2×</b> wieder auf dich zentrieren, <b>3×</b> aus (spart Akku).',
      'Der blaue Kreis zeigt die Genauigkeit. Oben steht, <b>in welchem Revier</b> du bist.',
      'Kompass-Knopf: unten erscheint die <b>Gradskala</b>, der Kegel am Punkt zeigt deine Blickrichtung.',
      'Mit GPS zeigt jedes Popup <b>Entfernung und Richtung</b> von dir aus. Steht dort „⚠ ungenau“: auf dem iPhone „Genauer Standort“ für Safari-Websites einschalten.'
    ]
  },
  {
    title: 'Karten & Offline', scene: sceneKarten,
    steps: [
      'Ebenen-Knopf oben rechts: <b>Topokarte</b>, <b>OpenStreetMap</b>, <b>Luftbild</b>, dazu Flurstücke und Hybrid-Ebenen (Deckkraft per Regler).',
      'Für Gebiete ohne Netz: Revier antippen → <b>Offline speichern</b> (oder Mehr → Offline-Karten).',
      'Ebenen auswählen, Größe prüfen → <b>Herunterladen</b>. Am besten im WLAN.',
      'Die Pakete bleiben auf dem Gerät, bis du sie unter <b>Mehr</b> löschst.'
    ]
  },
  {
    title: 'Abgleich & Sicherung', scene: sceneAbgleich,
    steps: [
      'Einmalig auf dem iPhone: <b>Mehr → Nur speichern</b> → „In Dateien sichern“ → iCloud Drive (z. B. Ordner „Revier“).',
      'Danach auf jedem Gerät: <b>Mit iCloud-Datei abgleichen</b> → <b>Revier-Daten.json</b> wählen. Bietet die App das Zurückspeichern an: an dieselbe Stelle, <b>Ersetzen</b>.',
      'Je Eintrag gewinnt der neuere Stand – nichts wird doppelt. Täglich und vor jedem Abgleich sichert die App eine <b>Version</b> (Mehr → Versionen).',
      'Mit Mitpächtern: Revier antippen → <b>Teilen</b>.'
    ]
  }
];

// ---------------------------------------------------------------------------
// Anzeige
// ---------------------------------------------------------------------------

function sceneSvg(ch) {
  const { tl, body } = ch.scene();
  // Übergang am Ende jeder Runde: kurz abblenden, damit der Sprung an den Anfang nicht stört
  const fade = tl.anim([[0, 'opacity:1'], [3, 'opacity:0'], [94, 'opacity:0'], [98.5, 'opacity:1'], [100, 'opacity:1']], 'linear');
  return `<style>${tl.css()}</style>
  <svg class="g-svg" viewBox="-8 -8 ${W + 16} ${H + 16}" role="img" aria-label="Animation: ${ch.title}" font-family="${FONT}" style="--freeze:${(-tl.dur * 0.9).toFixed(2)}s">
    <defs>
      <clipPath id="g-screen"><rect width="${W}" height="${H}" rx="16"/></clipPath>
      <filter id="g-shadow" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="1" stdDeviation="1.4" flood-opacity=".28"/></filter>
      <filter id="g-dark" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="0" stdDeviation="1.2" flood-color="#000" flood-opacity=".9"/></filter>
    </defs>
    <rect x="-7" y="-7" width="${W + 14}" height="${H + 14}" rx="22" fill="#1b1f1c"/>
    <g clip-path="url(#g-screen)">
      ${body}
      <rect width="${W}" height="${H}" fill="${C.bg}" ${fade}/>
    </g>
  </svg>`;
}

let current = 0;
let dlg = null;

function render() {
  const ch = CHAPTERS[current];
  const n = CHAPTERS.length;
  dlg.querySelector('.g-count').textContent = `${current + 1} / ${n}`;
  dlg.querySelector('.g-title').textContent = ch.title;
  dlg.querySelector('.g-stage').innerHTML = sceneSvg(ch);
  dlg.querySelector('.g-text').innerHTML = `<ol>${ch.steps.map(s => `<li>${s}</li>`).join('')}</ol>`;
  dlg.querySelector('.g-text').scrollTop = 0;
  dlg.querySelector('.g-dots').innerHTML = CHAPTERS.map((c, i) =>
    `<button type="button" class="g-dot${i === current ? ' on' : ''}" data-i="${i}" aria-label="${c.title}"></button>`).join('');
  dlg.querySelector('[data-g=prev]').disabled = current === 0;
  dlg.querySelector('[data-g=next]').textContent = current === n - 1 ? 'Fertig' : 'Weiter';
}

function go(i) {
  if (i < 0) return;
  if (i >= CHAPTERS.length) { close(); return; }
  current = i;
  render();
}

function close() {
  if (dlg && dlg.open) dlg.close();
}

function markSeen() {
  try { localStorage.setItem('jagd.guide.seen', '1'); } catch (_) { /* privat-Modus */ }
}

export function guideSeen() {
  try { return localStorage.getItem('jagd.guide.seen') === '1'; } catch (_) { return true; }
}

function build() {
  dlg = document.getElementById('guide');
  dlg.innerHTML = `
    <div class="g-wrap">
      <header><span class="g-count"></span><h2 class="g-title"></h2>
        <button type="button" class="btn sm" data-g="close" aria-label="Anleitung schließen">✕</button></header>
      <div class="g-main">
        <div class="g-stage" title="Antippen: Animation neu starten"></div>
        <div class="g-text"></div>
      </div>
      <footer>
        <button type="button" class="btn" data-g="prev">Zurück</button>
        <div class="g-dots"></div>
        <button type="button" class="btn primary" data-g="next">Weiter</button>
      </footer>
    </div>`;
  dlg.addEventListener('click', e => {
    const b = e.target.closest('[data-g], .g-dot');
    if (e.target === dlg) { close(); return; }               // Klick auf den Hintergrund
    if (!b) { if (e.target.closest('.g-stage')) render(); return; }
    if (b.classList.contains('g-dot')) go(+b.dataset.i);
    else if (b.dataset.g === 'prev') go(current - 1);
    else if (b.dataset.g === 'next') go(current + 1);
    else if (b.dataset.g === 'close') close();
  });
  dlg.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
  });
  // Wischen (Handy)
  let sx = null, sy = 0;
  dlg.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  dlg.addEventListener('touchend', e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    sx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 1.5 * Math.abs(dy)) go(current + (dx < 0 ? 1 : -1));
  }, { passive: true });
  dlg.addEventListener('close', () => { dlg.querySelector('.g-stage').innerHTML = ''; });
}

/** Anleitung öffnen (optional bei einem bestimmten Kapitel) */
export function openGuide(chapter = 0) {
  if (!dlg) build();
  current = Math.max(0, Math.min(CHAPTERS.length - 1, chapter));
  markSeen();   // einmal gezeigt = gesehen; danach nur noch über „Mehr“
  render();
  if (!dlg.open) dlg.showModal();
}
