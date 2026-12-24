/* Le ricette di Zio Ste — app (nessuna libreria, nessun costo) */
'use strict';

const API = 'https://script.google.com/macros/s/AKfycbwpMHporxtCTkXWvCskyLYqNrB1q6w9CE8Mo_7IFwlva7-NNxTY7xsbQMXuSFkygF1H6Q/exec';
const MODE = window.ZIO_MODE || 'owner';            // 'owner' = app di Zio Ste, 'public' = pagina condivisa
const BASE = MODE === 'public' ? '../' : './';
const IMG = { logo: BASE + 'img/logo.png', stef: BASE + 'img/stefanino.png' };
const EQUIP = {
  planetaria: 'Planetaria', minipimer: 'Minipimer', frullatore: 'Frullatore', robot: 'Robot da cucina',
  tostapane: 'Tostapane', mattarello: 'Mattarello', friggitrice: 'Friggitrice ad aria',
  pasta: 'Macchina per la pasta', termometro: 'Termometro da cucina', pressione: 'Pentola a pressione'
};
const icon = (id) => BASE + 'icons/' + (EQUIP[id] ? id : 'altro') + '.svg';

/* ---------------- utilità ---------------- */
const $app = document.getElementById('app');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? null : n; };
const isNum = (q) => /^\s*\d+([.,]\d+)?\s*$/.test(String(q || ''));
const pretty = (n, d = 1) => (Math.round(n * Math.pow(10, d)) / Math.pow(10, d)).toString().replace('.', ',');
const fmt = (m) => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? (r ? h + ' h ' + r + ' min' : h + ' h') : r + ' min'; };
const mm = (sec) => { sec = Math.max(0, Math.floor(sec)); const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60, p = (n) => String(n).padStart(2, '0'); return h ? h + ':' + p(m) + ':' + p(s) : p(m) + ':' + p(s); };
const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const unitLabel = (q, u) => (u === 'cucchiaio' ? (q === 1 ? 'cucchiaio' : 'cucchiai') : u || '');
const roundQty = (q, u) => { const st = (u === 'g' || u === 'ml') ? (q < 10 ? 0.5 : q < 100 ? 1 : q < 1000 ? 5 : 10) : (q < 1 ? 0.5 : u === 'cucchiaio' ? 0.5 : 1); return Math.max(st, Math.round(q / st) * st); };
const amount = (q, u) => (!isNum(q) ? q : pretty(num(q)) + (u ? ' ' + unitLabel(num(q), u) : ''));
const serves = (a, k) => [a ? a + (a === 1 ? ' adulto' : ' adulti') : '', k ? k + (k === 1 ? ' bambino' : ' bambini') : ''].filter(Boolean).join(' e ') || '—';
const store = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
function timing(steps) {
  const out = [];
  steps.forEach((s, i) => {
    let start = 0;
    if (i > 0) { const p = out[i - 1]; start = s.quando === 'durante' ? p.start + (Number(s.dopo) || 0) : p.end; }
    out.push({ start, end: start + (Number(s.durata) || 0) });
  });
  return { out, total: out.reduce((m, t) => Math.max(m, t.end), 0) };
}
const stars = (avg, size) => [1, 2, 3, 4, 5].map((n) => `<img src="${IMG.stef}" alt="" class="stef${n <= Math.round(avg) ? '' : ' off'}" style="width:${size}px;height:${size}px">`).join('');
const SVG = {
  back: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  clock: (c = '#d4a96f', s = 15) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M10 2h4"/></svg>`,
  check: (c = '#f6f0e4', s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`,
  plus: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg>',
  minus: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
  x: (c = 'currentColor') => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
  pencil: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3b4a47" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>',
  chev: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1c1b1a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  adult: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#1c1b1a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5" r="2.6"/><path d="M8 22v-7H6.5v-4.5a3 3 0 0 1 3-3h5a3 3 0 0 1 3 3V15H16v7M12 15v7"/></svg>',
  child: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1c1b1a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="7" r="3.2"/><path d="M8.5 22v-5H7.5v-3.5a2.5 2.5 0 0 1 2.5-2.5h4a2.5 2.5 0 0 1 2.5 2.5V17h-1v5M12 17v5"/></svg>',
  gear: '<svg width="20" height="20" viewBox="0 0 24 24" fill="#1c1b1a" aria-hidden="true"><path fill-rule="evenodd" d="M10.3 2h3.4l.5 2.6 1.6.7 2.2-1.5 2.4 2.4-1.5 2.2.7 1.6 2.6.5v3.4l-2.6.5-.7 1.6 1.5 2.2-2.4 2.4-2.2-1.5-1.6.7-.5 2.6h-3.4l-.5-2.6-1.6-.7-2.2 1.5-2.4-2.4 1.5-2.2-.7-1.6L2 13.7v-3.4l2.6-.5.7-1.6-1.5-2.2 2.4-2.4 2.2 1.5 1.6-.7zM12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z"/></svg>',
  pdf: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M12 11v6M9 14.5l3 3 3-3"/></svg>',
  share: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>',
  pot: (c = '#f6f0e4') => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4c-1 1.5 1 2.5 0 4M14 4c-1 1.5 1 2.5 0 4"/><path d="M3 11h18M5 11v6a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-6"/></svg>`,
  speaker: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1c1b1a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
  search: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1c1b1a" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/></svg>'
};

/* Icone ingredienti (disegnate a mano, tratto inchiostro + colori della cucina) */
const ING_SVG = {
  tomato: '<circle cx="12" cy="13.5" r="7.5" fill="#c9603f"/><path d="M8.5 13.5a3.5 3.5 0 0 1 2-3" stroke="#f6d3c2"/><path d="M12 6V3.5M9 7l3 1.5L15 7" stroke="#4f6e43"/>',
  carrot: '<path d="M16 8 5.4 18.6a1 1 0 0 0 1.4 1.4L18 9.5z" fill="#df8a3e"/><path d="M9 14.5l1.5 1.5M11.5 12l1.2 1.2" stroke="#9a5222"/><path d="M16.5 7.5l3-3M17.8 9.2l3.7-.7M15 6.4l.6-3.6" stroke="#4f6e43"/>',
  celery: '<path d="M8 21V10c0-2 1-4 2.5-5.5M12 21V8M16 21V10c0-2-1-4-2.5-5.5" stroke="#5f7f4f"/><path d="M7 21h10" /><circle cx="10" cy="4.5" r="1.6" fill="#8fae6f"/><circle cx="12" cy="6" r="1.6" fill="#8fae6f"/><circle cx="14" cy="4.5" r="1.6" fill="#8fae6f"/>',
  cauli: '<path d="M5 15c2 4 12 4 14 0" fill="#7f9e66"/><circle cx="9" cy="10" r="3" fill="#f3ead8"/><circle cx="15" cy="10" r="3" fill="#f3ead8"/><circle cx="12" cy="7.5" r="3" fill="#f3ead8"/><circle cx="12" cy="12.5" r="3" fill="#f3ead8"/>',
  onion: '<path d="M12 4c4 4 6.5 7 6.5 10.5a6.5 6.5 0 0 1-13 0C5.5 11 8 8 12 4z" fill="#e6c08f"/><path d="M12 7c-2 3-2.5 7-1 13M12 7c2 3 2.5 7 1 13" stroke="#a9824f"/><path d="M10 21h4" />',
  garlic: '<path d="M12 4c1 2 5 4 5 9a5 5 0 0 1-10 0c0-5 4-7 5-9z" fill="#f3ead8"/><path d="M12 8v12M9.5 10c-1 3-1 6 .5 9M14.5 10c1 3 1 6-.5 9" stroke="#a9824f"/>',
  pepper: '<path d="M7 10c0-2 2-3 5-3s5 1 5 3c0 5-1 10-5 11-4-1-5-6-5-11z" fill="#c9603f"/><path d="M12 7V4.5c1 0 2-.5 2.5-1.5" stroke="#4f6e43"/><path d="M12 9v11" stroke="#9e4329"/>',
  egg: '<path d="M12 3.5c3.5 0 6 5 6 9.5a6 6 0 0 1-12 0c0-4.5 2.5-9.5 6-9.5z" fill="#fbf6ec"/><circle cx="12" cy="14" r="2.6" fill="#e9b949" stroke="none"/>',
  can: '<ellipse cx="12" cy="9" rx="8" ry="3" fill="#cfd6d1"/><path d="M4 9v6c0 1.7 3.6 3 8 3s8-1.3 8-3V9" fill="#9fb1ab"/><path d="M8.5 14.5c1.5-1.4 4.5-1.4 6 0-1.5 1.4-4.5 1.4-6 0zM14.5 14.5l1.5-1v2z" stroke="#f6f0e4" fill="none"/>',
  salt: '<path d="M8 10a4 4 0 0 1 8 0v9a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 19z" fill="#f6f0e4"/><path d="M8 11h8" /><circle cx="10.5" cy="7.5" r=".6" fill="#1c1b1a"/><circle cx="13.5" cy="7.5" r=".6" fill="#1c1b1a"/><circle cx="12" cy="6" r=".6" fill="#1c1b1a"/>',
  sugar: '<path d="M4 12l6-2 6 2-6 2z" fill="#fbf6ec"/><path d="M4 12v5l6 2 6-2v-5M10 14v5" fill="#efe6d4"/><path d="M12 6l4-1.5L20 6l-4 1.5z" fill="#fbf6ec"/><path d="M20 6v4l-4 1.5" />',
  vinegar: '<path d="M10 3h4v4l2 3v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10l2-3z" fill="#e8c47a"/><path d="M8 13h8" stroke="#a9824f"/><path d="M10 3h4" stroke-width="2.4"/>',
  oil: '<path d="M10 3h3v4l2 3v10a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V10l2-3z" fill="#c9b458"/><path d="M19 10c1.2 1.6 1.8 2.6 1.8 3.5a1.8 1.8 0 0 1-3.6 0c0-.9.6-1.9 1.8-3.5z" fill="#c9b458"/><path d="M7 14h8" stroke="#8a7a2a"/>',
  leaf: '<path d="M5 19C5 10 10 5 19 5c0 9-5 14-14 14z" fill="#7f9e66"/><path d="M5 19 15 9" stroke="#4f6e43"/>',
  potato: '<path d="M5 12c0-4 4-6.5 8-6.5s6 2.5 6 6-3 7-8 7S5 16 5 12z" fill="#d9b27c"/><circle cx="10" cy="10" r=".7" fill="#1c1b1a"/><circle cx="14.5" cy="12.5" r=".7" fill="#1c1b1a"/><circle cx="10.5" cy="14.5" r=".7" fill="#1c1b1a"/>',
  peas: '<path d="M3.5 13c3-5 13-7 17-5-2 5-12 8-17 5z" fill="#8fae6f"/><circle cx="8.5" cy="12" r="1.6" fill="#b9d18f"/><circle cx="12" cy="11" r="1.6" fill="#b9d18f"/><circle cx="15.5" cy="10" r="1.6" fill="#b9d18f"/>',
  lemon: '<path d="M4 12c0-4 4-7 8-7s8 3 8 7-4 7-8 7-8-3-8-7z" fill="#f0cf55"/><path d="M4 12H2.8M20 12h1.2" /><path d="M8 10a4 4 0 0 1 3-2" stroke="#fbe9a6"/>',
  mustard: '<path d="M7 9h10v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z" fill="#e3b33a"/><path d="M8 5h8v4H8z" fill="#3b4a47"/><path d="M12 5V2.5" /><path d="M7 13h10" stroke="#9a7516"/>',
  milk: '<path d="M8 8l2-4h4l2 4v12a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1z" fill="#f6f0e4"/><path d="M8 8h8" /><path d="M8 12h8v5H8z" fill="#9fb1ab" stroke="none"/>',
  butter: '<path d="M4 11l9-4 7 3v6l-9 4-7-3z" fill="#f2d98a"/><path d="M4 11l7 3 9-4M11 14v6" />',
  flour: '<path d="M7 7c0-1 1-3 5-3s5 2 5 3l1.5 12a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2z" fill="#f6f0e4"/><path d="M9.5 12c1.5-1.5 3.5-1.5 5 0M12 12v4" stroke="#a9824f"/>',
  cheese: '<path d="M3 16l9-9 9 5v6H3z" fill="#f0cf55"/><path d="M3 16h18" /><circle cx="8" cy="17.5" r="1" fill="#c9a53a" stroke="none"/><circle cx="14" cy="13.5" r="1.2" fill="#c9a53a" stroke="none"/><circle cx="17" cy="17.5" r=".9" fill="#c9a53a" stroke="none"/>',
  meat: '<path d="M14 4c3.5 0 6 2.5 6 6 0 4-4 6-7 6l-3 3a2 2 0 1 1-3-1 2 2 0 1 1-1-3l3-3c0-3 1.5-8 5-8z" fill="#c9603f"/><path d="M14 8c1.5 0 2.5 1 2.5 2.5" stroke="#f6d3c2"/>',
  fish: '<path d="M3 12c3-4 9-5 13-1l4-3v8l-4-3c-4 4-10 3-13-1z" fill="#9fb1ab"/><circle cx="7" cy="11.3" r=".8" fill="#1c1b1a" stroke="none"/>',
  grain: '<path d="M12 21V8" /><path d="M12 9c-2-1-3-3-3-5 2 1 3 3 3 5zM12 9c2-1 3-3 3-5-2 1-3 3-3 5zM12 13c-2-1-3-3-3-5 2 1 3 3 3 5zM12 13c2-1 3-3 3-5-2 1-3 3-3 5zM12 17c-2-1-3-3-3-5 2 1 3 3 3 5zM12 17c2-1 3-3 3-5-2 1-3 3-3 5z" fill="#e3c25a"/>',
  bread: '<path d="M4 12c0-3 3.5-5 8-5s8 2 8 5c0 1-1 1.5-1.5 1.5V18a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-4.5C5 13.5 4 13 4 12z" fill="#d9a35f"/><path d="M9 10l1 2M12 9.5l1 2M15 10l1 2" stroke="#8a5a2a"/>',
  water: '<path d="M12 3c3.5 4.5 6 8 6 11a6 6 0 0 1-12 0c0-3 2.5-6.5 6-11z" fill="#a9c3cf"/><path d="M9 14a3 3 0 0 0 2 3" stroke="#f6f0e4"/>',
  wine: '<path d="M7 3h10c0 5-1.5 8-5 8s-5-3-5-8zM12 11v8M8.5 21h7" /><path d="M7.4 6.5h9.2c-.3 3-1.6 4.5-4.6 4.5s-4.3-1.5-4.6-4.5z" fill="#8a3a4a"/>',
  peppercorn: '<circle cx="8" cy="14" r="3" fill="#4f4a42"/><circle cx="15" cy="15" r="3" fill="#4f4a42"/><circle cx="12" cy="9" r="3" fill="#4f4a42"/>',
  bowl: '<path d="M3 11h18a9 9 0 0 1-18 0z" fill="#d8cdb7"/><path d="M14 11l5-7" />',
  pot: '<path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#8a9a96"/><path d="M2 10h20M8 7c0-1 1-1 1-2M12 7c0-1 1-1 1-2M16 7c0-1 1-1 1-2"/>',
  snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" stroke="#5f8796"/><path d="M10 4.5l2 2 2-2M10 19.5l2-2 2 2M4.5 10l2.7-.6-.7-2.7M19.5 14l-2.7.6.7 2.7M4.5 14l2.7.6-.7 2.7M19.5 10l-2.7-.6.7-2.7" stroke="#5f8796"/>',
  blender: '<path d="M10 3h4v9h-4z" fill="#c3ccc5"/><path d="M9 12h6l-1 3h-4z" fill="#8a9a96"/><path d="M12 15v4M9 21h6M10 6h4"/>'
};
const ING_RULES = [
  [/\b(pomodor|passat|conserv|pelat)/, 'tomato'], [/\bcarot/, 'carrot'], [/\bsedan/, 'celery'],
  [/\b(cavolfior|broccol|cavol)/, 'cauli'], [/\baglio/, 'garlic'], [/\b(cipoll|scalogn|porr)/, 'onion'],
  [/\bpeperon/, 'pepper'], [/\b(uov|tuorl|album)/, 'egg'], [/\btonn/, 'can'], [/\bsale\b/, 'salt'],
  [/\bzuccher/, 'sugar'], [/\bacet/, 'vinegar'], [/\boli/, 'oil'],
  [/\b(allor|basilic|prezzemol|rosmarin|salvia|menta|timo|origan|erb|foglie|spinac|insalat|lattug)/, 'leaf'],
  [/\bpatat/, 'potato'], [/\b(pisell|fagiol|ceci|lenticch|legum)/, 'peas'], [/\b(limon|lime|arancia|agrum)/, 'lemon'],
  [/\bsenap/, 'mustard'], [/\b(latte|panna|yogurt|besciamell)/, 'milk'], [/\bburr/, 'butter'], [/\b(farin|lievit|amid|fecol)/, 'flour'],
  [/\b(formagg|parmigian|grana|mozzarell|pecorin|ricott|stracchin|gorgonzol)/, 'cheese'],
  [/\b(carne|manzo|maiale|vitell|salsicc|macinat|pollo|tacchin|prosciutt|pancett|guancial|speck|agnell)/, 'meat'],
  [/\b(pesce|merluzz|salmon|gamber|acciug|alic|cozz|vongol|calamar|baccala)/, 'fish'],
  [/\b(pasta|spaghett|riso|penne|lasagn|tagliatell|gnocch|orz|farro|couscous)/, 'grain'], [/\b(pane|pangrattat|crostin|grissin)/, 'bread'],
  [/\bacqua/, 'water'], [/\bvino/, 'wine'], [/\bpepe\b/, 'peppercorn']
];
function ingKind(nome) { const n = ' ' + norm(nome) + ' '; for (const [re, k] of ING_RULES) if (re.test(n)) return k; return 'bowl'; }
const STEP_RULES = [[/\b(raffredd|frigo|riposa)/, 'snow'], [/\b(frull|minipimer|maiones|emulsion)/, 'blender'], [/\b(unisc|mescol|impast|amalgam|condisc|tutto)/, 'bowl']];
function stepKind(r, i) {
  const t = ' ' + norm(r.passaggi[i].titolo || '') + ' ';
  let best = null, at = Infinity;
  for (const [re, k] of ING_RULES.concat(STEP_RULES)) { const p = t.search(re); if (p >= 0 && p < at) { at = p; best = k; } }
  if (best) return best;
  const l = stepIngs(r, i, 1); return l.length ? ingKind(l[0].nome) : 'pot';
}
function kindIcon(kind, size) {
  return `<span class="ing-ic" style="width:${size}px;height:${size}px" aria-hidden="true"><svg viewBox="0 0 24 24" width="${Math.round(size * 0.82)}" height="${Math.round(size * 0.82)}" fill="none" stroke="#1c1b1a" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ING_SVG[kind] || ING_SVG.pot}</svg></span>`;
}
function ingIcon(nome, size) {
  size = size || 26;
  return `<span class="ing-ic" style="width:${size}px;height:${size}px" aria-hidden="true"><svg viewBox="0 0 24 24" width="${Math.round(size * 0.82)}" height="${Math.round(size * 0.82)}" fill="none" stroke="#1c1b1a" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ING_SVG[ingKind(nome)]}</svg></span>`;
}

/* ---------------- dati (Google Sheet via Apps Script) ---------------- */
const api = {
  async get(params) {
    const r = await fetch(API + '?' + new URLSearchParams(params));
    const d = await r.json();
    if (d && d.errore) throw new Error(d.errore);
    return d;
  },
  async post(body) {
    const r = await fetch(API, { method: 'POST', body: JSON.stringify(body) });
    const d = await r.json();
    if (d && d.errore) throw new Error(d.errore);
    return d;
  }
};
const codice = () => store.get('zio-codice', '');
const device = () => { let d = store.get('zio-dispositivo', ''); if (!d) { d = 'd' + Math.random().toString(36).slice(2) + Date.now().toString(36); store.set('zio-dispositivo', d); } return d; };
const shareUrl = (id) => (MODE === 'public' ? location.href : new URL('r/?id=' + encodeURIComponent(id), location.href.split('#')[0]).href);

/* ---------------- stato e azioni ---------------- */
const S = { route: '', top: null, list: null, q: '', sort: 'voti', r: null, err: '' };
const A = {};          // azioni: data-a="nome"
function render() {
  const html = view();
  $app.innerHTML = html + cookBar();
  document.body.classList.toggle('has-cb', !!document.getElementById('cookbar'));
  if (S.afterRender) { const f = S.afterRender; S.afterRender = null; f(); }
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const fn = A[el.dataset.a];
  if (fn) { e.preventDefault(); fn(el.dataset, el); }
});
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.m) {
    const [o, k] = el.dataset.m.split('.');
    S[o][k] = el.value;
    if (el.dataset.on && A[el.dataset.on]) A[el.dataset.on](el.dataset, el);
  }
});

