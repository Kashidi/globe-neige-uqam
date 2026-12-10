// ===== Station model (Place-des-Arts), placed at the front and cut to the tunnel =====
import * as THREE from 'three';
import { loadVox } from './campus.js';
import { SNOW_RADIUS, TRACK_Y } from './config.js';

// The station is only drawn between these two radii (the tunnel).
const STATION_INNER = SNOW_RADIUS / 1.5;  // the core's radius: hide anything inside the core
const STATION_OUTER = SNOW_RADIUS - 0.2; // just inside the outer wall: hide anything poking out of the base

// Hides every pixel outside the ring between inner and outer (seen from above)
function applyRingCut(material, inner, outer) {
  material.side = THREE.DoubleSide; // show inside faces where the model is cut
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uInner = { value: inner };
    shader.uniforms.uOuter = { value: outer };

    shader.vertexShader = 'varying vec3 vWorldPos;\n' + shader.vertexShader.replace(
      '#include <worldpos_vertex>',
      '#include <worldpos_vertex>\nvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
    );

    shader.fragmentShader = 'uniform float uInner;\nuniform float uOuter;\nvarying vec3 vWorldPos;\n' +
      shader.fragmentShader
        .replace(
          '#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\nfloat d = length(vWorldPos.xz);\nif (d > uOuter || d < uInner) discard;'
        )
        .replace(
          '#include <dithering_fragment>',
          '#include <dithering_fragment>\nif (!gl_FrontFacing) gl_FragColor.rgb = vec3(0.35, 0.36, 0.40);' // colour of cut faces
        );
  };
  material.customProgramCacheKey = () => 'ring-cut'; // must differ from the campus's 'circular-cut'
  material.needsUpdate = true;
}

export function loadStation(scene) {
  return loadVox('pda').then((station) => {
    // measure it
    const box = new THREE.Box3().setFromObject(station);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    // centre it on x/z and put its bottom at y = 0
    station.position.sub(center);
    station.position.y += size.y / 2 - 0.03; // tiny margin so it doesn't poke through the floor
    station.position.x += 1.5; // center it on the track
    station.position.z -= 1.5; // center it on the track

    // cut it to the tunnel
    station.traverse((o) => {
      if (o.isMesh) applyRingCut(o.material, STATION_INNER, STATION_OUTER);
    });

    // wrap it so you can move it easily
    const holder = new THREE.Group();
    holder.add(station);
    holder.position.set(0, TRACK_Y, 15.2); // front of the base
    scene.add(holder);

    // debug: uncomment to see its outline and size again
    // scene.add(new THREE.BoxHelper(holder, 0xff00ff));
    // console.log('station size (units):', size.x.toFixed(1), size.y.toFixed(1), size.z.toFixed(1));

    return holder;
  });
}