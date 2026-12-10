// ===== Effets d'écran : givre sur les bords + condensation à essuyer =====
// Couches 2D par-dessus la page. Elles ne bloquent jamais les clics :
// la souris/le doigt est suivi sur toute la fenêtre.

// ---- Réglages ----
// Givre (image)
const FROST_IMAGE = '/textures/frost_overlay.png'; // ton image de givre (fond transparent)
const FROST_OPACITY = 0.5;          // transparence du givre le jour (1 = opaque, 0 = invisible)
const FROST_OPACITY_NIGHT = 0.3;    // … et la nuit
const FROST_BRIGHTNESS = 1.15;      // un peu plus clair = plus "glace"
const FROSTED_BLUR = 4;             // flou de vitre givrée sur les bords (0 = désactivé)

// Condensation
const FOG_COLOR = [205, 218, 234];  // couleur de la buée (gris-bleu, pas blanc pur)
const FOG_START = 0.9;              // épaisseur de la texture de buée
const FOG_OPACITY = 1;            // transparence de toute la buée le jour (1 = opaque)
const FOG_OPACITY_NIGHT = 0.9;     // … et la nuit (plus discrète sur le ciel sombre)
const BRUSH = 70;                   // taille du "chiffon" (pixels)
const SHOW_BUTTON_AT = 0.30;        // part de buée essuyée avant d'afficher le bouton (30 %)
const IDLE_HINT_MS = 3000;          // temps sans essuyer avant que le message magique apparaisse
const KEEP_BORDER = 0.07;           // après "Nettoyer la vitre", bordure de buée gardée (part de l'écran)
const CORNER_RADIUS = 0.12;         // arrondi des coins de la zone nettoyée (part de l'écran)
const EDGE_SOFTNESS = 30;           // flou du bord de la zone nettoyée (pixels)
const CLEAN_DURATION = 1.4;         // durée de l'animation de nettoyage (secondes)

const HINT_TEXT = 'Essuyez la vitre pour révéler la magie';
const BUTTON_TEXT = '🧽 Nettoyer la vitre';

// ---------- Styles (pop-up magique et bouton) ----------
function addStyles() {
  const css = document.createElement('style');
  css.textContent = `
    .ov-hint {
      position: fixed; left: 50%; top: 50%; z-index: 23; pointer-events: none;
      transform: translate(-50%, -50%) scale(0.92); opacity: 0;
      padding: 18px 30px; border-radius: 999px;
      background: rgba(255,255,255,0.55); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
      box-shadow: 0 0 30px rgba(180,210,255,0.8), inset 0 0 12px rgba(255,255,255,0.8);
      font-family: Georgia, serif; font-size: 24px; color: #2b3a55; white-space: nowrap;
      transition: opacity 0.8s, transform 0.8s;
    }
    .ov-hint.show { opacity: 1; transform: translate(-50%, -50%) scale(1); animation: ov-float 3s ease-in-out infinite; }
    .ov-hint .spark { display: inline-block; animation: ov-twinkle 1.6s ease-in-out infinite; }
    .ov-hint .spark:last-child { animation-delay: 0.8s; }
    @keyframes ov-float { 0%,100% { margin-top: 0; } 50% { margin-top: -8px; } }
    @keyframes ov-twinkle { 0%,100% { opacity: 1; transform: scale(1) rotate(0deg); } 50% { opacity: 0.4; transform: scale(0.7) rotate(20deg); } }

    .ov-button {
      position: fixed; left: 50%; bottom: 90px; z-index: 24;
      transform: translate(-50%, 20px); opacity: 0; pointer-events: none;
      padding: 12px 26px; border: none; border-radius: 999px; cursor: pointer;
      background: #ffffff; color: #1b2a4a; font-size: 17px; font-weight: bold;
      box-shadow: 0 4px 20px rgba(120,170,255,0.6);
      transition: opacity 0.6s, transform 0.6s;
    }
    .ov-button.show { opacity: 1; transform: translate(-50%, 0); pointer-events: auto; }
    .ov-button:hover { box-shadow: 0 4px 28px rgba(120,170,255,0.95); }
  `;
  document.head.appendChild(css);
}

function makeCanvas(zIndex) {
  const c = document.createElement('canvas');
  Object.assign(c.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: String(zIndex) });
  document.body.appendChild(c);
  return c;
}

