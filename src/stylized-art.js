import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function mulberry(s) {
  return function () {
    s |= 0;
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createToonGradientMap() {
  const data = new Uint8Array([
    82, 82, 82, 255,
    148, 148, 148, 255,
    208, 208, 208, 255,
    255, 255, 255, 255
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function makeToonMat(opts = {}) {
  const params = {
    gradientMap: opts.gradientMap || null,
    color: opts.color ?? 0xffffff,
    vertexColors: opts.vertexColors !== undefined ? opts.vertexColors : true,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1.0,
    fog: opts.fog !== undefined ? opts.fog : true
  };
  if (opts.map) params.map = opts.map;
  if (opts.emissive !== undefined) params.emissive = opts.emissive;
  if (opts.emissiveMap) params.emissiveMap = opts.emissiveMap;
  if (opts.emissiveIntensity !== undefined) params.emissiveIntensity = opts.emissiveIntensity;
  if (opts.polygonOffset) {
    params.polygonOffset = true;
    params.polygonOffsetFactor = opts.polygonOffsetFactor ?? -1;
    params.polygonOffsetUnits = opts.polygonOffsetUnits ?? -2;
  }
  if (opts.side !== undefined) params.side = opts.side;
  if (opts.depthWrite !== undefined) params.depthWrite = opts.depthWrite;
  return new THREE.MeshToonMaterial(params);
}

function makeCanvasTex(w, h, aniso, drawFn, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  drawFn(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = aniso;
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function makeHazardTex(aniso) {
  return makeCanvasTex(128, 32, aniso, (g, W, H) => {
    g.fillStyle = '#e2ae2c';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#1b1d22';
    for (let x = -32; x < W + 32; x += 32) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + 16, 0);
      g.lineTo(x, H);
      g.lineTo(x - 16, H);
      g.closePath();
      g.fill();
    }
    g.strokeStyle = 'rgba(0,0,0,0.55)';
    g.lineWidth = 2;
    g.strokeRect(0, 1, W, H - 2);
  });
}

function drawBrickTexture(g, W, H, scorched = false) {
  const rng = mulberry(scorched ? 4021 : 1087);
  g.fillStyle = scorched ? '#4b403c' : '#8d5342';
  g.fillRect(0, 0, W, H);
  const rows = 16;
  const cols = 8;
  const bh = H / rows;
  const bw = W / cols;

  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * bw + off;
      const y = r * bh;
      const shade = rng();
      if (scorched) {
        g.fillStyle = shade < 0.35 ? '#6c5147' : shade < 0.7 ? '#5a4942' : '#7b5f52';
      } else {
        g.fillStyle = shade < 0.3 ? '#b35c46' : shade < 0.65 ? '#9f4f3c' : shade < 0.85 ? '#c46c50' : '#89473a';
      }
      g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      g.fillStyle = 'rgba(255,235,210,0.14)';
      g.fillRect(x + 3, y + 3, bw - 6, 3);
      g.fillStyle = 'rgba(18,12,10,0.28)';
      g.fillRect(x + 2, y + bh - 4, bw - 4, 2);
    }
  }
  g.strokeStyle = scorched ? 'rgba(18,14,14,0.68)' : 'rgba(34,20,16,0.52)';
  g.lineWidth = 2;
  for (let r = 0; r <= rows; r++) {
    const y = r * bh;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
  }
  // Ink hatch & cracks
  g.strokeStyle = 'rgba(18,14,14,0.45)';
  g.lineWidth = 1.6;
  for (let i = 0; i < (scorched ? 28 : 14); i++) {
    const x = rng() * W;
    const y = rng() * H;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (rng() - 0.5) * 26, y + 10 + rng() * 22);
    g.stroke();
  }
  if (scorched) {
    for (let i = 0; i < 16; i++) {
      const sx = rng() * W;
      const sy = rng() * H;
      const sr = 22 + rng() * 38;
      const gr = g.createRadialGradient(sx, sy, 2, sx, sy, sr);
      gr.addColorStop(0, 'rgba(12,10,10,0.62)');
      gr.addColorStop(1, 'rgba(12,10,10,0)');
      g.fillStyle = gr;
      g.beginPath();
      g.arc(sx, sy, sr, 0, Math.PI * 2);
      g.fill();
    }
  }
}

function drawConcreteTexture(g, W, H, dark = false) {
  const rng = mulberry(dark ? 881 : 337);
  g.fillStyle = dark ? '#69707a' : '#b7b3aa';
  g.fillRect(0, 0, W, H);
  const step = 128;
  for (let y = 0; y < H; y += step) {
    for (let x = 0; x < W; x += step) {
      g.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
      g.fillRect(x + 2, y + 2, step - 4, step - 4);
      // Formwork tie holes
      g.fillStyle = 'rgba(22,26,32,0.48)';
      for (const [ox, oy] of [[18, 18], [step - 18, 18], [18, step - 18], [step - 18, step - 18]]) {
        g.beginPath();
        g.arc(x + ox, y + oy, 3, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  g.strokeStyle = 'rgba(22,26,32,0.44)';
  g.lineWidth = 2.5;
  for (let i = 0; i <= W; i += step) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, H);
    g.stroke();
    g.beginPath();
    g.moveTo(0, i);
    g.lineTo(W, i);
    g.stroke();
  }
  // Ink weather streaks & comic speckles
  for (let i = 0; i < 45; i++) {
    const sx = rng() * W;
    const sy = rng() * H;
    g.fillStyle = rng() < 0.5 ? 'rgba(20,24,28,0.16)' : 'rgba(255,255,255,0.12)';
    g.fillRect(sx, sy, 2 + rng() * 3, 10 + rng() * 28);
  }
}

function drawLimestoneTexture(g, W, H) {
  const rng = mulberry(9123);
  g.fillStyle = '#ddd3be';
  g.fillRect(0, 0, W, H);
  const rows = 10;
  const rh = H / rows;
  for (let r = 0; r < rows; r++) {
    let x = -(r % 2) * 42;
    const y = r * rh;
    while (x < W) {
      const bw = 66 + Math.floor(rng() * 54);
      const t = rng();
      g.fillStyle = t < 0.33 ? '#e4dac6' : t < 0.66 ? '#d3c7b0' : '#c9bca3';
      g.fillRect(x + 2, y + 2, bw - 4, rh - 4);
      g.fillStyle = 'rgba(255,250,238,0.28)';
      g.fillRect(x + 3, y + 3, bw - 6, 4);
      g.strokeStyle = 'rgba(62,52,40,0.48)';
      g.lineWidth = 2;
      g.strokeRect(x + 1, y + 1, bw - 2, rh - 2);
      x += bw;
    }
  }
}

function drawTerracottaTiles(g, W, H) {
  const rng = mulberry(552);
  g.fillStyle = '#9e4c36';
  g.fillRect(0, 0, W, H);
  const rows = 12;
  const cols = 12;
  const cw = W / cols;
  const rh = H / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    for (let c = 0; c < cols; c++) {
      const x = c * cw;
      g.fillStyle = rng() < 0.5 ? '#b35b41' : '#8d4330';
      g.fillRect(x + 2, y + 2, cw - 4, rh - 4);
      g.fillStyle = 'rgba(255,212,175,0.18)';
      g.fillRect(x + 4, y + 3, cw * 0.45, rh - 6);
      g.strokeStyle = 'rgba(38,16,12,0.55)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x + cw / 2, y + rh - 2, cw * 0.46, Math.PI, 0, true);
      g.stroke();
    }
  }
}

function drawSlateRoof(g, W, H) {
  const rng = mulberry(774);
  g.fillStyle = '#3d4754';
  g.fillRect(0, 0, W, H);
  const rows = 14;
  const cols = 10;
  const cw = W / cols;
  const rh = H / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + off;
      const y = r * rh;
      g.fillStyle = rng() < 0.5 ? '#485463' : '#353e4a';
      g.fillRect(x + 2, y + 2, cw - 4, rh - 4);
      g.strokeStyle = 'rgba(14,18,24,0.55)';
      g.lineWidth = 2;
      g.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
    }
  }
}

function drawWoodTexture(g, W, H, light = false) {
  const rng = mulberry(light ? 221 : 619);
  g.fillStyle = light ? '#ba9160' : '#8c6641';
  g.fillRect(0, 0, W, H);
  const planks = 8;
  const ph = H / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * ph;
    g.fillStyle = rng() < 0.5 ? 'rgba(255,232,198,0.10)' : 'rgba(24,14,6,0.12)';
    g.fillRect(0, y, W, ph);
    g.strokeStyle = 'rgba(32,18,8,0.45)';
    g.lineWidth = 1.6;
    for (let s = 0; s < 4; s++) {
      const gy = y + 8 + rng() * (ph - 16);
      g.beginPath();
      g.moveTo(0, gy);
      g.bezierCurveTo(W * 0.33, gy + (rng() - 0.5) * 12, W * 0.66, gy + (rng() - 0.5) * 12, W, gy);
      g.stroke();
    }
    g.strokeStyle = 'rgba(24,14,6,0.68)';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
  }
}

function drawSnowTexture(g, W, H) {
  const rng = mulberry(3141);
  g.fillStyle = '#edf4fa';
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 42; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const rx = 35 + rng() * 65;
    const ry = 14 + rng() * 24;
    g.fillStyle = rng() < 0.6 ? 'rgba(176,204,228,0.34)' : 'rgba(255,255,255,0.6)';
    g.beginPath();
    g.ellipse(x, y, rx, ry, rng() * 0.4, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = 'rgba(128,158,188,0.28)';
  g.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    const x = rng() * W;
    const y = rng() * H;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 28, y + 8, x + 58, y);
    g.stroke();
  }
}

