
// ===== Metro train, station signal, jingle, click to stop =====
import * as THREE from 'three';
import {
  SNOW_RADIUS, TRACK_RADIUS, TRACK_Y, WINDOW_Y,
  GREEN_SECONDS, RED_SECONDS, NORMAL_SPEED, BRAKE_ZONE, MIN_SPEED, ACCEL, JINGLE_URL, DING_URL,
} from './config.js';
import { loadVox } from './campus.js';
 
const TAU = Math.PI * 2;
const wrap = (a) => ((a % TAU) + TAU) % TAU;
 
// ----- Train model settings -----
const CAB_MODEL = 'trainA';     // front car (also used, turned around, as the back car)
const MIDDLE_MODEL = 'trainB';  // middle car(s)
const CAR_COUNT = 3;            // 3 = A + B + A(turned). 4 = A + B + B + A(turned), etc.
const CAR_GAP = 0.15;           // space between cars (units)
const FLIP_FRONT = false;       // true if the train drives backwards
 
// Lays a loaded model along X, centres it, puts its bottom at y = 0, and returns it wrapped + its length
function prepareCar(model) {
  let box = new THREE.Box3().setFromObject(model);
  let size = box.getSize(new THREE.Vector3());
  if (size.z > size.x) model.rotation.y = Math.PI / 2; // modelled along Z: turn it
  if (FLIP_FRONT) model.rotation.y += Math.PI;
 
  box = new THREE.Box3().setFromObject(model);
  size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  model.position.sub(center);
  model.position.y += size.y / 2;
 
  const wrapper = new THREE.Group(); // keeps the centring when cloned
  wrapper.add(model);
  return { wrapper, length: size.x, size };
}
 
// ----- Placeholder car (swap for your voxel model later; front faces +X) -----
function makeCar() {
  const car = new THREE.Group();
 
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.5, 2, 1.6), new THREE.MeshStandardMaterial({ color: 0xf2f2f2 }));
  body.position.y = 1; // so the bottom sits at y = 0
  car.add(body);
 
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.3, 1.62), new THREE.MeshStandardMaterial({ color: 0x1e5aa8 }));
  stripe.position.y = 0.5;
  car.add(stripe);
 
  const windows = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 0.5, 1.62),
    new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffd27a, emissiveIntensity: 0 })
  );
  windows.position.y = 1.3;
  car.add(windows);
 
  return car;
}
 
