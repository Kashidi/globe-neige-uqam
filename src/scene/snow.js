
 
// ===== Snow inside the globe: falls slowly like in liquid, settles, and flies up when shaken =====
import * as THREE from 'three';
import { GLOBE_RADIUS, GROUND_Y } from './config.js';
 
// ---- Tune these ----
const COUNT = 10500;          // number of flakes
const AMBIENT_COUNT = 720;   // flakes that keep falling forever (respawn at the top), so it's never fully still
const FLAKE_SIZE = 0.5;      // size on screen
const GRAVITY = 3.5;         // how strongly they sink
const DRAG = 1.6;            // "thickness" of the liquid: higher = slower, floatier
const WOBBLE = 0.45;         // little random side drift while falling
const SHAKE_UP = 30;         // how high a full shake throws the snow
const SHAKE_SIDE = 26;       // random sideways scatter
const SHAKE_OUT = 10;        // extra push outward toward the glass, so it fills the whole globe
const DRIFT = 0.5;           // gentle sideways current each flake follows while falling (units/s)
const SWIRL = 4;             // how much spinning the globe makes the snow swirl
const SPIN_THRESHOLD = 1.2;  // how fast (rad/s) you must spin the globe before it stirs the snow
 
const MARGIN = 0.4;                      // keep flakes this far from the glass
const R = GLOBE_RADIUS - MARGIN;         // inner radius they can reach
const FLOOR = GROUND_Y + 0.05;           // where they land
 
// Soft round dot texture for each flake
function makeFlakeTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.8)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
 
// Random point inside the globe, above the ground (minY lets you spawn only near the top)
function randomPointInGlobe(out, i, minY = FLOOR + 0.2) {
  let x, y, z;
  do {
    x = (Math.random() * 2 - 1) * R;
    y = minY + Math.random() * (R - minY);
    z = (Math.random() * 2 - 1) * R;
  } while (x * x + y * y + z * z > R * R);
  out[i * 3] = x;
  out[i * 3 + 1] = y;
  out[i * 3 + 2] = z;
}
 
// Spawn point for an ambient flake: spread evenly across the whole width of the globe,
// as high as the glass allows at that spot (so edge flakes aren't crowded out)
function ambientSpawn(out, i) {
  const ground = Math.sqrt(R * R - FLOOR * FLOOR);      // glass radius at ground level
  const r = ground * 0.95 * Math.sqrt(Math.random());   // sqrt = even spread over the disc
  const a = Math.random() * Math.PI * 2;
  const maxY = Math.sqrt(Math.max(0, R * R - r * r));   // top of the glass above this spot
  const minY = Math.max(FLOOR + 1, maxY * 0.3);
  out[i * 3] = Math.cos(a) * r;
  out[i * 3 + 1] = minY + Math.random() * (maxY - minY);
  out[i * 3 + 2] = Math.sin(a) * r;
}
 