function drawSandstoneTexture(g, W, H) {
  const rng = mulberry(6421);
  g.fillStyle = '#d4b384';
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 55; i++) {
    g.fillStyle = rng() < 0.5 ? 'rgba(164,126,76,0.18)' : 'rgba(245,222,184,0.2)';
    g.beginPath();
    g.ellipse(rng() * W, rng() * H, 20 + rng() * 48, 12 + rng() * 28, rng() * 0.5, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = 'rgba(84,58,32,0.34)';
  g.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const x = rng() * W;
    const y = rng() * H;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (rng() - 0.5) * 44, y + 14 + rng() * 26);
    g.stroke();
  }
}

function drawCorrugatedTexture(g, W, H, baseHex) {
  g.fillStyle = baseHex;
  g.fillRect(0, 0, W, H);
  const ribs = 32;
  const rw = W / ribs;
  for (let i = 0; i < ribs; i++) {
    const x = i * rw;
    g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(10,12,16,0.28)';
    g.fillRect(x, 0, rw * 0.65, H);
    g.fillStyle = 'rgba(10,12,16,0.45)';
    g.fillRect(x + rw - 2, 0, 2, H);
  }
  g.strokeStyle = 'rgba(12,14,18,0.45)';
  g.lineWidth = 2.5;
  for (let y = 128; y < H; y += 128) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
  }
}

function drawRoadAvenueTexture(g, W, H) {
  const rng = mulberry(4510);
  g.fillStyle = '#333942';
  g.fillRect(0, 0, W, H);
  // Subtle comic grain + tire tracks
  g.fillStyle = 'rgba(20,23,28,0.28)';
  g.fillRect(W * 0.16, 0, W * 0.24, H);
  g.fillRect(W * 0.60, 0, W * 0.24, H);
  for (let i = 0; i < 420; i++) {
    g.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.14)';
    g.fillRect(rng() * W, rng() * H, 2 + rng() * 4, 2 + rng() * 4);
  }
  // Curb edge stripes & drainage lines
  g.fillStyle = '#e5b83b';
  g.fillRect(W * 0.478, 0, 8, H);
  g.fillRect(W * 0.506, 0, 8, H);
  // Dashed lane markers
  g.fillStyle = '#e6e8eb';
  for (let y = 18; y < H; y += 96) {
    g.fillRect(W * 0.24, y, 7, 48);
    g.fillRect(W * 0.74, y, 7, 48);
  }
  // Outer white edge lines
  g.fillStyle = 'rgba(235,238,242,0.72)';
  g.fillRect(10, 0, 7, H);
  g.fillRect(W - 17, 0, 7, H);
  // Ink cracks
  g.strokeStyle = 'rgba(15,17,22,0.55)';
  g.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const x = rng() * W;
    const y = rng() * H;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (rng() - 0.5) * 46, y + 18 + rng() * 34);
    g.stroke();
  }
}

function drawCrosswalkTexture(g, W, H) {
  g.fillStyle = '#333942';
  g.fillRect(0, 0, W, H);
  const stripes = 6;
  const sw = W / stripes;
  for (let i = 0; i < stripes; i++) {
    g.fillStyle = '#eceef0';
    g.fillRect(i * sw + 10, 18, sw - 20, H - 36);
    g.strokeStyle = 'rgba(18,22,28,0.5)';
    g.lineWidth = 3;
    g.strokeRect(i * sw + 10, 18, sw - 20, H - 36);
  }
}

function drawSidewalkTexture(g, W, H) {
  const rng = mulberry(2310);
  g.fillStyle = '#b4b1a8';
  g.fillRect(0, 0, W, H);
  const step = 64;
  for (let y = 0; y < H; y += step) {
    for (let x = 0; x < W; x += step) {
      g.fillStyle = rng() < 0.5 ? '#bbb8af' : '#a8a59c';
      g.fillRect(x + 2, y + 2, step - 4, step - 4);
      g.strokeStyle = 'rgba(32,34,38,0.48)';
      g.lineWidth = 2;
      g.strokeRect(x + 1, y + 1, step - 2, step - 2);
    }
  }
}

function drawCobblestoneTexture(g, W, H) {
  const rng = mulberry(7031);
  g.fillStyle = '#55524c';
  g.fillRect(0, 0, W, H);
  const rows = 14;
  const cols = 10;
  const rh = H / rows;
  const cw = W / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + off;
      const y = r * rh;
      const s = rng();
      g.fillStyle = s < 0.35 ? '#8e887d' : s < 0.7 ? '#7b756b' : '#9c9589';
      g.beginPath();
      g.roundRect(x + 3, y + 3, cw - 6, rh - 6, 6);
      g.fill();
      g.strokeStyle = 'rgba(24,22,20,0.62)';
      g.lineWidth = 2;
      g.stroke();
    }
  }
}

function drawWaterTexture(g, W, H, emerald = false) {
  const rng = mulberry(emerald ? 129 : 834);
  g.fillStyle = emerald ? '#1c8f7d' : '#1b4764';
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 48; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const len = 36 + rng() * 68;
    g.strokeStyle = emerald ? 'rgba(176,245,226,0.34)' : 'rgba(136,204,238,0.26)';
    g.lineWidth = 2.5 + rng() * 2;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + len * 0.5, y - 6, x + len, y);
    g.stroke();
  }
}

function drawBambooTexture(g, W, H) {
  const rng = mulberry(1968);
  g.fillStyle = '#7f844e';
  g.fillRect(0, 0, W, H);
  const cols = 16;
  const cw = W / cols;
  for (let i = 0; i < cols; i++) {
    const x = i * cw;
    g.fillStyle = rng() < 0.5 ? 'rgba(186,194,114,0.18)' : 'rgba(22,30,14,0.16)';
    g.fillRect(x, 0, cw, H);
    g.strokeStyle = 'rgba(20,26,12,0.58)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, H);
    g.stroke();
    // Bamboo nodes
    for (let y = 42 + (i % 3) * 18; y < H; y += 92) {
      g.fillStyle = 'rgba(24,32,14,0.48)';
      g.fillRect(x, y, cw, 4);
      g.fillStyle = 'rgba(218,224,148,0.22)';
      g.fillRect(x, y + 4, cw, 2.5);
    }
  }
}

function drawJungleMudTexture(g, W, H) {
  const rng = mulberry(1969);
  g.fillStyle = '#4e4b32';
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 65; i++) {
    g.fillStyle = rng() < 0.5 ? 'rgba(34,38,20,0.28)' : 'rgba(104,96,58,0.22)';
    g.beginPath();
    g.ellipse(rng() * W, rng() * H, 16 + rng() * 44, 10 + rng() * 24, rng() * 0.8, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 120; i++) {
    g.fillStyle = rng() < 0.5 ? 'rgba(72,102,48,0.34)' : 'rgba(42,68,28,0.32)';
    g.fillRect(rng() * W, rng() * H, 6 + rng() * 14, 3 + rng() * 6);
  }
}

function drawWindowInteriorTexture(g, W, H) {
  // Back wall + perspective ceiling/side walls + subtle room silhouettes (tinted by instanceColor)
  g.fillStyle = '#d8d8d8';
  g.fillRect(0, 0, W, H);

  // Perspective side walls & ceiling shadow
  g.fillStyle = '#9a9a9a';
  g.beginPath();
  g.moveTo(0, 0); g.lineTo(38, 34); g.lineTo(38, H - 24); g.lineTo(0, H); g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(W, 0); g.lineTo(W - 38, 34); g.lineTo(W - 38, H - 24); g.lineTo(W, H); g.closePath();
  g.fill();
  g.fillStyle = '#b4b4b4';
  g.beginPath();
  g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W - 38, 34); g.lineTo(38, 34); g.closePath();
  g.fill();

  // Warm radial pool on back wall (neutral white/grey so instanceColor tints cleanly)
  const gr = g.createRadialGradient(W * 0.5, H * 0.34, 8, W * 0.5, H * 0.45, W * 0.48);
  gr.addColorStop(0, '#ffffff');
  gr.addColorStop(0.55, '#cfcfcf');
  gr.addColorStop(1, '#7a7a7a');
  g.fillStyle = gr;
  g.fillRect(38, 34, W - 76, H - 58);

  // Subtle ceiling lamp + bookshelf/frame silhouette
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(W * 0.42, 34); g.lineTo(W * 0.58, 34); g.lineTo(W * 0.64, 54); g.lineTo(W * 0.36, 54); g.closePath();
  g.fill();
  g.fillStyle = 'rgba(35,35,35,0.45)';
  g.fillRect(48, H - 86, 44, 62);
  g.strokeStyle = 'rgba(20,20,20,0.45)';
  g.lineWidth = 3;
  g.strokeRect(W * 0.56, 76, 42, 34);
  // Perimeter ink vignette
  g.strokeStyle = 'rgba(15,15,15,0.65)';
  g.lineWidth = 8;
  g.strokeRect(4, 4, W - 8, H - 8);
}

function drawCurtainTexture(g, W, H) {
  g.fillStyle = '#d4cbb8';
  g.fillRect(0, 0, W, H);
  const folds = 6;
  const fw = W / folds;
  for (let i = 0; i < folds; i++) {
    const x = i * fw;
    const gr = g.createLinearGradient(x, 0, x + fw, 0);
    gr.addColorStop(0, 'rgba(28,24,20,0.36)');
    gr.addColorStop(0.45, 'rgba(255,250,240,0.22)');
    gr.addColorStop(1, 'rgba(22,18,16,0.42)');
    g.fillStyle = gr;
    g.fillRect(x, 0, fw, H);
  }
  g.strokeStyle = 'rgba(22,18,14,0.65)';
  g.lineWidth = 4;
  g.strokeRect(2, 2, W - 4, H - 4);
}

