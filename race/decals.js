// SA mark, 99 and lettering, drawn from the same shapes as brand/*.svg
import * as THREE from "three";
export const RED = "#d3061a", BONE = "#f4f0e8", INK = "#0d0e10";
const K = Math.tan((15 * Math.PI) / 180);
const S = [[14,0],[84,0],[84,22],[22,22],[22,39],[70,39],[84,53],[84,86],[70,100],[0,100],[0,78],[62,78],[62,61],[14,61],[0,47],[0,14]];
const N = [[14,0],[70,0],[84,14],[84,86],[70,100],[0,100],[0,78],[62,78],[62,61],[14,61],[0,47],[0,14]];
const H = [[22,22],[22,39],[62,39],[62,22]];
const A = [[0,100],[34,0],[62,0],[96,100],[72,100],[48,30],[24,100]], T = [[35,100],[48,62],[61,100]];
const add = (c, pts, dx = 0) => { pts.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x + dx + K * (100 - y), y)); c.closePath(); };

export function drawMark(c, x, y, h, col = BONE, apex = INK) {
  c.save(); c.translate(x, y); c.scale(h / 100, h / 100);
  c.beginPath(); add(c, S); add(c, A, 90); c.fillStyle = col; c.fill();
  c.beginPath(); add(c, T, 90); c.fillStyle = apex; c.fill(); c.restore();
}
export function drawNumber(c, x, y, h, col = BONE) {
  c.save(); c.translate(x, y); c.scale(h / 100, h / 100); c.beginPath();
  for (const d of [0, 94]) { add(c, N, d); add(c, H, d); }
  c.fillStyle = col; c.fill("evenodd"); c.restore();
}
export function tex(w, h, paint) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  paint(cv.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export const FONT = (px, w = 800) => `italic ${w} ${px}px "Saira Variable", Arial, sans-serif`;
export const markTex = (col, apex) => tex(600, 330, (c) => drawMark(c, 12, 8, 312, col, apex));
export const numTex = (col) => tex(660, 330, (c) => drawNumber(c, 14, 8, 312, col));
export const textTex = (s, col = BONE) => tex(1024, 192, (c) => {
  c.font = FONT(150); c.fillStyle = col; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(s, 512, 102, 1000);
});
