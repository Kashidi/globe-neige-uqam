// ===== Boutons-bannières de Noël, dessinés en SVG =====
// Bande avec deux filets crème, bouts repliés, boules en filigrane,
// houx + pommes de pin à gauche, houx + grelots dorés à droite.
// La bannière est redessinée à la largeur exacte de son contenu.

// ---- Réglages ----
export const RIBBON_COLOR = 'red';    // 'red', 'green', 'gold', 'silver', 'burgundy' ou 'cream'
const HEIGHT = 66;                    // hauteur d'un bouton (pixels)

// géométrie de la bande (en part de la hauteur) : plus haute qu'avant
const BAND_TOP = 0.08, BAND_BOTTOM = 0.82;
const FONT_URL = 'https://fonts.googleapis.com/css2?family=Great+Vibes&display=swap';

export const COLORS = {
  red:      { band: '#b8363c', back: '#7c1f25', ball: '#8f262c', stripe: '#f4e4c4', text: '#fff6e6', textShadow: '#5a1015' },
  green:    { band: '#2f7546', back: '#1b4a2b', ball: '#245c37', stripe: '#f4e4c4', text: '#fff6e6', textShadow: '#0f2c19' },
  gold:     { band: '#d6a13a', back: '#9a6c1c', ball: '#c48f2c', stripe: '#fff1c4', text: '#4a2c06', textShadow: '#fbe3a0' },
  silver:   { band: '#c3c9d2', back: '#868e9b', ball: '#b1b8c3', stripe: '#ffffff', text: '#27303d', textShadow: '#f2f5f9' },
  burgundy: { band: '#7d1d2c', back: '#4f101b', ball: '#651624', stripe: '#e9c879', text: '#fbe9c2', textShadow: '#2c070d' },
  cream:    { band: '#f1e2c2', back: '#c9b28a', ball: '#e2cda6', stripe: '#b8363c', text: '#8e1f27', textShadow: '#fff8ea' },
};
const HOLLY = '#2f5d2a', HOLLY_DARK = '#1f4220', BERRY = '#b32630';
const CONE = '#7a4b23', CONE_DARK = '#4e2c12', NEEDLE = '#3d5a2c';
const GOLD = '#e3b33c', GOLD_DARK = '#a37a1c';

// ---------- petites formes ----------
function hollyLeaf(x, y, len, angle, fill = HOLLY) {
  // feuille de houx pointue, dessinée le long de l'axe x puis tournée
  const p = [[0, 0], [0.14, -0.13], [0.24, -0.07], [0.37, -0.22], [0.49, -0.13], [0.62, -0.24], [0.74, -0.14],
             [0.87, -0.17], [1, 0], [0.87, 0.16], [0.74, 0.13], [0.62, 0.23], [0.49, 0.12], [0.37, 0.21], [0.24, 0.07], [0.14, 0.12]];
  const d = 'M' + p.map(([a, b]) => `${(a * len).toFixed(1)} ${(b * len).toFixed(1)}`).join(' L') + ' Z';
  return `<g transform="translate(${x} ${y}) rotate(${angle})">
    <path d="${d}" fill="${fill}"/>
    <path d="M${len * 0.05} 0 L${len * 0.92} 0" stroke="${HOLLY_DARK}" stroke-width="${len * 0.03}" stroke-linecap="round"/>
  </g>`;
}
function berries(x, y, r) {
  return [[0, 0], [r * 1.7, r * 0.4], [r * 0.7, r * 1.6]].map(([dx, dy]) =>
    `<circle cx="${x + dx}" cy="${y + dy}" r="${r}" fill="${BERRY}"/><circle cx="${x + dx - r * 0.3}" cy="${y + dy - r * 0.3}" r="${r * 0.3}" fill="#e46a6f"/>`).join('');
}
function pinecone(x, y, len, angle) {
  // ovale brun avec des écailles en V
  let scales = '';
  for (let i = 1; i <= 4; i++) {
    const t = i / 5, w = len * 0.32 * Math.sin(Math.PI * t);
    scales += `<path d="M${len * t - w * 0.5} ${-w} L${len * t} 0 L${len * t - w * 0.5} ${w}" fill="none" stroke="${CONE_DARK}" stroke-width="${len * 0.05}" stroke-linejoin="round"/>`;
  }
  return `<g transform="translate(${x} ${y}) rotate(${angle})">
    <ellipse cx="${len / 2}" cy="0" rx="${len / 2}" ry="${len * 0.3}" fill="${CONE}"/>${scales}</g>`;
}
function needles(x, y, len, from, to, count) {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = (from + (to - from) * (i / (count - 1))) * Math.PI / 180;
    const l = len * (0.7 + 0.3 * ((i * 37) % 10) / 10);
    d += `M${x} ${y} L${(x + Math.cos(a) * l).toFixed(1)} ${(y + Math.sin(a) * l).toFixed(1)} `;
  }
  return `<path d="${d}" stroke="${NEEDLE}" stroke-width="${len * 0.035}" stroke-linecap="round"/>`;
}
function bell(x, y, r) {
  return `<g>
    <circle cx="${x}" cy="${y}" r="${r}" fill="${GOLD}"/>
    <path d="M${x - r} ${y + r * 0.1} Q${x} ${y + r * 0.55} ${x + r} ${y + r * 0.1}" fill="none" stroke="${GOLD_DARK}" stroke-width="${r * 0.12}"/>
    <circle cx="${x}" cy="${y + r * 0.45}" r="${r * 0.14}" fill="${GOLD_DARK}"/>
    <circle cx="${x - r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.22}" fill="#f8e29a"/>
    <circle cx="${x}" cy="${y - r * 1.05}" r="${r * 0.16}" fill="none" stroke="${GOLD_DARK}" stroke-width="${r * 0.1}"/>
  </g>`;
}

