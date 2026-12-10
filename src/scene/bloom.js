// ===== Bloom: soft glow halo around bright things (windows, tree lights, station screen) =====
// Replaces renderer.render(scene, camera) with composer.render().
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// ---- Tune these ----
const NIGHT_STRENGTH = 0.15; // how strong the glow is at night
const DAY_STRENGTH = 0.0;   // no glow during the day
const RADIUS = 0.6;         // how far the glow spreads (0..1)
const THRESHOLD = 0.9;      // only pixels brighter than this glow (lower = more things glow)

export function createBloom({ renderer, scene, camera }) {
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(innerWidth, innerHeight);

  composer.addPass(new RenderPass(scene, camera)); // 1. draw the scene normally
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), DAY_STRENGTH, RADIUS, THRESHOLD);
  composer.addPass(bloomPass);                     // 2. add the glow
  composer.addPass(new OutputPass());              // 3. final colour correction (after the bloom)

  addEventListener('resize', () => {
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(innerWidth, innerHeight);
  });

  // t: 0 = day, 1 = night (from lighting.js)
  function setNight(t) {
    bloomPass.strength = THREE.MathUtils.lerp(DAY_STRENGTH, NIGHT_STRENGTH, t);
  }

  function render() {
    composer.render();
  }

  return { render, setNight, bloomPass };
}
