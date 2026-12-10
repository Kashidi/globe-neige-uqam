// ===== Le père Noël qui traverse le ciel la nuit =====
// Une silhouette dorée lumineuse (traîneau + rennes) qui passe derrière le globe,
// entre les nuages, avec une traînée d'étincelles. Seulement la nuit.
import * as THREE from 'three';

// ---- Réglages ----
const TURN_MID_FLIGHT = false;   // false = ne se retourne jamais pendant un passage
const EVERY = [25, 45];        // secondes entre deux passages (min, max)
const DURATION = 14;           // durée d'un passage (secondes)
const DISTANCE = 105;          // distance du globe (dans les nuages)
const HEIGHT = [18, 38];       // hauteur du passage (min, max)
const ARC = 1.6;               // largeur de l'arc parcouru (radians) : plus grand = traverse plus d'écran
const SIZE = 30;               // largeur de la silhouette
const NIGHT_ONLY = 0.7;        // n'apparaît que si la nuit est à plus de 70 %
const TRAIL = 26;              // nombre d'étincelles dans la traînée

// Dessine la silhouette (rennes + traîneau + père Noël) sur un canvas
function makeSantaTexture() {
  const W = 1024, H = 300;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#ffe9b0';
  g.strokeStyle = '#ffe9b0';
  g.lineCap = 'round';
  g.shadowColor = 'rgba(255, 215, 130, 0.9)';
  g.shadowBlur = 18;

  // un renne au galop (x = position, d = décalage de la foulée)
  function reindeer(x, y, d) {
    g.beginPath(); g.ellipse(x, y, 46, 17, -0.08, 0, Math.PI * 2); g.fill();     // corps
    g.lineWidth = 12;
    g.beginPath(); g.moveTo(x + 34, y - 6); g.lineTo(x + 56, y - 34); g.stroke(); // cou
    g.beginPath(); g.ellipse(x + 64, y - 40, 15, 9, -0.3, 0, Math.PI * 2); g.fill(); // tête
    g.lineWidth = 5;
    g.beginPath();                                                               // bois
    g.moveTo(x + 58, y - 48); g.lineTo(x + 50, y - 74);
    g.moveTo(x + 53, y - 62); g.lineTo(x + 40, y - 70);
    g.moveTo(x + 51, y - 70); g.lineTo(x + 60, y - 84);
    g.moveTo(x + 64, y - 49); g.lineTo(x + 72, y - 76);
    g.moveTo(x + 69, y - 64); g.lineTo(x + 82, y - 70);
    g.stroke();
    g.lineWidth = 7;
    g.beginPath();                                                               // pattes en extension
    g.moveTo(x + 30, y + 8); g.lineTo(x + 52 + d, y + 32);
    g.moveTo(x + 22, y + 10); g.lineTo(x + 40 + d, y + 36);
    g.moveTo(x - 30, y + 8); g.lineTo(x - 54 - d, y + 30);
    g.moveTo(x - 22, y + 10); g.lineTo(x - 44 - d, y + 36);
    g.stroke();
    g.beginPath(); g.moveTo(x - 44, y - 6); g.lineTo(x - 56, y - 14); g.stroke(); // queue
  }

  // rennes de l'avant vers l'arrière
  const ys = [118, 132, 124, 138];
  const xs = [860, 700, 540, 380];
  xs.forEach((x, i) => reindeer(x, ys[i], i % 2 ? 6 : -4));

  // rênes
  g.lineWidth = 3;
  g.beginPath(); g.moveTo(905, 105); g.quadraticCurveTo(560, 175, 250, 165); g.stroke();

  // traîneau
  g.lineWidth = 8;
  g.beginPath(); g.moveTo(40, 230); g.lineTo(250, 230); g.quadraticCurveTo(300, 230, 300, 195); g.stroke(); // patin
  g.beginPath();
  g.moveTo(70, 215); g.quadraticCurveTo(60, 150, 110, 140); g.lineTo(250, 160);
  g.quadraticCurveTo(275, 200, 240, 215); g.closePath(); g.fill();          // caisse
  g.lineWidth = 6;
  g.beginPath(); g.moveTo(110, 215); g.lineTo(110, 230); g.moveTo(220, 215); g.lineTo(220, 230); g.stroke();

  // père Noël + sac
  g.beginPath(); g.arc(165, 128, 32, 0, Math.PI * 2); g.fill();              // corps
  g.beginPath(); g.arc(182, 88, 17, 0, Math.PI * 2); g.fill();               // tête
  g.beginPath(); g.moveTo(168, 80); g.lineTo(200, 76); g.lineTo(155, 52); g.closePath(); g.fill(); // bonnet
  g.beginPath(); g.arc(152, 52, 7, 0, Math.PI * 2); g.fill();                // pompon
  g.beginPath(); g.arc(105, 125, 30, 0, Math.PI * 2); g.fill();              // sac

  // nez rouge du premier renne
  g.shadowColor = 'rgba(255, 40, 40, 1)';
  g.shadowBlur = 25;
  g.fillStyle = '#ff3b3b';
  g.beginPath(); g.arc(927, 82, 8, 0, Math.PI * 2); g.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping; // permet de retourner l'image selon le sens du vol
  return tex;
}

function makeSparkTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,245,210,1)');
  grad.addColorStop(0.3, 'rgba(255,215,130,0.6)');
  grad.addColorStop(1, 'rgba(255,200,100,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSanta({ scene, camera }) {
  const tex = makeSantaTexture();
  const material = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 });
  material.color.setScalar(1.6); // plus lumineux que le blanc : le bloom le fait briller
  const santa = new THREE.Sprite(material);
  santa.scale.set(SIZE, SIZE * 300 / 1024, 1);
  santa.visible = false;
  scene.add(santa);

  // traînée d'étincelles
  const sparkMat = new THREE.SpriteMaterial({ map: makeSparkTexture(), transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false });
  const sparks = [];
  for (let i = 0; i < TRAIL; i++) {
    const s = new THREE.Sprite(sparkMat.clone());
    s.visible = false;
    scene.add(s);
    sparks.push({ sprite: s, life: 0 });
  }
  let nextSpark = 0;

  let night = 0;
  let wait = 8;           // premier passage peu après la tombée de la nuit
  let flying = false;
  let time = 0;
  let startAngle = 0, dir = 1, height = 25;
  let seen = false;
  const onSeen = [];      // fonctions appelées la première fois qu'il est vu

  const pos = new THREE.Vector3(), prevScreen = new THREE.Vector3(), screen = new THREE.Vector3();
  let facingRight = true;   // sens dans lequel il regarde (choisi au début du passage)
  let oppositeTime = 0;     // depuis combien de temps il va dans l'autre sens à l'écran

  function pointOnPath(p, out) {
    const a = startAngle + dir * ARC * p;
    return out.set(Math.sin(a) * DISTANCE, height, Math.cos(a) * DISTANCE);
  }
  function setFacing(right) {
    facingRight = right;
    tex.repeat.x = right ? 1 : -1;
    tex.offset.x = right ? 0 : 1;
  }

  function startFlight() {
    // passe derrière le globe, vu depuis la position actuelle de la caméra
    const camAngle = Math.atan2(camera.position.x, camera.position.z);
    dir = Math.random() < 0.5 ? 1 : -1;
    startAngle = camAngle + Math.PI - dir * ARC / 2;
    height = HEIGHT[0] + Math.random() * (HEIGHT[1] - HEIGHT[0]);
    time = 0;
    flying = true;
    santa.visible = true;
    // orientation décidée une fois : d'où il part à où il arrive, vu de la caméra
    const a = pointOnPath(0.1, new THREE.Vector3()).project(camera);
    const b = pointOnPath(0.9, new THREE.Vector3()).project(camera);
    setFacing(b.x > a.x);
    oppositeTime = 0;
    prevScreen.copy(pointOnPath(0, new THREE.Vector3()).project(camera));
  }

  function setNight(t) { night = t; }

  function update(dt) {
    // étincelles : s'estompent et tombent doucement
    for (const sp of sparks) {
      if (sp.life <= 0) continue;
      sp.life -= dt;
      sp.sprite.position.y -= dt * 1.5;
      sp.sprite.material.opacity = Math.max(0, sp.life / 1.6) * (flying ? 1 : 0.8);
      if (sp.life <= 0) sp.sprite.visible = false;
    }

    if (!flying) {
      if (night < NIGHT_ONLY) { santa.visible = false; return; }
      wait -= dt;
      if (wait <= 0) startFlight();
      return;
    }

    time += dt;
    const p = time / DURATION;
    if (p >= 1 || night < NIGHT_ONLY * 0.8) { // fin du passage (ou le jour revient)
      flying = false;
      santa.visible = false;
      wait = EVERY[0] + Math.random() * (EVERY[1] - EVERY[0]);
      return;
    }

    const a = startAngle + dir * ARC * p;
    pos.set(Math.sin(a) * DISTANCE, height + Math.sin(p * Math.PI * 2) * 3, Math.cos(a) * DISTANCE);
    santa.position.copy(pos);

    // apparaît et disparaît en douceur
    const fade = Math.min(1, p * 6, (1 - p) * 6);
    material.opacity = fade * Math.min(1, (night - NIGHT_ONLY * 0.8) / 0.2);

    // Par défaut, il garde le sens choisi au départ pendant tout le passage : aucun retournement.
    // (Mettre TURN_MID_FLIGHT à true pour qu'il se retourne si la caméra fait le tour.)
    if (TURN_MID_FLIGHT) {
      screen.copy(pos).project(camera);
      const dx = (screen.x - prevScreen.x) / Math.max(dt, 1e-4); // vitesse à l'écran
      const wrongWay = facingRight ? dx < -0.15 : dx > 0.15;
      oppositeTime = wrongWay ? oppositeTime + dt : 0;
      if (oppositeTime > 1.5) { setFacing(!facingRight); oppositeTime = 0; }
      prevScreen.copy(screen);
    }

    // une étincelle derrière le traîneau de temps en temps
    nextSpark -= dt;
    if (nextSpark <= 0) {
      nextSpark = 0.08;
      const sp = sparks.find((s) => s.life <= 0);
      if (sp) {
        const back = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(-dir * SIZE * 0.45);
        sp.sprite.position.copy(pos).add(back).add(new THREE.Vector3(0, -2 + Math.random() * 2, 0));
        const sz = 1.2 + Math.random() * 1.8;
        sp.sprite.scale.set(sz, sz, 1);
        sp.sprite.visible = true;
        sp.life = 1.6;
      }
    }

    // "vu" : la première fois qu'il est bien visible à l'écran
    if (!seen && material.opacity > 0.6 && Math.abs(screen.x) < 0.9 && Math.abs(screen.y) < 0.9 && screen.z < 1) {
      seen = true;
      onSeen.forEach((fn) => fn());
    }
  }

  return { update, setNight, onSeen: (fn) => onSeen.push(fn), flyNow: startFlight };
}