/* ---------------- intestazione ---------------- */
function header(title, sub, back, extra) {
  return `<header class="hdr"><div class="hdr-row">
    ${back ? `<a class="back" href="${back}" aria-label="Indietro">${SVG.back}</a>` : ''}
    <h1>${esc(title)}${sub ? `<span class="sub">${esc(sub)}</span>` : ''}</h1>
    <div class="minilogo"><img src="${IMG.logo}" alt="Le ricette di Zio Ste"></div>
  </div>${extra || ''}</header>`;
}
const loading = (t) => `<div class="loading"><img src="${IMG.stef}" alt=""><span>${esc(t || 'Un attimo, Zio Ste sta aprendo il ricettario…')}</span></div>`;
const errorBox = (t) => `<p class="err" role="alert">${esc(t)}</p>`;

/* ---------------- router ---------------- */
function route() {
  if (MODE === 'public') {
    const id = new URLSearchParams(location.search).get('id');
    return openRecipe(id);
  }
  if (!codice()) { S.route = 'login'; return render(); }
  const h = location.hash.replace(/^#\/?/, '');
  const [r, id] = h.split('/');
  S.route = r || 'home';
  window.scrollTo(0, 0);
  if (S.route === 'home') loadTop();
  if (S.route === 'cerca') loadList();
  if (S.route === 'nuova') newWizard();
  if (S.route === 'ricetta') return openRecipe(decodeURIComponent(id || ''));
  if (S.route === 'cucina') return openCook(decodeURIComponent(id || ''));
  render();
}
window.addEventListener('hashchange', route);

function view() {
  switch (S.route) {
    case 'login': return vLogin();
    case 'home': return vHome();
    case 'cerca': return vSearch();
    case 'nuova': return vNew();
    case 'ricetta': return vRecipe();
    case 'cucina': return vCook();
    default: return vHome();
  }
}

/* ================= LOGIN (solo Zio Ste) ================= */
function vLogin() {
  return `<div class="wrap">${header('Ciao Zio Ste', 'Inserisci il codice segreto')}
  <main class="main">
    <div class="badge-card" style="padding:20px 16px;display:flex;flex-direction:column;gap:14px;align-items:center;text-align:center">
      <img src="${IMG.stef}" alt="" style="width:84px;height:84px;border-radius:50%;border:2px solid #1c1b1a">
      <p style="margin:0;font-size:15px;line-height:1.5">Solo la prima volta: incolla il codice segreto che ti ha dato lo script del foglio ricette. Resterà salvato su questo telefono.</p>
      <div class="field" style="width:100%;text-align:left"><label class="lbl" for="code">Codice segreto</label>
      <input id="code" class="fld" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
      ${S.err ? errorBox(S.err) : ''}
      <button class="btn primary" data-a="login">Entra</button>
    </div>
  </main><div class="oakbar"></div></div>`;
}
A.login = async () => {
  const v = document.getElementById('code').value.trim();
  if (!v) return;
  S.err = '';
  try { await api.get({ azione: 'elenco', codice: v }); store.set('zio-codice', v); route(); }
  catch (e) { S.err = 'Codice non valido o connessione assente.'; render(); }
};

/* ================= HOME ================= */
async function loadTop() {
  try { S.top = await api.get({ azione: 'classifica' }); } catch (e) { S.top = []; S.err = 'Non riesco a leggere le ricette: controlla la connessione.'; }
  if (S.route === 'home') render();
}
function recipeRow(r, rank, q) {
  let name = esc(r.nome);
  if (q) { const i = norm(r.nome).indexOf(q); if (i >= 0) name = esc(r.nome.slice(0, i)) + '<mark>' + esc(r.nome.slice(i, i + q.length)) + '</mark>' + esc(r.nome.slice(i + q.length)); }
  const badges = ['background:#d4a96f', 'background:#c3ccc5', 'background:#a4532e;color:#f6f0e4'];
  const tools = (r.strumenti || []).filter((t) => EQUIP[t]);
  return `<li><a href="#/ricetta/${encodeURIComponent(r.id)}">
    ${rank ? `<span class="rank" style="${badges[rank - 1] || 'background:#fffdf8'}">${rank}</span>` : ''}
    <span style="flex:1;display:flex;flex-direction:column;gap:4px;min-width:0">
      <span class="anton" style="font-size:16px;line-height:1.15">${name}</span>
      <span class="meta">${SVG.clock('#4f4a42', 13)}<b style="font-weight:600">${fmt(r.minuti)}</b>
        <span class="stars" role="img" aria-label="Voto medio ${pretty(r.media)} su 5, ${r.voti} voti">${stars(r.media, 16)}</span>
        <b style="color:#1c1b1a">${r.voti ? pretty(r.media) : 'nuova'}</b>
        ${tools.length ? `<span class="tools-mini" role="img" aria-label="Serve: ${tools.map((t) => EQUIP[t]).join(', ')}">${tools.map((t) => `<img src="${icon(t)}" alt="">`).join('')}</span>` : ''}
      </span>
    </span>${SVG.chev}</a></li>`;
}
function vHome() {
  const top = S.top;
  return `<div class="wrap">
  <div class="home-top"><div class="frame"></div><div class="rod"></div>
    <img class="biglogo" src="${IMG.logo}" alt="Le ricette di Zio Ste"><div class="led"></div></div>
  <main class="main" style="padding-top:22px">
    <div class="row" style="justify-content:center">${SVG.gear}<h2 class="h2" style="font-size:28px">Cosa cuciniamo oggi?</h2>${SVG.gear}</div>
    <a class="door" href="#/nuova"><span class="ic"><svg width="46" height="46" viewBox="0 0 48 48" fill="none" stroke="#1c1b1a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 6h19l8 8v20"/><path d="M30 6v8h8"/><path d="M11 6v36h17"/><path d="M17 18h11M17 24h14M17 30h8"/><circle cx="36" cy="38" r="8" fill="#d8cdb7"/><path d="M36 34.5v7M32.5 38h7"/></svg></span>
      <span><span class="t">Carica una<br>nuova ricetta</span><span class="s" style="display:block">Scrivi la tua ricetta</span></span><span class="handle"></span></a>
    <a class="door" href="#/cerca"><span class="ic"><svg width="48" height="48" viewBox="0 0 50 50" fill="none" stroke="#1c1b1a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 6c-2 3 2 5 0 8M25 4c-2 3 2 5 0 8M33 6c-2 3 2 5 0 8" stroke="#8b7f6a"/><path d="M8 20h34M3 24h5M42 24h5"/><path d="M10 20v16a6 6 0 0 0 6 6h18a6 6 0 0 0 6-6V20"/><path d="M22 26v10l8-5z" fill="#d8cdb7"/></svg></span>
      <span><span class="t">Segui una<br>ricetta</span><span class="s" style="display:block">Passo dopo passo, ai fornelli</span></span><span class="handle"></span></a>
    <section style="display:flex;flex-direction:column;gap:12px;margin-top:10px">
      <div class="row"><img src="${IMG.stef}" alt="" style="width:40px;height:40px;border-radius:50%;border:2px solid #1c1b1a"><h2 class="h2" style="font-size:24px">Le ricette più amate</h2></div>
      ${S.err ? errorBox(S.err) : ''}
      ${top == null ? loading('Carico la classifica…') : top.length ? `<ol class="list">${top.map((r, i) => recipeRow(r, i + 1)).join('')}</ol>` : '<p class="muted">Ancora nessuna ricetta: caricane una!</p>'}
    </section>
  </main>
  <div class="oak" style="height:50px;border-top:3px solid #a9824f;display:flex;align-items:center;justify-content:center;padding-bottom:env(safe-area-inset-bottom)"><span class="anton" style="font-size:13px;letter-spacing:3px;color:#3a2a1a">Cucina di casa · ricette preferite</span></div>
  </div>`;
}

/* ================= CERCA ================= */
async function loadList() {
  S.err = '';
  try { S.list = await api.get({ azione: 'elenco', codice: codice() }); }
  catch (e) { S.list = []; S.err = e.message === 'Codice non valido' ? 'Il codice salvato non è più valido.' : 'Non riesco a leggere le ricette.'; }
  if (S.route === 'cerca') render();
}
function searchResults() {
  const q = norm(S.q.trim());
  let list = (S.list || []).filter((r) => !q || norm(r.nome).includes(q));
  const by = { voti: (a, b) => b.media - a.media || b.voti - a.voti, tempo: (a, b) => a.minuti - b.minuti, az: (a, b) => a.nome.localeCompare(b.nome, 'it') };
  list.sort(by[S.sort]);
  const head = q ? (list.length ? list.length + (list.length === 1 ? ' ricetta trovata' : ' ricette trovate') : 'Nessuna ricetta') : 'Tutte le ricette';
  return `<div class="row" style="flex-wrap:wrap"><span class="anton" style="font-size:18px;flex:1;min-width:150px" aria-live="polite">${head}</span>
    <div class="row" style="gap:6px">${[['voti', 'Più amate'], ['tempo', 'Più veloci'], ['az', 'A–Z']].map(([id, l]) => `<button class="chip${S.sort === id ? ' on' : ''}" data-a="sort" data-v="${id}" aria-pressed="${S.sort === id}">${l}</button>`).join('')}</div></div>
    ${q && !list.length ? `<div class="card" style="border-style:dashed;padding:30px 16px;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center">
      <img src="${IMG.stef}" alt="" class="stef off" style="width:72px;height:72px;opacity:.5"><span class="anton" style="font-size:22px">Nessun risultato</span>
      <span class="muted" style="font-size:14px">Zio Ste non ha ancora una ricetta con “${esc(S.q)}”.</span>
      <a class="btn primary" href="#/nuova" style="width:auto">Caricala tu</a></div>` : `<ul class="list">${list.map((r) => recipeRow(r, 0, q)).join('')}</ul>`}`;
}
function vSearch() {
  return `<div class="wrap">${header('Cerca una ricetta', '', '#/', `<div style="position:relative">
    <label for="q" class="sr">Cerca una ricetta per nome</label>
    <span style="position:absolute;left:16px;top:50%;margin-top:-11px">${SVG.search}</span>
    <input id="q" class="find" type="search" autocomplete="off" value="${esc(S.q)}" placeholder="Scrivi il nome, es. carbonara" data-m="S.q" data-on="search"></div>`)}
  <main class="main">${S.err ? errorBox(S.err) : ''}${S.list == null ? loading('Carico le ricette…') : `<div id="results" style="display:flex;flex-direction:column;gap:12px">${searchResults()}</div>`}</main><div class="oakbar"></div></div>`;
}
S.S = S; // per data-m="S.q"
A.search = () => { const r = document.getElementById('results'); if (r) r.innerHTML = searchResults(); };
A.sort = (d) => { S.sort = d.v; A.search(); };

/* ================= SEGUI LA RICETTA ================= */
async function openRecipe(id) {
  const keep = S.r && S.r.id === id ? S.v : null;
  S.route = 'ricetta'; S.r = null; S.err = '';
  render();
  if (!id) { S.err = 'Ricetta non trovata.'; return render(); }
  try {
    const r = await api.get({ azione: 'ricetta', id });
    S.r = r;
    S.v = { adults: r.adulti || 1, kids: r.bambini || 0, factor: null, editIdx: -1, editVal: '', note: '', have: {}, myVote: Number(store.get('zio-voto-' + id, 0)), hover: 0, share: false, copied: false };
    if (!r.adulti && !r.bambini) S.v.adults = 1;
    if (keep) Object.assign(S.v, { adults: keep.adults, kids: keep.kids, factor: keep.factor, note: keep.note, have: keep.have });
    document.title = r.nome + ' · Le ricette di Zio Ste';
  } catch (e) { S.err = e.message === 'Ricetta non trovata' ? 'Questa ricetta non esiste più.' : 'Non riesco a leggere la ricetta: controlla la connessione.'; }
  render();
}
const basePortions = (r) => (r.adulti + 0.75 * r.bambini) || 1;
function approx(P) {
  let best = { a: 0, k: 0, p: 0 };
  for (let k = 0; k <= 2; k++) {
    const a = Math.floor(P - 0.75 * k + 1e-9); if (a < 0) continue;
    const p = a + 0.75 * k;
    if (p <= P + 1e-9 && p > best.p + 1e-9) best = { a, k, p };
  }
  if (best.p === 0) best = P >= 0.75 ? { a: 0, k: 1, p: 0.75 } : { a: 1, k: 0, p: 1 };
  return best;
}
function scaled() {
  const r = S.r, v = S.v, B = basePortions(r);
  const portions = v.factor != null ? v.factor * B : v.adults + 0.75 * v.kids;
  const f = portions / B;
  const ings = r.ingredienti.map((ig) => {
    if (!isNum(ig.quantita)) return { nome: ig.nome, amount: ig.quantita, editable: false, unit: ig.unita };
    const q = roundQty(num(ig.quantita) * f, ig.unita);
    return { nome: ig.nome, q, amount: pretty(q) + (ig.unita ? ' ' + unitLabel(q, ig.unita) : ''), editable: true, unit: ig.unita };
  });
  return { portions, ings };
}
function toolList(r) { return r.strumenti.map((id) => ({ key: id, label: EQUIP[id] || id, icon: icon(id) })).concat(r.strumentiAltro.map((n) => ({ key: 'c:' + n, label: n, icon: icon('') }))); }
function stepWhen(r, i, t) {
  const s = r.passaggi[i];
  if (i === 0) return 'Si parte da qui';
  return (s.quando === 'durante' ? 'Durante il passaggio ' + i + ', dopo ' + s.dopo + ' min' : 'Quando il passaggio ' + i + ' è finito') + ' · dal min ' + t.out[i].start;
}
function vRecipe() {
  const back = MODE === 'owner' ? '#/cerca' : '';
  if (S.err) return `<div class="wrap">${header('La ricetta', '', back)}<main class="main">${errorBox(S.err)}</main><div class="oakbar"></div></div>`;
  if (!S.r) return `<div class="wrap">${header('Segui la ricetta', '', back)}<main class="main">${loading()}</main><div class="oakbar"></div></div>`;
  const r = S.r, v = S.v, sc = scaled(), t = timing(r.passaggi), tools = toolList(r);
  const have = tools.filter((x) => v.have[x.key]).length;
  const shown = v.hover || v.myVote;
  const words = ['', 'Così così', 'Discreta', 'Buona', 'Buonissima', 'Da leccarsi i baffi!'];
  const changed = v.factor != null || v.adults !== r.adulti || v.kids !== r.bambini;
  return `<div class="wrap">${header(MODE === 'owner' ? 'Segui la ricetta' : 'La ricetta di Zio Ste', '', back)}
  <main class="main">
    <div class="badge-card" style="padding:18px 16px;display:flex;flex-direction:column;gap:10px;align-items:center;text-align:center">
      <span class="kicker">Le ricette di Zio Ste</span>
      <h2 class="anton" style="margin:0;font-size:28px;line-height:1.1">${esc(r.nome)}</h2>
      ${r.ricordo ? `<p style="margin:0;font-style:italic;font-size:14px;line-height:1.5;color:#4f4a42">“${esc(r.ricordo)}”</p>` : ''}
      <div class="row" style="flex-wrap:wrap;justify-content:center;gap:8px"><span class="pill ink">${SVG.clock()} ${fmt(t.total)}</span><span class="pill green">${r.passaggi.length} passaggi</span></div>
      <div class="row" style="gap:6px;font-size:13px"><span class="stars" role="img" aria-label="Voto medio ${pretty(r.media)} su 5">${stars(r.media, 22)}</span><b>${r.voti ? pretty(r.media) : '–'}</b><span class="muted">(${r.voti} voti)</span></div>
    </div>

    ${tools.length ? `<section style="display:flex;flex-direction:column;gap:10px"><h3 class="h2">Prima di iniziare</h3>
      <div class="card" style="padding:4px 6px 4px 12px">${tools.map((x, i) => `<div class="row" style="min-height:56px;${i < tools.length - 1 ? 'border-bottom:1px dashed #d8cdb7' : ''}">
        <span class="pic"><img src="${x.icon}" alt="" style="width:26px;height:26px"></span>
        <span style="flex:1;font-weight:600;font-size:15px;${v.have[x.key] ? 'color:#4f4a42;text-decoration:line-through' : ''}">${esc(x.label)}</span>
        <button class="chip${v.have[x.key] ? ' on' : ''}" style="min-height:40px;min-width:96px;border-width:2px;${v.have[x.key] ? 'background:#3b4a47' : ''}" data-a="have" data-k="${esc(x.key)}" aria-pressed="${!!v.have[x.key]}">✓ Ce l'ho</button></div>`).join('')}</div>
      <p class="small" style="margin:0;font-weight:600;color:${have === tools.length ? '#3b4a47' : '#4f4a42'}" role="status">${have === tools.length ? 'Tutto pronto, si può cominciare!' : "Spunta gli strumenti che hai già: " + have + ' di ' + tools.length + '.'}</p></section>` : ''}

    ${MODE === 'owner' ? `<button class="btn primary" data-a="goCook" style="min-height:60px;font-size:20px">${SVG.pot()} ${cookActive(r.id) ? 'Torna alla modalità cucina' : 'Inizia a cucinare'}</button>` : ''}

    <section style="display:flex;flex-direction:column;gap:10px"><h3 class="h2">Per quante persone</h3>
      <div class="card people">${[['adults', 'Adulti', 'Porzione intera', SVG.adult], ['kids', 'Bambini', '¾ di porzione', SVG.child]].map(([k, l, s, ic]) => {
        const other = k === 'adults' ? v.kids : v.adults, noDec = v[k] === 0 || (v[k] === 1 && other === 0);
        return `<div class="prow"><span class="pic">${ic}</span><span style="flex:1;display:flex;flex-direction:column"><span class="anton" style="font-size:18px">${l}</span><span class="small muted">${s}</span></span>
        <button class="icon-btn" data-a="ppl" data-k="${k}" data-d="-1" ${noDec ? 'disabled' : ''} aria-label="Togli ${l.toLowerCase()}">${SVG.minus}</button>
        <span class="count" aria-live="polite">${v[k]}</span>
        <button class="icon-btn green" data-a="ppl" data-k="${k}" data-d="1" aria-label="Aggiungi ${l.toLowerCase()}">${SVG.plus}</button></div>`;
      }).join('')}
        <div class="row small muted" style="padding-top:10px"><span style="flex:1">${v.factor != null ? '≈ ' : ''}${pretty(sc.portions, 2)} porzioni · ricetta originale per ${serves(r.adulti, r.bambini)}</span>
        ${changed ? `<button class="chip" style="border:0;background:none;text-decoration:underline;min-height:44px" data-a="reset">Ripristina</button>` : ''}</div></div>
      ${v.note ? `<p class="notice" role="status">${esc(v.note)}</p>` : ''}
    </section>

    <section style="display:flex;flex-direction:column;gap:10px"><h3 class="h2">Ingredienti</h3>
      <div class="card ings">${sc.ings.map((ig, i) => `<div class="ing">${ingIcon(ig.nome, 30)}<span style="flex:1;font-weight:600;font-size:15px">${esc(ig.nome)}</span>
        ${v.editIdx === i ? `<input id="editq" class="fld" inputmode="decimal" aria-label="Quantità di ${esc(ig.nome)}" value="${esc(v.editVal)}" style="width:80px;text-align:right;padding:8px 10px"><span class="small" style="font-weight:600;max-width:64px">${esc(unitLabel(2, ig.unit))}</span>
          <button class="icon-btn green" data-a="editOk" aria-label="Conferma quantità">${SVG.check()}</button>`
        : `<span style="font-size:15px;font-weight:700;white-space:nowrap;color:${ig.editable ? '#1c1b1a' : '#8b7f6a'}">${esc(ig.amount)}</span>
          ${ig.editable ? `<button class="icon-btn plain" data-a="edit" data-i="${i}" aria-label="Modifica la quantità di ${esc(ig.nome)}">${SVG.pencil}</button>` : '<span style="width:44px"></span>'}`}</div>`).join('')}</div>
      <p class="small muted" style="margin:0">Tocca la matita per indicare quanto ne hai: ricalcolo tutto il resto e il numero di persone.</p>
    </section>

    <section style="display:flex;flex-direction:column;gap:10px"><h3 class="h2">Procedimento</h3>
      ${r.passaggi.map((s, i) => `<div class="step"><span class="num">${i + 1}</span>
        <div class="card" style="flex:1;padding:10px 12px;display:flex;flex-direction:column;gap:6px;border-radius:6px">
          <div class="row" style="gap:8px">${kindIcon(stepKind(r, i), 28)}<span class="anton" style="flex:1;font-size:17px;min-width:0">${esc(s.titolo)}</span><b class="small" style="white-space:nowrap">${fmt(s.durata)}</b></div>
          ${s.descrizione ? `<p style="margin:0;font-size:14px;line-height:1.45">${esc(s.descrizione)}</p>` : ''}
          <span class="tag" style="align-self:flex-start;padding:3px 9px;font-size:12px">${esc(stepWhen(r, i, t))}</span></div></div>`).join('')}
    </section>

    ${r.consigliRealizzazione || r.consigliConservazione ? `<section style="display:flex;flex-direction:column;gap:10px"><h3 class="h2">I consigli di Zio Ste</h3>
      <div class="card" style="padding:14px;display:flex;flex-direction:column;gap:12px">
        ${r.consigliRealizzazione ? `<div><span class="kicker">Realizzazione</span><p style="margin:4px 0 0;font-size:14px;line-height:1.45;white-space:pre-line">${esc(r.consigliRealizzazione)}</p></div>` : ''}
        ${r.consigliConservazione ? `<div><span class="kicker">Conservazione</span><p style="margin:4px 0 0;font-size:14px;line-height:1.45;white-space:pre-line">${esc(r.consigliConservazione)}</p></div>` : ''}
      </div></section>` : ''}

    <button class="btn secondary" data-a="pdf" style="box-shadow:0 4px 0 #1c1b1a">${SVG.pdf} Esporta in PDF</button>
    <div class="badge-card" style="padding:16px 12px;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center">
      <span class="anton" style="font-size:20px">${v.myVote ? 'Grazie per il voto!' : 'Vota la ricetta'}</span>
      <div class="row" style="gap:4px" role="group" aria-label="Vota da 1 a 5 Stefanini">${[1, 2, 3, 4, 5].map((n) => `<button data-a="vote" data-n="${n}" aria-label="${n} ${n === 1 ? 'Stefanino' : 'Stefanini'}" aria-pressed="${v.myVote === n}" style="appearance:none;border:0;background:none;cursor:pointer;width:56px;height:56px;padding:3px"><img src="${IMG.stef}" alt="" class="stef${n <= shown ? '' : ' off'}" style="width:50px;height:50px;border:2px solid #1c1b1a"></button>`).join('')}</div>
      <span class="small muted">${shown ? words[shown] : 'Tocca uno Stefanino da 1 a 5'}</span>
      <span class="small" style="font-weight:600">Media ${r.voti ? pretty(r.media) : '–'} su 5 · ${r.voti} voti</span>
    </div>
    <button class="btn primary" data-a="share">${SVG.share} Condividi</button>
  </main><div class="oakbar"></div></div>
  ${v.share ? vShare() : ''}`;
}
function vShare() {
  const r = S.r, url = shareUrl(r.id);
  return `<div class="overlay" data-a="closeShare" role="dialog" aria-label="Condividi la ricetta"><div class="sheet" data-a="noop">
    <div class="grab"></div>
    <div class="row"><h2 class="h2" style="flex:1">Condividi la ricetta</h2><button class="icon-btn" data-a="closeShare" aria-label="Chiudi">${SVG.x()}</button></div>
    <p style="margin:0;font-size:14px;line-height:1.45">Chi apre il link vede questa ricetta e può cambiare persone e dosi sul suo telefono, senza modificare la tua.</p>
    <div style="font:600 14px Inter,sans-serif;background:#fffdf8;border:2px dashed #8b7f6a;border-radius:6px;padding:12px;word-break:break-all">${esc(url)}</div>
    <div class="grid2"><button class="btn secondary" data-a="copy" style="font-size:15px">${S.v.copied ? 'Copiato!' : 'Copia link'}</button>
    <button class="btn primary" data-a="nativeShare" style="font-size:15px">Invia…</button></div>
  </div></div>`;
}
A.noop = () => {};
A.goCook = () => {
  const r = S.r, v = S.v, sc = scaled(), f = sc.portions / basePortions(r);
  store.set('zio-cook-' + r.id, JSON.stringify({ f, a: v.adults, k: v.kids }));
  if (C && C.r.id === r.id) { C.factor = f; C.ppl = serves(v.adults, v.kids); }
  location.hash = '#/cucina/' + encodeURIComponent(r.id);
};
A.have = (d) => { S.v.have[d.k] = !S.v.have[d.k]; render(); };
A.ppl = (d) => { const v = S.v; v[d.k] = Math.max(0, Math.min(30, v[d.k] + Number(d.d))); v.factor = null; v.note = ''; v.editIdx = -1; render(); };
A.reset = () => Object.assign(S.v, { adults: S.r.adulti, kids: S.r.bambini, factor: null, note: '', editIdx: -1 }) && render();
A.edit = (d) => { const i = Number(d.i); S.v.editIdx = i; S.v.editVal = pretty(scaled().ings[i].q); S.afterRender = () => { const e = document.getElementById('editq'); if (e) { e.focus(); e.select(); } }; render(); };
A.editOk = () => {
  const r = S.r, v = S.v, ig = r.ingredienti[v.editIdx], val = num(document.getElementById('editq').value);
  if (!ig || !(val > 0)) return;
  const f = val / num(ig.quantita), B = basePortions(r), P = f * B, ap = approx(P);
  Object.assign(v, { factor: f, adults: ap.a, kids: ap.k, editIdx: -1,
    note: 'Con ' + pretty(val) + ' ' + unitLabel(val, ig.unita) + ' di ' + ig.nome.toLowerCase() + ' cucini per ' + pretty(P, 2) + ' porzioni: arrotondato a ' + serves(ap.a, ap.k) + '. Gli ingredienti seguono la quantità che hai indicato.' });
  render();
};
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'editq') A.editOk(); if (e.key === 'Enter' && e.target.id === 'code') A.login(); });
A.vote = async (d) => {
  const n = Number(d.n), v = S.v, r = S.r;
  v.myVote = n; store.set('zio-voto-' + r.id, String(n)); render();
  try { const res = await api.post({ azione: 'vota', id: r.id, voto: n, dispositivo: device() }); r.media = res.media; r.voti = res.voti; render(); } catch (e) {}
};
A.share = () => { S.v.share = true; S.v.copied = false; render(); };
A.closeShare = (d, el) => { S.v.share = false; render(); };
A.copy = async () => { try { await navigator.clipboard.writeText(shareUrl(S.r.id)); } catch (e) {} S.v.copied = true; render(); };
A.nativeShare = async () => {
  const url = shareUrl(S.r.id);
  if (navigator.share) { try { await navigator.share({ title: S.r.nome + ' · Le ricette di Zio Ste', text: 'Ti mando una ricetta di Zio Ste:', url }); return; } catch (e) { return; } }
  A.copy();
};

