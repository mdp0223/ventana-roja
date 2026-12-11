import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const HDR_MAP = {
  day: './hdr/day.hdr',
  dusk: './hdr/dusk.hdr',
  night: './hdr/night.hdr',
  noir_rain: './hdr/night.hdr',
  winter_war: './hdr/winter.hdr',
  arctic: './hdr/winter.hdr',
  desert: './hdr/desert.hdr',
  balkans_war: './hdr/day.hdr'
};

const ENV_INTENSITY = {
  day: 0.92,
  dusk: 0.78,
  night: 0.45,
  noir_rain: 0.52,
  winter_war: 0.88,
  arctic: 0.92,
  desert: 0.95,
  balkans_war: 0.90
};

const FACTION_TINTS = {
  modern: new THREE.Color(0x9ca892),
  wehrmacht: new THREE.Color(0xa6b0a6),
  red_army: new THREE.Color(0xb8a07a),
  finnish_white: new THREE.Color(0xdce6ee),
  coalition: new THREE.Color(0xbca882),
  insurgent: new THREE.Color(0xd2ba92),
  agency: new THREE.Color(0x2e3642),
  syndicate: new THREE.Color(0x5d6578),
  usmc: new THREE.Color(0x586b47),
  vietcong: new THREE.Color(0x3b3d35),
  balkans_def: new THREE.Color(0x6b705c),
  ace: new THREE.Color(0xe2ecf5)
};

const HORIZON_FALLBACK = {
  day: 0x9aa4ad,
  dusk: 0x6f5968,
  night: 0x161d29,
  noir_rain: 0x171b22,
  winter_war: 0x9aa5ad,
  arctic: 0x98aab8,
  desert: 0xc29e74,
  balkans_war: 0xb8b2a6
};

function readHdrChannel(data, isHalf, idx) {
  const v = data[idx];
  return isHalf ? THREE.DataUtils.fromHalfFloat(v) : (v ?? 0);
}

function sampleHdrHorizonColor(hdrTex) {
  const img = hdrTex?.image;
  if (!img?.data || !img.width || !img.height) return null;
  const { data, width, height } = img;
  const isHalf = hdrTex.type === THREE.HalfFloatType || data instanceof Uint16Array;
  const yStart = Math.floor(height * 0.46);
  const yEnd = Math.min(height - 1, Math.ceil(height * 0.54));
  const stepX = Math.max(1, Math.floor(width / 64));
  let r = 0, g = 0, b = 0, n = 0;
  for (let y = yStart; y <= yEnd; y++) {
    for (let x = 0; x < width; x += stepX) {
      const idx = (y * width + x) * 4;
      r += Math.min(3.0, Math.max(0, readHdrChannel(data, isHalf, idx)));
      g += Math.min(3.0, Math.max(0, readHdrChannel(data, isHalf, idx + 1)));
      b += Math.min(3.0, Math.max(0, readHdrChannel(data, isHalf, idx + 2)));
      n++;
    }
  }
  if (!n) return null;
  const tr = r / n;
  const tg = g / n;
  const tb = b / n;
  // Soft filmic compression so fog matches ACES tone-mapped sky horizon
  return new THREE.Color(
    tr / (1 + tr),
    tg / (1 + tg),
    tb / (1 + tb)
  );
}

export function dequantizeGeometry(geo) {
  if (!geo?.attributes) return geo;
  for (const name of Object.keys(geo.attributes)) {
    const attr = geo.attributes[name];
    if (!attr) continue;
    const isFloat32 = attr.array instanceof Float32Array && !attr.normalized && !attr.isInterleavedBufferAttribute;
    if (isFloat32) continue;
    const itemSize = attr.itemSize;
    const count = attr.count;
    const arr = new Float32Array(count * itemSize);
    for (let i = 0; i < count; i++) {
      for (let k = 0; k < itemSize; k++) {
        arr[i * itemSize + k] = attr.getComponent(i, k);
      }
    }
    geo.setAttribute(name, new THREE.BufferAttribute(arr, itemSize, false));
  }
  return geo;
}

export function ensureGeometryUvAo(geo) {
  if (!geo?.attributes) return geo;
  const uv = geo.attributes.uv;
  if (uv) {
    if (!geo.attributes.uv1) geo.setAttribute('uv1', uv);
    if (!geo.attributes.uv2) geo.setAttribute('uv2', uv);
  }
  return geo;
}

