// ===== Glass globe, base, rims, metro tunnel (walls, core, floor, rails) =====
import * as THREE from 'three';
import {
  GLOBE_RADIUS, SNOW_RADIUS, GROUND_Y,
  TRACK_RADIUS, TRACK_Y, WALL_HEIGHT, WALL_Y, WALL_PIECES,
} from './config.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';


const deg = THREE.MathUtils.degToRad;

const BASE_COLOR = 0x8e1019;

// Materials
const navy = new THREE.MeshStandardMaterial({ color: BASE_COLOR, roughness: 0.4 });
const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1.0, metalness: 0.0 });
const tunnelDark = new THREE.MeshStandardMaterial({ color: 0xf3f3f3, roughness: 0.15, metalness: 0.9 });





// Helper: a solid ring (circle with a hole), from y to y + height
function makeRing(inner, outer, height, y, material) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outer, 0, Math.PI * 2, false); // outer circle
  const hole = new THREE.Path();
  hole.absarc(0, 0, inner, 0, Math.PI * 2, true);   // inner circle (hole)
  shape.holes.push(hole);

  const geometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 256 });
  geometry.rotateX(-Math.PI / 2); // goes from y = 0 to y = height
  const ring = new THREE.Mesh(geometry, material);
  ring.position.y = y;
  return ring;
}

// Bottom lip of the base: an S-curve profile spun around the centre
function makeFoot(material) {
  const R0 = SNOW_RADIUS;        // starts flush against the base wall
  const R1 = SNOW_RADIUS + 1.55; // outer edge of the lip
  const H = 1.6;                 // total height of the lip

  // Draw the profile (x = distance from centre, y = height), following your sketch:
  const profile = new THREE.Path();
  profile.moveTo(R0, H);                                        // top, against the base
  profile.bezierCurveTo(R0 + 0.6, H, R0 + 0.65, H - 0.7,        // starts flat, curves down…
                        R1 - 0.3, H - 0.75);                    // …and flattens out again (the S)
  profile.quadraticCurveTo(R1, H - 0.75, R1, H - 1.05);         // rounded corner
  profile.lineTo(R1, 0);                                        // straight down the outside
  profile.lineTo(0, 0);                                         // flat bottom, closes it underneath

  const points = profile.getPoints(24).reverse(); // reverse so the surface faces outward
  const geometry = new THREE.LatheGeometry(points, 128);
  return new THREE.Mesh(geometry, material);
}

export function createGlobe(scene, renderer) {
  // ----- Environment -----
    // environment only for the gold ring (needs the renderer, so it's created here)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const ringEnv = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const gold = new THREE.MeshStandardMaterial({
    color: 0xd4af37, metalness: 1, roughness: 0.03,
    envMap: ringEnv,
    envMapIntensity: 0.8,
  });

  // ----- Glass -----
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(GLOBE_RADIUS, 64, 64, 0, Math.PI * 2, 0, Math.acos(GROUND_Y / GLOBE_RADIUS)),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1.0, opacity: 1.0, roughness: 0.0, metalness: 0.0, ior: 1.0, thickness: 0.1 , depthWrite: false})
  );
  scene.add(glass);

  // ----- Base, upper half -----
  const baseUpperScreen = new THREE.Mesh(new THREE.CylinderGeometry(SNOW_RADIUS-0.1, SNOW_RADIUS-0.1, 5, 64), white);
  baseUpperScreen.position.y = -11.44;
  scene.add(baseUpperScreen);

  const baseUpper = new THREE.Mesh(new THREE.CylinderGeometry(SNOW_RADIUS, SNOW_RADIUS, 5, 64), navy);
  baseUpper.position.y = -11.452;
  scene.add(baseUpper);

  // top rim (where the glass meets the base)
  scene.add(makeRing(SNOW_RADIUS, SNOW_RADIUS + 0.7, 1.0, GROUND_Y - 1.0 / 2, gold));

  // ----- Metro band -----
  scene.add(makeRing(SNOW_RADIUS -0.2, SNOW_RADIUS + 0.4, 0.65, -14.2, gold));     // rim above the windows
  scene.add(makeRing(SNOW_RADIUS, SNOW_RADIUS + 0.4, 0.65, -17.9, gold));  // rim below the windows

  // wall pieces (the gaps between them are the windows)
  const wallMaterial = new THREE.MeshStandardMaterial({ color: BASE_COLOR, roughness: 0.4, side: THREE.DoubleSide });
  for (const [from, to] of WALL_PIECES) {
    const piece = new THREE.Mesh(
      new THREE.CylinderGeometry(SNOW_RADIUS - 0.2, SNOW_RADIUS - 0.2, WALL_HEIGHT, 64, 1, true, deg(from), deg(to - from)),
      wallMaterial
    );
    piece.position.y = WALL_Y;
    scene.add(piece);
  }

  // tunnel floor (top = TRACK_Y)
  const floorThickness = 0.3;
  scene.add(makeRing(SNOW_RADIUS / 1.5, SNOW_RADIUS, floorThickness, TRACK_Y - floorThickness, tunnelDark));

  // rails
  const railMaterial = new THREE.MeshStandardMaterial({ color: 0xe2e2e2, metalness: 0.9, roughness: 0.3 });
  for (const r of [TRACK_RADIUS - 0.55, TRACK_RADIUS + 0.55]) {
    const rail = new THREE.Mesh(new THREE.TorusGeometry(r, 0.05, 6, 128), railMaterial);
    rail.rotation.x = Math.PI / 2; // lay it flat
    rail.position.y = TRACK_Y + 0.05;
    scene.add(rail);
  }

  // ----- Base, lower half -----
  const baseLower = new THREE.Mesh(new THREE.CylinderGeometry(SNOW_RADIUS, SNOW_RADIUS, 8, 64), navy); // or gold
  baseLower.position.y = -21.45;
  scene.add(baseLower);

  // bottom lip
  const foot = makeFoot(navy); // or gold
  foot.position.y = -25.45 - 0.6; // overlaps the bottom of the base a little so there's no gap
  scene.add(foot);
  
  return { glass };
}