/* ---------- PDF: pagine A4 misurate davvero, con intestazione e numero ---------- */
A.pdf = () => {
  const r = S.r, v = S.v, sc = scaled(), t = timing(r.passaggi), tools = toolList(r);
  const head = `<div class="page-h"><img src="${IMG.logo}" alt=""><div style="flex:1"><div style="font-size:10pt;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:#a4532e">Le ricette di Zio Ste</div>
    <div style="font:400 20pt Anton,Impact,sans-serif;text-transform:uppercase">${esc(r.nome)}</div></div>
    <div style="font-size:10.5pt;font-weight:600;text-align:right">Per ${esc(serves(v.adults, v.kids))}<br>${fmt(t.total)}</div></div>`;
  const blocks = [];
  if (r.ricordo) blocks.push(`<p style="font-style:italic;font-size:12pt;line-height:1.5;color:#4f4a42;border-left:1.4mm solid #d4a96f;padding-left:5mm">“${esc(r.ricordo)}”</p>`);
  if (tools.length) blocks.push(`<div style="display:flex;align-items:center;gap:4mm;flex-wrap:wrap;background:#f4efe4;border-radius:3mm;padding:3mm 5mm"><span style="font:400 13pt Anton,Impact,sans-serif;text-transform:uppercase">Ti servirà</span>${tools.map((x) => `<span style="display:inline-flex;align-items:center;gap:2mm;font-size:11pt;font-weight:600"><img src="${x.icon}" style="width:7mm;height:7mm" alt="">${esc(x.label)}</span>`).join('')}</div>`);
  blocks.push(`<div><h3>Ingredienti</h3><div style="display:grid;grid-template-columns:1fr 1fr;column-gap:10mm;margin-top:2mm">${sc.ings.map((ig) => `<div style="display:flex;align-items:center;gap:3mm;font-size:11.5pt;border-bottom:.4mm dashed #c9bfae;padding:1.6mm 0">${ingIcon(ig.nome, 26)}<span style="flex:1">${esc(ig.nome)}</span><b>${esc(ig.amount)}</b></div>`).join('')}</div></div>`);
  r.passaggi.forEach((s, i) => blocks.push(`${i === 0 ? '<h3 style="margin-bottom:3mm">Procedimento</h3>' : ''}<div style="display:flex;gap:5mm"><span style="width:11mm;height:11mm;border-radius:50%;background:#1c1b1a;color:#fff;flex:none;display:flex;align-items:center;justify-content:center;font:400 13pt Anton,Impact,sans-serif">${i + 1}</span>
    <div style="flex:1"><div style="display:flex;gap:3mm;align-items:baseline"><span style="flex:1;font:400 13pt Anton,Impact,sans-serif;text-transform:uppercase">${esc(s.titolo)}</span><b style="font-size:11pt">${fmt(s.durata)}</b></div>
    ${s.descrizione ? `<p style="font-size:11.5pt;line-height:1.5;margin-top:1mm">${esc(s.descrizione)}</p>` : ''}<p style="font-size:9.5pt;color:#4f4a42;margin-top:1mm">${esc(stepWhen(r, i, t))}</p></div></div>`));
  if (r.consigliRealizzazione || r.consigliConservazione) blocks.push(`<div style="border:.6mm solid #1c1b1a;border-radius:3mm;padding:5mm 6mm;display:flex;flex-direction:column;gap:2.5mm"><h3>I consigli di Zio Ste</h3>
    ${r.consigliRealizzazione ? `<p style="font-size:11.5pt;line-height:1.5"><b>Realizzazione.</b> ${esc(r.consigliRealizzazione)}</p>` : ''}${r.consigliConservazione ? `<p style="font-size:11.5pt;line-height:1.5"><b>Conservazione.</b> ${esc(r.consigliConservazione)}</p>` : ''}</div>`);
  // misura
  const m = document.getElementById('measure');
  m.innerHTML = `<div class="page">${head}<div class="page-body" id="mbody"></div><div class="page-f">x</div></div>`;
  const body = document.getElementById('mbody'), room = body.clientHeight, gap = parseFloat(getComputedStyle(body).rowGap) || 26;
  const heights = blocks.map((b) => { body.innerHTML = '<div>' + b + '</div>'; return body.firstElementChild.getBoundingClientRect().height; });
  const pages = []; let cur = [], used = 0;
  blocks.forEach((b, i) => { const h = heights[i]; if (cur.length && used + h > room) { pages.push(cur); cur = []; used = 0; } cur.push(b); used += h + gap; });
  if (cur.length) pages.push(cur);
  m.innerHTML = '';
  document.getElementById('print').innerHTML = pages.map((p, i) => `<div class="page">${head}<div class="page-body">${p.map((b) => '<div>' + b + '</div>').join('')}</div>
    <div class="page-f"><span style="flex:1">Le ricette di Zio Ste · ${esc(r.nome)}</span><b style="color:#1c1b1a">Pagina ${i + 1} di ${pages.length}</b></div></div>`).join('');
  const imgs = [...document.querySelectorAll('#print img')];
  Promise.all(imgs.map((im) => im.complete ? 1 : new Promise((ok) => { im.onload = im.onerror = ok; }))).then(() => setTimeout(() => window.print(), 100));
};

