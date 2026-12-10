import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Document } from '@gltf-transform/core';
import { getBounds } from '@gltf-transform/functions';
import sharp from 'sharp';
import { compressGlbDocument, createGltfIO } from './compress-models.mjs';

function makeSeededRng(seed = 2026) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

async function makeNoiseTexturePng(width, height, pixelFn) {
  const buf = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const [r, g, b, a = 255] = pixelFn(x, y, width, height);
      buf[idx] = Math.max(0, Math.min(255, Math.round(r)));
      buf[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      buf[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      buf[idx + 3] = Math.max(0, Math.min(255, Math.round(a)));
    }
  }
  return sharp(buf, { raw: { width, height, channels: 4 } }).png().toBuffer();
}

function prepGeo(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  if (!g.getAttribute('uv')) {
    const count = g.getAttribute('position').count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  for (const name of Object.keys(g.attributes)) {
    if (name !== 'position' && name !== 'normal' && name !== 'uv') {
      g.deleteAttribute(name);
    }
  }
  return g;
}

function addPart(bucket, geo, transformFn) {
  if (transformFn) transformFn(geo);
  bucket.push(prepGeo(geo));
}

function geometryToPrimitive(doc, threeGeo, material) {
  const posAttr = threeGeo.getAttribute('position');
  const normAttr = threeGeo.getAttribute('normal');
  const uvAttr = threeGeo.getAttribute('uv');

  const posAcc = doc.createAccessor().setType('VEC3').setArray(new Float32Array(posAttr.array));
  const normAcc = doc.createAccessor().setType('VEC3').setArray(new Float32Array(normAttr.array));
  const uvAcc = doc.createAccessor().setType('VEC2').setArray(new Float32Array(uvAttr.array));

  const prim = doc.createPrimitive()
    .setAttribute('POSITION', posAcc)
    .setAttribute('NORMAL', normAcc)
    .setAttribute('TEXCOORD_0', uvAcc)
    .setMaterial(material);

  if (threeGeo.index) {
    const idxArr = threeGeo.index.array;
    const idxAcc = doc.createAccessor()
      .setType('SCALAR')
      .setArray(idxArr instanceof Uint32Array ? idxArr : new Uint16Array(idxArr));
    prim.setIndices(idxAcc);
  }
  return prim;
}

function makeWoodPng(rng, baseRgb, grainStrength = 16) {
  return makeNoiseTexturePng(256, 256, (x, y, w, h) => {
    const u = x / w;
    const v = y / h;
    const g = Math.sin(v * 52 + Math.sin(u * 12) * 1.6) * grainStrength + (rng() - 0.5) * 8;
    return [baseRgb[0] + g, baseRgb[1] + g * 0.68, baseRgb[2] + g * 0.42, 255];
  });
}

function makeMetalPng(rng, baseRgb, brushStrength = 6) {
  return makeNoiseTexturePng(256, 256, (x, y, w, h) => {
    const n = (rng() - 0.5) * 10;
    const brush = Math.sin((y / h) * Math.PI * 36) * brushStrength;
    return [baseRgb[0] + n + brush, baseRgb[1] + n + brush, baseRgb[2] + n + brush, 255];
  });
}

function addScopeTube(darkParts, accentParts, zCenter, len, rMain, yCenter, opts = {}) {
  const { bellFront = 0.008, bellRear = 0.004, offsetX = 0, mountH = 0.028 } = opts;
  const prof = [
    new THREE.Vector2(rMain + bellRear, -len * 0.5),
    new THREE.Vector2(rMain + bellRear, -len * 0.34),
    new THREE.Vector2(rMain, -len * 0.24),
    new THREE.Vector2(rMain, len * 0.22),
    new THREE.Vector2(rMain + bellFront, len * 0.34),
    new THREE.Vector2(rMain + bellFront, len * 0.5)
  ];
  addPart(darkParts, new THREE.LatheGeometry(prof, 14), (g) => {
    g.rotateX(-Math.PI / 2);
    g.translate(offsetX, yCenter, zCenter);
  });
  // Scope rings & turrets
  for (const rz of [zCenter - len * 0.16, zCenter + len * 0.16]) {
    addPart(darkParts, new THREE.CylinderGeometry(rMain + 0.0035, rMain + 0.0035, 0.016, 12), (g) => {
      g.rotateX(Math.PI / 2);
      g.translate(offsetX, yCenter, rz);
    });
    addPart(darkParts, new THREE.BoxGeometry(0.018, mountH, 0.018), (g) => {
      g.translate(offsetX * 0.5, yCenter - mountH * 0.5 - rMain * 0.4, rz);
    });
  }
  addPart(accentParts, new THREE.CylinderGeometry(0.007, 0.007, 0.014, 10), (g) => {
    g.translate(offsetX, yCenter + rMain + 0.005, zCenter);
  });
  // Lens glass disc
  addPart(accentParts, new THREE.CylinderGeometry(rMain + bellFront - 0.003, rMain + bellFront - 0.003, 0.004, 12), (g) => {
    g.rotateX(Math.PI / 2);
    g.translate(offsetX, yCenter, zCenter - len * 0.49);
  });
}

function buildM40(rng) {
  const stock = [];
  const metal = [];
  const optic = [];

  // Buttstock + sculpted grip + forend (-Z forward, butt at +0.24, muzzle at -0.86 => len 1.10)
  addPart(stock, new THREE.BoxGeometry(0.044, 0.105, 0.34), (g) => g.translate(0, -0.022, 0.07));
  addPart(stock, new THREE.BoxGeometry(0.040, 0.056, 0.44), (g) => g.translate(0, -0.006, -0.26));
  addPart(stock, new THREE.BoxGeometry(0.036, 0.088, 0.046), (g) => {
    g.rotateX(0.32);
    g.translate(0, -0.052, 0.00);
  });
  // Buttpad
  addPart(metal, new THREE.BoxGeometry(0.046, 0.112, 0.018), (g) => g.translate(0, -0.024, 0.235));
  // Receiver + heavy floating barrel
  addPart(metal, new THREE.CylinderGeometry(0.018, 0.018, 0.24, 12), (g) => {
    g.rotateX(Math.PI / 2);
    g.translate(0, 0.025, -0.14);
  });
  addPart(metal, new THREE.CylinderGeometry(0.011, 0.014, 0.62, 12), (g) => {
    g.rotateX(Math.PI / 2);
    g.translate(0, 0.025, -0.55);
  });
  // Bolt handle
  addPart(metal, new THREE.CylinderGeometry(0.005, 0.005, 0.045, 8), (g) => {
    g.rotateZ(Math.PI / 2);
    g.rotateY(-0.25);
    g.translate(0.026, 0.020, -0.07);
  });
  addPart(metal, new THREE.SphereGeometry(0.010, 8, 6), (g) => g.translate(0.046, 0.014, -0.065));
  // Trigger guard
  addPart(metal, new THREE.TorusGeometry(0.016, 0.0035, 6, 10), (g) => {
    g.rotateY(Math.PI / 2);
    g.translate(0, -0.024, -0.06);
  });
  // Redfield olive-anodized scope
  addScopeTube(optic, metal, -0.18, 0.30, 0.015, 0.078, { bellFront: 0.008, bellRear: 0.004, mountH: 0.032 });

  return {
    parts: [
      { name: 'walnut_stock', geos: stock, texFn: () => makeWoodPng(rng, [118, 72, 42], 14), rough: 0.58, metal: 0.04 },
      { name: 'parkerized_steel', geos: metal, texFn: () => makeMetalPng(rng, [38, 42, 40], 5), rough: 0.44, metal: 0.72 },
      { name: 'redfield_optic', geos: optic, texFn: () => makeMetalPng(rng, [56, 72, 52], 4), rough: 0.36, metal: 0.65 }
    ]
  };
}

function buildSvd(rng) {
  const wood = [];
  const metal = [];
  const optic = [];

  // Skeletonized Dragunov buttstock (top/bottom rails + cheek pad + pistol grip)
  addPart(wood, new THREE.BoxGeometry(0.032, 0.028, 0.26), (g) => g.translate(0, 0.004, 0.11));
  addPart(wood, new THREE.BoxGeometry(0.030, 0.024, 0.25), (g) => {
    g.rotateX(-0.18);
    g.translate(0, -0.068, 0.12);
  });
  addPart(metal, new THREE.BoxGeometry(0.036, 0.105, 0.018), (g) => g.translate(0, -0.035, 0.235));
  addPart(wood, new THREE.BoxGeometry(0.034, 0.095, 0.044), (g) => {
    g.rotateX(0.28);
    g.translate(0, -0.052, 0.00);
  });
  // Cheek rest pad
  addPart(metal, new THREE.BoxGeometry(0.042, 0.024, 0.13), (g) => g.translate(0, 0.022, 0.12));

  // Receiver & vented laminate handguard
  addPart(metal, new THREE.BoxGeometry(0.038, 0.056, 0.26), (g) => g.translate(0, 0.014, -0.15));
  addPart(wood, new THREE.BoxGeometry(0.040, 0.048, 0.26), (g) => g.translate(0, 0.012, -0.41));
  // Curved 10-round magazine
  addPart(metal, new THREE.BoxGeometry(0.026, 0.092, 0.066), (g) => {
    g.rotateX(-0.14);
    g.translate(0, -0.052, -0.17);
  });
  // Long barrel, gas tube, front sight & slotted flash hider
  addPart(metal, new THREE.CylinderGeometry(0.009, 0.011, 0.42, 10), (g) => {
    g.rotateX(Math.PI / 2);
    g.translate(0, 0.025, -0.71);
  });
  addPart(metal, new THREE.CylinderGeometry(0.007, 0.007, 0.22, 8), (g) => {
    g.rotateX(Math.PI / 2);
    g.translate(0, 0.040, -0.58);
  });
  addPart(metal, new THREE.CylinderGeometry(0.013, 0.011, 0.075, 10), (g) => {
    g.rotateX(Math.PI / 2);
    g.translate(0, 0.025, -0.885);
  });
  addPart(metal, new THREE.BoxGeometry(0.010, 0.036, 0.022), (g) => g.translate(0, 0.044, -0.82));

  // PSO-1 gray-hammered scope slightly offset left
  addScopeTube(optic, metal, -0.17, 0.28, 0.015, 0.084, { bellFront: 0.007, bellRear: 0.005, offsetX: -0.012, mountH: 0.038 });

  return {
    parts: [
      { name: 'svd_laminate', geos: wood, texFn: () => makeWoodPng(rng, [142, 86, 44], 18), rough: 0.56, metal: 0.04 },
      { name: 'svd_steel', geos: metal, texFn: () => makeMetalPng(rng, [34, 37, 40], 5), rough: 0.42, metal: 0.74 },
      { name: 'pso1_gray', geos: optic, texFn: () => makeMetalPng(rng, [92, 98, 96], 6), rough: 0.38, metal: 0.62 }
    ]
  };
}

function buildKar98k(rng) {
  const wood = [];
  const metal = [];

  // Full-length Mauser stock (butt at +0.24, muzzle at -0.87 => len 1.11)
  addPart(wood, new THREE.BoxGeometry(0.042, 0.102, 0.30), (g) => g.translate(0, -0.022, 0.09));
  addPart(wood, new THREE.BoxGeometry(0.038, 0.052, 0.58), (g) => g.translate(0, 0.002, -0.35));
  addPart(wood, new THREE.BoxGeometry(0.036, 0.078, 0.044), (g) => {
    g.rotateX(0.36);
    g.translate(0, -0.044, -0.01);
  });
  // Steel buttplate & barrel bands
  addPart(metal, new THREE.BoxGeometry(0.044, 0.106, 0.016), (g) => g.translate(0, -0.022, 0.236));
  for (const bz of [-0.36, -0.58]) {
    addPart(metal, new THREE.BoxGeometry(0.043, 0.056, 0.020), (g) => g.translate(0, 0.004, bz));
  }
  // Receiver + barrel + cleaning rod
  addPart(metal, new THREE.CylinderGeometry(0.017, 0.017, 0.22, 12), (g) => {
    g.rotateX(Math.PI / 2);
    g.translate(0, 0.024, -0.14);
  });
  addPart(metal, new THREE.CylinderGeometry(0.010, 0.013, 0.62, 12), (g) => {
    g.rotateX(Math.PI / 2);
    g.translate(0, 0.024, -0.55);
  });
  addPart(metal, new THREE.CylinderGeometry(0.004, 0.004, 0.28, 6), (g) => {
    g.rotateX(Math.PI / 2);
    g.translate(0, 0.005, -0.71);
  });
  // Turned-down bolt handle
  addPart(metal, new THREE.BoxGeometry(0.012, 0.042, 0.012), (g) => {
    g.rotateZ(-0.42);
    g.translate(0.024, 0.008, -0.08);
  });
  // Slim German ZF39 scope on high claw mounts
  addScopeTube(metal, metal, -0.16, 0.29, 0.013, 0.078, { bellFront: 0.005, bellRear: 0.003, mountH: 0.036 });

  return {
    parts: [
      { name: 'kar98_wood', geos: wood, texFn: () => makeWoodPng(rng, [92, 58, 36], 16), rough: 0.62, metal: 0.03 },
      { name: 'kar98_steel', geos: metal, texFn: () => makeMetalPng(rng, [36, 38, 42], 5), rough: 0.40, metal: 0.78 }
    ]
  };
}

function buildPsg1(rng) {
  const matte = [];
  const accent = [];
  const crimson = [];

  // Heavy adjustable precision stock + palm-shelf pistol grip (butt at +0.24, muzzle at -0.84 => len 1.08)
  addPart(matte, new THREE.BoxGeometry(0.044, 0.110, 0.28), (g) => g.translate(0, -0.022, 0.10));
  addPart(accent, new THREE.BoxGeometry(0.048, 0.028, 0.14), (g) => g.translate(0, 0.024, 0.11));
  addPart(matte, new THREE.BoxGeometry(0.038, 0.098, 0.048), (g) => {
    g.rotateX(0.24);
    g.translate(0, -0.056, 0.00);
  });
  addPart(accent, new THREE.BoxGeometry(0.054, 0.014, 0.056), (g) => g.translate(0, -0.104, 0.01));

  // Long stamped HK-style receiver & wide tactical forend
  addPart(matte, new THREE.BoxGeometry(0.044, 0.062, 0.34), (g) => g.translate(0, 0.014, -0.18));
  addPart(matte, new THREE.BoxGeometry(0.048, 0.054, 0.28), (g) => g.translate(0, 0.012, -0.45));
  // 20-round straight magazine
  addPart(accent, new THREE.BoxGeometry(0.028, 0.120, 0.062), (g) => g.translate(0, -0.064, -0.18));
  // Heavy match barrel
  addPart(accent, new THREE.CylinderGeometry(0.012, 0.013, 0.42, 12), (g) => {
    g.rotateX(Math.PI / 2);
    g.translate(0, 0.025, -0.63);
  });
  // Large tactical scope + side crimson laser module
  addScopeTube(matte, accent, -0.18, 0.33, 0.017, 0.082, { bellFront: 0.009, bellRear: 0.004, mountH: 0.034 });
  addPart(accent, new THREE.BoxGeometry(0.024, 0.024, 0.09), (g) => g.translate(0.032, 0.014, -0.48));
  addPart(crimson, new THREE.CylinderGeometry(0.007, 0.007, 0.018, 10), (g) => {
    g.rotateX(Math.PI / 2);
    g.translate(0.032, 0.014, -0.525);
  });

  return {
    parts: [
      { name: 'psg_polymer', geos: matte, texFn: () => makeMetalPng(rng, [24, 27, 32], 4), rough: 0.52, metal: 0.35 },
      { name: 'psg_steel', geos: accent, texFn: () => makeMetalPng(rng, [44, 48, 56], 5), rough: 0.32, metal: 0.78 },
      { name: 'psg_crimson', geos: crimson, texFn: () => makeMetalPng(rng, [195, 28, 42], 2), rough: 0.25, metal: 0.45 }
    ]
  };
}

function buildM76(rng) {
  const wood = [];
  const metal = [];

  // Zastava M76 Yugoslavian DMR: pale beechwood stock & handguard, straight 10-round mag, ZRAK optic
  addPart(wood, new THREE.BoxGeometry(0.040, 0.100, 0.28), (g) => g.translate(0, -0.022, 0.10));
  addPart(wood, new THREE.BoxGeometry(0.034, 0.092, 0.044), (g) => {
    g.rotateX(0.28);
    g.translate(0, -0.052, 0.00);
  });
  addPart(metal, new THREE.BoxGeometry(0.042, 0.104, 0.016), (g) => g.translate(0, -0.022, 0.236));

  // Milled receiver + handguard + straight magazine
  addPart(metal, new THREE.BoxGeometry(0.040, 0.056, 0.26), (g) => g.translate(0, 0.014, -0.15));
  addPart(wood, new THREE.BoxGeometry(0.044, 0.052, 0.24), (g) => g.translate(0, 0.012, -0.39));
  addPart(metal, new THREE.BoxGeometry(0.027, 0.098, 0.064), (g) => {
    g.rotateX(-0.08);
    g.translate(0, -0.056, -0.18);
  });
  // Barrel + gas block + long flash suppressor
  addPart(metal, new THREE.CylinderGeometry(0.010, 0.012, 0.42, 10), (g) => {
    g.rotateX(Math.PI / 2);
    g.translate(0, 0.025, -0.66);
  });
  addPart(metal, new THREE.CylinderGeometry(0.008, 0.008, 0.18, 8), (g) => {
    g.rotateX(Math.PI / 2);
    g.translate(0, 0.040, -0.52);
  });
  addPart(metal, new THREE.CylinderGeometry(0.013, 0.012, 0.065, 10), (g) => {
    g.rotateX(Math.PI / 2);
    g.translate(0, 0.025, -0.84);
  });
  // ZRAK ON-M76 scope
  addScopeTube(metal, wood, -0.16, 0.26, 0.015, 0.082, { bellFront: 0.007, bellRear: 0.004, offsetX: -0.008, mountH: 0.036 });

  return {
    parts: [
      { name: 'm76_wood', geos: wood, texFn: () => makeWoodPng(rng, [164, 118, 68], 14), rough: 0.56, metal: 0.04 },
      { name: 'm76_steel', geos: metal, texFn: () => makeMetalPng(rng, [40, 44, 48], 5), rough: 0.42, metal: 0.76 }
    ]
  };
}

const WEAPON_BUILDERS = [
  { id: 'm40', build: buildM40, seed: 401 },
  { id: 'svd', build: buildSvd, seed: 402 },
  { id: 'kar98k', build: buildKar98k, seed: 403 },
  { id: 'psg1', build: buildPsg1, seed: 404 },
  { id: 'm76', build: buildM76, seed: 405 }
];

async function buildWeaponGlb(spec, outDir) {
  const rng = makeSeededRng(spec.seed);
  const built = spec.build(rng);

  const doc = new Document();
  const buffer = doc.createBuffer();
  const mesh = doc.createMesh(`${spec.id}_mesh`);

  const mergedList = [];
  for (const part of built.parts) {
    const merged = mergeVertices(mergeGeometries(part.geos, false), 1e-4);
    part.geos.forEach((g) => g.dispose());
    mergedList.push(merged);

    const pngBuf = await part.texFn();
    const tex = doc.createTexture(part.name)
      .setImage(new Uint8Array(pngBuf))
      .setMimeType('image/png');
    const mat = doc.createMaterial(part.name)
      .setBaseColorTexture(tex)
      .setRoughnessFactor(part.rough)
      .setMetallicFactor(part.metal);
    mesh.addPrimitive(geometryToPrimitive(doc, merged, mat));
  }

  const node = doc.createNode(spec.id).setMesh(mesh);
  doc.createScene('Scene').addChild(node);
  for (const acc of doc.getRoot().listAccessors()) acc.setBuffer(buffer);

  await compressGlbDocument(doc, { maxTexSize: 256, maxTris: 4000 });
  const io = await createGltfIO();
  const glb = await io.writeBinary(doc);

  const outPath = path.join(outDir, `${spec.id}.glb`);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outPath, glb);
  mergedList.forEach((g) => g.dispose());

  const checkDoc = await io.read(outPath);
  const bounds = getBounds(checkDoc.getRoot().listScenes()[0]);
  const sx = bounds.max[0] - bounds.min[0];
  const sy = bounds.max[1] - bounds.min[1];
  const sz = bounds.max[2] - bounds.min[2];
  let tris = 0;
  for (const m of checkDoc.getRoot().listMeshes()) {
    for (const p of m.listPrimitives()) {
      const idx = p.getIndices();
      const pos = p.getAttribute('POSITION');
      tris += (idx ? idx.getCount() : pos ? pos.getCount() : 0) / 3;
    }
  }
  console.log(`[Weapon GLB] ${spec.id}.glb · ${(glb.byteLength / 1024).toFixed(1)} KB · ${Math.round(tris)} tris · dims=(${sx.toFixed(3)}, ${sy.toFixed(3)}, ${sz.toFixed(3)})`);
}

async function main() {
  const outDir = path.resolve('public/models/weapons');
  for (const spec of WEAPON_BUILDERS) {
    await buildWeaponGlb(spec, outDir);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
