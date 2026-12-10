// ===== Nuages : mer de nuages sous le globe + ciel nuageux tout autour =====
// Chaque nuage est un amas de "bouffées" douces (sprites) placées en 3D :
// effet de volume quand on tourne, sans le coût d'un vrai nuage volumétrique.
import * as THREE from 'three';

// ---- Réglage principal ----
const DENSITY = 1.0;   // multiplie le nombre de nuages de toutes les couches (0.5 = moitié, si c'est trop lourd)

// ---- Couches de nuages ----
// count: nombre de nuages · spread: 'disc' (partout dans un disque) ou 'ring' (en anneau)
// radius: distance du centre · height: hauteur · width: largeur d'un nuage
// puffs: bouffées par nuage · puffSize: taille d'une bouffée · flat: aplatissement (petit = plus plat)
const LAYERS = [
  { // mer de nuages sous le globe (remplit le bas de l'écran, devant comme derrière)
    count: 46, spread: 'disc', radius: [18, 150], height: [-58, -38],
    width: [50, 95], puffs: [10, 18], puffSize: [22, 40], flat: 0.35,
  },
  { // grand anneau au fond, sur tout l'horizon
    count: 34, spread: 'ring', radius: [110, 190], height: [-30, 70],
    width: [45, 90], puffs: [9, 16], puffSize: [20, 38], flat: 0.45,
  },
  { // nuages à mi-distance, pour la profondeur
    count: 14, spread: 'ring', radius: [60, 95], height: [-30, 15],
    width: [25, 45], puffs: [6, 10], puffSize: [12, 22], flat: 0.5,
  },
];

const DRIFT_SPEED = 0.01;      // rotation lente de tous les nuages autour du globe (rad/s)
const DAY_OPACITY = 0.9;
const NIGHT_OPACITY = 0.55;
const DAY_COLOR = '#ffffff';
const NIGHT_COLOR = '#3a4766'; // gris-bleu sombre la nuit
const SHADE = 0.72;            // dessous des nuages plus foncé (1 = pas d'ombrage)

// Texture d'une bouffée : plusieurs disques flous superposés, pour un bord irrégulier
function makePuffTexture(seed) {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  let s = seed;
  const rand = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 14; i++) {
    const r = size * (0.16 + rand() * 0.2);
    const x = size / 2 + (rand() - 0.5) * size * 0.45;
    const y = size / 2 + (rand() - 0.5) * size * 0.3;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(255,255,255,0.55)');
    grad.addColorStop(0.6, 'rgba(255,255,255,0.25)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const between = ([a, b]) => a + Math.random() * (b - a);

export function createClouds(scene) {
  const textures = [makePuffTexture(1), makePuffTexture(7), makePuffTexture(23), makePuffTexture(41)];
  const all = new THREE.Group();
  scene.add(all);

  // Un seul matériau par niveau d'ombrage (au lieu d'un par bouffée) : plus léger
  const SHADE_LEVELS = 4;
  const materials = [];
  for (let t = 0; t < textures.length; t++) {
    for (let l = 0; l < SHADE_LEVELS; l++) {
      const m = new THREE.SpriteMaterial({ map: textures[t], transparent: true, depthWrite: false, opacity: DAY_OPACITY });
      m.userData.shade = THREE.MathUtils.lerp(SHADE, 1, l / (SHADE_LEVELS - 1));
      materials.push(m);
    }
  }
  const materialFor = (texIndex, shade01) =>
    materials[texIndex * SHADE_LEVELS + Math.round(THREE.MathUtils.clamp(shade01, 0, 1) * (SHADE_LEVELS - 1))];

  let puffCount = 0;
  for (const layer of LAYERS) {
    const count = Math.round(layer.count * DENSITY);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = layer.spread === 'disc'
        ? layer.radius[0] + Math.sqrt(Math.random()) * (layer.radius[1] - layer.radius[0]) // réparti uniformément
        : between(layer.radius);
      const cloud = new THREE.Group();
      cloud.position.set(Math.sin(angle) * radius, between(layer.height), Math.cos(angle) * radius);

      const width = between(layer.width);
      const puffs = Math.round(between(layer.puffs));
      for (let p = 0; p < puffs; p++) {
        const px = (Math.random() - 0.5) * width;
        const py = (Math.random() - 0.5) * width * layer.flat * 0.5 - Math.abs(px) * 0.08; // bombé au centre
        const pz = (Math.random() - 0.5) * width * 0.6;
        const shade01 = py / (width * layer.flat * 0.5) + 0.5; // bas = foncé, haut = clair
        const sprite = new THREE.Sprite(materialFor(p % textures.length, shade01));
        sprite.position.set(px, py, pz);
        const size = between(layer.puffSize) * (1 - Math.abs(px) / width * 0.8);
        sprite.scale.set(size * 1.5, size * (0.6 + layer.flat), 1);
        cloud.add(sprite);
        puffCount++;
      }
      all.add(cloud);
    }
  }
  console.log(`nuages : ${puffCount} bouffées`);

  const day = new THREE.Color(DAY_COLOR), night = new THREE.Color(NIGHT_COLOR);
  const tmp = new THREE.Color();
  let lastT = -1;

  // t : 0 = jour, 1 = nuit
  function setNight(t) {
    if (Math.abs(t - lastT) < 0.005) return;
    lastT = t;
    tmp.lerpColors(day, night, t);
    const opacity = THREE.MathUtils.lerp(DAY_OPACITY, NIGHT_OPACITY, t);
    for (const m of materials) {
      m.color.copy(tmp).multiplyScalar(m.userData.shade);
      m.opacity = opacity;
    }
  }
  setNight(0);

  function update(dt) {
    all.rotation.y += DRIFT_SPEED * dt;
  }

  return { update, setNight, group: all };
}
