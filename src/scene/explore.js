// ===== Liste "À découvrir" sur un parchemin, cochée avec des sucres d'orge =====
 
// ---- Les choses à découvrir (id, texte, indice) ----
// L'indice s'affiche seulement sous la prochaine chose à trouver.
const ITEMS = [
  { id: 'wipe',  text: 'Essuyer la vitre',     hint: 'Bougez la souris sur la buée' },
  { id: 'shake', text: 'Secouer le globe',     hint: 'Maintenez le globe et bougez' },
  { id: 'night', text: 'Passer à la nuit',     hint: 'Le bouton lune, en haut' },
  { id: 'metro', text: 'Appeler le métro',     hint: 'Cliquez sur la station' },
  { id: 'santa', text: 'Trouver le père Noël', hint: 'Regardez le ciel, la nuit…' },
];
const TITLE = 'À découvrir';
 
// Le parchemin en 3 morceaux empilés : le texte est DANS le morceau du milieu,
// les rouleaux sont des images séparées au-dessus et en dessous (impossible de passer dessus).
const SCROLL_TOP = '/textures/scroll_top.png';       // rouleau du haut (590 × 65)
const SCROLL_MIDDLE = '/textures/scroll_middle.png'; // parchemin (590 × 427), s'étire en hauteur
const SCROLL_BOTTOM = '/textures/scroll_bottom.png'; // rouleau du bas (590 × 67)
const CANE_IMAGE = '/textures/cane.png';
const FONT_URL = 'https://fonts.googleapis.com/css2?family=Great+Vibes&display=swap';
 
// Où se trouve le papier dans le morceau du milieu (en % de la largeur), pour y garder le texte
const PAPER_LEFT = 18;   // le papier commence à ~16 % (bord déchiré) : un peu de marge en plus
const PAPER_RIGHT = 19;  // et finit à ~83 %
 
// Aspect "mat" : un peu moins clair et moins saturé, pour ne pas trop ressortir de la scène
const DAY_FILTER = { brightness: 0.93, saturate: 0.8 };
const NIGHT_FILTER = { brightness: 0.62, saturate: 0.7 }; // plus discret la nuit
 