export function createMetro({ scene, camera, renderer }) {
  // ----- Cars -----
  // Each car is a holder group: it starts with the placeholder box, then gets the real model once loaded.
  const cars = [];
  for (let i = 0; i < CAR_COUNT; i++) {
    const holder = new THREE.Group();
    holder.add(makeCar());
    scene.add(holder);
    cars.push(holder);
  }
 
  // Angle offset of each car behind the front car (depends on each car's length)
  let carOffsets = [];
  let stopAngle = 0; // the train's MIDDLE stops at the station (angle 0)
  function computeSpacing(lengths) {
    carOffsets = [0];
    for (let i = 1; i < lengths.length; i++) {
      const between = lengths[i - 1] / 2 + CAR_GAP + lengths[i] / 2; // centre to centre
      carOffsets.push(carOffsets[i - 1] + between / TRACK_RADIUS);
    }
    stopAngle = carOffsets[carOffsets.length - 1] / 2;
  }
  computeSpacing(Array(CAR_COUNT).fill(3.5)); // placeholder lengths for now
 
  Promise.all([loadVox(CAB_MODEL), loadVox(MIDDLE_MODEL)]).then(([cabModel, middleModel]) => {
    const cab = prepareCar(cabModel);
    const middle = prepareCar(middleModel);
 
    const lengths = [];
    cars.forEach((holder, i) => {
      holder.clear();
      const isFront = i === 0;
      const isBack = i === CAR_COUNT - 1;
      const source = isFront || isBack ? cab : middle;
      const copy = source.wrapper.clone();
      if (isBack) copy.rotation.y = Math.PI; // back car: cab turned around
      holder.add(copy);
      lengths.push(source.length);
    });
 
    computeSpacing(lengths);
    console.log('trainA size (units):', cab.size.x.toFixed(1), cab.size.y.toFixed(1), cab.size.z.toFixed(1));
    console.log('trainB size (units):', middle.size.x.toFixed(1), middle.size.y.toFixed(1), middle.size.z.toFixed(1));
  });
 
  let angle = Math.PI; // start at the back
  let speed = NORMAL_SPEED;
  let state = 'running'; // 'running' | 'green' | 'red'
  let timer = 0;
  let stopRequested = false;
 
  // ----- Station screen: shows the countdown and turns green / red (it's also the light) -----
  // Move/resize these until the panel covers your white voxel screen.
  const SCREEN_POS = new THREE.Vector3(1, WINDOW_Y + 0.26, 11.67); // world position of the screen's centre
  const SCREEN_W = 6.5;            // width in units (voxels / 10)
  const SCREEN_H = 1.9;            // height in units
  const SCREEN_ROTATION_Y = 0;     // if you can't see it, it's facing away: try Math.PI
  const SHOW_SCREEN_OUTLINE = false; // pink outline while you place it; set false when done
 
  const COLORS = {
    white: { bg: '#f4f4f4', text: '#1b2a4a', light: 0xffffff, intensity: 0.05 },
    green: { bg: '#1fd65a', text: '#ffffff', light: 0x22ff55, intensity: 3 },
    red:   { bg: '#ff2a2a', text: '#ffffff', light: 0xff2222, intensity: 3 },
  };
 
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const screenTexture = new THREE.CanvasTexture(canvas);
  screenTexture.colorSpace = THREE.SRGBColorSpace;
 
  // The screen and its light move together as one group
  const screenGroup = new THREE.Group();
  screenGroup.position.copy(SCREEN_POS);
  screenGroup.rotation.y = SCREEN_ROTATION_Y;
  scene.add(screenGroup);
 
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(SCREEN_W, SCREEN_H),
    new THREE.MeshBasicMaterial({ map: screenTexture, toneMapped: false }) // always bright, like a real screen
  );
  screenGroup.add(screen);
 
  const screenGlow = new THREE.PointLight(0xffffff, 0, 6); // coloured light shining from the screen
  screenGlow.position.set(0, 0, 0.5);                       // a bit in front of it
  screenGroup.add(screenGlow);
 
  if (SHOW_SCREEN_OUTLINE) scene.add(new THREE.BoxHelper(screen, 0xff00ff));
 
  let lastScreen = '';
  function drawScreen(colorName, line1 = '', line2 = '') {
    const key = colorName + line1 + line2;
    if (key === lastScreen) return; // only redraw when something changes
    lastScreen = key;
 
    const c = COLORS[colorName];
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = c.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (line2) {
      ctx.font = 'bold 56px sans-serif';
      ctx.fillText(line1, 256, 85);
      ctx.font = 'bold 96px sans-serif';
      ctx.fillText(line2, 256, 175);
    } else if (line1) {
      ctx.font = 'bold 72px sans-serif';
      ctx.fillText(line1, 256, 128);
    }
    screenTexture.needsUpdate = true;
 
    screenGlow.color.setHex(c.light);
    screenGlow.intensity = c.intensity;
  }
  drawScreen('white');
 
  // Time (seconds) for the train to reach the station, following the braking rule in update()
  const D_MIN = MIN_SPEED * BRAKE_ZONE / NORMAL_SPEED;
  function brakingTime(d) {
    if (d <= D_MIN) return d / MIN_SPEED;
    return (BRAKE_ZONE / NORMAL_SPEED) * Math.log(d / D_MIN) + D_MIN / MIN_SPEED;
  }
  function secondsToStation(distance) {
    if (distance > BRAKE_ZONE) return (distance - BRAKE_ZONE) / NORMAL_SPEED + brakingTime(BRAKE_ZONE);
    return brakingTime(distance);
  }
 
  // ----- Jingle -----
  let audioCtx = null;
  const jingle = JINGLE_URL ? new Audio(JINGLE_URL) : null; // loaded once, ready to play
  const ding = new Audio(DING_URL); // click sound
  if (ding) ding.volume = 0.35;
  function playJingle() {
    if (jingle) {
      jingle.volume = 0.27;
      jingle.currentTime = 0;
      jingle.play().catch((err) => console.warn('jingle failed:', err));
      return;
    }
    audioCtx ??= new AudioContext(); // placeholder: three rising notes
    [392, 494, 587].forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.frequency.value = freq;
      osc.connect(gain).connect(audioCtx.destination);
      const t = audioCtx.currentTime + i * 0.35;
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }
 
  // ----- Click on the station -----
  const stationHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(17, 4, 4),
    new THREE.MeshBasicMaterial({ color: 0xff00ff, transparent: true, opacity: 0.0, depthWrite: false }) // set opacity to 0 when placed
  );
  stationHitbox.position.set(1, WINDOW_Y, SNOW_RADIUS - 1);
  scene.add(stationHitbox);
 
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downX = 0, downY = 0;
 
  function hitsStation(e) {
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObject(stationHitbox).length > 0;
  }
 
  renderer.domElement.addEventListener('pointerdown', (e) => { downX = e.clientX; downY = e.clientY; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return; // was a drag
    if (hitsStation(e) && state === 'running') {
      stopRequested = true;
      ding.currentTime = 0;
      ding.play().catch((err) => console.warn('ding failed:', err));
      audioCtx ??= new AudioContext(); // unlock sound on the click

            if (jingle) {
        jingle.muted = true;
        jingle.play()
          .then(() => { jingle.pause(); jingle.currentTime = 0; })
          .catch((err) => console.warn('jingle unlock failed:', err))
          .finally(() => { jingle.muted = false; }); // always unmute, even if it failed
      }
    }
  });
  renderer.domElement.addEventListener('pointermove', (e) => {
    renderer.domElement.style.cursor = hitsStation(e) ? 'pointer' : '';
  });
 
  // ----- Update (call every frame) -----
  function update(dt) {
    if (state === 'running') {
      const distance = wrap(stopAngle - angle); // angle left before the stop point
 
      if (stopRequested && distance < BRAKE_ZONE) {
        speed = Math.max(MIN_SPEED, NORMAL_SPEED * (distance / BRAKE_ZONE)); // brake
        if (distance <= speed * dt) { // arrived this frame
          angle += distance;
          speed = 0;
          state = 'green';
          timer = GREEN_SECONDS;
        }
      } else {
        speed += (NORMAL_SPEED - speed) * Math.min(1, ACCEL * dt); // speed back up
      }
      angle += speed * dt;
 
    } else if (state === 'green') {
      timer -= dt;
      if (timer <= 0) {
        state = 'red';
        timer = RED_SECONDS;
        playJingle();
      }
 
    } else if (state === 'red') {
      timer -= dt;
      if (timer <= 0) {
        state = 'running';
        stopRequested = false;
      }
    }
 
    // ----- What the screen shows -----
    if (state === 'green') {
      drawScreen('green', `${Math.ceil(timer)} s`);   // at the platform: time left
    } else if (state === 'red') {
      drawScreen('red');                              // jingle, doors closing
    } else if (stopRequested) {
      const eta = Math.ceil(secondsToStation(wrap(stopAngle - angle)));
      drawScreen('white', 'Prochain train', `${eta} s`);        // countdown after the click
    } else {
      drawScreen('white');                                      // idle: blank white
    }
 
    cars.forEach((car, i) => {
      const a = angle - carOffsets[i];
      car.position.set(Math.sin(a) * TRACK_RADIUS, TRACK_Y, Math.cos(a) * TRACK_RADIUS);
      car.rotation.y = a;
    });
  }
 
   return { update, cars, screenGroup, get stopRequested() { return stopRequested; } };
}