function makeDiv(zIndex, styles) {
  const el = document.createElement('div');
  Object.assign(el.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: String(zIndex), ...styles });
  document.body.appendChild(el);
  return el;
}

// Texture de buée : voile irrégulier + gouttelettes
function makeFogPattern(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const [r, gg, b] = FOG_COLOR;
  g.fillStyle = `rgb(${r}, ${gg}, ${b})`;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 140; i++) {           // zones plus ou moins épaisses
    const x = Math.random() * w, y = Math.random() * h, rad = 40 + Math.random() * 180;
    const light = Math.random() < 0.5;
    const grad = g.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(0, light ? 'rgba(255,255,255,0.35)' : 'rgba(190,205,220,0.25)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 1600; i++) {          // gouttelettes
    const x = Math.random() * w, y = Math.random() * h, rad = Math.random() * 2.4 + 0.4;
    g.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.45})`;
    g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
    if (rad > 2.2) {                        // reflet sur les plus grosses
      g.fillStyle = 'rgba(160,180,205,0.35)';
      g.beginPath(); g.arc(x + rad * 0.3, y + rad * 0.35, rad * 0.6, 0, Math.PI * 2); g.fill();
    }
  }
  return c;
}

export function createOverlay() {
  addStyles();
  const edgeMask = 'radial-gradient(ellipse at center, transparent 45%, black 90%)';

  // 1. Vitre givrée : floute légèrement ce qu'il y a derrière, seulement sur les bords
  if (FROSTED_BLUR > 0) {
    makeDiv(19, {
      backdropFilter: `blur(${FROSTED_BLUR}px)`, webkitBackdropFilter: `blur(${FROSTED_BLUR}px)`,
      background: 'rgba(225,237,252,0.08)', maskImage: edgeMask, webkitMaskImage: edgeMask,
    });
  }

  // 2. Condensation
  const fog = makeCanvas(20);
  fog.style.opacity = String(FOG_OPACITY);
  const fctx = fog.getContext('2d');

  // 3. Givre (ton image), atténué pour ressembler à de la glace
  const frost = makeDiv(21, {
    backgroundImage: `url(${FROST_IMAGE})`, backgroundSize: '100% 100%',
    opacity: String(FROST_OPACITY), filter: `brightness(${FROST_BRIGHTNESS})`,
  });

  // 4. Pop-up magique + bouton
  const hint = document.createElement('div');
  hint.className = 'ov-hint';
  hint.innerHTML = `<span class="spark">✨</span> ${HINT_TEXT} <span class="spark">✨</span>`;
  document.body.appendChild(hint);

  const button = document.createElement('button');
  button.className = 'ov-button';
  button.textContent = BUTTON_TEXT;
  document.body.appendChild(button);

  // ---- Suivi de la part essuyée (grille légère, pas besoin de lire les pixels) ----
  const GRID_X = 64, GRID_Y = 36;
  const wipedCells = new Uint8Array(GRID_X * GRID_Y);
  let wipedCount = 0;
  function markWiped(x, y) {
    const cw = innerWidth / GRID_X, ch = innerHeight / GRID_Y;
    const r = BRUSH * 0.75;
    const x0 = Math.max(0, Math.floor((x - r) / cw)), x1 = Math.min(GRID_X - 1, Math.floor((x + r) / cw));
    const y0 = Math.max(0, Math.floor((y - r) / ch)), y1 = Math.min(GRID_Y - 1, Math.floor((y + r) / ch));
    for (let gy = y0; gy <= y1; gy++) {
      for (let gx = x0; gx <= x1; gx++) {
        const cx = (gx + 0.5) * cw, cy = (gy + 0.5) * ch;
        const i = gy * GRID_X + gx;
        if (!wipedCells[i] && Math.hypot(cx - x, cy - y) < r) { wipedCells[i] = 1; wipedCount++; }
      }
    }
  }
  const wipedShare = () => wipedCount / (GRID_X * GRID_Y);

  // ---- Dessin de la buée ----
  let cleaned = false;
  function paintFog() {
    fog.width = innerWidth; fog.height = innerHeight;
    fctx.globalCompositeOperation = 'source-over';
    fctx.globalAlpha = FOG_START;
    fctx.drawImage(makeFogPattern(fog.width, fog.height), 0, 0);
    fctx.globalAlpha = 1;
    if (cleaned) clearCentre(1); // si on redimensionne après le nettoyage, garder seulement la bordure
  }
  paintFog();
  addEventListener('resize', paintFog);

  function wipeAt(x, y) {
    const grad = fctx.createRadialGradient(x, y, 0, x, y, BRUSH);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.6, 'rgba(0,0,0,0.8)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    fctx.globalCompositeOperation = 'destination-out'; // efface
    fctx.fillStyle = grad;
    fctx.fillRect(x - BRUSH, y - BRUSH, BRUSH * 2, BRUSH * 2);
    fctx.globalCompositeOperation = 'source-over';
    markWiped(x, y);
  }

  // Efface le centre en gardant une bordure : rectangle aux coins arrondis, bord doux
  // (progress de 0 à 1 pour l'animation : le rectangle grandit depuis le centre)
  function clearCentre(progress) {
    const w = fog.width, h = fog.height;
    const border = Math.min(w, h) * KEEP_BORDER + EDGE_SOFTNESS;
    const fullW = w - border * 2, fullH = h - border * 2;
    const rw = fullW * progress, rh = fullH * progress;
    if (rw <= 1 || rh <= 1) return;
    const x = (w - rw) / 2, y = (h - rh) / 2;
    const r = Math.min(Math.min(w, h) * CORNER_RADIUS * progress, rw / 2, rh / 2);

    fctx.save();
    fctx.globalCompositeOperation = 'destination-out';
    fctx.filter = `blur(${EDGE_SOFTNESS}px)`;  // bord doux
    fctx.beginPath();
    fctx.moveTo(x + r, y);
    fctx.arcTo(x + rw, y, x + rw, y + rh, r);
    fctx.arcTo(x + rw, y + rh, x, y + rh, r);
    fctx.arcTo(x, y + rh, x, y, r);
    fctx.arcTo(x, y, x + rw, y, r);
    fctx.closePath();
    fctx.fillStyle = '#000';
    fctx.fill();
    fctx.restore();
  }

  function cleanWindow() {
    if (cleaned) return;
    cleaned = true;
    button.classList.remove('show');
    hint.classList.remove('show');
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / (CLEAN_DURATION * 1000));
      const eased = 1 - Math.pow(1 - t, 3);   // démarre vite, finit doucement
      clearCentre(eased);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  button.addEventListener('click', cleanWindow);

  // ---- Pop-up : apparaît si l'utilisateur n'essuie pas ----
  let idleTimer = null;
  function scheduleHint() {
    clearTimeout(idleTimer);
    if (cleaned || wipedShare() >= SHOW_BUTTON_AT) return;
    idleTimer = setTimeout(() => hint.classList.add('show'), IDLE_HINT_MS);
  }
  scheduleHint();

  // ---- Essuyer avec la souris / le doigt ----
  let last = null;
  addEventListener('pointermove', (e) => {
    if (cleaned && wipedShare() >= 1) return;
    const p = { x: e.clientX, y: e.clientY };
    if (last) {
      const dist = Math.hypot(p.x - last.x, p.y - last.y);
      const steps = Math.max(1, Math.ceil(dist / (BRUSH / 4)));
      for (let i = 1; i <= steps; i++) {
        wipeAt(last.x + (p.x - last.x) * (i / steps), last.y + (p.y - last.y) * (i / steps));
      }
    } else {
      wipeAt(p.x, p.y);
    }
    last = p;

    hint.classList.remove('show');               // on essuie : le message disparaît…
    scheduleHint();                              // …et revient si on s'arrête trop longtemps
    if (!cleaned && wipedShare() >= SHOW_BUTTON_AT) button.classList.add('show');
  });
  addEventListener('pointerleave', () => { last = null; });
  addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') last = null; });

  // ---- Jour / nuit : la buée et le givre deviennent plus discrets la nuit ----
  // t : 0 = jour, 1 = nuit (appeler avec dayNight.t dans la boucle d'animation)
  let lastT = -1;
  function setNight(t) {
    if (Math.abs(t - lastT) < 0.01) return; // ne change le style que si ça bouge
    lastT = t;
    fog.style.opacity = String(FOG_OPACITY + (FOG_OPACITY_NIGHT - FOG_OPACITY) * t);
    frost.style.opacity = String(FROST_OPACITY + (FROST_OPACITY_NIGHT - FROST_OPACITY) * t);
  }

  return { cleanWindow, wipedShare, setNight };
}