export function makeHighwaySignMaterial(aniso, gradientMap, topText, botText) {
  const tex = makeCanvasTex(512, 128, aniso, (g, W, H) => {
    g.fillStyle = '#15603d';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = '#f2f5f2';
    g.lineWidth = 6;
    g.strokeRect(8, 8, W - 16, H - 16);
    g.fillStyle = '#ffffff';
    g.font = 'bold 34px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(topText, W * 0.5, 56);
    g.fillStyle = '#ffe078';
    g.font = 'bold 24px system-ui, sans-serif';
    g.fillText(botText, W * 0.5, 96);
  });
  return makeToonMat({ gradientMap, map: tex, color: 0xffffff, vertexColors: false });
}

export function createComicMaterialLibrary(aniso, gradientMap) {
  const brickTex = makeCanvasTex(512, 512, aniso, (g, W, H) => drawBrickTexture(g, W, H, false), 0.35, 0.35);
  const scorchedTex = makeCanvasTex(512, 512, aniso, (g, W, H) => drawBrickTexture(g, W, H, true), 0.35, 0.35);
  const concreteTex = makeCanvasTex(512, 512, aniso, (g, W, H) => drawConcreteTexture(g, W, H, false), 0.3, 0.3);
  const concreteDarkTex = makeCanvasTex(512, 512, aniso, (g, W, H) => drawConcreteTexture(g, W, H, true), 0.3, 0.3);
  const limestoneTex = makeCanvasTex(512, 512, aniso, (g, W, H) => drawLimestoneTexture(g, W, H), 0.32, 0.32);
  const terracottaTex = makeCanvasTex(512, 512, aniso, (g, W, H) => drawTerracottaTiles(g, W, H), 0.45, 0.45);
  const slateTex = makeCanvasTex(512, 512, aniso, (g, W, H) => drawSlateRoof(g, W, H), 0.4, 0.4);
  const logWoodTex = makeCanvasTex(512, 512, aniso, (g, W, H) => drawWoodTexture(g, W, H, false), 0.4, 0.4);
  const crateTex = makeCanvasTex(512, 512, aniso, (g, W, H) => drawWoodTexture(g, W, H, true), 0.45, 0.45);
  const snowTex = makeCanvasTex(512, 512, aniso, (g, W, H) => drawSnowTexture(g, W, H), 0.25, 0.25);
  const sandTex = makeCanvasTex(512, 512, aniso, (g, W, H) => drawSandstoneTexture(g, W, H), 0.3, 0.3);
  const corrRedTex = makeCanvasTex(512, 512, aniso, (g, W, H) => drawCorrugatedTexture(g, W, H, '#ad4032'), 0.4, 0.4);
  const corrBlueTex = makeCanvasTex(512, 512, aniso, (g, W, H) => drawCorrugatedTexture(g, W, H, '#2e618c'), 0.4, 0.4);
  const corrOliveTex = makeCanvasTex(512, 512, aniso, (g, W, H) => drawCorrugatedTexture(g, W, H, '#546945'), 0.4, 0.4);
  const roadAvenueTex = makeCanvasTex(512, 512, aniso, (g, W, H) => drawRoadAvenueTexture(g, W, H), 1, 1);
  const crosswalkTex = makeCanvasTex(512, 256, aniso, (g, W, H) => drawCrosswalkTexture(g, W, H), 1, 1);
  const sidewalkTex = makeCanvasTex(512, 512, aniso, (g, W, H) => drawSidewalkTexture(g, W, H), 0.35, 0.35);
  const cobbleTex = makeCanvasTex(512, 512, aniso, (g, W, H) => drawCobblestoneTexture(g, W, H), 0.35, 0.35);
  const neretvaTex = makeCanvasTex(512, 512, aniso, (g, W, H) => drawWaterTexture(g, W, H, true), 2, 16);
  const harborWaterTex = makeCanvasTex(512, 512, aniso, (g, W, H) => drawWaterTexture(g, W, H, false), 14, 4);
  const bambooTex = makeCanvasTex(512, 512, aniso, (g, W, H) => drawBambooTexture(g, W, H), 0.4, 0.4);
  const jungleMudTex = makeCanvasTex(512, 512, aniso, (g, W, H) => drawJungleMudTexture(g, W, H), 0.35, 0.35);
  const windowInteriorTex = makeCanvasTex(256, 256, aniso, (g, W, H) => drawWindowInteriorTexture(g, W, H), 1, 1);
  const curtainTex = makeCanvasTex(128, 256, aniso, (g, W, H) => drawCurtainTexture(g, W, H), 1, 1);
  const hazardTex = makeHazardTex(aniso);

  const groundAsphaltTex = makeCanvasTex(512, 512, aniso, (g, W, H) => {
    const rng = mulberry(992);
    g.fillStyle = '#4c525b';
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 600; i++) {
      g.fillStyle = rng() < 0.5 ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.06)';
      g.fillRect(rng() * W, rng() * H, 2 + rng() * 3, 2 + rng() * 3);
    }
    g.strokeStyle = 'rgba(20,24,30,0.35)';
    g.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const x = rng() * W;
      const y = rng() * H;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (rng() - 0.5) * 60, y + 20 + rng() * 50);
      g.stroke();
    }
  }, 45, 45);

  const deck = makeToonMat({ gradientMap, map: concreteTex, color: 0xa4a096 });
  const asphaltDeck = makeToonMat({ gradientMap, map: groundAsphaltTex, color: 0xc2c6cc });
  const streetAsphalt = makeToonMat({ gradientMap, map: groundAsphaltTex, color: 0x9aa0aa, vertexColors: false });
  const concrete = makeToonMat({ gradientMap, map: concreteTex, color: 0xd0ccc2 });
  const concreteDark = makeToonMat({ gradientMap, map: concreteDarkTex, color: 0x9ea2aa });
  const brick = makeToonMat({ gradientMap, map: brickTex, color: 0xffffff });
  const scorchedBrick = makeToonMat({ gradientMap, map: scorchedTex, color: 0xffffff });
  const logWood = makeToonMat({ gradientMap, map: logWoodTex, color: 0xffffff });
  const snow = makeToonMat({ gradientMap, map: snowTex, color: 0xffffff });
  const sandstone = makeToonMat({ gradientMap, map: sandTex, color: 0xffffff });
  const darkMarble = makeToonMat({ gradientMap, map: concreteDarkTex, color: 0x2b3344 });
  const oliveSteel = makeToonMat({ gradientMap, color: 0x4b5c40 });
  const crate = makeToonMat({ gradientMap, map: crateTex, color: 0xffffff });
  const sandbag = makeToonMat({ gradientMap, map: sandTex, color: 0xb09f7c });
  const steel = makeToonMat({ gradientMap, color: 0x626c78 });
  const steelLight = makeToonMat({ gradientMap, color: 0xa4aebc });
  const rust = makeToonMat({ gradientMap, map: scorchedTex, color: 0x9d5e42 });
  const contRed = makeToonMat({ gradientMap, map: corrRedTex, color: 0xffffff });
  const contBlue = makeToonMat({ gradientMap, map: corrBlueTex, color: 0xffffff });
  const contOlive = makeToonMat({ gradientMap, map: corrOliveTex, color: 0xffffff });
  const orangeBarrier = makeToonMat({ gradientMap, color: 0xe26a2c });
  const limestone = makeToonMat({ gradientMap, map: limestoneTex, color: 0xffffff });
  const terracotta = makeToonMat({ gradientMap, map: terracottaTex, color: 0xffffff });
  const slateRoof = makeToonMat({ gradientMap, map: slateTex, color: 0xffffff });
  const hillRock = makeToonMat({ gradientMap, map: limestoneTex, color: 0x868a7c });
  const sidewalk = makeToonMat({ gradientMap, map: sidewalkTex, color: 0xffffff });
  const cobblestone = makeToonMat({ gradientMap, map: cobbleTex, color: 0xffffff });
  const roadAvenue = makeToonMat({ gradientMap, map: roadAvenueTex, color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const roadCrosswalk = makeToonMat({ gradientMap, map: crosswalkTex, color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 });
  const foliage = makeToonMat({ gradientMap, color: 0x477d48 });
  const foliageDark = makeToonMat({ gradientMap, color: 0x2f5a38 });
  const jungleFoliage = makeToonMat({ gradientMap, color: 0x3b7a38 });
  const bamboo = makeToonMat({ gradientMap, map: bambooTex, color: 0xffffff });
  const jungleMud = makeToonMat({ gradientMap, map: jungleMudTex, color: 0xffffff });
  const bark = makeToonMat({ gradientMap, map: logWoodTex, color: 0x6e4d36 });
  const awningRed = makeToonMat({ gradientMap, color: 0xb84135 });
  const awningBlue = makeToonMat({ gradientMap, color: 0x355f8a });
  const awningGold = makeToonMat({ gradientMap, color: 0xc9933a });
  const ice = makeToonMat({ gradientMap, map: snowTex, color: 0xb8d9ee });
  const lampGlow = new THREE.MeshBasicMaterial({ color: 0xffdf96, fog: false });
  const searchlight = new THREE.MeshBasicMaterial({
    color: 0x8ad8ff,
    transparent: true,
    opacity: 0.11,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false
  });

  const neretvaWater = new THREE.MeshStandardMaterial({
    map: neretvaTex,
    color: 0xffffff,
    roughness: 0.22,
    metalness: 0.38,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2
  });
  const water = new THREE.MeshStandardMaterial({
    map: harborWaterTex,
    color: 0xffffff,
    roughness: 0.24,
    metalness: 0.44,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2
  });
  const jungleWater = new THREE.MeshStandardMaterial({
    map: neretvaTex,
    color: 0x7e7a48,
    roughness: 0.34,
    metalness: 0.24,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2
  });

  return {
    deck,
    asphaltDeck,
    streetAsphalt,
    concrete,
    concreteDark,
    brick,
    scorchedBrick,
    logWood,
    snow,
    sandstone,
    darkMarble,
    oliveSteel,
    crate,
    sandbag,
    steel,
    steelLight,
    rust,
    contRed,
    contBlue,
    contOlive,
    orangeBarrier,
    limestone,
    terracotta,
    slateRoof,
    hillRock,
    sidewalk,
    cobblestone,
    roadAvenue,
    roadCrosswalk,
    foliage,
    foliageDark,
    jungleFoliage,
    bamboo,
    jungleMud,
    bark,
    awningRed,
    awningBlue,
    awningGold,
    ice,
    lampGlow,
    searchlight,
    neretvaWater,
    water,
    jungleWater,
    brass: new THREE.MeshStandardMaterial({ color: 0xe0b65c, roughness: 0.34, metalness: 0.78 }),
    neonCyan: new THREE.MeshBasicMaterial({ color: 0x5df2ff, fog: false }),
    neonMagenta: new THREE.MeshBasicMaterial({ color: 0xff4c91, fog: false }),
    hazard: makeToonMat({ gradientMap, map: hazardTex, color: 0xffffff }),
    vanBody: makeToonMat({ gradientMap, color: 0xd8d4c8 }),
    vanGlass: new THREE.MeshStandardMaterial({ color: 0x1e2c3b, roughness: 0.14, metalness: 0.75 }),
    tire: makeToonMat({ gradientMap, color: 0x1a1c20, vertexColors: false }),
    mirrorFrame: new THREE.MeshStandardMaterial({ color: 0x1b2028, roughness: 0.42, metalness: 0.65 }),
    colliderHit: new THREE.MeshBasicMaterial({ visible: false }),
    windowInteriorTex,
    curtainTex
  };
}

export function paintIllustratedSky(canvas, p, mapId = 'mirador') {
  const W = canvas.width;
  const H = canvas.height;
  const g = canvas.getContext('2d');
  const rng = mulberry((mapId || 'x').charCodeAt(0) * 97 + Math.round((p.sunI || 1) * 100));

  // Sky dome vertical gradient (equirectangular: y=0 top, y=H*0.5 horizon, y=H nadir)
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0.0, p.top);
  gr.addColorStop(0.24, p.mid);
  gr.addColorStop(0.45, p.bot);
  gr.addColorStop(0.53, p.fog);
  gr.addColorStop(1.0, p.fog);
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);

  const theme = p.archTheme || 'urban';
  const isNight = theme === 'noir' || !!p.stars;
  const isDusk = p.skyTone === 'dusk' || p.bot === '#eb8852';

  // Soft atmospheric cloud & stratus layers above horizon (y = 0.14*H .. 0.44*H)
  const scaleRgba = (rgba, mul) => rgba.replace(/([\d.]+)\)$/, (_, a) => `${Math.max(0, Math.min(1, parseFloat(a) * mul)).toFixed(3)})`);
  const drawSoftPuff = (px, py, rx, ry, baseRgba) => {
    g.save();
    g.translate(px, py);
    g.scale(rx, ry);
    const cg = g.createRadialGradient(0, 0, 0.05, 0, 0, 1);
    cg.addColorStop(0, baseRgba);
    cg.addColorStop(0.55, scaleRgba(baseRgba, 0.45));
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = cg;
    g.beginPath();
    g.arc(0, 0, 1, 0, Math.PI * 2);
    g.fill();
    g.restore();
  };

  const litCol = isNight
    ? 'rgba(56, 76, 112, 0.26)'
    : isDusk
      ? 'rgba(255, 198, 138, 0.56)'
      : theme === 'stalingrad'
        ? 'rgba(196, 204, 212, 0.46)'
        : theme === 'desert'
          ? 'rgba(248, 224, 182, 0.34)'
          : 'rgba(255, 252, 245, 0.64)';
  const shadeCol = isNight
    ? 'rgba(14, 22, 38, 0.36)'
    : isDusk
      ? 'rgba(116, 68, 92, 0.42)'
      : theme === 'stalingrad'
        ? 'rgba(98, 106, 118, 0.40)'
        : theme === 'desert'
          ? 'rgba(188, 146, 98, 0.28)'
          : 'rgba(146, 174, 202, 0.44)';

  // Wispy horizontal stratus bands first
  for (let i = 0; i < 12; i++) {
    const sx = rng() * W;
    const sy = H * (0.15 + rng() * 0.29);
    const sw = 120 + rng() * 190;
    const sh = 12 + rng() * 20;
    const col = i % 2 === 0 ? litCol : shadeCol;
    drawSoftPuff(sx, sy, sw, sh, scaleRgba(col, 0.65));
    if (sx < sw) drawSoftPuff(sx + W, sy, sw, sh, scaleRgba(col, 0.65));
    if (sx > W - sw) drawSoftPuff(sx - W, sy, sw, sh, scaleRgba(col, 0.65));
  }

  const cloudCount = theme === 'desert' ? 9 : theme === 'noir' ? 16 : 20;
  for (let i = 0; i < cloudCount; i++) {
    const cx = rng() * W;
    const cy = H * (0.16 + rng() * 0.25);
    const cw = 76 + rng() * 150;
    const ch = 18 + rng() * 26;

    const puffs = 5 + Math.floor(rng() * 4);
    const puffList = [];
    for (let k = 0; k < puffs; k++) {
      puffList.push({
        dx: (k - puffs * 0.5) * (cw / puffs) * 0.72 + (rng() - 0.5) * 14,
        dyShade: 5 + Math.abs(k - puffs * 0.5) * 2.5,
        dyLit: -Math.sin((k / Math.max(1, puffs - 1)) * Math.PI) * ch * 0.45,
        prS: ch * (0.78 + rng() * 0.48),
        prL: ch * (0.72 + rng() * 0.46)
      });
    }
    const drawCloudAt = (baseX) => {
      for (const pf of puffList) {
        drawSoftPuff(baseX + pf.dx, cy + pf.dyShade, pf.prS * 1.65, pf.prS * 0.72, shadeCol);
      }
      for (const pf of puffList) {
        drawSoftPuff(baseX + pf.dx, cy + pf.dyLit, pf.prL * 1.55, pf.prL * 0.68, litCol);
      }
    };
    drawCloudAt(cx);
    if (cx < cw) drawCloudAt(cx + W);
    if (cx > W - cw) drawCloudAt(cx - W);
  }

  // Gentle horizon atmospheric haze so lower cloud edges blend seamlessly into distant silhouette
  const hazeGr = g.createLinearGradient(0, H * 0.36, 0, H * 0.53);
  hazeGr.addColorStop(0, 'rgba(0,0,0,0)');
  hazeGr.addColorStop(0.75, scaleRgba(p.fog.startsWith('#') ? `rgba(${parseInt(p.fog.slice(1, 3), 16)},${parseInt(p.fog.slice(3, 5), 16)},${parseInt(p.fog.slice(5, 7), 16)},0.55)` : 'rgba(180,185,192,0.55)', 1));
  hazeGr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = hazeGr;
  g.fillRect(0, H * 0.36, W, H * 0.17);

  // Distant atmospheric horizon band (y ~ 0.45*H .. 0.52*H) — strictly periodic so u=0..1 has 0 seam
  const horY = H * 0.495;
  if (theme === 'mostar' || theme === 'arctic' || theme === 'desert' || theme === 'vietnam') {
    g.fillStyle = theme === 'mostar'
      ? 'rgba(92, 108, 122, 0.38)'
      : theme === 'arctic'
        ? 'rgba(128, 154, 178, 0.42)'
        : theme === 'vietnam'
          ? 'rgba(46, 78, 52, 0.48)'
          : 'rgba(176, 134, 88, 0.42)';
    g.beginPath();
    g.moveTo(0, horY + 12);
    for (let x = 0; x <= W; x += 16) {
      const th = (x / W) * Math.PI * 2;
      const ridge = Math.sin(th * 3) * 14 + Math.cos(th * 7 + 1.1) * 8 + Math.sin(th * 13) * 4;
      g.lineTo(x, horY - 12 - Math.abs(ridge));
    }
    g.lineTo(W, horY + 18);
    g.closePath();
    g.fill();
  }
  if (theme === 'stalingrad' || mapId === 'mostar' || theme === 'vietnam') {
    // Distant war smoke plumes on horizon
    for (let s = 0; s < 5; s++) {
      const sx = (0.14 + s * 0.19) * W;
      const grSmoke = g.createLinearGradient(sx, horY + 6, sx + 38, horY - 78);
      grSmoke.addColorStop(0, 'rgba(34, 32, 34, 0.48)');
      grSmoke.addColorStop(1, 'rgba(60, 62, 68, 0)');
      g.fillStyle = grSmoke;
      g.beginPath();
      g.moveTo(sx - 12, horY + 6);
      g.quadraticCurveTo(sx + 18, horY - 38, sx + 48, horY - 80);
      g.lineTo(sx + 74, horY - 74);
      g.quadraticCurveTo(sx + 28, horY - 30, sx + 12, horY + 6);
      g.closePath();
      g.fill();
    }
  }
}

