
// ===== Grab the globe and shake it =====
// Grab the globe (glass or base) and move it: it follows your hand, springs back when released,
// and the snow sloshes. Drag the empty background to rotate the view as before.
// Trick: the CAMERA moves the opposite way, so nothing in the scene really moves
// (the circular cuts and the metro stay lined up).
import * as THREE from 'three';
import { GLOBE_RADIUS } from './config.js';
 
// ---- Tune these ----
const MAX_OFFSET = 3;     // how far (units) the globe can be pulled from its spot
const FOLLOW = 0.9;       // how closely it follows your hand while held (0..1 of the drag)
const STIFFNESS = 120;    // spring strength pulling it back to its spot / to your hand
const DAMPING = 12;       // lower = more wobble after letting go
 
// ---- Where and how you can grab ----
const GRAB_RADIUS = 0.65;  // only this central part of the glass grabs (1 = whole glass, 0.5 = half)
const GRAB_BASE = false;   // true = the base can be grabbed too
const HOLD_TO_GRAB = true; // true = press and hold (without moving) to grab; a normal drag rotates
const HOLD_MS = 250;       // how long to hold before it grabs
const MOVE_TOLERANCE = 6;  // pixels you can move while holding before it counts as a rotation
 
// Invisible shapes used to detect a grab: the glass ball + the base
const hitSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), GLOBE_RADIUS * GRAB_RADIUS);
const hitBase = new THREE.Box3(new THREE.Vector3(-17.5, -26, -17.5), new THREE.Vector3(17.5, -8.8, 17.5));
 
export function createGrab({ camera, controls, renderer, snow }) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
 
  const offset = new THREE.Vector3();   // where the globe appears to be (relative to its real spot)
  const velocity = new THREE.Vector3();
  const goal = new THREE.Vector3();     // where the spring is pulling it
  const appliedShift = new THREE.Vector3(); // camera shift currently applied
 
  let grabbing = false;
  let pending = false;     // pressed on the globe, waiting to see if it's a hold or a drag
  let holdTimer = null;
  let startX = 0, startY = 0, lastX = 0, lastY = 0, pointerId = null;
 
  function hitsGlobe(e) {
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    return raycaster.ray.intersectsSphere(hitSphere) || (GRAB_BASE && raycaster.ray.intersectsBox(hitBase));
  }
 
  const el = renderer.domElement;
 
  function startGrab() {
    pending = false;
    grabbing = true;
    controls.enabled = false;  // stop rotating while holding the globe
    startX = lastX;            // the globe follows from where the pointer is now
    startY = lastY;
    if (pointerId !== null && !el.hasPointerCapture(pointerId)) el.setPointerCapture(pointerId);
    el.style.cursor = 'grabbing';
  }
 
  el.addEventListener('pointerdown', (e) => {
    if (!hitsGlobe(e)) return;      // outside the grab zone: normal rotation
    pointerId = e.pointerId;
    startX = lastX = e.clientX;
    startY = lastY = e.clientY;
    if (HOLD_TO_GRAB) {
      pending = true;               // let OrbitControls start as usual; grab only if held still
      holdTimer = setTimeout(startGrab, HOLD_MS);
    } else {
      startGrab();                  // grab immediately (blocks rotation from the start)
    }
  }, { capture: true }); // runs before OrbitControls
 
  el.addEventListener('pointermove', (e) => {
    lastX = e.clientX;
    lastY = e.clientY;
 
    if (pending) {
      // moved before the hold finished: it's a rotation, not a grab
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > MOVE_TOLERANCE) {
        clearTimeout(holdTimer);
        pending = false;
      }
      return;
    }
    if (!grabbing) return;
 
    // convert the mouse movement (pixels) into world units at the globe's distance
    const distance = camera.position.distanceTo(controls.target);
    const unitsPerPixel = (2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) / innerHeight;
 
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    goal.copy(right).multiplyScalar((e.clientX - startX) * unitsPerPixel * FOLLOW)
      .addScaledVector(up, -(e.clientY - startY) * unitsPerPixel * FOLLOW);
    if (goal.length() > MAX_OFFSET) goal.setLength(MAX_OFFSET);
  });
 
  function release(e) {
    clearTimeout(holdTimer);
    pending = false;
    if (!grabbing) return;
    grabbing = false;
    controls.enabled = true;
    goal.set(0, 0, 0);              // spring back to its spot
    if (e && el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    el.style.cursor = '';
  }
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
 
  // ---- Every frame: call BEFORE controls.update() ----
  const acc = new THREE.Vector3();
  const shift = new THREE.Vector3();
  function update(dt) {
    if (dt <= 0) return;
 
    // spring toward the goal (your hand, or home when released)
    acc.copy(goal).sub(offset).multiplyScalar(STIFFNESS).addScaledVector(velocity, -DAMPING);
    velocity.addScaledVector(acc, dt);
    offset.addScaledVector(velocity, dt);
 
    // the snow feels the globe's acceleration
    snow.push(acc.x, acc.y, acc.z, dt);
 
    // move the camera the opposite way, so the globe appears to move by `offset`
    shift.copy(offset).negate().sub(appliedShift); // change since last frame
    controls.target.add(shift);
    camera.position.add(shift);
    appliedShift.add(shift);
  }
 
  return { update };
}
 