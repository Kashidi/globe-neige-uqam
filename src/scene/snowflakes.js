// ===== Flocons collés tout autour du socle, qui s'allument la nuit =====
// Le modèle MagicaVoxel est à plat : on le met debout, face vers l'extérieur.
// Ses deux couleurs (168,204,204) et (155,206,206) brillent la nuit (voir GLOWS dans glow.js).
import * as THREE from 'three';
import { loadVox } from './campus.js';
import { SNOW_RADIUS } from './config.js';

// ---- Réglages ----
const ROWS = [
  // bande du bas du socle (sous la plaque et le métro), là où il y a le plus de place
  { y: -21.8, size: 4.8, count: 12 },
  // bande du haut : décommente pour une 2e rangée (plus petite)
  // { y: -11.6, size: 3.2, count: 14, offset: 0.5 },
];
const SKIP_FRONT = 0.25;  // laisse libre l'avant (la plaque AGEEI), en radians de chaque côté
const SHIFT = 0.07;       // décale un peu les flocons pour qu'ils ne soient pas tous sur le même cercle
const SINK = 0.1;         // enfonce un peu les flocons dans le socle (évite qu'ils flottent)

export async function loadSnowflakes(scene) {
  const model = await loadVox('snowflake');

  // centre le modèle et le met debout (il est à plat dans le fichier)
  const box = new THREE.Box3().setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  model.position.sub(center);
  const spin = new THREE.Group();          // pour tourner le flocon dans son plan
  spin.add(model);
  const flat = new THREE.Group();
  flat.add(spin);
  flat.rotation.x = Math.PI / 2;          // la face du flocon regarde vers +Z
  const width = Math.max(size.x, size.z); // diamètre du flocon dans le fichier
  const thickness = size.y;

  const group = new THREE.Group();
  for (const row of ROWS) {
    const scale = row.size / width;
    const radius = SNOW_RADIUS + (thickness * scale) / 2 - SINK;
    // réparti régulièrement sur le tour, en sautant l'avant (plaque)
    const arc = Math.PI * 2 - SKIP_FRONT * 2;
    for (let i = 0; i < row.count; i++) {
      const a = SHIFT + SKIP_FRONT + arc * ((i + 0.5 + (row.offset || 0)) / row.count);
      const holder = new THREE.Group();
      const flake = flat.clone();
      flake.scale.setScalar(scale);
      flake.children[0].rotation.y = (i % 2) * (Math.PI / 6); // un sur deux tourné de 30°, plus vivant
      holder.add(flake);
      holder.position.set(Math.sin(a) * radius, row.y, Math.cos(a) * radius); // même repère que les murs
      holder.rotation.y = a;                // +Z local = vers l'extérieur
      group.add(holder);
    }
  }
  scene.add(group);
  return group;
}