function attachAnchorNodes(root, defs) {
  const anchors = {};
  for (const [name, coords] of Object.entries(defs)) {
    const node = new THREE.Object3D();
    node.name = `anchor_${name}`;
    node.position.set(coords[0] || 0, coords[1] || 0, coords[2] || 0);
    root.add(node);
    anchors[name] = node;
  }
  root.userData.anchors = anchors;
  return anchors;
}

export function createWireframePlaceholder(w = 1, h = 1, d = 1, color = 0xd9b36a) {
  const geo = new THREE.BoxGeometry(Math.max(0.04, w), Math.max(0.04, h), Math.max(0.04, d));
  const mat = new THREE.MeshBasicMaterial({
    color,
    wireframe: true,
    transparent: true,
    opacity: 0.88
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.isPlaceholder = true;
  return mesh;
}

export function createPbrPipeline(renderer, scene) {
  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const manager = new THREE.LoadingManager();

  const ktx2Loader = new KTX2Loader(manager)
    .setTranscoderPath('./libs/basis/')
    .detectSupport(renderer);

  const dracoLoader = new DRACOLoader(manager)
    .setDecoderPath('./libs/draco/');

  const gltfLoader = new GLTFLoader(manager);
  gltfLoader.setKTX2Loader(ktx2Loader);
  gltfLoader.setDRACOLoader(dracoLoader);
  gltfLoader.setMeshoptDecoder(MeshoptDecoder);

  const hdrLoader = new HDRLoader(manager);
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envCache = new Map();
  const hdrHorizonColors = new Map();
  const texSetCache = new Map();
  const gltfCache = new Map();
  const gltfResolved = new Map();
  const charMatCache = new Map();
  let manifest = null;
  let envApplyToken = 0;
  let activeEnvKey = null;
  let activeSkyKey = 'day';
  let manualExposureScale = 1.0;

  async function applyEnvironment(skyKey = 'day') {
    const token = ++envApplyToken;
    activeSkyKey = skyKey;
    const hdrUrl = HDR_MAP[skyKey] || HDR_MAP.day;
    const intensity = (ENV_INTENSITY[skyKey] ?? 0.85) * manualExposureScale;
    scene.environmentIntensity = intensity;

    if (activeEnvKey === hdrUrl && envCache.has(hdrUrl)) {
      scene.environment = envCache.get(hdrUrl);
      return scene.environment;
    }

    if (!envCache.has(hdrUrl)) {
      const p = hdrLoader.loadAsync(hdrUrl).then((hdrTex) => {
        const hCol = sampleHdrHorizonColor(hdrTex);
        if (hCol) hdrHorizonColors.set(hdrUrl, hCol);
        hdrTex.mapping = THREE.EquirectangularReflectionMapping;
        const rt = pmrem.fromEquirectangular(hdrTex);
        hdrTex.dispose();
        return rt.texture;
      }).catch((err) => {
        console.warn('[PBR] Failed to load HDRI:', hdrUrl, err);
        return null;
      });
      envCache.set(hdrUrl, p);
    }

    const envTex = await envCache.get(hdrUrl);
    if (token !== envApplyToken || !envTex) return envTex;
    envCache.set(hdrUrl, envTex);
    activeEnvKey = hdrUrl;
    scene.environment = envTex;
    scene.environmentIntensity = (ENV_INTENSITY[activeSkyKey] ?? 0.85) * manualExposureScale;
    return envTex;
  }

  function setEnvironmentExposureScale(scale = 1.0) {
    manualExposureScale = Math.max(0.25, Math.min(2.5, scale));
    scene.environmentIntensity = (ENV_INTENSITY[activeSkyKey] ?? 0.85) * manualExposureScale;
  }

  function getHorizonColor(skyKey = activeSkyKey, fallbackHex = null) {
    const hdrUrl = HDR_MAP[skyKey] || HDR_MAP.day;
    const sampled = hdrHorizonColors.get(hdrUrl);
    if (sampled) return sampled.clone();
    return new THREE.Color(fallbackHex ?? HORIZON_FALLBACK[skyKey] ?? 0x8e99a3);
  }

  function loadKtx2Tex(url, isColor) {
    return ktx2Loader.loadAsync(url).then((tex) => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = maxAniso;
      tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      return tex;
    });
  }

  async function loadPbrTextureSet(setName) {
    if (texSetCache.has(setName)) return texSetCache.get(setName);
    const base = `./textures/pbr/${setName}`;
    const p = Promise.all([
      loadKtx2Tex(`${base}_color.ktx2`, true),
      loadKtx2Tex(`${base}_normal.ktx2`, false),
      loadKtx2Tex(`${base}_orm.ktx2`, false)
    ]).then(([color, normal, orm]) => ({ color, normal, orm }));
    texSetCache.set(setName, p);
    return p;
  }

  function cloneTiledTextures(set, tileMeters = 1.5) {
    const rep = 1 / Math.max(0.002, tileMeters);
    const cloneTex = (t) => {
      const c = t.clone();
      c.repeat.set(rep, rep);
      c.needsUpdate = false;
      return c;
    };
    return {
      map: cloneTex(set.color),
      normalMap: cloneTex(set.normal),
      ormMap: cloneTex(set.orm)
    };
  }

  async function createPbrMaterial(setName, opts = {}) {
    const {
      tile = 1.5,
      color = 0xffffff,
      roughness = 1.0,
      metalness = 1.0,
      normalScale = 1.0,
      aoMapIntensity = 0.85,
      envMapIntensity = 1.0,
      vertexColors = false,
      disableMetalMap = false
    } = opts;

    try {
      const set = await loadPbrTextureSet(setName);
      const t = cloneTiledTextures(set, tile);
      return new THREE.MeshStandardMaterial({
        color,
        map: t.map,
        normalMap: t.normalMap,
        normalScale: new THREE.Vector2(normalScale, normalScale),
        roughnessMap: t.ormMap,
        aoMap: t.ormMap,
        aoMapIntensity,
        metalnessMap: disableMetalMap ? null : t.ormMap,
        roughness,
        metalness,
        envMapIntensity,
        vertexColors
      });
    } catch (err) {
      console.warn('[PBR] Fallback material for texture set:', setName, err);
      return new THREE.MeshStandardMaterial({
        color,
        roughness: Math.min(1, roughness * 0.85),
        metalness: disableMetalMap ? metalness : 0.08,
        vertexColors
      });
    }
  }

  async function loadManifest() {
    if (manifest) return manifest;
    try {
      const res = await fetch('./models/manifest.json?v=3', { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      manifest = await res.json();
    } catch (err) {
      console.warn('[PBR] Missing models/manifest.json, wireframe placeholders active:', err);
      manifest = { weapons: {}, props: {}, characters: {} };
    }
    return manifest;
  }

  let sandbagBurlapCache = null;
  function getSandbagBurlapTextures() {
    if (sandbagBurlapCache) return sandbagBurlapCache;
    const W = 512, H = 512;
    const colCanv = document.createElement('canvas');
    colCanv.width = W; colCanv.height = H;
    const gc = colCanv.getContext('2d');
    const bmpCanv = document.createElement('canvas');
    bmpCanv.width = W; bmpCanv.height = H;
    const gb = bmpCanv.getContext('2d');

    gc.fillStyle = '#9c8d6a';
    gc.fillRect(0, 0, W, H);
    gb.fillStyle = '#808080';
    gb.fillRect(0, 0, W, H);

    // Woven jute burlap cross-hatch threads (color + micro-relief bump)
    for (let y = 0; y < H; y += 4) {
      const darkRow = (y / 4) % 2 === 0;
      gc.fillStyle = darkRow ? 'rgba(109, 96, 69, 0.34)' : 'rgba(185, 170, 132, 0.24)';
      gc.fillRect(0, y, W, 2);
      gb.fillStyle = darkRow ? '#6a6a6a' : '#a8a8a8';
      gb.fillRect(0, y, W, 2);
    }
    for (let x = 0; x < W; x += 4) {
      const darkCol = (x / 4) % 2 === 0;
      gc.fillStyle = darkCol ? 'rgba(98, 86, 60, 0.26)' : 'rgba(192, 178, 142, 0.18)';
      gc.fillRect(x, 0, 2, H);
      gb.fillStyle = darkCol ? 'rgba(60, 60, 60, 0.45)' : 'rgba(220, 220, 220, 0.40)';
      gb.fillRect(x, 0, 2, H);
    }

    // Horizontal stitched sack seams & subtle fold shadows
    for (let s = 1; s <= 3; s++) {
      const sy = Math.round((s * H) / 4);
      const gr = gc.createLinearGradient(0, sy - 14, 0, sy + 14);
      gr.addColorStop(0, 'rgba(60, 50, 34, 0)');
      gr.addColorStop(0.5, 'rgba(48, 40, 28, 0.52)');
      gr.addColorStop(1, 'rgba(60, 50, 34, 0)');
      gc.fillStyle = gr;
      gc.fillRect(0, sy - 14, W, 28);

      const grB = gb.createLinearGradient(0, sy - 12, 0, sy + 12);
      grB.addColorStop(0, 'rgba(128,128,128,0)');
      grB.addColorStop(0.5, 'rgba(24,24,24,0.88)');
      grB.addColorStop(1, 'rgba(128,128,128,0)');
      gb.fillStyle = grB;
      gb.fillRect(0, sy - 12, W, 24);

      gc.strokeStyle = 'rgba(72, 62, 44, 0.65)';
      gc.lineWidth = 2;
      gc.setLineDash([7, 5]);
      gc.beginPath();
      gc.moveTo(0, sy - 5);
      gc.lineTo(W, sy - 5);
      gc.stroke();
      gc.setLineDash([]);
    }

    // Subtle dusty soil mottling
    let seed = 4131;
    const rng = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 65; i++) {
      const mx = rng() * W, my = rng() * H, mr = 14 + rng() * 34;
      const gDirt = gc.createRadialGradient(mx, my, 2, mx, my, mr);
      gDirt.addColorStop(0, rng() < 0.5 ? 'rgba(68, 58, 42, 0.22)' : 'rgba(205, 192, 158, 0.16)');
      gDirt.addColorStop(1, 'rgba(0,0,0,0)');
      gc.fillStyle = gDirt;
      gc.beginPath();
      gc.arc(mx, my, mr, 0, Math.PI * 2);
      gc.fill();
    }

    const colTex = new THREE.CanvasTexture(colCanv);
    colTex.wrapS = colTex.wrapT = THREE.RepeatWrapping;
    colTex.repeat.set(2.5, 2.5);
    colTex.anisotropy = maxAniso;
    colTex.colorSpace = THREE.SRGBColorSpace;
    colTex.needsUpdate = true;

    const bmpTex = new THREE.CanvasTexture(bmpCanv);
    bmpTex.wrapS = bmpTex.wrapT = THREE.RepeatWrapping;
    bmpTex.repeat.set(2.5, 2.5);
    bmpTex.anisotropy = maxAniso;
    bmpTex.colorSpace = THREE.NoColorSpace;
    bmpTex.needsUpdate = true;

    sandbagBurlapCache = { color: colTex, bump: bmpTex };
    return sandbagBurlapCache;
  }

  function prepareLoadedScene(root, url = '') {
    if (!root) return;
    const isSandbag = /sandbag\.glb/i.test(url);
    root.traverse((o) => {
      if (!o.isMesh) return;
      ensureGeometryUvAo(o.geometry);
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!m || !m.isMeshStandardMaterial) continue;
        if (isSandbag) {
          const burlap = getSandbagBurlapTextures();
          m.map = burlap.color;
          m.bumpMap = burlap.bump;
          m.bumpScale = 0.095;
          m.color.setHex(0xd2c4a0);
          m.roughness = 0.94;
          m.metalness = 0.02;
          m.envMapIntensity = 0.72;
        }
        if (m.roughnessMap && !m.aoMap) {
          m.aoMap = m.roughnessMap;
          m.aoMapIntensity = 0.75;
        }
        m.envMapIntensity = Math.max(m.envMapIntensity ?? 1.0, /weapons/i.test(url) ? 1.38 : 1.15);
        m.needsUpdate = true;
      }
    });
  }

  async function loadGltfCached(url) {
    if (gltfCache.has(url)) return gltfCache.get(url);
    const p = gltfLoader.loadAsync(url).then((gltf) => {
      prepareLoadedScene(gltf.scene, url);
      gltfResolved.set(url, gltf);
      return gltf;
    }).catch((err) => {
      console.warn('[PBR] Failed GLB load (using wireframe fallback):', url, err);
      gltfResolved.set(url, null);
      return null;
    });
    gltfCache.set(url, p);
    return p;
  }

  async function preloadAll(onProgress = () => {}) {
    const mf = await loadManifest();
    const entries = [
      ...Object.entries(mf.weapons || {}).map(([k, v]) => ({ cat: 'weapons', key: k, ...v })),
      ...Object.entries(mf.props || {}).map(([k, v]) => ({ cat: 'props', key: k, ...v })),
      ...Object.entries(mf.characters || {}).map(([k, v]) => ({ cat: 'characters', key: k, ...v }))
    ];
    let done = 0;
    const total = Math.max(1, entries.length);
    await Promise.all(
      entries.map(async (e) => {
        await loadGltfCached(e.url);
        done++;
        onProgress(done / total);
      })
    );
  }

  function getCachedTemplate(category, key) {
    const entry = manifest?.[category]?.[key];
    if (!entry) return { entry: null, gltf: null };
    return { entry, gltf: gltfResolved.get(entry.url) || null };
  }

  async function ensureTemplate(category, key) {
    const mf = await loadManifest();
    const entry = mf?.[category]?.[key];
    if (!entry) return { entry: null, gltf: null };
    const gltf = await loadGltfCached(entry.url);
    return { entry, gltf };
  }

  function orientAxisQuaternion(forwardAxis = '-x') {
    const q = new THREE.Quaternion();
    if (forwardAxis === '-x') q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);
    else if (forwardAxis === '+x' || forwardAxis === 'x') q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
    else if (forwardAxis === '+z' || forwardAxis === 'z') q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
    else if (forwardAxis === 'y' || forwardAxis === '+y') q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
    else if (forwardAxis === '-y') q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
    return q;
  }

  function buildWeaponFromTemplate(entry, gltf) {
    const grp = new THREE.Group();
    const len = entry?.length || 1.04;
    const anchorDefs = {
      grip: entry?.anchors?.grip || [0, 0, 0],
      muzzle: entry?.anchors?.muzzle || [0, 0.025, -(len * 0.72)],
      scopeEye: entry?.anchors?.scopeEye || [0, 0.082, -0.26]
    };

    if (!gltf?.scene) {
      const ph = createWireframePlaceholder(0.08, 0.14, len * 0.88, 0xd9b36a);
      ph.position.set(0, 0, -len * 0.34);
      grp.add(ph);
      attachAnchorNodes(grp, anchorDefs);
      return grp;
    }

    const clone = gltf.scene.clone(true);
    const inner = new THREE.Group();
    clone.quaternion.premultiply(orientAxisQuaternion(entry.forwardAxis || '-x'));
    inner.add(clone);
    inner.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(inner);
    const size = box.getSize(new THREE.Vector3());
    const maxLen = Math.max(0.001, size.z);
    const targetLen = len;
    const sc = targetLen / maxLen;
    inner.scale.setScalar(sc);
    inner.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(inner);
    const center = scaledBox.getCenter(new THREE.Vector3());
    const isBazooka = !!entry?.url?.includes('bazooka');
    inner.position.set(-center.x, -center.y - (isBazooka ? 0.028 : 0.015), -scaledBox.max.z + (isBazooka ? 0.28 : 0.24));
    inner.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    grp.add(inner);
    attachAnchorNodes(grp, anchorDefs);
    return grp;
  }

  function instantiateWeaponSync(id) {
    const { entry, gltf } = getCachedTemplate('weapons', id);
    return buildWeaponFromTemplate(entry, gltf);
  }

  async function instantiateWeapon(id) {
    const { entry, gltf } = await ensureTemplate('weapons', id);
    return buildWeaponFromTemplate(entry, gltf);
  }

  function buildPropFromTemplate(gltf, targetDims = null, opts = {}) {
    const { anchor = 'bottom', castShadow = true, receiveShadow = true, yaw = 0, uniformScale = false } = opts;
    const grp = new THREE.Group();
    if (yaw) grp.rotation.y = yaw;

    if (!gltf?.scene) {
      const w = targetDims?.[0] || 1;
      const h = targetDims?.[1] || 1;
      const d = targetDims?.[2] || 1;
      const ph = createWireframePlaceholder(w, h, d, 0xd9b36a);
      if (anchor === 'bottom') ph.position.y = h * 0.5;
      grp.add(ph);
      return grp;
    }

    const clone = gltf.scene.clone(true);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());

    if (targetDims) {
      const sx = targetDims[0] / Math.max(0.001, size.x);
      const sy = targetDims[1] / Math.max(0.001, size.y);
      const sz = targetDims[2] / Math.max(0.001, size.z);
      if (uniformScale) {
        const s = Math.min(sx, sy, sz);
        clone.scale.setScalar(s);
      } else {
        clone.scale.set(sx, sy, sz);
      }
    }
    clone.updateMatrixWorld(true);
    const sb = new THREE.Box3().setFromObject(clone);
    const center = sb.getCenter(new THREE.Vector3());
    clone.position.x -= center.x;
    clone.position.z -= center.z;
    clone.position.y -= anchor === 'bottom' ? sb.min.y : center.y;

    clone.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = castShadow;
        o.receiveShadow = receiveShadow;
        o.matrixAutoUpdate = false;
        o.updateMatrix();
      }
    });
    grp.add(clone);
    return grp;
  }

  function instantiatePropSync(slot, targetDims = null, opts = {}) {
    const { gltf } = getCachedTemplate('props', slot);
    return buildPropFromTemplate(gltf, targetDims, opts);
  }

  async function instantiateProp(slot, targetDims = null, opts = {}) {
    const { gltf } = await ensureTemplate('props', slot);
    return buildPropFromTemplate(gltf, targetDims, opts);
  }

  function extractPropParts(slot) {
    const { gltf } = getCachedTemplate('props', slot);
    if (!gltf?.scene) return [];
    gltf.scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(gltf.scene);
    const center = box.getCenter(new THREE.Vector3());
    const offset = new THREE.Matrix4().makeTranslation(-center.x, -box.min.y, -center.z);
    const parts = [];
    gltf.scene.traverse((o) => {
      if (o.isMesh && o.geometry) {
        const g = dequantizeGeometry(o.geometry.clone());
        g.applyMatrix4(o.matrixWorld);
        g.applyMatrix4(offset);
        parts.push({ geometry: g, material: o.material });
      }
    });
    return parts;
  }

  function getFactionMaterial(baseMat, kind, faction, isAce) {
    const key = `${kind}:${faction}:${isAce ? 'ace' : 'std'}:${baseMat.name || 'm'}`;
    if (charMatCache.has(key)) return charMatCache.get(key);
    const m = baseMat.clone();
    m.envMapIntensity = 1.25;
    if (kind === 'enemy') {
      const tint = isAce ? FACTION_TINTS.ace : (FACTION_TINTS[faction] || FACTION_TINTS.modern);
      m.color.copy(tint);
      if (faction === 'syndicate' || faction === 'agency') {
        m.roughness = Math.max(0.28, m.roughness * 0.65);
      }
    }
    charMatCache.set(key, m);
    return m;
  }

  function buildCharacterFromTemplate(slot, entry, gltf, faction = 'modern', isAce = false) {
    const grp = new THREE.Group();
    const targetH = entry?.height || 1.7;
    const anchorDefs = {
      headHitbox: entry?.anchors?.headHitbox || [0, targetH * 0.88, 0.02],
      bodyHitbox: entry?.anchors?.bodyHitbox || [0, targetH * 0.52, 0.02],
      grip: slot === 'enemy' ? [-0.08, 1.30, 0.24] : (entry?.anchors?.grip || [0.14, targetH * 0.72, 0.20])
    };

    if (!gltf?.scene) {
      const ph = createWireframePlaceholder(0.52, targetH, 0.34, slot === 'civilian' ? 0x5dd39e : 0xe2513d);
      ph.position.y = targetH * 0.5;
      grp.add(ph);
      attachAnchorNodes(grp, anchorDefs);
      return { root: grp, mixer: null };
    }

    const clone = SkeletonUtils.clone(gltf.scene);
    clone.rotation.y = entry?.facingOffsetY ?? 0;

    let mixer = null;
    if ((slot === 'civilian' || slot === 'enemy') && gltf.animations && gltf.animations.length > 0) {
      const clip = gltf.animations.find((a) => /idle/i.test(a.name))
        || gltf.animations.find((a) => !/tpose/i.test(a.name))
        || gltf.animations[0];
      if (clip) {
        mixer = new THREE.AnimationMixer(clone);
        const action = mixer.clipAction(clip);
        action.play();
        if (slot === 'enemy') {
          action.setEffectiveWeight(0.45);
          action.timeScale = 0.8 + Math.random() * 0.3;
        } else if (/samba/i.test(clip.name)) {
          action.timeScale = 0.28;
        }
        mixer.update(0.05);
      }
    }

    clone.updateMatrixWorld(true);
    clone.traverse((o) => {
      if (o.isSkinnedMesh && o.skeleton) o.skeleton.update();
    });

    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const sc = targetH / Math.max(0.0001, size.y);
    clone.scale.multiplyScalar(sc);
    clone.updateMatrixWorld(true);
    clone.traverse((o) => {
      if (o.isSkinnedMesh && o.skeleton) o.skeleton.update();
    });

    const sb = new THREE.Box3().setFromObject(clone);
    const c = sb.getCenter(new THREE.Vector3());
    clone.position.x -= c.x;
    clone.position.z -= c.z;
    clone.position.y -= sb.min.y;

    if (slot === 'enemy') {
      const rigBones = {
        hips: clone.getObjectByName('mixamorigHips'),
        spine: clone.getObjectByName('mixamorigSpine'),
        spine1: clone.getObjectByName('mixamorigSpine1'),
        spine2: clone.getObjectByName('mixamorigSpine2'),
        neck: clone.getObjectByName('mixamorigNeck'),
        head: clone.getObjectByName('mixamorigHead'),
        lArm: clone.getObjectByName('mixamorigLeftArm'),
        lFore: clone.getObjectByName('mixamorigLeftForeArm'),
        rArm: clone.getObjectByName('mixamorigRightArm'),
        rFore: clone.getObjectByName('mixamorigRightForeArm'),
        lUpLeg: clone.getObjectByName('mixamorigLeftUpLeg'),
        lLeg: clone.getObjectByName('mixamorigLeftLeg'),
        rUpLeg: clone.getObjectByName('mixamorigRightUpLeg'),
        rLeg: clone.getObjectByName('mixamorigRightLeg')
      };
      grp.userData.rigBones = rigBones;
      if (rigBones.hips) {
        grp.userData.rootLock = {
          hipsBone: rigBones.hips,
          restHipsX: rigBones.hips.position.x,
          restHipsZ: rigBones.hips.position.z
        };
      }
      const rotB = (b, ax, rad) => b && b.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(ax, rad));
      const axX = new THREE.Vector3(1, 0, 0);
      const axY = new THREE.Vector3(0, 1, 0);
      const axZ = new THREE.Vector3(0, 0, 1);
      rotB(rigBones.rArm, axZ, 0.48);
      rotB(rigBones.rArm, axX, 1.05);
      rotB(rigBones.rFore, axX, 1.22);
      rotB(rigBones.lArm, axZ, 0.46);
      rotB(rigBones.lArm, axX, -1.28);
      rotB(rigBones.lFore, axX, -0.82);
      rotB(rigBones.head, axY, -0.14);
      rotB(rigBones.head, axX, 0.08);
      clone.updateMatrixWorld(true);
      clone.traverse((o) => {
        if (o.isSkinnedMesh && o.skeleton) o.skeleton.update();
      });
    } else if (slot === 'civilian') {
      const hipsBone = clone.getObjectByName('mixamorigHips');
      if (hipsBone) {
        grp.userData.rootLock = {
          hipsBone,
          restHipsX: hipsBone.position.x,
          restHipsZ: hipsBone.position.z
        };
      }
    }

    clone.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        o.frustumCulled = false;
        if (!Array.isArray(o.material) && o.material) {
          o.material = getFactionMaterial(o.material, slot, faction, isAce);
        }
      }
    });

    grp.add(clone);
    attachAnchorNodes(grp, anchorDefs);
    return { root: grp, mixer };
  }

  function instantiateCharacterSync(kind = 'enemy', faction = 'modern', isAce = false) {
    const slot = kind === 'civ' ? 'civilian' : 'enemy';
    const { entry, gltf } = getCachedTemplate('characters', slot);
    return buildCharacterFromTemplate(slot, entry, gltf, faction, isAce);
  }

  async function instantiateCharacter(kind = 'enemy', faction = 'modern', isAce = false) {
    const slot = kind === 'civ' ? 'civilian' : 'enemy';
    const { entry, gltf } = await ensureTemplate('characters', slot);
    return buildCharacterFromTemplate(slot, entry, gltf, faction, isAce);
  }

  return {
    applyEnvironment,
    setEnvironmentExposureScale,
    getHorizonColor,
    loadPbrTextureSet,
    createPbrMaterial,
    loadManifest,
    preloadAll,
    ensureTemplate,
    getCachedTemplate,
    instantiateWeapon,
    instantiateWeaponSync,
    instantiateProp,
    instantiatePropSync,
    extractPropParts,
    instantiateCharacter,
    instantiateCharacterSync,
    createWireframePlaceholder,
    dispose() {
      ktx2Loader.dispose();
      dracoLoader.dispose();
      pmrem.dispose();
    }
  };
}