// ---------- la bannière complète pour une largeur W × H ----------
export function bannerSVG(W, H, c, deco) {
  const top = H * BAND_TOP, bottom = H * BAND_BOTTOM; // haut et bas de la bande
  const x0 = deco ? H * 0.42 : H * 0.3, x1 = W - x0; // bords de la bande
  const fold = H * 0.2;                             // bouts repliés derrière
  const st = H * 0.03;                              // épaisseur des filets

  // bouts repliés (derrière, plus foncés, un peu plus bas)
  const backL = `M${x0 + fold} ${top + H * 0.1} L${x0 - fold * 1.2} ${top + H * 0.1} L${x0 - fold * 0.6} ${bottom + H * 0.14} L${x0 + fold} ${bottom + H * 0.14} Z`;
  const backR = `M${x1 - fold} ${top + H * 0.1} L${x1 + fold * 1.2} ${top + H * 0.1} L${x1 + fold * 0.6} ${bottom + H * 0.14} L${x1 - fold} ${bottom + H * 0.14} Z`;

  // décoration gauche : aiguilles de pin, 2 pommes de pin, houx + baies
  const lx = x0 + H * 0.05, ly = top + H * 0.05;
  const left = `
    ${needles(lx - H * 0.12, bottom + H * 0.06, H * 0.55, 115, 235, 13)}
    ${pinecone(lx - H * 0.38, bottom - H * 0.1, H * 0.44, 28)}
    ${pinecone(lx - H * 0.16, bottom + H * 0.04, H * 0.38, 72)}
    ${hollyLeaf(lx + H * 0.02, ly + H * 0.02, H * 0.58, -128)}
    ${hollyLeaf(lx + H * 0.02, ly + H * 0.02, H * 0.54, -42, '#3b7232')}
    ${berries(lx + H * 0.02, ly - H * 0.01, H * 0.06)}`;

  // décoration droite : houx + baies + 2 grelots suspendus par un ruban rouge
  const rx = x1 - H * 0.05, ry = top + H * 0.02;
  const bell1 = [rx - H * 0.1, bottom + H * 0.14], bell2 = [rx + H * 0.12, bottom + H * 0.12];
  const right = `
    <path d="M${rx} ${ry + H * 0.08} L${bell1[0]} ${bell1[1] - H * 0.12} M${rx} ${ry + H * 0.08} L${bell2[0]} ${bell2[1] - H * 0.12}" stroke="#c8202b" stroke-width="${H * 0.035}" stroke-linecap="round"/>
    ${bell(bell1[0], bell1[1], H * 0.115)}
    ${bell(bell2[0], bell2[1], H * 0.115)}
    ${hollyLeaf(rx, ry + H * 0.02, H * 0.58, -55, '#3b7232')}
    ${hollyLeaf(rx, ry + H * 0.02, H * 0.54, -148)}
    ${berries(rx - H * 0.07, ry, H * 0.06)}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <path d="${backL}" fill="${c.back}"/>
    <path d="${backR}" fill="${c.back}"/>
    <rect x="${x0}" y="${top}" width="${x1 - x0}" height="${bottom - top}" fill="${c.band}"/>
    <rect x="${x0}" y="${top + H * 0.06}" width="${x1 - x0}" height="${st}" fill="${c.stripe}"/>
    <rect x="${x0}" y="${bottom - H * 0.06 - st}" width="${x1 - x0}" height="${st}" fill="${c.stripe}"/>
    ${deco ? left + right : ''}
  </svg>`;
}

