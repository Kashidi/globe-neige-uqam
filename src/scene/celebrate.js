// ===== Grande bannière de fin : quand toutes les étapes sont trouvées =====
// Le ruban décoré (houx, pommes de pin, cloches) tombe du haut de l'écran,
// rebondit, puis se balance doucement. Un clic n'importe où le fait disparaître.

import { bannerSVG, COLORS, RIBBON_COLOR } from './ui.js';

// ---- Réglages ----
const TITLE = 'Joyeuses Fêtes à tous !';
const FROM = "festive.js";          // '' pour ne rien mettre
const HINT = 'Cliquez pour faire disparaître';
const MAX_HEIGHT = 150;                        // hauteur max du ruban (pixels)
const DELAY_MS = 900;                          // petite pause après la dernière canne

function addStyles(H, c) {
  const css = document.createElement('style');
  css.textContent = `
    .cb-wrap { position: fixed; inset: 0; z-index: 50; cursor: pointer;
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;
      background: radial-gradient(ellipse at center, rgba(10,15,35,0.35), rgba(10,15,35,0) 70%);
      opacity: 0; transition: opacity 0.6s; font-family: 'Great Vibes', cursive; }
    .cb-wrap.show { opacity: 1; }
    .cb-wrap.hide { opacity: 0; pointer-events: none; }

    .cb-banner { position: relative; height: ${H}px; display: inline-flex; align-items: center;
      padding: 0 ${Math.round(H * 1.05)}px ${Math.round(H * 0.1)}px;
      filter: drop-shadow(0 8px 14px rgba(0,0,0,0.35));
      transform: translateY(-120vh) rotate(-8deg); }
    .cb-wrap.show .cb-banner { animation: cb-drop 1.3s cubic-bezier(.2,.9,.3,1.25) forwards, cb-sway 4s ease-in-out 1.3s infinite; }
    .cb-wrap.hide .cb-banner { animation: cb-out 0.6s ease-in forwards; }
    .cb-bg { position: absolute; inset: 0; pointer-events: none; }
    .cb-bg svg { display: block; overflow: visible; }
    .cb-title { position: relative; font-size: ${Math.round(H * 0.5)}px; line-height: 1; white-space: nowrap;
      color: ${c.text}; text-shadow: 0 2px 3px ${c.textShadow}, 0 0 1px ${c.textShadow}; }

    .cb-from, .cb-hint { color: #fff8ea; text-shadow: 0 2px 6px rgba(0,0,0,0.6), 0 0 12px rgba(0,0,0,0.35);
      opacity: 0; animation: cb-fade 0.8s ease-out forwards; }
    .cb-from { font-size: ${Math.round(H * 0.3)}px; animation-delay: 1.2s; }
    .cb-hint { font-size: ${Math.round(H * 0.2)}px; animation-delay: 1.8s; }
    .cb-wrap.show .cb-hint { animation: cb-fade 0.8s ease-out 1.8s forwards, cb-pulse 2.4s ease-in-out 2.6s infinite; }

    @keyframes cb-drop { 0% { transform: translateY(-120vh) rotate(-8deg); }
                         100% { transform: translateY(0) rotate(0deg); } }
    @keyframes cb-sway { 0%,100% { transform: rotate(0deg); } 50% { transform: rotate(-1.2deg) translateY(-4px); } }
    @keyframes cb-out  { to { transform: translateY(-120vh) rotate(6deg); } }
    @keyframes cb-fade { to { opacity: 1; } }
    @keyframes cb-pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.55; } }
  `;
  document.head.appendChild(css);
}

export function showCelebration() {
  // ruban plus petit sur un écran étroit (cellulaire)
  const H = Math.round(Math.min(MAX_HEIGHT, (innerWidth - 16) / 7));
  const c = COLORS[RIBBON_COLOR];
  addStyles(H, c);

  const wrap = document.createElement('div');
  wrap.className = 'cb-wrap';
  wrap.innerHTML = `
    <div class="cb-banner"><span class="cb-bg"></span><span class="cb-title">${TITLE}</span></div>
    ${FROM ? `<div class="cb-from">${FROM}</div>` : ''}
    <div class="cb-hint">${HINT}</div>`;
  document.body.appendChild(wrap);

  const banner = wrap.querySelector('.cb-banner');
  const bg = wrap.querySelector('.cb-bg');
  let lastW = 0;
  const redraw = () => {
    const W = Math.round(banner.offsetWidth);
    if (!W || W === lastW) return;
    lastW = W;
    bg.innerHTML = bannerSVG(W, H, c, true);
  };
  new ResizeObserver(redraw).observe(banner);
  document.fonts?.ready.then(() => { lastW = 0; redraw(); });
  redraw();

  requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add('show')));

  wrap.addEventListener('click', () => {
    wrap.classList.add('hide');
    setTimeout(() => wrap.remove(), 700);
  }, { once: true });
}

// À appeler dans main.js : explore.onAllDone(celebrateLater);
export function celebrateLater() { setTimeout(showCelebration, DELAY_MS); }
