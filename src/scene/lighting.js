// ===== Day / night =====
// One value t goes from 0 (day) to 1 (night); everything is blended from it.

import * as THREE from 'three';
import { glowMaterials, litUniform } from './glow.js';

// ---- Tune these ----
const DAY = { sky: '#9fc4e8', sun: 2.0, sunColor: '#ffffff', ambient: 0.8 };
const NIGHT = { sky: '#0b1026', sun: 0.25, sunColor: '#9db4ff', ambient: 0.25 };
const GLOW_STRENGTH = 3.6;  // how bright the windows are at night
const LIT_SHARE = 0.8;      // share of campus windows lit at night (the rest stay dark)
const TRANSITION = 1.2;     // speed of the day/night change (higher = faster)
const SNOW_DAY_OPACITY = 1.0;
const SNOW_NIGHT_OPACITY = 0.35;          // lower = more see-through at night
const SNOW_NIGHT_TINT = '#ced6eb';        // slightly blue, like snow under moonlight

export function createDayNight({ scene , snow}) {
  // find the lights created in setup.js
  let sun = null, ambient = null;
  scene.traverse((o) => {
    if (o.isDirectionalLight && !sun) sun = o;
    if (o.isAmbientLight && !ambient) ambient = o;
  });

  const snowDay = new THREE.Color('#ffffff'), snowNight = new THREE.Color(SNOW_NIGHT_TINT);
  const daySky = new THREE.Color(DAY.sky), nightSky = new THREE.Color(NIGHT.sky);
  const daySun = new THREE.Color(DAY.sunColor), nightSun = new THREE.Color(NIGHT.sunColor);
  if (!(scene.background instanceof THREE.Color)) scene.background = new THREE.Color(DAY.sky);

  let t = 0;        // current: 0 = day, 1 = night
  let target = 0;   // where it's heading

  // ---- Button ----
  const button = document.createElement('button');
  Object.assign(button.style, {
    position: 'fixed', top: '20px', right: '20px', padding: '10px 18px', fontSize: '16px',
    borderRadius: '999px', border: 'none', background: '#1b2a4a', color: 'white', cursor: 'pointer', zIndex: '30',
  });
  const label = () => { button.textContent = target ? '☀️ Jour' : '🌙 Nuit'; };
  button.onclick = () => { target = target ? 0 : 1; label(); };
  label();
  document.body.appendChild(button);

  function setNight(isNight) { target = isNight ? 1 : 0; label(); }

  // ---- Every frame ----
  function update(dt) {
    t += (target - t) * Math.min(1, TRANSITION * dt);
    const lerp = THREE.MathUtils.lerp;

    scene.background.lerpColors(daySky, nightSky, t);
    if (sun) {
      sun.intensity = lerp(DAY.sun, NIGHT.sun, t);
      sun.color.lerpColors(daySun, nightSun, t);
    }
    if (ambient) ambient.intensity = lerp(DAY.ambient, NIGHT.ambient, t);     scene.environmentIntensity = lerp(1.0, 0.25, t);
    if (snow) {
      snow.points.material.opacity = lerp(SNOW_DAY_OPACITY, SNOW_NIGHT_OPACITY, t);
      snow.points.material.color.lerpColors(snowDay, snowNight, t);
    }
    // windows: brightness follows t; on the campus, more windows switch on as t grows
    const glow = THREE.MathUtils.smoothstep(t, 0.2, 0.9) * GLOW_STRENGTH;
    for (const m of glowMaterials) m.emissiveIntensity = glow;
    litUniform.value = THREE.MathUtils.smoothstep(t, 0.15, 1) * LIT_SHARE;
  }

  return { update, setNight, get t() { return t; } };
}
