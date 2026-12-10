import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Document } from '@gltf-transform/core';
import { getBounds } from '@gltf-transform/functions';
import sharp from 'sharp';
import { compressGlbDocument, createGltfIO } from './compress-models.mjs';

function makeSeededRng(seed = 1337) {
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

async function createTextures() {
  const rng = makeSeededRng(707);

  // 1. Olive painted launcher steel
  const steelOlivePng = await makeNoiseTexturePng(256, 256, (x, y, w, h) => {
    const n = (rng() - 0.5) * 14;
    const streak = Math.sin((x / w) * Math.PI * 12) * 4 + Math.cos((y / h) * Math.PI * 24) * 3;
    return [76 + n + streak, 89 + n + streak, 62 + n + streak, 255];
  });

  // 2. Dark gunmetal steel (mounts, sights, clamps, venturi interior, grip frame)
  const steelDarkPng = await makeNoiseTexturePng(256, 256, (x, y, w, h) => {
    const n = (rng() - 0.5) * 12;
    const brush = Math.sin((y / h) * Math.PI * 36) * 4;
    return [34 + n + brush, 37 + n + brush, 41 + n + brush, 255];
  });

  // 3. Varnished wooden thermal handguard & grip panels
  const woodPng = await makeNoiseTexturePng(256, 256, (x, y, w, h) => {
    const u = x / w;
    const v = y / h;
    const grain = Math.sin(u * 48 + Math.sin(v * 14) * 1.4) * 14 + (rng() - 0.5) * 8;
    const slat = Math.abs(((u * 10) % 1) - 0.5) > 0.45 ? -18 : 0;
    return [132 + grain + slat, 78 + grain * 0.65 + slat, 39 + grain * 0.4 + slat, 255];
  });

  // 4. PG-7V warhead texture: v=0..1 maps from rear neck to nose fuze tip
  const warheadPng = await makeNoiseTexturePng(256, 256, (x, y, w, h) => {
    const v = 1 - y / h; // Three.js UV.y=0 at bottom (y=h), UV.y=1 at top (y=0)
    const n = (rng() - 0.5) * 10;
    if (v > 0.87) {
      // Piezoelectric nose fuze (steel/brass)
      return [176 + n, 152 + n, 92 + n, 255];
    }
    if (v > 0.42 && v < 0.50) {
      // Iconic yellow tactical identification band
      return [222 + n, 178 + n, 42 + n, 255];
    }
    if (v < 0.18) {
      // Rocket booster tail stem
      return [54 + n, 58 + n, 52 + n, 255];
    }
    // Olive drab warhead body
    return [68 + n, 86 + n, 54 + n, 255];
  });

  return { steelOlivePng, steelDarkPng, woodPng, warheadPng };
}

function prepGeo(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  if (!g.getAttribute('uv')) {
    const count = g.getAttribute('position').count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  // Keep only position, normal, uv so mergeGeometries never fails on mismatched attributes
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

function buildPartsGeometries() {
  const oliveParts = [];
  const darkParts = [];
  const woodParts = [];
  const warheadParts = [];

  // ---- RPG-7 Launcher (oriented directly along -Z forward, +Y up) ----
  // Rear venturi at z = +0.43, front muzzle at z = -0.49
  // Main tube + flared rear venturi via LatheGeometry (Y -> rotated to -Z so Y+ goes toward -Z)
  const tubeProfile = [
    new THREE.Vector2(0.030, -0.43), // rear venturi inner lip
    new THREE.Vector2(0.044, -0.43), // rear venturi outer rim
    new THREE.Vector2(0.039, -0.41),
    new THREE.Vector2(0.025, -0.32), // narrows to main tube
    new THREE.Vector2(0.025, -0.14),
    new THREE.Vector2(0.028, -0.12), // reinforced breech swell
    new THREE.Vector2(0.028, 0.14),
    new THREE.Vector2(0.025, 0.16),
    new THREE.Vector2(0.025, 0.45),
    new THREE.Vector2(0.032, 0.46),  // front muzzle flare
    new THREE.Vector2(0.032, 0.49),
    new THREE.Vector2(0.023, 0.49),  // muzzle bore lip
    new THREE.Vector2(0.021, 0.44)
  ];
  addPart(oliveParts, new THREE.LatheGeometry(tubeProfile, 20), (g) => {
    // Rotate +Y -> -Z so tubeProfile y=+0.49 becomes z=-0.49 (muzzle) and y=-0.43 becomes z=+0.43 (rear)
    g.rotateX(-Math.PI / 2);
  });

  // Dark inner bore & rear venturi throat so the tube looks hollow
  addPart(darkParts, new THREE.CylinderGeometry(0.029, 0.020, 0.12, 16, 1, true), (g) => {
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, 0.37);
  });
  addPart(darkParts, new THREE.CylinderGeometry(0.021, 0.021, 0.08, 16), (g) => {
    g.rotateX(Math.PI / 2);
    g.translate(0, 0, -0.45);
  });

  // Barrel reinforcement rings & clamps
  for (const [zPos, rOut] of [[0.32, 0.030], [0.16, 0.031], [0.06, 0.033], [-0.22, 0.033], [-0.36, 0.029], [-0.46, 0.034]]) {
    addPart(darkParts, new THREE.CylinderGeometry(rOut, rOut, 0.018, 18), (g) => {
      g.rotateX(Math.PI / 2);
      g.translate(0, 0, zPos);
    });
  }

  // Wooden ribbed thermal heat-shield wrapping the central shoulder-rest section (z = +0.06 to -0.22)
  addPart(woodParts, new THREE.CylinderGeometry(0.0315, 0.0315, 0.27, 18), (g) => {
    g.rotateX(Math.PI / 2);
    g.translate(0, 0, -0.08);
  });

  // Trigger housing + primary pistol grip (around z = +0.18, positioned near grip anchor after centering)
  addPart(darkParts, new THREE.BoxGeometry(0.032, 0.034, 0.11), (g) => {
    g.translate(0, -0.036, 0.16);
  });
  addPart(woodParts, new THREE.BoxGeometry(0.028, 0.095, 0.042), (g) => {
    g.rotateX(0.24);
    g.translate(0, -0.09, 0.19);
  });
  // Trigger guard & trigger blade
  addPart(darkParts, new THREE.TorusGeometry(0.018, 0.004, 6, 14), (g) => {
    g.rotateY(Math.PI / 2);
    g.translate(0, -0.064, 0.145);
  });
  // Secondary rear support handle
  addPart(darkParts, new THREE.BoxGeometry(0.024, 0.075, 0.032), (g) => {
    g.rotateX(-0.18);
    g.translate(0, -0.072, 0.01);
  });

  // Front iron sight + protective hood at muzzle (z = -0.47)
  addPart(darkParts, new THREE.BoxGeometry(0.012, 0.048, 0.022), (g) => {
    g.translate(0, 0.052, -0.465);
  });
  addPart(darkParts, new THREE.TorusGeometry(0.018, 0.0035, 6, 12, Math.PI), (g) => {
    g.translate(0, 0.062, -0.465);
  });

  // Rear flip-up leaf sight (z = -0.14)
  addPart(darkParts, new THREE.BoxGeometry(0.026, 0.042, 0.014), (g) => {
    g.translate(0, 0.048, -0.14);
  });

  // Side optic dovetail rail & PGO-7 style scope mount bracket on top-left
  addPart(darkParts, new THREE.BoxGeometry(0.018, 0.022, 0.16), (g) => {
    g.translate(-0.026, 0.014, 0.04);
  });
  addPart(darkParts, new THREE.BoxGeometry(0.022, 0.052, 0.06), (g) => {
    g.translate(-0.014, 0.045, 0.04);
  });
  // Top scope ring clamp alignment saddle (sits neatly under shared scope tube)
  addPart(oliveParts, new THREE.BoxGeometry(0.026, 0.016, 0.11), (g) => {
    g.translate(0, 0.062, 0.04);
  });

  // ---- PG-7V Warhead (separate node `warhead` so it hides when ammo === 0) ----
  const warheadProfile = [
    new THREE.Vector2(0.001, 0.00), // rear stem inside muzzle
    new THREE.Vector2(0.019, 0.00),
    new THREE.Vector2(0.019, 0.07),
    new THREE.Vector2(0.044, 0.13), // expansion cone
    new THREE.Vector2(0.044, 0.18), // main cylindrical body (yellow band lives here)
    new THREE.Vector2(0.013, 0.27), // forward ogive cone
    new THREE.Vector2(0.010, 0.30), // piezoelectric fuze neck
    new THREE.Vector2(0.004, 0.32), // fuze tip
    new THREE.Vector2(0.000, 0.325)
  ];
  addPart(warheadParts, new THREE.LatheGeometry(warheadProfile, 20), (g) => {
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, -0.45);
  });

  return {
    steelOlive: mergeVertices(mergeGeometries(oliveParts, false), 1e-4),
    steelDark: mergeVertices(mergeGeometries(darkParts, false), 1e-4),
    wood: mergeVertices(mergeGeometries(woodParts, false), 1e-4),
    warhead: mergeVertices(mergeGeometries(warheadParts, false), 1e-4)
  };
}

function geometryToPrimitive(doc, threeGeo, material) {
  const posAttr = threeGeo.getAttribute('position');
  const normAttr = threeGeo.getAttribute('normal');
  const uvAttr = threeGeo.getAttribute('uv');

  const posAcc = doc.createAccessor()
    .setType('VEC3')
    .setArray(new Float32Array(posAttr.array));
  const normAcc = doc.createAccessor()
    .setType('VEC3')
    .setArray(new Float32Array(normAttr.array));
  const uvAcc = doc.createAccessor()
    .setType('VEC2')
    .setArray(new Float32Array(uvAttr.array));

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

export async function buildBazookaGlb(outPath) {
  const texData = await createTextures();
  const geos = buildPartsGeometries();

  const doc = new Document();
  const buffer = doc.createBuffer();

  const makeMat = (name, pngBuf, roughness, metalness) => {
    const tex = doc.createTexture(name)
      .setImage(new Uint8Array(pngBuf))
      .setMimeType('image/png');
    return doc.createMaterial(name)
      .setBaseColorTexture(tex)
      .setRoughnessFactor(roughness)
      .setMetallicFactor(metalness);
  };

  const matOlive = makeMat('rpg_steel_olive', texData.steelOlivePng, 0.56, 0.42);
  const matDark = makeMat('rpg_steel_dark', texData.steelDarkPng, 0.42, 0.72);
  const matWood = makeMat('rpg_wood_guard', texData.woodPng, 0.68, 0.04);
  const matWarhead = makeMat('rpg_warhead_pg7', texData.warheadPng, 0.48, 0.35);

  const launcherMesh = doc.createMesh('launcher_mesh')
    .addPrimitive(geometryToPrimitive(doc, geos.steelOlive, matOlive))
    .addPrimitive(geometryToPrimitive(doc, geos.steelDark, matDark))
    .addPrimitive(geometryToPrimitive(doc, geos.wood, matWood));

  const warheadMesh = doc.createMesh('warhead_mesh')
    .addPrimitive(geometryToPrimitive(doc, geos.warhead, matWarhead));

  const launcherNode = doc.createNode('launcher').setMesh(launcherMesh);
  const warheadNode = doc.createNode('warhead').setMesh(warheadMesh);

  const rootNode = doc.createNode('rpg7_root')
    .addChild(launcherNode)
    .addChild(warheadNode);

  doc.createScene('Scene').addChild(rootNode);

  // Assign single buffer to all accessors
  for (const acc of doc.getRoot().listAccessors()) {
    acc.setBuffer(buffer);
  }

  await compressGlbDocument(doc, { maxTexSize: 512, maxTris: 6000 });

  const io = await createGltfIO();
  const glb = await io.writeBinary(doc);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, glb);

  Object.values(geos).forEach((g) => g.dispose());
  return glb.byteLength;
}

async function verifyBazookaGlb(filePath) {
  const io = await createGltfIO();
  const doc = await io.read(filePath);
  const nodes = doc.getRoot().listNodes().map((n) => n.getName());
  const hasWarhead = nodes.includes('warhead');
  let tris = 0;
  for (const m of doc.getRoot().listMeshes()) {
    for (const p of m.listPrimitives()) {
      const idx = p.getIndices();
      const pos = p.getAttribute('POSITION');
      tris += (idx ? idx.getCount() : pos ? pos.getCount() : 0) / 3;
    }
  }
  const sceneBounds = getBounds(doc.getRoot().listScenes()[0]);
  const sizeX = sceneBounds.max[0] - sceneBounds.min[0];
  const sizeY = sceneBounds.max[1] - sceneBounds.min[1];
  const sizeZ = sceneBounds.max[2] - sceneBounds.min[2];
  const bytes = fs.statSync(filePath).size;
  console.log(
    `[RPG-7 GLB] ${(bytes / 1024).toFixed(1)} KB · ${Math.round(tris)} tris · warhead=${hasWarhead} · dims=(${sizeX.toFixed(3)}, ${sizeY.toFixed(3)}, ${sizeZ.toFixed(3)})`
  );
  if (!hasWarhead) throw new Error('Missing warhead node in bazooka.glb');
  if (sizeZ / Math.max(sizeX, sizeY) <= 4.0) throw new Error(`Bazooka aspect ratio invalid: ${sizeZ}/${Math.max(sizeX, sizeY)}`);
  if (tris >= 4500) throw new Error(`Bazooka tris too high: ${tris}`);
  if (bytes >= 300 * 1024) throw new Error(`Bazooka GLB too large: ${bytes}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = path.resolve('public/models/weapons/bazooka.glb');
  buildBazookaGlb(out)
    .then(() => verifyBazookaGlb(out))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
