// ===== Liste "À découvrir" : se coche toute seule quand on trouve chaque chose =====

// ---- Les choses à découvrir (id, texte, indice affiché sous le texte) ----
const ITEMS = [
  { id: 'wipe',  text: 'Essuyer la vitre',        hint: 'Bougez la souris sur la buée' },
  { id: 'shake', text: 'Secouer le globe',        hint: 'Maintenez le globe et bougez, ou « Secouer »' },
  { id: 'night', text: 'Passer à la nuit',        hint: 'Bouton 🌙 en haut à droite' },
  { id: 'metro', text: 'Appeler le métro',        hint: 'Cliquez sur la station' },
  { id: 'santa', text: 'Trouver le père Noël',    hint: 'Regardez le ciel… la nuit' },
];
const DONE_MESSAGE = '🎄 Joyeuses Fêtes ! Vous avez tout découvert.';

export function createExplore() {
  const css = document.createElement('style');
  css.textContent = `
    .ex-panel { position: fixed; left: 20px; bottom: 20px; z-index: 30; width: 260px;
      background: rgba(27, 42, 74, 0.88); color: #fff; border-radius: 16px;
      font-family: system-ui, sans-serif; box-shadow: 0 6px 24px rgba(0,0,0,0.3);
      backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); overflow: hidden; }
    .ex-head { display: flex; align-items: center; justify-content: space-between; width: 100%;
      padding: 12px 16px; background: none; border: none; color: #fff; font-size: 15px;
      font-weight: bold; cursor: pointer; }
    .ex-count { font-size: 13px; opacity: 0.8; }
    .ex-list { list-style: none; margin: 0; padding: 0 16px 12px; }
    .ex-panel.closed .ex-list { display: none; }
    .ex-item { display: flex; gap: 10px; padding: 7px 0; border-top: 1px solid rgba(255,255,255,0.1); }
    .ex-box { width: 20px; height: 20px; flex: none; border-radius: 6px; border: 2px solid rgba(255,255,255,0.6);
      display: flex; align-items: center; justify-content: center; font-size: 13px; transition: all 0.3s; }
    .ex-item.done .ex-box { background: #ffd27a; border-color: #ffd27a; color: #1b2a4a; transform: scale(1.1); }
    .ex-item.done .ex-text { text-decoration: line-through; opacity: 0.7; }
    .ex-text { font-size: 14px; }
    .ex-hint { font-size: 12px; opacity: 0.65; margin-top: 2px; }
    .ex-item.done .ex-hint { display: none; }
    .ex-done { margin: 0 16px 14px; padding: 10px; border-radius: 10px; background: #ffd27a; color: #1b2a4a;
      font-size: 14px; font-weight: bold; text-align: center; display: none; animation: ex-pop 0.6s; }
    .ex-panel.closed .ex-done { display: none !important; }
    @keyframes ex-pop { 0% { transform: scale(0.7); opacity: 0; } 70% { transform: scale(1.05); } 100% { transform: scale(1); opacity: 1; } }
  `;
  document.head.appendChild(css);

  const panel = document.createElement('div');
  panel.className = 'ex-panel';
  panel.innerHTML = `
    <button class="ex-head"><span>✨ À découvrir</span><span class="ex-count"></span></button>
    <ul class="ex-list">
      ${ITEMS.map((it) => `
        <li class="ex-item" data-id="${it.id}">
          <span class="ex-box"></span>
          <div><div class="ex-text">${it.text}</div><div class="ex-hint">${it.hint}</div></div>
        </li>`).join('')}
    </ul>
    <div class="ex-done">${DONE_MESSAGE}</div>`;
  document.body.appendChild(panel);

  const count = panel.querySelector('.ex-count');
  const doneBox = panel.querySelector('.ex-done');
  panel.querySelector('.ex-head').onclick = () => panel.classList.toggle('closed'); // ouvrir / fermer

  const found = new Set();
  const onAllDone = [];
  const refresh = () => { count.textContent = `${found.size}/${ITEMS.length}`; };
  refresh();

  function complete(id) {
    if (found.has(id) || !ITEMS.some((it) => it.id === id)) return;
    found.add(id);
    const li = panel.querySelector(`[data-id="${id}"]`);
    li.classList.add('done');
    li.querySelector('.ex-box').textContent = '✓';
    refresh();
    if (found.size === ITEMS.length) {
      doneBox.style.display = 'block';
      onAllDone.forEach((fn) => fn());
    }
  }

  return { complete, onAllDone: (fn) => onAllDone.push(fn), isDone: (id) => found.has(id) };
}