export function createIllustratedFacadeSystem(aniso, gradientMap) {
  const N = 6;
  const albCanv = Array.from({ length: N }, () => {
    const c = document.createElement('canvas');
    c.width = c.height = 1024;
    return c;
  });
  const emiCanv = Array.from({ length: N }, () => {
    const c = document.createElement('canvas');
    c.width = c.height = 1024;
    return c;
  });
  const roughCanv = Array.from({ length: N }, () => {
    const c = document.createElement('canvas');
    c.width = c.height = 1024;
    return c;
  });
  const albBase = albCanv.map((c) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = aniso;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
  const emiBase = emiCanv.map((c) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = aniso;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
  const roughBase = roughCanv.map((c) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = aniso;
    t.colorSpace = THREE.NoColorSpace;
    return t;
  });

  const sharedMats = Array.from({ length: N }, (_, i) =>
    new THREE.MeshStandardMaterial({
      map: albBase[i],
      roughnessMap: roughBase[i],
      bumpMap: albBase[i],
      bumpScale: 0.11,
      emissive: 0xffffff,
      emissiveMap: emiBase[i],
      emissiveIntensity: 0.35,
      roughness: 1.0,
      metalness: 0.18,
      envMapIntensity: 1.35,
      vertexColors: true
    })
  );

  // Different lighting personalities per building style (some completely dark, some sparse, some lived-in)
  const STYLE_LIT_MULT = [0.0, 0.32, 0.85, 1.0, 0.14, 0.62];

  function paint(p, rng, archStyle = '') {
    const theme = p.archTheme || 'urban';
    const indWalls = ['#8c4d3e', '#566069', '#9c5c4b', '#444e57', '#754e41', '#656e77'];
    const conWalls = ['#a6a49d', '#8c9096', '#b5b0a5', '#7b8087', '#969289', '#9da1a8'];
    const viaWalls = ['#848c94', '#987761', '#636e78', '#a09c92', '#707982', '#91877b'];
    const wallPalette =
      theme !== 'urban'
        ? p.wall
        : archStyle === 'industrial'
          ? indWalls
          : archStyle === 'construction'
            ? conWalls
            : archStyle === 'viaduct'
              ? viaWalls
              : p.wall;

    for (let i = 0; i < N; i++) {
      const g = albCanv[i].getContext('2d');
      const ge = emiCanv[i].getContext('2d');
      const grRough = roughCanv[i].getContext('2d');
      const W = 1024;
      const H = 1024;
      const cell = 128;

      g.fillStyle = wallPalette[i % wallPalette.length];
      g.fillRect(0, 0, W, H);
      ge.fillStyle = '#000000';
      ge.fillRect(0, 0, W, H);
      grRough.fillStyle = '#e0e0e0';
      grRough.fillRect(0, 0, W, H);

      // Illustrated wall texture (masonry / corrugated / logs / comic hatch)
      if (theme === 'arctic') {
        for (let y = 0; y < H; y += 24) {
          g.fillStyle = (y / 24) % 2 === 0 ? 'rgba(255,230,200,0.08)' : 'rgba(18,10,5,0.14)';
          g.fillRect(0, y, W, 24);
          g.fillStyle = 'rgba(22,14,8,0.42)';
          g.fillRect(0, y + 21, W, 3);
        }
      } else if (theme === 'vietnam') {
        for (let x = 0; x < W; x += 20) {
          g.fillStyle = (x / 20) % 2 === 0 ? 'rgba(210,218,152,0.10)' : 'rgba(18,28,12,0.16)';
          g.fillRect(x, 0, 20, H);
          g.fillStyle = 'rgba(18,24,10,0.42)';
          g.fillRect(x + 17, 0, 3, H);
        }
        for (let y = 32; y < H; y += 64) {
          g.fillStyle = 'rgba(22,28,12,0.34)';
          g.fillRect(0, y, W, 4);
        }
      } else if (archStyle === 'industrial' && i % 2 === 1) {
        for (let x = 0; x < W; x += 16) {
          g.fillStyle = x % 32 === 0 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.08)';
          g.fillRect(x, 0, 8, H);
        }
        g.fillStyle = '#d49a2a';
        g.fillRect(0, H - 22, W, 12);
      } else {
        for (let y = 0; y < H; y += 32) {
          g.fillStyle = 'rgba(0,0,0,0.07)';
          g.fillRect(0, y + 30, W, 2);
        }
        for (let n = 0; n < 700; n++) {
          g.fillStyle = rng() < 0.5 ? 'rgba(16,14,14,0.12)' : 'rgba(255,255,255,0.08)';
          g.fillRect(rng() * W, rng() * H, 4 + rng() * 10, 2.5);
        }
      }

      // Floor stringcourses + ink divider lines + vertical rain pipe
      for (let r = 0; r < 8; r++) {
        const y = r * cell;
        if (archStyle === 'construction') {
          g.fillStyle = 'rgba(16,18,22,0.45)';
          g.fillRect(0, y + cell - 14, W, 14);
          if (r % 2 === 0) {
            g.fillStyle = '#e0672b';
            g.fillRect(0, y + cell - 24, W, 8);
          }
        } else {
          g.fillStyle = 'rgba(18,16,16,0.34)';
          g.fillRect(0, y + cell - 9, W, 9);
          g.fillStyle = 'rgba(255,248,236,0.13)';
          g.fillRect(0, y, W, 4);
        }
      }
      // Vertical drain pipe on left edge
      g.fillStyle = 'rgba(24,26,30,0.48)';
      g.fillRect(5, 0, 7, H);
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.fillRect(6, 0, 2, H);

      if (theme === 'noir' && i % 2 === 0) {
        const neonC = i === 0 ? '#3df2ff' : i === 2 ? '#ff4796' : '#ffb94d';
        g.fillStyle = neonC;
        g.fillRect(16, 40, 12, H - 80);
        ge.fillStyle = neonC;
        ge.fillRect(16, 40, 12, H - 80);
      }

      const styleLitP = (p.litP ?? 0.15) * STYLE_LIT_MULT[i % STYLE_LIT_MULT.length];

      for (let r = 0; r < 8; r++) {
        const isGroundFloor = r === 7;
        for (let cx = 0; cx < 8; cx++) {
          const x = cx * cell + 22;
          const y = r * cell + 18;
          const ww = 84;
          const wh = 88;
          const isLit = rng() < styleLitP;

          // Bold comic ink outer shadow & frame
          g.fillStyle = 'rgba(12,12,16,0.68)';
          g.fillRect(x - 6, y - 6, ww + 12, wh + 12);
          grRough.fillStyle = '#1e1e1e';
          grRough.fillRect(x, y, ww, wh);

          if (isLit) {
            const warm =
              theme === 'noir'
                ? rng() < 0.45 ? '#5de8ff' : rng() < 0.7 ? '#ff69a8' : '#ffd27d'
                : rng() < 0.75 ? p.lit : '#cbe6ff';
            const gr = g.createLinearGradient(x, y, x, y + wh);
            gr.addColorStop(0, warm);
            gr.addColorStop(1, '#684e34');
            g.fillStyle = gr;
            g.fillRect(x, y, ww, wh);
            ge.fillStyle = warm;
            ge.fillRect(x + 4, y + 4, ww - 8, wh - 8);
            // Drawn interior silhouette (lamp or bookshelf)
            g.fillStyle = 'rgba(20,16,14,0.34)';
            if (rng() < 0.5) g.fillRect(x + 8, y + wh - 34, 24, 34);
            else g.fillRect(x + ww - 30, y + wh - 28, 22, 28);
          } else {
            const gr = g.createLinearGradient(x, y, x + ww * 0.6, y + wh);
            gr.addColorStop(0, theme === 'stalingrad' ? '#24272c' : '#3a4e63');
            gr.addColorStop(0.55, p.win);
            gr.addColorStop(1, '#0b0e14');
            g.fillStyle = gr;
            g.fillRect(x, y, ww, wh);

            // Diagonal comic glass reflection streak
            g.fillStyle = 'rgba(198,226,252,0.16)';
            g.beginPath();
            g.moveTo(x + 10, y + 6);
            g.lineTo(x + 30, y + 6);
            g.lineTo(x + 12, y + wh - 8);
            g.lineTo(x + 4, y + wh - 8);
            g.closePath();
            g.fill();
          }

          // Curtains / blinds drawn inside window
          if (theme !== 'stalingrad' && theme !== 'arctic' && rng() < 0.46) {
            const ch = Math.floor((0.24 + rng() * 0.34) * wh);
            g.fillStyle = 'rgba(32,28,28,0.56)';
            g.fillRect(x, y, ww, ch);
            ge.fillStyle = '#000000';
            ge.fillRect(x, y, ww, ch);
          } else if (theme !== 'stalingrad' && rng() < 0.35) {
            g.fillStyle = 'rgba(195,180,156,0.35)';
            g.fillRect(x, y, 18, wh);
            g.fillRect(x + ww - 18, y, 18, wh);
            ge.fillStyle = '#000000';
            ge.fillRect(x, y, 18, wh);
            ge.fillRect(x + ww - 18, y, 18, wh);
          }

          // Theme-specific window trim, shutters, snow, awnings
          if (theme === 'stalingrad') {
            if (rng() < 0.45) {
              const grS = g.createLinearGradient(x, y - 26, x, y + 14);
              grS.addColorStop(0, 'rgba(12,10,10,0)');
              grS.addColorStop(1, 'rgba(12,10,10,0.72)');
              g.fillStyle = grS;
              g.fillRect(x - 6, y - 22, ww + 12, 36);
            }
            if (rng() < 0.35) {
              // Boarded-up planks
              g.strokeStyle = '#5c422c';
              g.lineWidth = 7;
              g.beginPath();
              g.moveTo(x, y + 14); g.lineTo(x + ww, y + wh - 12);
              g.moveTo(x, y + wh - 18); g.lineTo(x + ww, y + 20);
              g.stroke();
              ge.fillStyle = '#000000';
              ge.fillRect(x, y, ww, wh);
            }
            g.fillStyle = '#dce6f0';
            g.fillRect(x - 7, y + wh, ww + 14, 9);
            g.fillStyle = '#201c1a';
            g.fillRect(x + ww / 2 - 2.5, y, 5, wh * 0.65);
          } else if (theme === 'arctic') {
            g.fillStyle = '#e7f0f8';
            g.fillRect(x - 8, y + wh, ww + 16, 10);
            g.fillStyle = '#332417';
            g.fillRect(x + ww / 2 - 2.5, y, 5, wh);
            g.fillRect(x, y + wh * 0.45, ww, 5);
          } else if (theme === 'desert') {
            g.fillStyle = '#6c4f33';
            g.fillRect(x - 4, y, 12, wh);
            g.fillRect(x + ww - 8, y, 12, wh);
            g.fillStyle = 'rgba(235,212,175,0.52)';
            g.fillRect(x - 6, y + wh + 1, ww + 12, 7);
          } else if (theme === 'mostar') {
            // Ottoman dark arch top & wooden shutters
            g.fillStyle = '#181b20';
            g.fillRect(x + 4, y - 5, ww - 8, 12);
            g.fillStyle = i % 2 === 0 ? '#5c422c' : '#3c4c3a';
            g.fillRect(x - 8, y + 6, 12, wh - 6);
            g.fillRect(x + ww - 4, y + 6, 12, wh - 6);
            g.fillStyle = '#e8e2d5';
            g.fillRect(x - 6, y + wh, ww + 12, 8);
            if (rng() < 0.35) {
              g.fillStyle = 'rgba(18,16,14,0.54)';
              g.fillRect(x - 6, y - 16, ww + 12, 24);
            }
          } else {
            g.fillStyle = i === 2 ? '#455769' : '#1f1e22';
            g.fillRect(x + ww / 2 - 2.5, y, 5, wh);
            g.fillRect(x, y + wh * 0.42, ww, 4);
            ge.fillStyle = '#000000';
            ge.fillRect(x + ww / 2 - 2.5, y, 5, wh);
            ge.fillRect(x, y + wh * 0.42, ww, 4);
            g.fillStyle = 'rgba(225,220,208,0.48)';
            g.fillRect(x - 6, y + wh + 1, ww + 12, 7);
            // Ground-floor shop awnings on urban themes
            if (isGroundFloor && archStyle !== 'construction' && archStyle !== 'industrial' && cx % 2 === 0) {
              g.fillStyle = i % 2 === 0 ? '#a83c32' : '#2e5578';
              g.fillRect(x - 8, y - 4, ww + 16, 18);
              g.fillStyle = 'rgba(255,248,236,0.42)';
              for (let sx = x - 6; sx < x + ww + 6; sx += 16) {
                g.fillRect(sx, y - 4, 7, 18);
              }
            }
          }

          // Crisp ink outline around window opening
          g.strokeStyle = 'rgba(10,10,14,0.75)';
          g.lineWidth = 3;
          g.strokeRect(x, y, ww, wh);
        }
      }

      if (theme === 'stalingrad' || theme === 'mostar') {
        const scars = theme === 'mostar' ? 5 : 9;
        for (let k = 0; k < scars; k++) {
          const bx = rng() * W;
          const by = rng() * H;
          const br = (theme === 'mostar' ? 16 : 22) + rng() * 34;
          g.fillStyle = theme === 'mostar' ? 'rgba(24,20,18,0.46)' : 'rgba(20,16,15,0.62)';
          g.beginPath();
          g.arc(bx, by, br, 0, Math.PI * 2);
          g.fill();
          ge.fillStyle = '#000000';
          ge.beginPath();
          ge.arc(bx, by, br, 0, Math.PI * 2);
          ge.fill();
        }
      }

      albBase[i].needsUpdate = true;
      emiBase[i].needsUpdate = true;
      roughBase[i].needsUpdate = true;
      sharedMats[i].emissiveIntensity = p.emissiveI ?? 0.55;
    }
  }

  return { paint, sharedMats, STYLE_LIT_MULT };
}