/* ================= CARICA UNA NUOVA RICETTA ================= */
function newWizard() {
  S.w = { screen: 'info', name: '', memory: '', adults: 0, kids: 0, equip: [], custom: [], other: '', ings: [], ingName: '', ingQty: '', ingUnit: 'g', ingOther: '',
    steps: [], stTitle: '', stDur: '', stDesc: '', justSaved: '', when: null, offset: '', tipsMake: '', tipsKeep: '', video: '', err: '', saving: false, savedId: '' };
}
S.w = null;
const WPH = { info: 0, ingr: 1, ingrAsk: 1, step: 2, when: 2, next: 2, tips: 3, done: 4, saved: 4 };
function vNew() {
  const w = S.w, ph = WPH[w.screen], t = timing(w.steps.map((s) => ({ durata: s.dur, quando: s.rel, dopo: s.offset })));
  const phases = ['Ricetta', 'Ingredienti', 'Procedimento', 'Consigli'].map((l, i) => `<div class="phase ${i < ph ? 'done' : i === ph ? 'now' : ''}"><i></i>${l}</div>`).join('');
  const extra = `<div class="row" style="align-items:flex-start"><div class="phases" style="flex:1">${phases}</div><span class="pill ink" style="padding:3px 9px;font-size:12px">${SVG.clock('#d4a96f', 14)} ${fmt(t.total)}</span></div>`;
  return `<div class="wrap">${header('Nuova ricetta', '', '#/', extra)}<main class="main">${w.err ? errorBox(w.err) : ''}${wScreen(w, t)}</main><div class="oakbar"></div></div>`;
}
const fld = (id, label, model, ph, extra = '') => `<div class="field"><label class="lbl" for="${id}">${label}</label><input id="${id}" class="fld" data-m="${model}" value="${esc(S.w[model.split('.')[1]])}" placeholder="${ph}" ${extra}></div>`;
const area = (id, label, model, ph, rows) => `<div class="field"><label class="lbl" for="${id}">${label}</label><textarea id="${id}" class="fld lined" rows="${rows}" data-m="${model}" placeholder="${ph}">${esc(S.w[model.split('.')[1]])}</textarea></div>`;
function wScreen(w, t) {
  const h2 = (s) => `<h2 class="h2" style="font-size:24px">${s}</h2>`;
  const ingList = w.ings.length ? `<div class="card ings">${w.ings.map((ig, i) => `<div class="ing">${ingIcon(ig.nome, 28)}<span style="flex:1;font-weight:600">${esc(ig.nome)}</span><span class="muted">${esc(amount(ig.quantita, ig.unita))}</span><button class="icon-btn plain" data-a="wDelIng" data-i="${i}" aria-label="Rimuovi ${esc(ig.nome)}">${SVG.x('#8b7f6a')}</button></div>`).join('')}</div>` : '';
  const stepList = w.steps.length ? w.steps.map((s, i) => `<div class="card" style="border-left:7px solid #a4532e;border-radius:6px;padding:10px 12px"><div class="row" style="align-items:baseline"><span class="anton" style="flex:1;font-size:17px">${i + 1}. ${esc(s.title)}</span><b class="small">${fmt(s.dur)}</b></div>
    <span class="small muted">${i === 0 ? 'Si parte da qui' : !s.rel ? 'In attesa di indicare quando farlo' : s.rel === 'durante' ? 'Durante il passaggio ' + i + ', dopo ' + s.offset + ' min' : 'In seguito al passaggio ' + i}</span></div>`).join('') : '';
  switch (w.screen) {
    case 'info': return `${h2('1 · La ricetta')}
      ${fld('w-name', 'Nome della ricetta', 'w.name', 'Es. Il sugo della domenica')}
      <fieldset class="card people" style="margin:0"><legend class="lbl" style="padding:0 6px">Per quante persone</legend>
        ${[['adults', 'Adulti', 'Dai 12 anni in su', SVG.adult], ['kids', 'Bambini', 'Fino a 11 anni', SVG.child]].map(([k, l, s, ic]) => `<div class="prow"><span class="pic">${ic}</span><span style="flex:1;display:flex;flex-direction:column"><span class="anton" style="font-size:18px">${l}</span><span class="small muted">${s}</span></span>
        <button class="icon-btn" data-a="wPpl" data-k="${k}" data-d="-1" ${w[k] === 0 ? 'disabled' : ''} aria-label="Togli ${l.toLowerCase()}">${SVG.minus}</button><span class="count">${w[k]}</span>
        <button class="icon-btn green" data-a="wPpl" data-k="${k}" data-d="1" aria-label="Aggiungi ${l.toLowerCase()}">${SVG.plus}</button></div>`).join('')}</fieldset>
      <fieldset class="card" style="margin:0;padding:6px 12px 12px;display:flex;flex-direction:column;gap:10px"><legend class="lbl" style="padding:0 6px">Serve qualche strumento particolare?</legend>
        <span class="small muted">Così chi la segue lo sa subito. Lascia vuoto se basta una cucina normale.</span>
        <div class="grid2">${Object.keys(EQUIP).map((id) => `<button class="tool-chip${w.equip.includes(id) ? ' on' : ''}" data-a="wTool" data-id="${id}" aria-pressed="${w.equip.includes(id)}"><span class="ti"><img src="${icon(id)}" alt=""></span>${EQUIP[id]}</button>`).join('')}</div>
        ${w.custom.map((n, i) => `<div class="tool-chip on" style="cursor:default"><span class="ti"><img src="${icon('')}" alt=""></span><span style="flex:1">${esc(n)}</span><button class="icon-btn plain" data-a="wDelTool" data-i="${i}" aria-label="Togli ${esc(n)}" style="color:#f6f0e4">${SVG.x('#f6f0e4')}</button></div>`).join('')}
        <div class="row" style="align-items:flex-end;gap:8px"><div class="field" style="flex:1"><label class="lbl" for="w-other" style="font-size:13px">Altro</label><input id="w-other" class="fld" data-m="w.other" value="${esc(w.other)}" placeholder="Es. stampo per crostata"></div>
        <button class="btn" data-a="wAddTool" style="width:auto;min-height:48px;background:#1c1b1a;color:#f6f0e4;font-size:15px">Aggiungi</button></div>
      </fieldset>
      ${area('w-mem', 'Il ricordo che me la fa amare', 'w.memory', "Chi te l'ha insegnata, dove, quando…", 5)}
      ${fld('w-video', 'Video (facoltativo, link YouTube)', 'w.video', 'https://youtu.be/…', 'inputmode="url" autocapitalize="off"')}
      <button class="btn primary" data-a="wInfoOk">Avanti: ingredienti</button>`;
    case 'ingr': {
      const text = w.ingQty.trim() && !isNum(w.ingQty);
      return `${ingList}${h2('2 · Ingrediente n. ' + (w.ings.length + 1))}
      ${fld('w-in', 'Nome ingrediente', 'w.ingName', 'Es. Passata di pomodoro')}
      ${fld('w-iq', 'Quantità', 'w.ingQty', 'Es. 500, oppure q.b., un pizzico', 'data-on="wQty"')}
      <p id="w-qtext" class="small muted" style="margin:0;background:#ece4d3;border-radius:6px;padding:8px 10px;${text ? '' : 'display:none'}">Quantità a parole: l'unità di misura non serve.</p>
      <div id="w-units" class="field" style="${text ? 'display:none' : ''}"><span class="lbl">Unità di misura</span>
        <div class="grid2" role="group" aria-label="Unità di misura">${[['g', 'grammi'], ['ml', 'ml'], ['cucchiaio', 'cucchiaio'], ['altro', 'altro…']].map(([id, l]) => `<button class="seg${w.ingUnit === id ? ' on' : ''}" data-a="wUnit" data-u="${id}" aria-pressed="${w.ingUnit === id}">${l}</button>`).join('')}</div>
        ${w.ingUnit === 'altro' ? fld('w-iu', 'Nuova unità di misura', 'w.ingOther', 'Es. spicchi, foglie, bicchiere') : ''}</div>
      <button class="btn primary" data-a="wSaveIng">Conferma ingrediente</button>
      ${w.ings.length ? `<button class="btn secondary" data-a="wGo" data-s="ingrAsk" style="font-size:15px;min-height:46px">Ho finito gli ingredienti</button>` : ''}`;
    }
    case 'ingrAsk': { const l = w.ings[w.ings.length - 1];
      return `${ingList}<div class="card" style="padding:18px;display:flex;flex-direction:column;gap:14px"><p style="margin:0;font-weight:600;font-size:16px">${SVG.check('#3b4a47', 20)} Aggiunto: ${esc(l.nome)}, ${esc(amount(l.quantita, l.unita))}</p>
      <p style="margin:0">Vuoi aggiungere un altro ingrediente o passare al procedimento?</p>
      <button class="btn secondary" data-a="wGo" data-s="ingr">+ Aggiungi un altro</button><button class="btn primary" data-a="wGo" data-s="step">Passa al procedimento</button></div>`; }
    case 'step': return `${stepList}${h2('3 · Passaggio n. ' + (w.steps.length + 1))}
      ${w.justSaved ? `<p class="notice">Salvato: ${esc(w.justSaved)}. Ora il passaggio successivo.</p>` : ''}
      ${fld('w-st', 'Titolo del passaggio', 'w.stTitle', 'Es. Metti a cuocere il sugo')}
      ${fld('w-sd', 'Durata (minuti)', 'w.stDur', 'Es. 30', 'inputmode="numeric"')}
      <p class="small muted" style="margin:-6px 0 0;line-height:1.4">È il tempo del timer in modalità cucina: quanto dura questa azione o cottura prima di passare al passaggio successivo. Ricordalo anche nella descrizione, per esempio "cuoci per 8 minuti, quelli del timer".</p>
      ${area('w-sx', 'Descrizione', 'w.stDesc', 'Cosa fare, come capire quando è pronto…', 4)}
      <button class="btn primary" data-a="wSaveStep">Salva passaggio ${w.steps.length + 1}</button>
      ${w.steps.length ? `<button class="btn secondary" data-a="wGo" data-s="tips" style="font-size:15px;min-height:46px">Non ci sono altri passaggi</button>` : ''}`;
    case 'when': { const n = w.steps.length, prev = w.steps[n - 2];
      return `${stepList}${h2('Quando si fa il passaggio ' + n + '?')}
      ${[['dopo', 'In seguito al precedente', 'Inizia quando il passaggio ' + (n - 1) + ' è finito'], ['durante', 'Durante il precedente', 'Lo fai mentre il passaggio ' + (n - 1) + ' è in corso']].map(([id, l, s]) => `<button class="when${w.when === id ? ' on' : ''}" data-a="wWhen" data-v="${id}" aria-pressed="${w.when === id}"><span class="radio"></span><span><span class="anton" style="font-size:18px;display:block">${l}</span><span class="small">${s}</span></span></button>`).join('')}
      ${w.when === 'durante' ? `${fld('w-off', "Dopo quanti minuti dall'inizio del passaggio " + (n - 1) + ' posso iniziare?', 'w.offset', 'Es. 5', 'inputmode="numeric"')}
        ${num(w.offset) >= prev.dur ? `<span class="small" style="color:#8a3a1c;font-weight:600">Il passaggio ${n - 1} dura ${prev.dur} min: così inizi a passaggio finito. Forse è "in seguito"?</span>` : ''}` : ''}
      <button class="btn primary" data-a="wWhenOk">Conferma</button>`; }
    case 'next': return `${stepList}<div class="card" style="padding:18px;display:flex;flex-direction:column;gap:14px"><p style="margin:0;font-weight:600">Passaggio salvato. Tempo totale finora: ${fmt(t.total)}.</p>
      <p style="margin:0">Vuoi aggiungere un nuovo passaggio o la ricetta è conclusa?</p>
      <button class="btn secondary" data-a="wGo" data-s="step">+ Nuovo passaggio</button><button class="btn primary" data-a="wGo" data-s="tips">La ricetta è conclusa</button></div>`;
    case 'tips': return `${h2('4 · I consigli di Zio Ste')}
      ${area('w-tm', 'Consigli per la realizzazione', 'w.tipsMake', 'Trucchi, errori da evitare, varianti…', 4)}
      ${area('w-tk', 'Consigli per la conservazione', 'w.tipsKeep', 'Frigo, freezer, per quanti giorni…', 4)}
      <button class="btn primary" data-a="wGo" data-s="done">Vedi il riepilogo</button>`;
    case 'done': return `<div class="badge-card" style="padding:20px 18px;display:flex;flex-direction:column;gap:14px">
      <div style="text-align:center"><span class="kicker">Le ricette di Zio Ste</span><h2 class="anton" style="margin:4px 0;font-size:28px;line-height:1.1">${esc(w.name)}</h2>
      <span class="pill ink">${SVG.clock()} Tempo totale ${fmt(t.total)}</span><div class="small" style="font-weight:600;color:#3b4a47;margin-top:6px">Per ${serves(w.adults, w.kids)}</div></div>
      ${w.memory ? `<p style="margin:0;font-style:italic;font-size:14px;color:#4f4a42;border-left:3px solid #d4a96f;padding-left:10px">“${esc(w.memory)}”</p>` : ''}
      ${w.equip.length + w.custom.length ? `<div><h3 class="anton" style="margin:0 0 6px;font-size:17px">Ti servirà</h3><div class="row" style="flex-wrap:wrap;gap:6px">${w.equip.map((id) => `<span class="tag"><img src="${icon(id)}" alt="">${EQUIP[id]}</span>`).concat(w.custom.map((n) => `<span class="tag"><img src="${icon('')}" alt="">${esc(n)}</span>`)).join('')}</div></div>` : ''}
      <div><h3 class="anton" style="margin:0 0 6px;font-size:17px">Ingredienti</h3>${w.ings.map((ig) => `<div class="row small" style="border-bottom:1px dashed #d8cdb7;padding:4px 0;gap:8px">${ingIcon(ig.nome, 24)}<span style="flex:1">${esc(ig.nome)}</span><b>${esc(amount(ig.quantita, ig.unita))}</b></div>`).join('')}</div>
      <div><h3 class="anton" style="margin:0 0 6px;font-size:17px">Linea del tempo</h3>${w.steps.map((s, i) => `<div style="margin-bottom:6px"><span class="small" style="font-weight:600">${i + 1}. ${esc(s.title)} · dal min ${t.out[i].start} al ${t.out[i].end}</span>
        <div class="bar"><span style="left:${(t.out[i].start / (t.total || 1) * 100).toFixed(2)}%;width:${Math.max(2, (t.out[i].end - t.out[i].start) / (t.total || 1) * 100).toFixed(2)}%;background:${['#a4532e', '#3b4a47', '#d4a96f', '#8b7f6a'][i % 4]}"></span></div></div>`).join('')}</div>
      ${w.tipsMake ? `<div><h3 class="anton" style="margin:0 0 4px;font-size:17px">Consigli</h3><p style="margin:0;font-size:14px;white-space:pre-line">${esc(w.tipsMake)}</p></div>` : ''}
      ${w.tipsKeep ? `<div><h3 class="anton" style="margin:0 0 4px;font-size:17px">Conservazione</h3><p style="margin:0;font-size:14px;white-space:pre-line">${esc(w.tipsKeep)}</p></div>` : ''}
      </div><button class="btn primary" data-a="wSave" ${w.saving ? 'disabled' : ''}>${w.saving ? 'Salvo…' : 'Salva la ricetta'}</button>`;
    case 'saved': return `<div class="badge-card" style="padding:24px 18px;display:flex;flex-direction:column;gap:14px;align-items:center;text-align:center">
      <img src="${IMG.stef}" alt="" style="width:88px;height:88px;border-radius:50%;border:2px solid #1c1b1a"><h2 class="anton" style="margin:0;font-size:26px">Ricetta salvata!</h2>
      <p style="margin:0">È nel foglio ricette ed è pronta da seguire e condividere.</p>
      <a class="btn primary" href="#/ricetta/${encodeURIComponent(w.savedId)}">Apri la ricetta</a><a class="btn secondary" href="#/">Torna alla home</a></div>`;
  }
  return '';
}
const W = () => S.w;
const wErr = (m) => { W().err = m; render(); window.scrollTo(0, 0); };
A.wGo = (d) => { Object.assign(W(), { screen: d.s, err: '', justSaved: d.s === 'step' ? '' : W().justSaved }); render(); window.scrollTo(0, 0); };
A.wPpl = (d) => { const w = W(); w[d.k] = Math.max(0, w[d.k] + Number(d.d)); render(); };
A.wTool = (d) => { const w = W(); w.equip = w.equip.includes(d.id) ? w.equip.filter((x) => x !== d.id) : w.equip.concat([d.id]); render(); };
A.wAddTool = () => { const w = W(), v = w.other.trim(); if (v) { w.custom.push(v); w.other = ''; render(); } };
A.wDelTool = (d) => { W().custom.splice(Number(d.i), 1); render(); };
A.wInfoOk = () => { const w = W(); if (!w.name.trim()) return wErr('Scrivi il nome della ricetta.'); if (w.adults + w.kids === 0) return wErr('Indica per quante persone è la ricetta.'); A.wGo({ s: 'ingr' }); };
A.wQty = () => { const w = W(), text = w.ingQty.trim() && !isNum(w.ingQty); document.getElementById('w-qtext').style.display = text ? '' : 'none'; document.getElementById('w-units').style.display = text ? 'none' : ''; };
A.wUnit = (d) => { W().ingUnit = d.u; render(); };
A.wSaveIng = () => {
  const w = W(); const n = isNum(w.ingQty);
  if (!w.ingName.trim() || !w.ingQty.trim()) return wErr('Scrivi nome e quantità.');
  if (n && w.ingUnit === 'altro' && !w.ingOther.trim()) return wErr("Scrivi l'unità di misura.");
  w.ings.push({ nome: w.ingName.trim(), quantita: w.ingQty.trim(), unita: n ? (w.ingUnit === 'altro' ? w.ingOther.trim() : w.ingUnit) : '' });
  Object.assign(w, { ingName: '', ingQty: '', ingOther: '' });
  A.wGo({ s: 'ingrAsk' });
};
A.wDelIng = (d) => { W().ings.splice(Number(d.i), 1); render(); };
A.wSaveStep = () => {
  const w = W(), dur = num(w.stDur);
  if (!w.stTitle.trim() || !(dur > 0)) return wErr('Scrivi titolo e durata in minuti.');
  w.steps.push({ title: w.stTitle.trim(), dur: Math.round(dur), desc: w.stDesc.trim(), rel: null, offset: 0 });
  Object.assign(w, { stTitle: '', stDur: '', stDesc: '', err: '' });
  if (w.steps.length === 1) { w.justSaved = '1. ' + w.steps[0].title; render(); window.scrollTo(0, 0); }
  else { Object.assign(w, { screen: 'when', when: null, offset: '', justSaved: '' }); render(); window.scrollTo(0, 0); }
};
A.wWhen = (d) => { W().when = d.v; render(); };
A.wWhenOk = () => {
  const w = W(); if (!w.when) return wErr('Scegli quando si fa il passaggio.');
  const off = num(w.offset); if (w.when === 'durante' && !(off >= 0)) return wErr('Indica dopo quanti minuti puoi iniziare.');
  Object.assign(w.steps[w.steps.length - 1], { rel: w.when, offset: w.when === 'durante' ? Math.round(off) : 0 });
  A.wGo({ s: 'next' });
};
A.wSave = async () => {
  const w = W(); w.saving = true; render();
  try {
    const res = await api.post({ azione: 'salva', codice: codice(), ricetta: {
      nome: w.name.trim(), ricordo: w.memory.trim(), adulti: w.adults, bambini: w.kids, strumenti: w.equip, strumentiAltro: w.custom,
      consigliRealizzazione: w.tipsMake.trim(), consigliConservazione: w.tipsKeep.trim(), video: w.video.trim(),
      ingredienti: w.ings, passaggi: w.steps.map((s) => ({ titolo: s.title, durata: s.dur, descrizione: s.desc, quando: s.rel || 'dopo', dopo: s.offset })) } });
    Object.assign(w, { saving: false, savedId: res.id, screen: 'saved', err: '' }); S.top = null; S.list = null;
  } catch (e) { w.saving = false; w.err = 'Non sono riuscito a salvare: ' + e.message + '. Riprova tra poco.'; }
  render();
};

