// ===== Gold name plaque on the front of the base =====
// Curved to follow the base, text drawn on a canvas, optional soft glow at night.
import * as THREE from 'three';
import { SNOW_RADIUS } from './config.js';
import { glowMaterials } from './glow.js';

// ---- Tune these ----
const TEXT = 'AGEEI · FESTIVE.JS';
const FONT = 'Georgia, "Times New Roman", serif';
const WIDTH = 8;               // plaque width (units, measured along the curve)
const HEIGHT = 1.4;            // plaque height (units)
const CENTER_Y = -20.6;        // height of the plaque's centre (under the station window)
const ANGLE = 4 * Math.PI / 180; // where around the base (0 = front, under the station; in radians)
const RADIUS = SNOW_RADIUS + 0.03; // just outside the base surface
const GLOW_AT_NIGHT = true;    // true = the text glows softly at night
const GLOW_LEVEL = 0.45;       // how bright the text glow is (0..1)

// Canvas size matches the plaque's shape so the text isn't stretched
const CANVAS_H = 256;
const CANVAS_W = Math.round(CANVAS_H * (WIDTH / HEIGHT));

function drawPlaque(ctx) {
  const w = CANVAS_W, h = CANVAS_H;

  // gold background with a light band in the middle (looks like polished metal)
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#9c7a26');
  grad.addColorStop(0.45, '#f2d47c');
  grad.addColorStop(0.55, '#e6c264');
  grad.addColorStop(1, '#8f6e1f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // double border
  ctx.strokeStyle = '#6e5216';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = '#f7e2a0';
  ctx.lineWidth = 3;
  ctx.strokeRect(30, 30, w - 60, h - 60);

  drawText(ctx, '#f7e6b0', 2);   // light edge below the letters (engraved look)
  drawText(ctx, '#3a2a08', 0);   // dark letters
}

function drawText(ctx, color, offsetY) {
  let size = 130;
  ctx.font = `bold ${size}px ${FONT}`;
  // shrink the text until it fits inside the border
  while (ctx.measureText(TEXT).width > CANVAS_W - 140 && size > 20) {
    size -= 4;
    ctx.font = `bold ${size}px ${FONT}`;
  }
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(TEXT, CANVAS_W / 2, CANVAS_H / 2 + offsetY + 6);
}

// Glow map: black everywhere except the letters (and a faint border)
function drawGlow(ctx) {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const level = Math.round(255 * GLOW_LEVEL);
  ctx.strokeStyle = `rgb(${Math.round(level * 0.4)}, ${Math.round(level * 0.32)}, ${Math.round(level * 0.15)})`;
  ctx.lineWidth = 3;
  ctx.strokeRect(30, 30, CANVAS_W - 60, CANVAS_H - 60);
  drawText(ctx, `rgb(${level}, ${Math.round(level * 0.82)}, ${Math.round(level * 0.48)})`, 0);
}

function makeCanvasTexture(draw) {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  draw(canvas.getContext('2d'));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8; // keeps the text sharp when seen at an angle
  return tex;
}

export function createPlaque(scene) {
  // a slice of a cylinder, so the plaque hugs the curved base
  const arc = WIDTH / RADIUS; // angle covered by the plaque
  const geometry = new THREE.CylinderGeometry(RADIUS, RADIUS, HEIGHT, 48, 1, true, ANGLE - arc / 2, arc);

  const material = new THREE.MeshStandardMaterial({
    map: makeCanvasTexture(drawPlaque),
    metalness: 0.35,
    roughness: 0.4,
  });

  if (GLOW_AT_NIGHT) {
    material.emissive = new THREE.Color(0xffffff);
    material.emissiveMap = makeCanvasTexture(drawGlow);
    material.emissiveIntensity = 0;   // off during the day
    glowMaterials.push(material);     // lighting.js turns it on at night with the windows
  }

  const plaque = new THREE.Mesh(geometry, material);
  plaque.position.y = CENTER_Y;
  scene.add(plaque);
  return plaque;
}
