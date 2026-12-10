import './style.css';
import * as THREE from 'three';
import { scene, camera, renderer, controls } from './scene/setup.js';
import { createGlobe } from './scene/globe.js';
import { loadCampus } from './scene/campus.js';
import { loadStation } from './scene/station.js';
import { createMetro } from './scene/metro.js';
import { loadWindows } from './scene/windows.js';
import { createSnow } from './scene/snow.js';
import { createGrab } from './scene/grab.js';
import { createDayNight } from './scene/lighting.js';
import { createBloom } from './scene/bloom.js';
import { createPlaque } from './scene/plaque.js';
import { createOverlay } from './scene/overlay.js';
import { createClouds } from './scene/clouds.js';

createGlobe(scene, renderer);
loadCampus(scene);
loadWindows(scene);
const metro = createMetro({ scene, camera, renderer });
loadStation(scene).then((station) => {
  station.attach(metro.screenGroup); // screen + light now move with the station
});
const overlay = createOverlay();
const bloom = createBloom({ renderer, scene, camera });
const snow = createSnow({ scene, controls });
const dayNight = createDayNight({ scene, snow });
const grab = createGrab({ camera, controls, renderer, snow }); // needs snow, so it comes after
const clouds = createClouds(scene);
createPlaque(scene);

// Shake button
const shakeButton = document.createElement('button');
shakeButton.textContent = '❄ Secouer';
Object.assign(shakeButton.style, {
  position: 'fixed', bottom: '24px', left: '50%', transform: 'translateX(-50%)',
  padding: '10px 22px', fontSize: '16px', borderRadius: '999px', border: 'none',
  background: '#1b2a4a', color: 'white', cursor: 'pointer',
  zIndex: '30',
});
shakeButton.onclick = () => snow.shake(1);
document.body.appendChild(shakeButton);

// Space bar shakes too
addEventListener('keydown', (e) => { if (e.code === 'Space') snow.shake(1); });

// ===== ANIMATION LOOP (the only one) =====
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  metro.update(dt);
  grab.update(dt);     // before controls.update()
  controls.update();
  snow.update(dt);
  dayNight.update(dt);
  bloom.setNight(dayNight.t);  // glow follows the day/night transition
  overlay.setNight(dayNight.t);
  clouds.update(dt);
  clouds.setNight(dayNight.t);
  bloom.render();
});