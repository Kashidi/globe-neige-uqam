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
import { createSanta } from './scene/santa.js';
import { createExplore } from './scene/explore.js';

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


const santa = createSanta({ scene, camera });
const explore = createExplore();

// le père Noël coche sa ligne quand on le voit
santa.onSeen(() => explore.complete('santa'));

// secouer : le bouton, la barre d'espace, ou saisir le globe et le bouger fort
const originalShake = snow.shake;
snow.shake = (...args) => { explore.complete('shake'); return originalShake(...args); };
const originalPush = snow.push;
snow.push = (ax, ay, az, dt) => {
  if (Math.hypot(ax, ay, az) > 60) explore.complete('shake');
  return originalPush(ax, ay, az, dt);
};

// quand tout est trouvé : une grosse secousse de neige pour fêter ça
explore.onAllDone(() => snow.shake(1));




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
  santa.setNight(dayNight.t);
  explore.setNight(dayNight.t);
  santa.update(dt);

  // les autres découvertes
  if (overlay.wipedShare() > 0.3) { explore.show(); explore.complete('wipe'); }
  if (dayNight.t > 0.9) explore.complete('night');
  if (metro.stopRequested) explore.complete('metro');
  bloom.render();
});