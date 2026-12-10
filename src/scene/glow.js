
// ===== Night glow: makes chosen palette colours light up =====
// Finds these colours in each voxel model's palette and builds an emissive (glow) map from them.
import * as THREE from 'three';
 
// Palette colours (R, G, B) that glow at night.
//   tint:   colour of the light it gives off
//   level:  brightness from 0 to 1 (the star is 1 = brightest; the rest are relative to it)
//   random: true = some of them stay dark at random (windows); false = always on (tree)
export const GLOWS = [
  // windows
  { rgb: [68, 68, 68],    tint: '#ffd27a', level: 0.6,  random: true },
  { rgb: [0, 0, 31],      tint: '#ffd27a', level: 0.6,  random: true },
  // Christmas tree
  { rgb: [255, 213, 87],  tint: '#ffe08a', level: 1.0,  random: false }, // star
  { rgb: [238, 0, 0],     tint: '#ff3030', level: 0.75, random: false }, // red ornaments
  { rgb: [255, 153, 0],   tint: '#ffaa22', level: 0.75, random: false }, // golden ornaments
  { rgb: [51, 0, 255],    tint: '#5a4dff', level: 0.85, random: false }, // blue ornaments
  // SnowFlakes
  { rgb: [168, 204, 204], tint: '#bff4ff', level: 0.6,  random: false },
  { rgb: [155, 206, 206], tint: '#8fe6ff', level: 0.6,  random: false },
];
const TOLERANCE = 2; // how close a palette colour must be to count as a match
 
// Every material that can glow; lighting.js turns them on and off
export const glowMaterials = [];
 
// Shared value used by the campus shader: share of windows that are lit (0..1)
export const litUniform = { value: 0 };
 
// Waits until a texture's image has finished loading
function whenImageReady(texture) {
  return new Promise((resolve) => {
    const check = () => (texture.image && texture.image.width ? resolve(texture.image) : requestAnimationFrame(check));
    check();
  });
}
 
function findGlow(r, g, b) {
  return GLOWS.find(({ rgb: [gr, gg, gb] }) =>
    Math.abs(r - gr) <= TOLERANCE && Math.abs(g - gg) <= TOLERANCE && Math.abs(b - gb) <= TOLERANCE);
}
 
function canvasTexture(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}
 
// Builds two maps from the palette:
//  - glowMap: each glowing colour becomes its tint × level, everything else black
//  - randomMask: white where the colour should randomly stay dark (windows), black elsewhere
function makeMaps(image) {
  const w = image.width, h = image.height;
  const src = document.createElement('canvas');
  src.width = w; src.height = h;
  const sctx = src.getContext('2d');
  sctx.drawImage(image, 0, 0);
  const pixels = sctx.getImageData(0, 0, w, h).data;
 
  const glowCanvas = document.createElement('canvas');
  const maskCanvas = document.createElement('canvas');
  glowCanvas.width = maskCanvas.width = w;
  glowCanvas.height = maskCanvas.height = h;
  const gctx = glowCanvas.getContext('2d');
  const mctx = maskCanvas.getContext('2d');
  gctx.fillStyle = mctx.fillStyle = '#000';
  gctx.fillRect(0, 0, w, h);
  mctx.fillRect(0, 0, w, h);
 
  let matches = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const glow = findGlow(pixels[i], pixels[i + 1], pixels[i + 2]);
      if (!glow) continue;
      const c = new THREE.Color(glow.tint).multiplyScalar(glow.level);
      gctx.fillStyle = `rgb(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)})`;
      gctx.fillRect(x, y, 1, 1);
      if (glow.random) {
        mctx.fillStyle = '#fff';
        mctx.fillRect(x, y, 1, 1);
      }
      matches++;
    }
  }
  if (matches === 0) return null;
 
  const glowMap = canvasTexture(glowCanvas);
  glowMap.colorSpace = THREE.SRGBColorSpace;
  const randomMask = canvasTexture(maskCanvas); // data, not a colour: no colour space
  return { glowMap, randomMask };
}
 
// Call on any loaded voxel model: its glowing colours will light up at night
export async function addGlow(model) {
  const meshes = [];
  model.traverse((o) => { if (o.isMesh && o.material.map) meshes.push(o); });
 
  for (const mesh of meshes) {
    const mat = mesh.material;
    if (glowMaterials.includes(mat)) continue;
    const image = await whenImageReady(mat.map);
    const maps = makeMaps(image);
    if (!maps) continue; // this model doesn't use any glowing colour
 
    mat.emissive = new THREE.Color(0xffffff);
    mat.emissiveMap = maps.glowMap;
    mat.emissiveIntensity = 0;              // off during the day
    mat.userData.randomMask = maps.randomMask; // used by the campus shader
    mat.needsUpdate = true;
    glowMaterials.push(mat);
  }
}
 