export function createExplore() {
  const font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = FONT_URL;
  document.head.appendChild(font);
 
  const css = document.createElement('style');
  css.textContent = `
    .ex-scroll {
      position: fixed; left: 18px; bottom: 18px; z-index: 30;
      width: clamp(290px, 27vw, 370px);
      display: flex; flex-direction: column;
      font-family: 'Great Vibes', cursive; color: #4a2a10;
      transition: transform 0.7s cubic-bezier(.3,1.25,.5,1), opacity 0.5s, filter 0.4s;
    }
    /* caché au début (avant d'essuyer la vitre) */
    .ex-scroll.hidden { transform: translateX(calc(-100% - 40px)); opacity: 0; pointer-events: none; }
    /* fermé : glisse à gauche, on ne voit plus que les poignées */
    .ex-scroll.closed { transform: translateX(-86%); cursor: pointer; }
    .ex-scroll.closed .ex-body { opacity: 0; }
 
    .ex-roll { display: block; width: 100%; height: auto; pointer-events: none; user-select: none; }
    /* le milieu : le papier s'étire en hauteur, et le texte reste entre ses bords */
    .ex-body { display: flex; flex-direction: column; align-items: center; transition: opacity 0.3s;
      background: url(${SCROLL_MIDDLE}) center / 100% 100% no-repeat;
      padding: 4px ${PAPER_RIGHT}% 6px ${PAPER_LEFT}%; margin: -1px 0; }
    .ex-head { background: none; border: none; padding: 0; cursor: pointer; color: inherit; font: inherit;
      text-align: center; line-height: 1; }
    .ex-title { font-size: 34px; display: block; }
    .ex-count { font-size: 18px; opacity: 0.75; display: block; margin-top: 2px; }
    .ex-line { align-self: stretch; height: 1px; margin: 8px 10px 6px;
      background: linear-gradient(90deg, transparent, rgba(74,42,16,0.45), transparent); }
 
    .ex-list { list-style: none; margin: 0; padding: 0 0 4px; display: flex; flex-direction: column; gap: 6px; }
    .ex-item { display: flex; align-items: center; gap: 10px; }
    .ex-cane { width: 24px; height: 24px; flex: none;
      background: url(${CANE_IMAGE}) center / contain no-repeat;
      filter: grayscale(1) drop-shadow(1px 0 0 #6b4a2a) drop-shadow(-1px 0 0 #6b4a2a) drop-shadow(0 1px 0 #6b4a2a) drop-shadow(0 -1px 0 #6b4a2a);
      opacity: 0.45; transition: all 0.5s; }
    .ex-item.done .ex-cane { opacity: 1; animation: ex-pop 0.7s;
      filter: drop-shadow(1px 0 0 #a3121f) drop-shadow(-1px 0 0 #a3121f) drop-shadow(0 1px 0 #a3121f) drop-shadow(0 -1px 0 #a3121f); }
    .ex-text { font-size: 24px; line-height: 1.1; }
    .ex-item.done .ex-text { opacity: 0.6; text-decoration: line-through;
      text-decoration-color: rgba(163, 18, 31, 0.75); text-decoration-thickness: 2px; }
    .ex-hint { font-size: 17px; opacity: 0.7; line-height: 1.05; display: none; }
    .ex-item.next .ex-hint { display: block; }
 
    @keyframes ex-pop {
      0% { transform: scale(0.3) rotate(-30deg); opacity: 0; }
      60% { transform: scale(1.25) rotate(8deg); opacity: 1; }
      100% { transform: scale(1) rotate(0); }
    }
  `;
  document.head.appendChild(css);
 
  const panel = document.createElement('div');
  panel.className = 'ex-scroll hidden';
  panel.innerHTML = `
    <img class="ex-roll" src="${SCROLL_TOP}" alt="">
    <div class="ex-body">
      <button class="ex-head" title="Ouvrir / fermer">
        <span class="ex-title">${TITLE}</span>
        <span class="ex-count"></span>
      </button>
      <div class="ex-line"></div>
      <ul class="ex-list">
        ${ITEMS.map((it) => `
          <li class="ex-item" data-id="${it.id}">
            <span class="ex-cane"></span>
            <div><div class="ex-text">${it.text}</div><div class="ex-hint">${it.hint}</div></div>
          </li>`).join('')}
      </ul>
    </div>
    <img class="ex-roll" src="${SCROLL_BOTTOM}" alt="">`;
  document.body.appendChild(panel);
 
  const count = panel.querySelector('.ex-count');
  panel.querySelector('.ex-head').addEventListener('click', (e) => {
    e.stopPropagation();
    panel.classList.toggle('closed');
  });
  panel.addEventListener('click', () => { if (panel.classList.contains('closed')) panel.classList.remove('closed'); });
 
  const found = new Set();
  const onAllDone = [];
 
  function refresh() {
    count.textContent = `${found.size} sur ${ITEMS.length}`;
    panel.querySelectorAll('.ex-item').forEach((li) => li.classList.remove('next'));
    const next = ITEMS.find((it) => !found.has(it.id));
    if (next) panel.querySelector(`[data-id="${next.id}"]`).classList.add('next');
  }
  refresh();
 
  function complete(id) {
    if (found.has(id) || !ITEMS.some((it) => it.id === id)) return;
    found.add(id);
    panel.querySelector(`[data-id="${id}"]`).classList.add('done');
    refresh();
    if (found.size === ITEMS.length) onAllDone.forEach((fn) => fn());
  }
 
  // fait glisser le parchemin dans l'écran (une seule fois)
  function show() { panel.classList.remove('hidden'); }
 
  // t : 0 = jour, 1 = nuit (plus sombre la nuit pour ne pas éblouir)
  let lastT = -1;
  function setNight(t) {
    if (Math.abs(t - lastT) < 0.01) return;
    lastT = t;
    const b = DAY_FILTER.brightness + (NIGHT_FILTER.brightness - DAY_FILTER.brightness) * t;
    const s = DAY_FILTER.saturate + (NIGHT_FILTER.saturate - DAY_FILTER.saturate) * t;
    panel.style.filter = `brightness(${b}) saturate(${s}) drop-shadow(0 4px 10px rgba(0,0,0,0.3))`;
  }
  setNight(0);
 
  return { complete, show, setNight, onAllDone: (fn) => onAllDone.push(fn), isDone: (id) => found.has(id) };
}
 