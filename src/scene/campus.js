
// ===== Loads the voxel campus and cuts it to the globe's circle =====
import * as THREE from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';
import { CUT_RADIUS, CUT_TOP_Y } from './config.js';
import { addGlow, litUniform } from './glow.js';
 
const CUT_CENTER = new THREE.Vector3(0, 0, 0);
const BLACK = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); // fallback mask
BLACK.needsUpdate = true;
 
// Cuts away everything outside CUT_RADIUS (only below CUT_TOP_Y)
function applyCircularCut(material) {
  material.side = THREE.DoubleSide; // draw inside faces so cut buildings aren't see-through
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRadius = { value: CUT_RADIUS };
    shader.uniforms.uCenter = { value: CUT_CENTER };
    shader.uniforms.uCutTop = { value: CUT_TOP_Y };
    shader.uniforms.uLit = litUniform; // share of windows lit (from glow.js)
    shader.uniforms.uRandomMask = { value: material.userData.randomMask || BLACK }; // which glowing colours can stay dark
 
    // pass the world position to the fragment shader
    shader.vertexShader = 'varying vec3 vWorldPos;\n' + shader.vertexShader.replace(
      '#include <worldpos_vertex>',
      '#include <worldpos_vertex>\nvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
    );
 
    shader.fragmentShader = 'uniform float uRadius;\nuniform vec3 uCenter;\nuniform float uCutTop;\nuniform float uLit;\nuniform sampler2D uRandomMask;\nvarying vec3 vWorldPos;\n' +
      'float windowHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }\n' +
      shader.fragmentShader
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n' +
          '#ifdef USE_EMISSIVEMAP\n' +
          '  float isWindow = texture2D(uRandomMask, vEmissiveMapUv).r;\n' +   // 1 = window, 0 = tree lights
          '  float windowOn = step(windowHash(floor(vWorldPos / vec3(0.6, 0.75, 0.6))), uLit);\n' +
          '  totalEmissiveRadiance *= mix(1.0, windowOn, isWindow);\n' +       // only windows can stay dark
          '#endif'
        )
        .replace(
          '#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\nif (vWorldPos.y < uCutTop && distance(vWorldPos.xz, uCenter.xz) > uRadius) discard;'
        )
        .replace(
          '#include <dithering_fragment>',
          '#include <dithering_fragment>\nif (!gl_FrontFacing) gl_FragColor.rgb = vec3(0.80, 0.68, 0.58);'
        );
  };
  material.customProgramCacheKey = () => 'circular-cut';
  material.needsUpdate = true;
}
 
// Loads a MagicaVoxel OBJ + MTL from /public/models/ (reusable for other models later)
export async function loadVox(name) {
  const materials = await new MTLLoader().setPath('/models/').loadAsync(`${name}.mtl`);
  materials.preload();
  const obj = await new OBJLoader().setMaterials(materials).setPath('/models/').loadAsync(`${name}.obj`);
  obj.traverse((o) => {
    if (o.isMesh && o.material.map) {
      o.material.map.magFilter = THREE.NearestFilter;
      o.material.map.colorSpace = THREE.SRGBColorSpace;
    }
  });
  await addGlow(obj); // glowing colours light up at night
  return obj;
}
 
export async function loadCampus(scene) {
  const campus = await loadVox('ageii');
  campus.traverse((o) => {
    if (o.isMesh) applyCircularCut(o.material);
  });
  campus.position.y += 10.10;
  campus.position.x -= 0.5; // center campus
  campus.position.z += 0.5; // center campus
  campus.scale.y = 1.5;
  scene.add(campus);
  return campus;
}
 