export function createSnow({ scene, controls }) {
  const pos = new Float32Array(COUNT * 3);
  const vel = new Float32Array(COUNT * 3);
  const weight = new Float32Array(COUNT);   // each flake falls at a slightly different speed
  const resting = new Uint8Array(COUNT);    // 1 = lying on the ground
  const driftX = new Float32Array(COUNT);   // each flake's own gentle sideways current
  const driftZ = new Float32Array(COUNT);
 
  for (let i = 0; i < COUNT; i++) {
    randomPointInGlobe(pos, i);             // start in the air: snowing when the page opens
    weight[i] = 0.6 + Math.random() * 0.8;
    const a = Math.random() * Math.PI * 2;
    const d = DRIFT * (0.3 + Math.random() * 0.7);
    driftX[i] = Math.cos(a) * d;
    driftZ[i] = Math.sin(a) * d;
  }
 
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const material = new THREE.PointsMaterial({
    size: FLAKE_SIZE,
    map: makeFlakeTexture(),
    transparent: true,
    depthWrite: false,       // flakes don't hide each other
    sizeAttenuation: true,   // farther flakes look smaller
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false; // positions change every frame
  scene.add(points);
 
  // ---- Shake: throws every flake up and around ----
  // strength: 0..1 (1 = full shake). swirl: -1..1, spins the snow around the vertical axis
  function shake(strength = 1, swirl = 0) {
    for (let i = 0; i < COUNT; i++) {
      resting[i] = 0;
      const ix = i * 3;
      const x = pos[ix], z = pos[ix + 2];
      const r = Math.hypot(x, z) || 1;
 
      // up (varied), a random sideways direction, and a push outward toward the glass
      const up = (0.4 + Math.random() * 1.2) * SHAKE_UP;
      const dir = Math.random() * Math.PI * 2;
      const side = Math.random() * SHAKE_SIDE;
      const out = (0.5 + Math.random()) * SHAKE_OUT;
 
      vel[ix] += (Math.cos(dir) * side + (x / r) * out) * strength;
      vel[ix + 1] += up * strength;
      vel[ix + 2] += (Math.sin(dir) * side + (z / r) * out) * strength;
 
      if (swirl) { // push along the circle around the centre
        vel[ix] += (z / r) * SWIRL * swirl * strength;
        vel[ix + 2] += (-x / r) * SWIRL * swirl * strength;
      }
    }
  }
 
  // ---- Inertia: when the globe accelerates, the liquid (and snow) lags behind ----
  // ax, ay, az: the globe's acceleration (units/s²) this frame
  const INERTIA = 0.6;        // how much the snow lags behind the globe's movement
  const LIFT_THRESHOLD = 0.4; // how hard you must move it to lift snow off the ground
  function push(ax, ay, az, dt) {
    const k = INERTIA * dt;
    const strength = Math.hypot(ax, ay, az) * k; // velocity change this frame
    if (strength < 0.01) return;
    for (let i = 0; i < COUNT; i++) {
      if (resting[i] && strength < LIFT_THRESHOLD) continue;
      resting[i] = 0;
      const ix = i * 3;
      vel[ix] += -ax * k + (Math.random() - 0.5) * strength;
      vel[ix + 1] += -ay * k + Math.random() * strength * 0.6; // turbulence lifts a bit
      vel[ix + 2] += -az * k + (Math.random() - 0.5) * strength;
    }
  }
 
  // ---- Spinning the globe fast stirs the snow ----
  let lastAzimuth = controls.getAzimuthalAngle();
  let lastPolar = controls.getPolarAngle();
 
  function stirFromRotation(dt) {
    const az = controls.getAzimuthalAngle();
    const po = controls.getPolarAngle();
    let dAz = az - lastAzimuth;
    if (dAz > Math.PI) dAz -= Math.PI * 2;   // crossing ±180°
    if (dAz < -Math.PI) dAz += Math.PI * 2;
    const dPo = po - lastPolar;
    lastAzimuth = az;
    lastPolar = po;
    if (dt <= 0) return;
 
    const spinSpeed = Math.hypot(dAz, dPo) / dt; // rad/s
    if (spinSpeed > SPIN_THRESHOLD) {
      const amount = Math.min(0.25, (spinSpeed - SPIN_THRESHOLD) * dt * 0.6);
      shake(amount, -Math.sign(dAz)); // snow lags behind the spin, like liquid
    }
  }
 
  // ---- Every frame ----
  function update(dt) {
    if (dt <= 0) return;
    stirFromRotation(dt);
 
    const damp = Math.exp(-DRAG * dt);
    for (let i = 0; i < COUNT; i++) {
      if (resting[i]) continue;
      const ix = i * 3;
 
      // forces: sinking + its own sideways current + a little random wobble
      // (current × DRAG so that, after drag, the flake drifts at exactly its drift speed)
      vel[ix] += (driftX[i] * DRAG + (Math.random() - 0.5) * WOBBLE * 10) * dt;
      vel[ix + 1] -= GRAVITY * weight[i] * dt;
      vel[ix + 2] += (driftZ[i] * DRAG + (Math.random() - 0.5) * WOBBLE * 10) * dt;
 
      // liquid drag
      vel[ix] *= damp;
      vel[ix + 1] *= damp;
      vel[ix + 2] *= damp;
 
      // move
      pos[ix] += vel[ix] * dt;
      pos[ix + 1] += vel[ix + 1] * dt;
      pos[ix + 2] += vel[ix + 2] * dt;
 
      // stay inside the glass: push back and bounce softly
      const x = pos[ix], y = pos[ix + 1], z = pos[ix + 2];
      const len = Math.hypot(x, y, z);
      if (len > R) {
        const nx = x / len, ny = y / len, nz = z / len;
        pos[ix] = nx * R;
        pos[ix + 1] = ny * R;
        pos[ix + 2] = nz * R;
        const outward = vel[ix] * nx + vel[ix + 1] * ny + vel[ix + 2] * nz;
        if (outward > 0) {
          vel[ix] -= nx * outward;
          vel[ix + 1] -= ny * outward;
          vel[ix + 2] -= nz * outward;
        }
      }
 
      // land on the ground
      if (pos[ix + 1] < FLOOR) {
        if (i < AMBIENT_COUNT) {
          ambientSpawn(pos, i);                // ambient flake: start again, anywhere across the globe
          vel[ix] = vel[ix + 1] = vel[ix + 2] = 0;
        } else {
          pos[ix + 1] = FLOOR;
          vel[ix] = vel[ix + 1] = vel[ix + 2] = 0;
          resting[i] = 1;
        }
      }
    }
    geometry.attributes.position.needsUpdate = true;
  }
 
  return { update, shake, push, points };
}
 