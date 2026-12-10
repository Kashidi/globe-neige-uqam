// ===== Window models placed in the openings of the base =====
import * as THREE from 'three';
import { loadVox } from './campus.js';
import { SNOW_RADIUS, TRACK_Y, WALL_PIECES } from './config.js';

// ---- Adjust these while positioning ----
const MODEL_NAME = 'window';
const INCLUDE_STATION_GAP = false;  // true = also put one in the big station opening
const DEPTH = 3.4;                  // model depth in units (34 voxels)
const RADIUS = SNOW_RADIUS - DEPTH / 2   - 0.2; // centre of the model: outer face flush with the outer wall
const Y = TRACK_Y-0.046;                  // bottom of the model (tunnel floor)
const ROTATION_OFFSET = 0;          // if they face the wrong way, try Math.PI (or ±Math.PI / 2)
const SHOW_OUTLINES = false;         // pink boxes while you adjust; set false when done

// Works out the centre angle and width (degrees) of each gap between wall pieces
function findGaps(pieces) {
  const sorted = [...pieces].sort((a, b) => a[0] - b[0]);
  const gaps = [];
  for (let i = 0; i < sorted.length; i++) {
    const end = sorted[i][1];
    let nextStart = sorted[(i + 1) % sorted.length][0];
    if (nextStart <= end) nextStart += 360; // wraps past 360°
    gaps.push({ center: ((end + nextStart) / 2) % 360, width: nextStart - end });
  }
  return gaps;
}

export function loadWindows(scene) {
  return loadVox(MODEL_NAME).then((model) => {
    // centre the model on x/z, bottom at y = 0
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    model.position.sub(center);
    model.position.y += size.y / 2;
    console.log('window size (units):', size.x.toFixed(1), size.y.toFixed(1), size.z.toFixed(1));

    let gaps = findGaps(WALL_PIECES);
    if (!INCLUDE_STATION_GAP) {
      const widest = Math.max(...gaps.map((g) => g.width));
      gaps = gaps.filter((g) => g.width !== widest); // skip the big station opening
    }

    const holders = [];
    for (const gap of gaps) {
      const a = THREE.MathUtils.degToRad(gap.center);
      const holder = new THREE.Group();
      holder.add(model.clone());
      holder.position.set(Math.sin(a) * RADIUS, Y, Math.cos(a) * RADIUS); // same angle convention as the walls
      holder.rotation.y = a + ROTATION_OFFSET; // local +Z points outward, X runs along the wall
      scene.add(holder);
      holders.push(holder);

      if (SHOW_OUTLINES) scene.add(new THREE.BoxHelper(holder, 0xff00ff));
      console.log(`window at ${gap.center.toFixed(1)}° (opening ${gap.width}° wide)`);
    }
    return holders;
  });
}