let stylesAdded = false;
function addStyles() {
  if (stylesAdded) return;
  stylesAdded = true;
  const font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = FONT_URL;
  document.head.appendChild(font);

  const c = COLORS[RIBBON_COLOR];
  const css = document.createElement('style');
  css.textContent = `
    .rb { position: fixed; z-index: 30; height: ${HEIGHT}px;
      border: none; background: none; cursor: pointer; user-select: none;
      display: inline-flex; align-items: center; justify-content: center;
      transform: var(--rb-base, none);
      filter: drop-shadow(0 4px 6px rgba(0,0,0,0.3));
      transition: transform 0.25s cubic-bezier(.3,1.6,.5,1), opacity 0.6s, translate 0.6s; }
    .rb.rb-off { opacity: 0; translate: 0 20px; pointer-events: none; }
    .rb:hover { transform: var(--rb-base, none) scale(1.06) rotate(-1.5deg); }
    .rb:active { transform: var(--rb-base, none) scale(0.95); }
    .rb-bg { position: absolute; inset: 0; pointer-events: none; }
    .rb-bg svg { display: block; }
    .rb-content { position: relative; display: flex; align-items: center; gap: 10px;
      font-family: 'Great Vibes', cursive; font-size: ${Math.round(HEIGHT * 0.5)}px; line-height: 1; white-space: nowrap;
      color: ${c.text}; text-shadow: 0 1px 2px ${c.textShadow}, 0 0 1px ${c.textShadow}; }
    /* icônes : presque toute la hauteur de la bande */
    .rb-icon { height: ${Math.round(HEIGHT * 0.52)}px; width: auto; display: block;
      filter: drop-shadow(0 1px 1px rgba(0,0,0,0.35)); }
  `;
  document.head.appendChild(css);
}

// Crée un bouton-bannière. position : styles CSS (ex. { bottom: '20px', left: '50%' })
// center : true pour le centrer horizontalement sur `left`
// decorations : true pour ajouter houx, pommes de pin et grelots (pour une bannière de titre, par exemple)
// hidden : true pour qu'il reste caché jusqu'à show(true)
export function makeRibbonButton({ text, icon, onClick, position = {}, center = false, decorations = false, hidden = false }) {
  addStyles();
  const btn = document.createElement('button');
  btn.className = hidden ? 'rb rb-off' : 'rb';
  const side = Math.round(HEIGHT * (decorations ? 1.05 : 0.62));            // place des bouts (et du houx)
  const below = Math.round(HEIGHT * (1 - (BAND_TOP + BAND_BOTTOM)));        // centre le contenu sur la bande
  btn.style.padding = `${Math.max(0, -below)}px ${side}px ${Math.max(0, below)}px`;
  btn.innerHTML = `<span class="rb-bg"></span><span class="rb-content"><img class="rb-icon" alt=""><span class="rb-text"></span></span>`;
  Object.assign(btn.style, position);
  if (center) btn.style.setProperty('--rb-base', 'translateX(-50%)');

  const bg = btn.querySelector('.rb-bg');
  const iconEl = btn.querySelector('.rb-icon');
  const textEl = btn.querySelector('.rb-text');

  let lastW = 0;
  function redraw() {
    const W = Math.round(btn.offsetWidth);
    if (!W || W === lastW) return;
    lastW = W;
    bg.innerHTML = bannerSVG(W, HEIGHT, COLORS[RIBBON_COLOR], decorations);
  }
  new ResizeObserver(redraw).observe(btn);
  document.fonts?.ready.then(() => { lastW = 0; redraw(); });

  function set({ text: t, icon: i }) {
    if (t !== undefined) { textEl.textContent = t; btn.title = t; }
    if (i !== undefined) { iconEl.src = i; iconEl.style.display = i ? 'block' : 'none'; }
  }
  set({ text, icon });
  if (onClick) btn.addEventListener('click', onClick);
  document.body.appendChild(btn);
  redraw();
  const show = (on = true) => btn.classList.toggle('rb-off', !on);
  return { el: btn, set, show };
}