function makeColoredBox(w, h, d, x, y, z, colHex, rx = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  g.translate(x, y, z);
  const n = g.attributes.position.count;
  const cols = new Float32Array(n * 3);
  const c = new THREE.Color(colHex);
  for (let i = 0; i < n; i++) {
    cols[i * 3] = c.r;
    cols[i * 3 + 1] = c.g;
    cols[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return g;
}

export function createStylizedVehicleGeometry() {
  // Body geometry (tinted by instanceColor on InstancedMesh; wheels dark via vertex color)
  const lower = makeColoredBox(1.92, 0.58, 4.18, 0, -0.10, 0, 0xffffff);
  const hood = makeColoredBox(1.82, 0.24, 1.35, 0, 0.25, 1.25, 0xf0f0f0, 0.08);
  const trunk = makeColoredBox(1.82, 0.22, 0.92, 0, 0.24, -1.48, 0xebebeb);
  const bumperF = makeColoredBox(1.98, 0.20, 0.22, 0, -0.26, 2.08, 0x262a30);
  const bumperR = makeColoredBox(1.98, 0.20, 0.22, 0, -0.26, -2.08, 0x262a30);
  const wheels = [
    [-0.92, -0.34, 1.24], [0.92, -0.34, 1.24],
    [-0.92, -0.34, -1.24], [0.92, -0.34, -1.24]
  ].map(([wx, wy, wz]) => makeColoredBox(0.24, 0.48, 0.56, wx, wy, wz, 0x16181d));

  const bodyGeo = mergeGeometries([lower, hood, trunk, bumperF, bumperR, ...wheels], false);
  [lower, hood, trunk, bumperF, bumperR, ...wheels].forEach((g) => g.dispose());

  // Cabin/windshield geometry
  const cabinMain = makeColoredBox(1.62, 0.50, 1.92, 0, 0.44, -0.14, 0xffffff);
  const cabinGeo = cabinMain;

  return { bodyGeo, cabinGeo };
}

export function buildMissionLandscapeAndStreets(ctx) {
  const {
    preset, mapId, gy, p, rng, mats,
    pushExtraBox, pushExtraGeo, cityGroup
  } = ctx;

  const extraDecorMats = new Map();
  const m4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const sc = new THREE.Vector3(1, 1, 1);

  const pushDecorBox = (mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, shade = 1.0) => {
    const g = makeColoredBox(w, h, d, 0, 0, 0, 0xffffff);
    const cols = g.attributes.color;
    for (let i = 0; i < cols.count; i++) {
      cols.setXYZ(i, shade, shade, shade);
    }
    euler.set(rx, ry, rz);
    quat.setFromEuler(euler);
    pos.set(x, y, z);
    m4.compose(pos, quat, sc);
    g.applyMatrix4(m4);
    if (!extraDecorMats.has(mat)) extraDecorMats.set(mat, []);
    extraDecorMats.get(mat).push(g);
  };

  const pushDecorGeo = (mat, geo, x, y, z, rx = 0, ry = 0, rz = 0, shade = 1.0) => {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (g === geo) g = geo.clone();
    euler.set(rx, ry, rz);
    quat.setFromEuler(euler);
    pos.set(x, y, z);
    m4.compose(pos, quat, sc);
    g.applyMatrix4(m4);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const n = g.attributes.position.count;
    const cols = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      cols[i * 3] = shade;
      cols[i * 3 + 1] = shade;
      cols[i * 3 + 2] = shade;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'color') g.deleteAttribute(k);
    }
    if (!extraDecorMats.has(mat)) extraDecorMats.set(mat, []);
    extraDecorMats.get(mat).push(g);
  };

  // 1. Layered Horizon Ring (mountains / hills / distant urban skyline / factory silhouettes)
  const buildMountainRing = (radius, count, minH, maxH, minR, maxR, mat, shadeMin = 0.72) => {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.14;
      const d = radius + (rng() - 0.5) * 45;
      const h = minH + rng() * (maxH - minH);
      const r = minR + rng() * (maxR - minR);
      const segs = 5 + Math.floor(rng() * 3);
      const cone = new THREE.ConeGeometry(r, h, segs);
      pushDecorGeo(mat, cone, Math.sin(ang) * d, gy + h * 0.44, -Math.cos(ang) * d, 0, rng() * Math.PI, 0, shadeMin + rng() * 0.22);
      cone.dispose();
    }
  };

  const buildDistantSkylineRing = (radius, count, minH, maxH, mat) => {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.06;
      const d = radius + (rng() - 0.5) * 55;
      const h = minH + rng() * (maxH - minH);
      const w = 16 + rng() * 24;
      const dp = 14 + rng() * 20;
      pushDecorBox(mat, w, h, dp, Math.sin(ang) * d, gy + h * 0.5, -Math.cos(ang) * d, 0, -ang, 0, 0.72 + rng() * 0.2);
    }
  };

  // Helper to place instanced stylized trees
  const treeSpots = [];
  const palmSpots = [];
  const cypressSpots = [];
  const lampSpots = [];

  if (preset === 'mostar_bridge') {
    // Detailed Herzegovinian limestone mountain ridges (Hum & Velez) + cypress trees + cobblestone esplanades
    buildMountainRing(230, 18, 48, 86, 46, 76, mats.hillRock, 0.74);
    buildMountainRing(330, 22, 68, 125, 65, 110, mats.concreteDark, 0.66);

    // Cobblestone riverside embankments & Old Town stepped roofs
    const cliffY = gy + 4.8;
    pushExtraBox(mats.cobblestone, 110, 0.24, 240, -70, cliffY + 0.12, -110);
    pushExtraBox(mats.cobblestone, 110, 0.24, 240, 70, cliffY + 0.12, -110);
    // Terracotta roofs on hillside bazaar houses
    for (const [hx, hz, hw, hd] of [
      [-23, -34, 7.6, 6.2], [-31, -55, 8.8, 7.2], [24, -35, 7.4, 6.4], [32, -58, 9.0, 7.5],
      [-42, -46, 8.2, 6.8], [43, -49, 8.5, 6.8]
    ]) {
      pushExtraBox(mats.limestone, hw, 4.8, hd, hx, cliffY + 2.4, hz);
      const roof = new THREE.ConeGeometry(Math.max(hw, hd) * 0.78, 3.0, 4);
      pushDecorGeo(mats.terracotta, roof, hx, cliffY + 6.3, hz, 0, Math.PI / 4, 0, 0.96);
      roof.dispose();
    }

    for (const [cx, cz] of [
      [-18.5, -45], [-21, -68], [18.5, -46], [28, -52], [21, -76], [-26, -84], [36, -68], [-19.5, -96], [24, -104]
    ]) {
      cypressSpots.push({ x: cx, y: cliffY, z: cz, s: 0.85 + rng() * 0.55 });
    }
  } else if (preset === 'avenue_front' || preset === 'downtown') {
    // Detailed urban avenue with lane markings, crosswalks, curbs, sidewalks, streetlamps and trees
    const roadZ = -21.5;
    pushExtraBox(mats.roadAvenue, 260, 0.12, 22, 0, gy + 0.06, roadZ);
    pushExtraBox(mats.roadCrosswalk, 7.0, 0.13, 21.5, -18, gy + 0.07, roadZ);
    pushExtraBox(mats.roadCrosswalk, 7.0, 0.13, 21.5, 18, gy + 0.07, roadZ);
    // Sidewalks & curbs on near and far sides of the avenue
    pushExtraBox(mats.sidewalk, 260, 0.28, 7.2, 0, gy + 0.14, -7.2);
    pushExtraBox(mats.sidewalk, 260, 0.28, 7.8, 0, gy + 0.14, -36.2);
    pushExtraBox(mats.concrete, 260, 0.34, 0.45, 0, gy + 0.17, -10.6);
    pushExtraBox(mats.concrete, 260, 0.34, 0.45, 0, gy + 0.17, -32.4);

    if (preset === 'downtown') {
      // Cross street avenue on left/right
      pushExtraBox(mats.roadAvenue, 18, 0.11, 220, -34, gy + 0.055, -80, 0, Math.PI / 2);
      pushExtraBox(mats.roadAvenue, 18, 0.11, 220, 34, gy + 0.055, -80, 0, Math.PI / 2);
    }

    // Streetlamps & urban trees placed to frame buildings without blocking front windows
    for (let lx = -48; lx <= 48; lx += 16) {
      lampSpots.push({ x: lx, y: gy + 0.28, z: -10.8, yaw: 0 });
      lampSpots.push({ x: lx + 8, y: gy + 0.28, z: -32.2, yaw: Math.PI });
    }
    for (const [tx, tz] of [
      [-32, -33.2], [-11.5, -33.2], [11.5, -33.2], [32, -33.2],
      [-26, -8.8], [26, -8.8], [-44, -33.2], [44, -33.2]
    ]) {
      treeSpots.push({ x: tx, y: gy + 0.28, z: tz, s: 0.85 + rng() * 0.35 });
    }

    buildDistantSkylineRing(340, 26, 36, 98, mats.concreteDark);
    buildMountainRing(460, 14, 42, 74, 80, 130, mats.hillRock, 0.68);
  } else if (preset === 'canyon') {
    // Obra en altura: construction access road, dirt yard, distant crane silhouettes & city ring
    pushExtraBox(mats.roadAvenue, 220, 0.12, 16, 0, gy + 0.06, -15);
    pushExtraBox(mats.sidewalk, 220, 0.24, 6.0, 0, gy + 0.12, -26);
    for (let lx = -36; lx <= 36; lx += 18) {
      lampSpots.push({ x: lx, y: gy + 0.22, z: -24.5, yaw: Math.PI });
    }
    buildDistantSkylineRing(320, 22, 34, 88, mats.concreteDark);
  } else if (preset === 'harbor') {
    // Broad coastal harbor water plane + distant breakwater + lighthouse + moored freighter + coastal hills
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(1800, 720), mats.water);
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, gy + 0.34, -395);
    cityGroup.add(sea);

    // Moored cargo barge along East side of channel
    const bx = 26, bz = -24;
    pushDecorBox(mats.contRed, 16.5, 2.2, 5.2, bx, gy + 1.2, bz, 0, 0.06, 0, 0.88);
    pushDecorBox(mats.concrete, 4.2, 3.6, 4.4, bx + 5.2, gy + 3.2, bz + 0.3, 0, 0.06, 0, 0.95);
    pushDecorBox(mats.contBlue, 5.8, 2.4, 2.4, bx - 3.6, gy + 3.4, bz - 0.6, 0, 0.06, 0, 0.92);
    pushDecorBox(mats.contOlive, 5.8, 2.4, 2.4, bx - 3.6, gy + 3.4, bz + 1.9, 0, 0.06, 0, 0.92);

    // Distant breakwater & red-white lighthouse
    pushExtraBox(mats.concreteDark, 96, 1.8, 5.5, -58, gy + 1.1, -138);
    pushDecorBox(mats.limestone, 3.6, 16.0, 3.6, -98, gy + 9.5, -138, 0, 0, 0, 0.98);
    pushDecorBox(mats.contRed, 3.8, 3.2, 3.8, -98, gy + 14.0, -138, 0, 0, 0, 0.96);
    pushDecorBox(mats.lampGlow, 2.4, 1.8, 2.4, -98, gy + 18.2, -138, 0, 0, 0, 1.0);

    buildMountainRing(390, 16, 36, 72, 75, 130, mats.hillRock, 0.68);
  } else if (preset === 'viaduct') {
    // Highway road details, distant lamps, hillside valley
    pushExtraBox(mats.roadAvenue, 280, 0.12, 20, 0, gy + 0.06, -34);
    for (let gz = -22; gz >= -118; gz -= 24) {
      lampSpots.push({ x: -7.2, y: 0.35, z: gz, yaw: Math.PI / 2 });
      lampSpots.push({ x: 7.2, y: 0.35, z: gz, yaw: -Math.PI / 2 });
    }
    buildDistantSkylineRing(340, 22, 30, 82, mats.concreteDark);
    buildMountainRing(440, 14, 44, 78, 82, 136, mats.hillRock, 0.66);
  } else if (preset === 'stalingrad_plaza') {
    // Cobblestone plaza patches emerging from snow, Czech hedgehogs, ruined factory skyline
    pushExtraBox(mats.cobblestone, 64, 0.12, 34, 0, gy + 0.06, -24);
    pushExtraBox(mats.snow, 18, 0.22, 16, -16, gy + 0.11, -19);
    pushExtraBox(mats.snow, 20, 0.22, 14, 15, gy + 0.11, -26);

    // Anti-tank Czech hedgehogs in the square
    for (const [hx, hz, rot] of [[-12.5, -16.5, 0.4], [12.0, -17.5, -0.35], [-1.5, -14.5, 0.15]]) {
      pushDecorBox(mats.rust, 0.18, 1.75, 0.18, hx, gy + 0.65, hz, 0.68, rot, 0.55, 0.85);
      pushDecorBox(mats.rust, 0.18, 1.75, 0.18, hx, gy + 0.65, hz, -0.68, rot, 0.55, 0.85);
      pushDecorBox(mats.rust, 0.18, 1.75, 0.18, hx, gy + 0.65, hz, 0.2, rot, -0.78, 0.85);
    }

    // Jagged ruined factory silhouettes & broken chimneys in the distance
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2 + 0.12;
      const d = 240 + rng() * 65;
      const h = 24 + rng() * 34;
      const x = Math.sin(ang) * d;
      const z = -Math.cos(ang) * d;
      pushDecorBox(mats.scorchedBrick, 24 + rng() * 20, h, 16, x, gy + h * 0.5, z, 0, -ang, 0, 0.72);
      if (i % 3 === 0) {
        pushDecorBox(mats.scorchedBrick, 3.6, h + 18, 3.6, x + 6, gy + (h + 18) * 0.5, z, 0, 0, 0, 0.68);
      }
    }
  } else if (preset === 'arctic_forest') {
    // Karelian snow hills ring + frozen stream + rustic wooden fence posts
    buildMountainRing(195, 20, 26, 52, 42, 68, mats.snow, 0.88);
    buildMountainRing(300, 18, 42, 76, 62, 105, mats.concreteDark, 0.74);
    // Frozen river winding across the forest clearing
    pushExtraBox(mats.ice, 190, 0.12, 9.5, 0, gy + 0.06, -24, 0, 0.14);
    for (let fx = -22; fx <= 22; fx += 5.5) {
      pushDecorBox(mats.logWood, 0.24, 1.15, 0.24, fx, gy + 0.55, -14.5, 0, 0, (rng() - 0.5) * 0.15, 0.85);
    }
    pushDecorBox(mats.logWood, 44, 0.14, 0.12, 0, gy + 0.85, -14.5, 0, 0, 0, 0.88);
  } else if (preset === 'desert_town') {
    // Layered desert mesas/dunes, dirt road, colorful market awnings and palm trees
    pushExtraBox(mats.sandstone, 180, 0.12, 18, 0, gy + 0.06, -18);
    for (const [mx, mz, awCol] of [
      [-14.5, -14.0, mats.awningRed], [14.0, -15.5, mats.awningBlue], [-4.0, -20.5, mats.awningGold]
    ]) {
      pushDecorBox(mats.logWood, 0.16, 2.5, 0.16, mx - 1.8, gy + 1.25, mz, 0, 0, 0, 0.9);
      pushDecorBox(mats.logWood, 0.16, 2.5, 0.16, mx + 1.8, gy + 1.25, mz, 0, 0, 0, 0.9);
      pushDecorBox(awCol, 4.2, 0.16, 2.8, mx, gy + 2.55, mz, 0.18, 0, 0, 0.96);
    }
    for (const [px, pz] of [
      [-16, -24], [17, -23], [-28, -38], [29, -40], [-8, -34], [9, -36]
    ]) {
      palmSpots.push({ x: px, y: gy, z: pz, s: 0.9 + rng() * 0.4 });
    }
    buildMountainRing(240, 18, 32, 64, 52, 92, mats.sandstone, 0.84);
    buildMountainRing(350, 16, 48, 86, 72, 118, mats.hillRock, 0.72);
  } else if (preset === 'noir_towers') {
    // Urban canyon avenue far below + Art-Deco neon skyline + animated sky searchlights
    pushExtraBox(mats.roadAvenue, 260, 0.12, 22, 0, gy + 0.06, -22);
    for (let lx = -48; lx <= 48; lx += 16) {
      lampSpots.push({ x: lx, y: gy + 0.12, z: -10.5, yaw: 0 });
      lampSpots.push({ x: lx + 8, y: gy + 0.12, z: -33.5, yaw: Math.PI });
    }
    buildDistantSkylineRing(310, 26, 65, 145, mats.darkMarble);
  } else if (preset === 'vietnam_jungle' || preset === 'vietnam_us_base') {
    // Muddy jungle river crossing the clearing + wooden footbridge + rice paddy dikes + karst hills
    const river = new THREE.Mesh(new THREE.PlaneGeometry(240, 12.5), mats.jungleWater);
    river.rotation.x = -Math.PI / 2;
    river.position.set(0, gy + 0.08, -24.5);
    cityGroup.add(river);
    pushExtraBox(mats.jungleMud, 240, 0.24, 5.2, 0, gy + 0.12, -16.8);
    pushExtraBox(mats.jungleMud, 240, 0.24, 5.2, 0, gy + 0.12, -32.2);
    // Wooden footbridge over the river
    pushExtraBox(mats.logWood, 3.2, 0.18, 16.5, 0, gy + 0.65, -24.5);
    for (const bx of [-1.45, 1.45]) {
      for (const bz of [-18.5, -24.5, -30.5]) {
        pushExtraBox(mats.logWood, 0.26, 1.45, 0.26, bx, gy + 0.45, bz);
      }
    }
    // Rice paddy berms flanking the banks
    for (const [rx, rz] of [[-28, -14], [28, -14], [-34, -36], [34, -36]]) {
      pushExtraBox(mats.jungleMud, 26, 0.35, 0.9, rx, gy + 0.18, rz);
    }
    for (const [px, pz] of [
      [-15, -18], [16, -18], [-22, -33], [21, -34], [-11, -35], [12, -35], [-32, -22], [32, -23]
    ]) {
      palmSpots.push({ x: px, y: gy, z: pz, s: 0.92 + rng() * 0.48 });
    }
    buildMountainRing(210, 20, 38, 76, 48, 86, mats.foliageDark, 0.78);
    buildMountainRing(320, 18, 58, 108, 72, 118, mats.jungleFoliage, 0.68);
  }

  // Instantiate stylized deciduous urban trees (2 draw calls total)
  if (treeSpots.length) {
    const trunkGeo = new THREE.CylinderGeometry(0.20, 0.30, 2.6, 6);
    trunkGeo.translate(0, 1.3, 0);
    const c1 = new THREE.IcosahedronGeometry(1.65, 1);
    c1.translate(0, 3.6, 0);
    const c2 = new THREE.IcosahedronGeometry(1.22, 1);
    c2.translate(0.95, 3.2, 0.35);
    const c3 = new THREE.IcosahedronGeometry(1.18, 1);
    c3.translate(-0.85, 3.1, -0.3);
    const crownGeo = mergeGeometries([c1, c2, c3], false);
    c1.dispose(); c2.dispose(); c3.dispose();

    const trunkInst = new THREE.InstancedMesh(trunkGeo, mats.bark, treeSpots.length);
    const crownInst = new THREE.InstancedMesh(crownGeo, mats.foliage, treeSpots.length);
    const col = new THREE.Color();
    treeSpots.forEach((sp, idx) => {
      euler.set(0, rng() * Math.PI * 2, 0);
      quat.setFromEuler(euler);
      pos.set(sp.x, sp.y, sp.z);
      sc.setScalar(sp.s);
      m4.compose(pos, quat, sc);
      trunkInst.setMatrixAt(idx, m4);
      crownInst.setMatrixAt(idx, m4);
      col.setHSL(0.28 + rng() * 0.06, 0.42, 0.42 + rng() * 0.14);
      crownInst.setColorAt(idx, col);
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    crownInst.instanceMatrix.needsUpdate = true;
    if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
    cityGroup.add(trunkInst, crownInst);
  }

  // Instantiate Mediterranean cypresses for Mostar (2 draw calls total)
  if (cypressSpots.length) {
    const trunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 1.5, 5);
    trunkGeo.translate(0, 0.75, 0);
    const coneGeo = new THREE.ConeGeometry(0.92, 6.2, 7);
    coneGeo.translate(0, 4.3, 0);
    const trunkInst = new THREE.InstancedMesh(trunkGeo, mats.bark, cypressSpots.length);
    const crownInst = new THREE.InstancedMesh(coneGeo, mats.foliageDark, cypressSpots.length);
    cypressSpots.forEach((sp, idx) => {
      euler.set(0, rng() * Math.PI * 2, 0);
      quat.setFromEuler(euler);
      pos.set(sp.x, sp.y, sp.z);
      sc.setScalar(sp.s);
      m4.compose(pos, quat, sc);
      trunkInst.setMatrixAt(idx, m4);
      crownInst.setMatrixAt(idx, m4);
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    crownInst.instanceMatrix.needsUpdate = true;
    cityGroup.add(trunkInst, crownInst);
  }

  // Instantiate desert palms (2 draw calls total)
  if (palmSpots.length) {
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 5.4, 6);
    trunkGeo.translate(0, 2.7, 0);
    const fronds = [];
    for (let f = 0; f < 5; f++) {
      const fg = new THREE.BoxGeometry(0.55, 0.14, 2.6);
      fg.rotateX(0.35);
      fg.translate(0, 5.3, 1.15);
      fg.rotateY((f / 5) * Math.PI * 2);
      fronds.push(fg);
    }
    const crownGeo = mergeGeometries(fronds, false);
    fronds.forEach((g) => g.dispose());
    const trunkInst = new THREE.InstancedMesh(trunkGeo, mats.bark, palmSpots.length);
    const crownInst = new THREE.InstancedMesh(crownGeo, mats.foliage, palmSpots.length);
    palmSpots.forEach((sp, idx) => {
      euler.set(0, rng() * Math.PI * 2, 0);
      quat.setFromEuler(euler);
      pos.set(sp.x, sp.y, sp.z);
      sc.setScalar(sp.s);
      m4.compose(pos, quat, sc);
      trunkInst.setMatrixAt(idx, m4);
      crownInst.setMatrixAt(idx, m4);
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    crownInst.instanceMatrix.needsUpdate = true;
    cityGroup.add(trunkInst, crownInst);
  }

  // Instantiate curved streetlamps (2 draw calls total; bulb lights up when streetLights is true)
  if (lampSpots.length) {
    const poleV = new THREE.BoxGeometry(0.18, 5.4, 0.18);
    poleV.translate(0, 2.7, 0);
    const poleArm = new THREE.BoxGeometry(0.16, 0.16, 1.35);
    poleArm.translate(0, 5.35, -0.58);
    const poleGeo = mergeGeometries([poleV, poleArm], false);
    poleV.dispose(); poleArm.dispose();

    const bulbGeo = new THREE.BoxGeometry(0.42, 0.18, 0.56);
    bulbGeo.translate(0, 5.25, -1.12);

    const poleInst = new THREE.InstancedMesh(poleGeo, mats.steel, lampSpots.length);
    const bulbInst = new THREE.InstancedMesh(bulbGeo, p.streetLights ? mats.lampGlow : mats.steelLight, lampSpots.length);
    lampSpots.forEach((sp, idx) => {
      euler.set(0, sp.yaw, 0);
      quat.setFromEuler(euler);
      pos.set(sp.x, sp.y, sp.z);
      sc.setScalar(1);
      m4.compose(pos, quat, sc);
      poleInst.setMatrixAt(idx, m4);
      bulbInst.setMatrixAt(idx, m4);
    });
    poleInst.instanceMatrix.needsUpdate = true;
    bulbInst.instanceMatrix.needsUpdate = true;
    cityGroup.add(poleInst, bulbInst);
  }

  // Noir sky searchlight beams (animated gently in updateWorld)
  let searchlights = null;
  if (preset === 'noir_towers') {
    const beamGeo = new THREE.ConeGeometry(8.5, 95, 8, 1, true);
    beamGeo.translate(0, 47.5, 0);
    const b1 = new THREE.Mesh(beamGeo, mats.searchlight);
    b1.position.set(-28, gy + 28, -56);
    b1.rotation.z = -0.35;
    const b2 = new THREE.Mesh(beamGeo, mats.searchlight);
    b2.position.set(28, gy + 32, -68);
    b2.rotation.z = 0.32;
    cityGroup.add(b1, b2);
    searchlights = [b1, b2];
  }

  // Flush non-collidable background horizon silhouettes to keep draw calls minimal
  for (const [mat, geos] of extraDecorMats.entries()) {
    if (!geos.length) continue;
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (!merged) continue;
    const m = new THREE.Mesh(merged, mat);
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    cityGroup.add(m);
  }

  return { searchlights };
}