/* ================= MODALITÀ CUCINA ================= */
const STOP = ['di', 'del', 'della', 'dello', 'con', 'extravergine', 'pelate', 'pelati', 'surgelati', 'surgelate', 'intero', 'fresco', 'fresca'];
function ingStem(nome) {
  const w = norm(nome).replace(/\(.*?\)/g, ' ').split(/[^a-z]+/).filter((x) => x.length >= 3 && !STOP.includes(x))[0] || '';
  return w.length > 4 ? w.slice(0, -1) : w.replace(/[aeiou]$/, '');
}
function stepIngs(r, i, f) {
  const s = r.passaggi[i], words = norm(s.titolo + ' ' + (s.descrizione || '')).split(/[^a-z]+/);
  return r.ingredienti.filter((ig) => {
    const st = ingStem(ig.nome); if (!st) return false;
    return words.some((w) => st.length >= 4 ? w.startsWith(st) : (w === st || (w.length === st.length + 1 && w.startsWith(st) && /[aeiou]$/.test(w))));
  }).map((ig) => {
    if (!isNum(ig.quantita)) return { nome: ig.nome, amount: ig.quantita };
    const q = roundQty(num(ig.quantita) * f, ig.unita);
    return { nome: ig.nome, amount: pretty(q) + (ig.unita ? ' ' + unitLabel(q, ig.unita) : '') };
  });
}
function ingTags(i, small) {
  const l = stepIngs(C.r, i, C.factor);
  if (!l.length) return '';
  return `<div style="display:flex;flex-direction:column;gap:5px"><span class="small muted" style="font-weight:700;letter-spacing:1px;text-transform:uppercase;font-size:10.5px">Ingredienti di questo passaggio</span>
    <div class="row" style="flex-wrap:wrap;gap:6px">${l.map((x) => `<span class="tag" style="padding:2px 10px 2px 3px;font-size:${small ? 12 : 13}px;font-weight:500">${ingIcon(x.nome, small ? 22 : 26)}<b>${esc(x.amount)}</b>&nbsp;${esc(x.nome)}</span>`).join('')}</div></div>`;
}
let C = null;
const cookActive = (id) => !!(C && C.started && C.r.id === id && !C.run.every(over));
async function openCook(id) {
  if (C && C.r.id === id) { S.route = 'cucina'; S.err = ''; C.sig = ''; return render(); }
  if (C && C.started && !C.run.every(over) && !confirm('Stai già cucinando "' + C.r.nome + '". Vuoi chiudere quei timer e iniziare questa ricetta?')) { location.hash = '#/cucina/' + encodeURIComponent(C.r.id); return; }
  stopCook();
  S.route = 'cucina'; C = null; S.err = ''; render();
  let saved = null; try { saved = JSON.parse(store.get('zio-cook-' + id, 'null')); } catch (e) {}
  try { const r = await api.get({ azione: 'ricetta', id }); C = { r, factor: saved && saved.f > 0 ? saved.f : 1, ppl: saved ? serves(saved.a, saved.k) : serves(r.adulti, r.bambini), open: [], started: false, fast: false, clock: 0, focus: null, focusKey: '', mode: 'steps',
    run: r.passaggi.map(() => ({ status: 'idle', el: 0, extra: 0, alerted: false, muted: false })), last: Date.now(), beep: {}, sig: '' }; }
  catch (e) { S.err = 'Non riesco a leggere la ricetta.'; }
  render();
}
function stopCook() { if (C && C.timer) clearInterval(C.timer); try { C && C.lock && C.lock.release(); } catch (e) {} if (C) C.timer = null; }
const over = (r) => r.status === 'done' || r.status === 'skipped';
function ready(i) { const st = C.r.passaggi, run = C.run; if (i === 0) return true; const s = st[i], p = run[i - 1]; if (s.quando === 'durante') return over(p) || (p.status === 'running' && p.el >= s.dopo * 60); return over(p); }
function cookModel() {
  const st = C.r.passaggi, run = C.run;
  const active = st.map((_, i) => i).filter((i) => !over(run[i]) && (run[i].status === 'running' || ready(i)));
  const key = active.join(',');
  let focus = active.length ? active[active.length - 1] : null;
  if (C.focus != null && C.focusKey === key && active.includes(C.focus)) focus = C.focus;
  const rem = (i) => st[i].durata * 60 + run[i].extra - run[i].el;
  const minis = active.filter((i) => i !== focus && run[i].status === 'running');
  let up = null;
  for (let i = 1; i < st.length; i++) if (run[i].status === 'idle' && !ready(i) && st[i].quando === 'durante' && run[i - 1].status === 'running') { up = i; break; }
  const running = run.filter((r) => r.status === 'running').length;
  const open = C.open.filter((i) => !active.includes(i) && run[i].status === 'idle');
  const windows = (focus != null ? 1 : 0) + minis.length + open.length;
  const lvl = windows >= 4 ? 2 : windows === 3 ? 1 : 0;
  const finished = C.started && run.every(over);
  const sig = [C.started, finished, key, focus, minis.join('.'), open.join('.'), up, lvl, C.mode, C.fast, run.map((r, i) => r.status + (r.status === 'running' && rem(i) < 0 ? 'O' : '') + (r.muted ? 'M' : '')).join('|')].join(';');
  return { st, run, active, key, focus, rem, minis, open, windows, up, running, lvl, finished, sig };
}
const DENS = [
  { pad: '16px 16px 18px', gap: 12, title: 27, ring: 210, time: 52, sub: 12.5, desc: 17, btn: 62, clamp: '' },
  { pad: '12px 14px 14px', gap: 9, title: 22, ring: 150, time: 38, sub: 11.5, desc: 15, btn: 52, clamp: '' },
  { pad: '10px 12px 12px', gap: 7, title: 19, ring: 108, time: 27, sub: 10, desc: 14, btn: 46, clamp: 'display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;' }
];
function ytId(u) { const m = String(u || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : ''; }
function vCook() {
  if (S.err) return `<div class="wrap">${header('Modalità cucina', '', '#/')}<main class="main">${errorBox(S.err)}</main></div>`;
  if (!C) return `<div class="wrap">${header('Modalità cucina', '', '#/')}<main class="main">${loading()}</main></div>`;
  const M = cookModel(); C.sig = M.sig;
  const r = C.r, t = timing(r.passaggi), done = M.run.filter(over).length, tools = toolList(r), d = DENS[M.lvl];
  const hasVideo = !!r.video, vid = ytId(r.video);
  const extra = `<div class="row" style="gap:8px"><span class="pill ink" style="padding:4px 10px;font-size:12.5px">${SVG.clock('#d4a96f', 14)} <span id="c-clock">${C.started ? mm(C.clock) : fmt(t.total)}</span></span>
    <span class="small" style="flex:1;font-weight:600;color:#3b4a47">${C.started ? done + ' di ' + M.st.length + ' passaggi fatti' : 'Tempo previsto'}</span>
    <button class="chip" data-a="cFast" aria-pressed="${C.fast}" style="border-style:dashed;${C.fast ? 'background:#1c1b1a;color:#f6f0e4' : 'background:transparent'}">${C.fast ? 'Prova veloce: 1 min = 1 s' : 'Prova veloce'}</button></div>`;
  let body = '';
  if (hasVideo) body += `<div class="card" style="display:grid;grid-template-columns:1fr 1fr;border-radius:24px;padding:3px" role="group" aria-label="Come vuoi cucinare">${[['steps', 'Passo passo'], ['video', 'Segui il video']].map(([id, l]) => `<button class="chip${C.mode === id ? ' on' : ''}" style="border:0;min-height:40px;border-radius:20px" data-a="cMode" data-m="${id}">${l}</button>`).join('')}</div>`;
  if (hasVideo && C.mode === 'video') {
    body += vid ? `<div style="aspect-ratio:16/9;border:2px solid #1c1b1a;border-radius:10px;overflow:hidden;background:#1e2322"><iframe src="https://www.youtube-nocookie.com/embed/${vid}" title="Video della ricetta" style="width:100%;height:100%;border:0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`
      : `<a class="btn secondary" href="${esc(r.video)}" target="_blank" rel="noopener">Apri il video</a>`;
    body += `<span class="anton" style="font-size:16px">Capitoli</span>` + t.out.map((x, i) => `<div class="card row" style="padding:10px 12px;border-width:1.5px;border-radius:6px;font-size:14px"><b style="color:#a4532e;width:42px">${mm(x.start * 60).slice(0, 5)}</b><span style="flex:1;font-weight:600">${i + 1}. ${esc(M.st[i].titolo)}</span></div>`).join('');
  } else if (!C.started) {
    body += `<div class="badge-card" style="padding:22px 18px;display:flex;flex-direction:column;gap:14px;align-items:center;text-align:center">
      <img src="${IMG.stef}" alt="" style="width:84px;height:84px;border-radius:50%;border:2px solid #1c1b1a"><h2 class="anton" style="margin:0;font-size:28px">Pronti a cucinare?</h2>
      <p style="margin:0;font-size:15px;line-height:1.5">${M.st.length} passaggi · circa ${fmt(t.total)}. I timer partono quando lo dici tu, e se due cose vanno fatte insieme le vedi entrambe.</p>
      ${tools.length ? `<div class="row" style="flex-wrap:wrap;justify-content:center;gap:6px">${tools.map((x) => `<span class="tag"><img src="${x.icon}" alt="">${esc(x.label)}</span>`).join('')}</div>` : ''}
      <button class="btn primary" data-a="cBegin" style="min-height:60px;font-size:20px">Si comincia!</button></div>`;
  } else if (M.finished) {
    body += `<div class="badge-card" style="padding:24px 18px;display:flex;flex-direction:column;gap:12px;align-items:center;text-align:center">
      <img src="${IMG.stef}" alt="" style="width:92px;height:92px;border-radius:50%;border:2px solid #1c1b1a"><h2 class="anton" style="margin:0;font-size:30px">Buon appetito!</h2>
      <p style="margin:0">Ci hai messo <b>${mm(C.clock)}</b> (previsti ${fmt(t.total)}).</p>
      <a class="btn primary" href="#/ricetta/${encodeURIComponent(r.id)}">Dai il tuo voto in Stefanini</a></div>`;
  } else {
    body += `<a class="btn secondary" href="#/ricetta/${encodeURIComponent(r.id)}" style="min-height:46px;font-size:15px">Vedi la ricetta completa · i timer continuano</a>`;
    if (M.lvl) body += `<p role="status" class="row" style="margin:0;background:#1c1b1a;color:#f6f0e4;border-radius:8px;padding:7px 10px;font-size:12.5px;font-weight:600;gap:8px">${M.windows} riquadri aperti: li ho rimpiccioliti per farli stare tutti</p>`;
    if (M.minis.length) body += `<div style="display:flex;flex-direction:column;gap:6px"><span class="small muted" style="font-weight:700;letter-spacing:1.5px;text-transform:uppercase;font-size:11.5px">Intanto va avanti · ${M.minis.length}</span>
      <div class="minis${M.minis.length >= 2 ? ' two' : ''}">${M.minis.map((i) => { const re = M.rem(i), o = re < 0; return `<div class="mini${o ? ' over' : ''}">
        <button class="go" data-a="cFocus" data-i="${i}" aria-label="Apri il passaggio ${i + 1}"><span class="tm" data-mt="${i}">${o ? '+' + mm(-re) : mm(re)}</span>
        <span style="display:flex;flex-direction:column;min-width:0"><span class="ell" style="font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:.8px">Passaggio ${i + 1}${o ? ' · scaduto' : ''}</span><span class="ell" style="font-weight:600;font-size:${M.minis.length >= 2 ? 12.5 : 14}px">${esc(M.st[i].titolo)}</span></span></button>
        <button class="icon-btn green" data-a="cDone" data-i="${i}" aria-label="Segna come fatto il passaggio ${i + 1}">${SVG.check()}</button></div>`; }).join('')}</div></div>`;
    if (M.focus != null) {
      const i = M.focus, s = M.st[i], ru = M.run[i], total = s.durata * 60 + ru.extra, re = M.rem(i), o = ru.status === 'running' && re < 0;
      const prog = ru.status === 'running' ? Math.min(1, ru.el / total) : 0;
      body += `<div class="card" style="border-radius:12px;padding:${d.pad};display:flex;flex-direction:column;gap:${d.gap}px;${o ? 'border-color:#b3261e;box-shadow:0 0 0 3px rgba(179,38,30,.25)' : ''}">
        <div class="row"><span class="kicker" style="flex:1;font-size:12px">Passaggio ${i + 1} di ${M.st.length}${s.quando === 'durante' && i > 0 ? ' · in contemporanea' : ''}</span><button class="icon-btn" style="border-width:1.5px" data-a="cSpeak" aria-label="Leggi il passaggio ad alta voce">${SVG.speaker}</button></div>
        <h2 class="anton" style="margin:0;font-size:${d.title}px;line-height:1.1">${esc(s.titolo)}</h2>
        <div style="position:relative;align-self:center;width:${d.ring}px;height:${d.ring}px">
          <svg width="${d.ring}" height="${d.ring}" viewBox="0 0 210 210" aria-hidden="true"><circle cx="105" cy="105" r="92" fill="none" stroke="#ece4d3" stroke-width="14"/>
          <circle id="c-ring" class="ring" cx="105" cy="105" r="92" fill="none" stroke="${o ? '#b3261e' : '#3b4a47'}" stroke-width="14" stroke-linecap="round" stroke-dasharray="578.05" stroke-dashoffset="${(578.05 * (1 - (o ? 1 : prog))).toFixed(1)}" ${ru.status === 'running' ? '' : 'stroke-opacity="0"'} transform="rotate(-90 105 105)"/></svg>
          <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px">
            ${o ? '<svg class="bell" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#b3261e" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>' : ''}
            <span id="c-time" role="timer" style="font:400 ${d.time}px/1.05 Anton,Impact,sans-serif;letter-spacing:1px;${o ? 'color:#b3261e' : ''}">${ru.status === 'running' ? (o ? '+' + mm(-re) : mm(re)) : mm(total)}</span>
            <span style="font-size:${d.sub}px;font-weight:600;color:#4f4a42;text-align:center">${ru.status === 'running' ? (o ? 'oltre il tempo consigliato' : 'tempo rimasto') : 'durata prevista'}</span></div></div>
        ${o ? `<div role="alert" class="row" style="background:#b3261e;color:#fff;border-radius:8px;padding:8px 8px 8px 12px"><span style="flex:1;font-size:14px;font-weight:600">Tempo consigliato superato</span>${ru.muted ? '' : '<button class="chip" style="background:#fff;color:#b3261e;border:0;min-height:40px" data-a="cMute">Silenzia</button>'}</div>` : ''}
        ${s.descrizione ? `<p style="margin:0;line-height:1.45;font-size:${d.desc}px;${d.clamp}">${esc(s.descrizione)}</p>` : ''}
        ${ingTags(i, M.lvl > 0)}
        ${ru.status === 'idle' ? `<div class="row"><button class="btn primary" data-a="cStart" style="flex:1;min-height:58px;font-size:19px">▶ Avvia il timer</button><button class="btn secondary" data-a="cSkip" style="width:auto;min-height:58px;font-size:15px">Salta</button></div>`
        : `<div style="display:grid;grid-template-columns:1fr 1.5fr 1fr;gap:8px"><button class="btn secondary" data-a="cMore" style="font-size:15px;flex-direction:column;gap:0;line-height:1.1;min-height:${d.btn}px" aria-label="Mi serve più tempo: aggiungi 5 minuti">+5 min<span style="font:600 10.5px Inter,sans-serif;text-transform:none;letter-spacing:0">più tempo</span></button>
          <button class="btn primary" data-a="cDone" data-i="${i}" style="font-size:19px;min-height:${d.btn}px">${SVG.check('#f6f0e4', 20)} Fatto</button><button class="btn secondary" data-a="cSkip" style="font-size:15px;min-height:${d.btn}px">Salta</button></div>`}
      </div>`;
    }
    M.open.forEach((i) => {
      const s = M.st[i];
      body += `<div class="card" style="border-radius:12px;border-style:dashed;background:#fbf8f1;padding:${d.pad};display:flex;flex-direction:column;gap:${d.gap}px">
        <div class="row"><span class="kicker" style="flex:1;font-size:12px;color:#3b4a47">Più avanti · passaggio ${i + 1} di ${M.st.length}</span>
          <button class="icon-btn" style="border-width:1.5px" data-a="cPeek" data-i="${i}" aria-label="Chiudi l'anteprima del passaggio ${i + 1}">${SVG.x()}</button></div>
        <div class="row" style="align-items:baseline"><h3 class="anton" style="margin:0;flex:1;font-size:${Math.max(17, d.title - 4)}px;line-height:1.1">${esc(s.titolo)}</h3><span class="pill ink" style="padding:3px 9px;font-size:12px">${SVG.clock('#d4a96f', 13)} ${fmt(s.durata)}</span></div>
        <span class="small muted" style="font-weight:600">${esc(stepWhen(C.r, i, timing(C.r.passaggi)))}</span>
        ${s.descrizione ? `<p style="margin:0;line-height:1.45;font-size:${Math.max(14, d.desc - 1)}px;${M.lvl ? 'display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;' : ''}">${esc(s.descrizione)}</p>` : ''}
        ${ingTags(i, true)}
        <button class="btn secondary" data-a="cStartNow" data-i="${i}" style="min-height:${Math.max(46, d.btn - 6)}px;font-size:15px">Portati avanti: inizia ora</button>
      </div>`;
    });
    if (M.up != null) { const i = M.up; body += `<div class="row" style="border:2px dashed #3b4a47;border-radius:10px;padding:8px 8px 8px 12px;background:#e6ebe7">${SVG.clock('#3b4a47', 22)}<span style="flex:1;display:flex;flex-direction:column;min-width:0">
      <span class="small" style="font-weight:700;color:#3b4a47">Tra <span id="c-up">${mm(M.st[i].dopo * 60 - M.run[i - 1].el)}</span>, mentre il passaggio ${i} va avanti</span><span style="font-weight:600;font-size:14px">${esc(M.st[i].titolo)}</span></span>
      <button class="chip" style="background:#3b4a47;color:#f6f0e4;border:0;min-height:44px;border-radius:8px" data-a="cStartNow" data-i="${i}">Inizia ora</button></div>`; }
  }
  if (C.started && !M.finished && C.mode !== 'video') body += `<div style="display:flex;flex-direction:column;gap:6px"><span class="anton" style="font-size:18px">La ricetta</span>
    <span class="small muted" style="margin-top:-4px">Tocca un passaggio per aprirlo e vedere cosa c'è da fare dopo.</span>${M.st.map((s, i) => { const ru = M.run[i], k = ru.status === 'done' ? 'done' : ru.status === 'skipped' ? 'skip' : ru.status === 'running' ? 'run' : 'todo';
    const isOpen = M.open.includes(i), act = M.active.includes(i);
    const a = k === 'done' || k === 'skip' ? '' : act ? `data-a="cFocus" data-i="${i}"` : `data-a="cPeek" data-i="${i}"`;
    const info = k === 'done' ? 'fatto' : k === 'skip' ? 'saltato' : k === 'run' ? 'in corso' : isOpen ? 'aperto · chiudi' : fmt(s.durata) + ' · apri';
    return `<button class="flow-row${i === M.focus || isOpen ? ' cur' : ''}${k === 'done' || k === 'skip' ? ' past' : ''}" ${a} ${a ? '' : 'disabled'} aria-pressed="${isOpen || i === M.focus}"><span class="flow-dot ${k}">${k === 'done' ? '✓' : k === 'skip' ? '–' : i + 1}</span><span class="tt" style="flex:1;font-size:14px;font-weight:600;text-align:left">${esc(s.titolo)}</span><span class="small muted" style="font-weight:600;white-space:nowrap">${info}</span></button>`; }).join('')}</div>`;
  if (C.started && !M.finished) body += `<button class="btn" data-a="cEnd" style="min-height:44px;font-size:14px;background:transparent;color:#4f4a42;border:2px dashed #c9bfae">Termina la modalità cucina</button>`;
  return `<div class="wrap">${header('Modalità cucina', r.nome + ' · per ' + C.ppl, '#/ricetta/' + encodeURIComponent(r.id), extra)}<main class="main" style="gap:14px">${body}</main><div class="oakbar"></div></div>`;
}
function setRun(i, patch) { Object.assign(C.run[i], patch); render(); }
A.cFast = () => { C.fast = !C.fast; render(); };
A.cEnd = () => { if (!confirm('Vuoi fermare tutti i timer e chiudere la modalità cucina?')) return; const id = C.r.id; stopCook(); C = null; location.hash = '#/ricetta/' + encodeURIComponent(id); };
A.cMode = (d) => { C.mode = d.m; render(); };
A.cBegin = () => {
  try { const AC = window.AudioContext || window.webkitAudioContext; if (AC) { C.audio = new AC(); C.audio.resume && C.audio.resume(); } } catch (e) {}
  try { navigator.wakeLock && navigator.wakeLock.request('screen').then((l) => { C.lock = l; }, () => {}); } catch (e) {}
  C.started = true; C.last = Date.now(); C.timer = setInterval(cookTick, 250); render();
};
document.addEventListener('visibilitychange', () => { if (C && C.started && document.visibilityState === 'visible') { try { navigator.wakeLock && navigator.wakeLock.request('screen').then((l) => { C.lock = l; }, () => {}); } catch (e) {} } });
const curFocus = () => cookModel().focus;
A.cStart = () => { const i = curFocus(); setRun(i, { status: 'running', el: 0 }); C.focus = null; render(); };
A.cDone = (d) => { setRun(Number(d.i), { status: 'done' }); C.focus = null; render(); };
A.cSkip = () => { const i = curFocus(); setRun(i, { status: 'skipped' }); C.focus = null; render(); };
A.cMore = () => { const i = curFocus(); setRun(i, { extra: C.run[i].extra + 300, alerted: false, muted: false }); };
A.cMute = () => { const i = curFocus(); setRun(i, { muted: true }); };
A.cFocus = (d) => { const M = cookModel(); C.focus = Number(d.i); C.focusKey = M.key; render(); };
A.cStartNow = (d) => { const i = Number(d.i); C.open = C.open.filter((x) => x !== i); setRun(i, { status: 'running', el: 0 }); C.focus = null; render(); };
A.cPeek = (d) => { const i = Number(d.i); C.open = C.open.includes(i) ? C.open.filter((x) => x !== i) : C.open.concat([i]).sort((a, b) => a - b); render(); };
A.cSpeak = () => {
  try { const i = curFocus(); if (i == null || !window.speechSynthesis) return; const s = C.r.passaggi[i];
    const u = new SpeechSynthesisUtterance(s.titolo + '. ' + (s.descrizione || '')); u.lang = 'it-IT'; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
};
function ring(i) {
  const now = Date.now();
  if (now - (C.beep[i] || 0) < 20000) return;
  C.beep[i] = now;
  try { const ctx = C.audio; if (ctx) [0, 0.35, 0.7].forEach((t) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880; o.type = 'triangle';
    g.gain.setValueAtTime(0.0001, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.35, ctx.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.28);
    o.connect(g); g.connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.3); }); } catch (e) {}
  try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (e) {}
}
/* barra fissa: la cucina continua mentre guardi altre pagine */
function cookBar() {
  if (MODE !== 'owner' || !C || !C.started || S.route === 'cucina' || S.route === 'login') return '';
  const M = cookModel(); if (M.finished) return '';
  const runIdx = M.run.map((_, i) => i).filter((i) => M.run[i].status === 'running');
  const items = runIdx.length ? runIdx.slice(0, 3).map((i) => { const re = M.rem(i), o = re < 0;
    return `<span class="cb-i${o ? ' over' : ''}"><b data-cb="${i}">${o ? '+' + mm(-re) : mm(re)}</b> <span class="ell">${esc(M.st[i].titolo)}</span></span>`; }).join('')
    : `<span class="cb-i"><span class="ell">Prossimo: ${M.focus != null ? esc(M.st[M.focus].titolo) : '—'}</span></span>`;
  const more = runIdx.length > 3 ? `<span class="small" style="color:#d4a96f">+${runIdx.length - 3} altri timer</span>` : '';
  return `<div id="cookbar" class="cookbar" role="region" aria-label="Modalità cucina in corso"><div class="cb-in">
    <div class="cb-l"><span class="cb-k">${SVG.pot('#d4a96f')} In cucina: ${esc(C.r.nome)}</span>${items}${more}</div>
    <a class="btn primary" href="#/cucina/${encodeURIComponent(C.r.id)}" style="width:auto;min-height:48px;font-size:15px;box-shadow:none;border-color:#f6f0e4">Torna alla cucina</a></div></div>`;
}
function cookTick() {
  if (!C) return stopCook();
  const now = Date.now(), dt = (now - C.last) / 1000 * (C.fast ? 60 : 1); C.last = now;
  C.run.forEach((r, i) => { if (r.status !== 'running') return; r.el += dt; const lim = C.r.passaggi[i].durata * 60 + r.extra; if (r.el >= lim && !r.muted) ring(i); });
  if (!C.run.every(over)) C.clock += dt;
  const M = cookModel();
  if (S.route !== 'cucina') {
    const bar = document.getElementById('cookbar');
    if (M.sig !== C.barSig || !bar) { C.barSig = M.sig; const h = cookBar(); if (bar) bar.outerHTML = h || ''; else if (h) $app.insertAdjacentHTML('beforeend', h); document.body.classList.toggle('has-cb', !!h); }
    else M.run.forEach((r, i) => { const e = document.querySelector('[data-cb="' + i + '"]'); if (e) { const re = M.rem(i); e.textContent = re < 0 ? '+' + mm(-re) : mm(re); } });
    return;
  }
  if (M.sig !== C.sig) return render();
  // aggiornamento leggero: solo i numeri
  const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
  set('c-clock', mm(C.clock));
  if (M.focus != null && M.run[M.focus].status === 'running') {
    const i = M.focus, re = M.rem(i), total = M.st[i].durata * 60 + M.run[i].extra;
    set('c-time', re < 0 ? '+' + mm(-re) : mm(re));
    const rg = document.getElementById('c-ring'); if (rg) rg.setAttribute('stroke-dashoffset', (578.05 * (1 - (re < 0 ? 1 : Math.min(1, M.run[i].el / total)))).toFixed(1));
  }
  M.minis.forEach((i) => { const e = document.querySelector('[data-mt="' + i + '"]'); if (e) { const re = M.rem(i); e.textContent = re < 0 ? '+' + mm(-re) : mm(re); } });
  if (M.up != null) set('c-up', mm(M.st[M.up].dopo * 60 - M.run[M.up - 1].el));
}

/* ---------------- avvio ---------------- */
route();
