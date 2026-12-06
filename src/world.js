import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dequantizeGeometry } from './pbr-pipeline.js';

export const BASE = -38;
const D2R = Math.PI / 180;

export function mulberry(s) {
  return function () {
    s |= 0;
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = (arr, rng = Math.random) => arr[Math.floor(rng() * arr.length)];

export const MAPS = [
  {
    id: 'terraza',
    icon: '🏢',
    name: 'Terraza Central',
    short: 'Balcón 2.º piso · Avenida urbana',
    desc: 'Balcón bajo sobre avenida con tránsito en vivo, caseta de escalera cubierta al iniciar, torre lateral (+2.4 m) y troneras.',
    bounds: { minX: -7.4, maxX: 7.4, minZ: -2.05, maxZ: 9.2 },
    spawn: { x: 4.8, y: 0, z: 4.85, yaw: 1.24 },
    groundY: -7.5,
    archStyle: 'downtown',
    cityPreset: 'downtown'
  },
  {
    id: 'obra',
    icon: '🏗️',
    name: 'Obra en Altura',
    short: 'Obrador · Grúas torre y esqueletos',
    desc: 'Primer piso en obra frente a grúas torre y edificios en hormigón armado. Arrancás a cubierto en el núcleo de ascensor.',
    bounds: { minX: -7.8, maxX: 7.8, minZ: -2.05, maxZ: 9.4 },
    spawn: { x: 5.0, y: 0, z: 5.45, yaw: 1.24 },
    groundY: -4.2,
    archStyle: 'construction',
    cityPreset: 'canyon'
  },
  {
    id: 'puerto',
    icon: '⚓',
    name: 'Puerto y Fábrica',
    short: 'Muelle bajo · Fábrica, chimeneas y grúas',
    desc: 'Muelle al ras del canal frente al complejo fabril de ladrillo y chapa con chimeneas altas, silos y grúas portuarias.',
    bounds: { minX: -8.2, maxX: 8.2, minZ: -2.05, maxZ: 9.4 },
    spawn: { x: -5.2, y: 0, z: 6.25, yaw: -1.24 },
    groundY: -1.8,
    archStyle: 'industrial',
    cityPreset: 'harbor',
    noTraffic: true
  },
  {
    id: 'autopista',
    icon: '🌉',
    name: 'Autopista Cortada',
    short: 'Viaducto roto · Pórticos y galpones',
    desc: 'Puente vial colapsado frente a la continuación de la autopista elevada, pórticos verdes y galpones industriales laterales.',
    bounds: { minX: -8.0, maxX: 8.0, minZ: -2.05, maxZ: 9.4 },
    spawn: { x: -4.9, y: 0, z: 6.85, yaw: -1.24 },
    groundY: -6.0,
    archStyle: 'viaduct',
    cityPreset: 'viaduct'
  }
];

const CUSTOM_MAPS = new Map();
export function registerMap(mapDef, builder) {
  CUSTOM_MAPS.set(mapDef.id, { def: mapDef, builder });
}
export function getMapDef(id) {
  return CUSTOM_MAPS.get(id)?.def || MAPS.find((m) => m.id === id) || MAPS[0];
}

export const SKIES = {
  day: {
    top: '#3c6e9e', mid: '#7ea5c4', bot: '#d7dfe0', fog: '#c2ccd0', fogNear: 95, fogFar: 520,
    wall: ['#c2b59f', '#9f6b56', '#7b8d9c', '#a8a298', '#8d6e5d', '#cbbda4'],
    win: '#23313d', lit: '#f5e8c6', litP: 0.06, emissiveI: 0.25,
    sunI: 2.35, sunC: '#fff4df', sunPos: [-85, 130, 45], envI: 0.92,
    roof: '#5d5953', groundTint: '#ffffff', interior: '#e8d6ad',
    stars: false, discColor: '#fffbe8', discSize: 38, streetLights: false, weather: 'none', archTheme: 'urban'
  },
  dusk: {
    top: '#1d2542', mid: '#6f485d', bot: '#eb8852', fog: '#8d6462', fogNear: 75, fogFar: 410,
    wall: ['#8f7368', '#7d5347', '#586678', '#7a706c', '#6e544b', '#9b7d6b'],
    win: '#1d1c26', lit: '#ffcb7d', litP: 0.22, emissiveI: 0.65,
    sunI: 1.95, sunC: '#ff9452', sunPos: [-130, 46, -60], envI: 0.78,
    roof: '#42393b', groundTint: '#c8b8b8', interior: '#ffca88',
    stars: false, discColor: '#ffb36b', discSize: 48, streetLights: true, weather: 'none', archTheme: 'urban'
  },
  night: {
    top: '#040812', mid: '#0c162b', bot: '#1b2948', fog: '#0f172a', fogNear: 60, fogFar: 360,
    wall: ['#343b4a', '#3d3336', '#2a3545', '#3a3e47', '#332d32', '#424654'],
    win: '#0b1019', lit: '#ffd384', litP: 0.34, emissiveI: 1.05,
    sunI: 0.72, sunC: '#9cb8ff', sunPos: [75, 115, -40], envI: 0.45,
    roof: '#1f232d', groundTint: '#9aa4b8', interior: '#ffd584',
    stars: true, discColor: '#dce8ff', discSize: 28, streetLights: true, weather: 'none', archTheme: 'urban'
  },
  winter_war: {
    top: '#3e4650', mid: '#6d757e', bot: '#a6aeb6', fog: '#949ca4', fogNear: 52, fogFar: 360,
    wall: ['#7c6f65', '#734d43', '#665d57', '#82776e', '#5d4740', '#6e6862'],
    win: '#15181c', lit: '#ff9447', litP: 0.08, emissiveI: 0.72,
    sunI: 1.75, sunC: '#e8eef5', sunPos: [-70, 95, 55], envI: 0.88,
    roof: '#6d737a', groundFlat: true, groundColor: '#bfc6cc', interior: '#785a44',
    stars: false, discColor: '#eff5fc', discSize: 32, streetLights: false, weather: 'snow', archTheme: 'stalingrad'
  },
  arctic: {
    top: '#182b44', mid: '#4e6f8c', bot: '#bfd1de', fog: '#a3b8c8', fogNear: 58, fogFar: 390,
    wall: ['#6e5745', '#5a6670', '#7a634e', '#4d5861', '#695240', '#5e6b73'],
    win: '#16202a', lit: '#ffc973', litP: 0.20, emissiveI: 0.72,
    sunI: 1.9, sunC: '#fff2e0', sunPos: [95, 72, -30], envI: 0.92,
    roof: '#dce5ec', groundFlat: true, groundColor: '#d7e1e8', interior: '#e8c48c',
    stars: false, discColor: '#fff5e4', discSize: 36, streetLights: false, weather: 'snow', archTheme: 'arctic'
  },
  desert: {
    top: '#6e5c42', mid: '#b58d58', bot: '#dec08e', fog: '#c7a474', fogNear: 56, fogFar: 350,
    wall: ['#c4a87e', '#b39166', '#9e815c', '#cfb58e', '#aa8a63', '#bfa278'],
    win: '#211c17', lit: '#ffd796', litP: 0.05, emissiveI: 0.3,
    sunI: 2.75, sunC: '#ffdfaa', sunPos: [-95, 118, 40], envI: 0.95,
    roof: '#9e8462', groundFlat: true, groundColor: '#a6875c', interior: '#9e8059',
    stars: false, discColor: '#fff3cf', discSize: 44, streetLights: false, weather: 'dust', archTheme: 'desert'
  },
  noir_rain: {
    top: '#03060e', mid: '#091526', bot: '#16263d', fog: '#0b1424', fogNear: 50, fogFar: 330,
    wall: ['#18202c', '#1e2532', '#131b26', '#212936', '#161e29', '#1b222e'],
    win: '#080c14', lit: '#8cf2ff', litP: 0.36, emissiveI: 1.15,
    sunI: 0.82, sunC: '#9cc4ff', sunPos: [80, 120, -45], envI: 0.52,
    roof: '#151922', groundTint: '#808ca0', interior: '#ffd480',
    stars: false, discColor: '#9ec4ff', discSize: 22, streetLights: true, weather: 'rain', lightning: true, archTheme: 'noir'
  }
};

function makeHazardTex(aniso) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = '#d9a528';
  g.fillRect(0, 0, 128, 32);
  g.fillStyle = '#1e2024';
  for (let x = -32; x < 160; x += 32) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + 16, 0);
    g.lineTo(x, 32);
    g.lineTo(x - 16, 32);
    g.closePath();
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

async function createMaterials(pbr, aniso) {
  const [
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
    orangeBarrier
  ] = await Promise.all([
    pbr.createPbrMaterial('concreto', { tile: 2.2, color: 0x9c9890, roughness: 0.92, metalness: 0.04, disableMetalMap: true, vertexColors: true }),
    pbr.createPbrMaterial('asphalt_pbr', { tile: 2.4, color: 0xbabcc2, roughness: 0.9, metalness: 0.06, vertexColors: true }),
    pbr.createPbrMaterial('asphalt_pbr', { tile: 14.0, color: 0xa2a6ad, roughness: 0.94, metalness: 0.04 }),
    pbr.createPbrMaterial('concreto', { tile: 1.8, color: 0xc2beb5, roughness: 0.88, metalness: 0.05, disableMetalMap: true, vertexColors: true }),
    pbr.createPbrMaterial('concreto', { tile: 1.8, color: 0x8a8d94, roughness: 0.88, metalness: 0.08, disableMetalMap: true, vertexColors: true }),
    pbr.createPbrMaterial('brick_pbr', { tile: 1.6, color: 0xc9b4a8, roughness: 0.92, metalness: 0.04, vertexColors: true }),
    pbr.createPbrMaterial('brick_pbr', { tile: 1.6, color: 0x70635d, roughness: 0.95, metalness: 0.04, vertexColors: true }),
    pbr.createPbrMaterial('madera', { tile: 1.0, color: 0x9b7a58, roughness: 0.88, metalness: 0.04, disableMetalMap: true, vertexColors: true }),
    pbr.createPbrMaterial('snow_asphalt_pbr', { tile: 2.6, color: 0xe6edf4, roughness: 0.76, metalness: 0.05, vertexColors: true }),
    pbr.createPbrMaterial('sand_pbr', { tile: 2.2, color: 0xd4b98d, roughness: 0.92, metalness: 0.04, vertexColors: true }),
    pbr.createPbrMaterial('revoque', { tile: 2.0, color: 0x222834, roughness: 0.28, metalness: 0.22, disableMetalMap: true, vertexColors: true }),
    pbr.createPbrMaterial('metal_pintado', { tile: 0.8, color: 0x45543a, roughness: 0.62, metalness: 0.45, vertexColors: true }),
    pbr.createPbrMaterial('madera', { tile: 0.9, color: 0xb89668, roughness: 0.82, metalness: 0.08, disableMetalMap: true, vertexColors: true }),
    pbr.createPbrMaterial('revoque', { tile: 0.8, color: 0x9c8b6d, roughness: 0.94, metalness: 0.02, disableMetalMap: true, vertexColors: true }),
    pbr.createPbrMaterial('metal_crudo', { tile: 0.7, color: 0x5c6470, roughness: 0.46, metalness: 0.82, vertexColors: true }),
    pbr.createPbrMaterial('metal_crudo', { tile: 0.7, color: 0x9da5b0, roughness: 0.38, metalness: 0.85, vertexColors: true }),
    pbr.createPbrMaterial('oxido', { tile: 0.6, color: 0x8f563c, roughness: 0.8, metalness: 0.38, vertexColors: true }),
    pbr.createPbrMaterial('corrugated_pbr', { tile: 1.4, color: 0xa63a2e, roughness: 0.56, metalness: 0.42, vertexColors: true }),
    pbr.createPbrMaterial('corrugated_pbr', { tile: 1.4, color: 0x2a5a82, roughness: 0.56, metalness: 0.42, vertexColors: true }),
    pbr.createPbrMaterial('corrugated_pbr', { tile: 1.4, color: 0x506240, roughness: 0.58, metalness: 0.38, vertexColors: true }),
    pbr.createPbrMaterial('plastico', { tile: 0.8, color: 0xd95f26, roughness: 0.65, metalness: 0.08, disableMetalMap: true, vertexColors: true })
  ]);

  const hazardTex = makeHazardTex(aniso);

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
    brass: new THREE.MeshStandardMaterial({ color: 0xe0b65c, roughness: 0.34, metalness: 0.78 }),
    neonCyan: new THREE.MeshBasicMaterial({ color: 0x5df2ff, fog: false }),
    neonMagenta: new THREE.MeshBasicMaterial({ color: 0xff4c91, fog: false }),
    hazard: new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.58, metalness: 0.2, vertexColors: true }),
    vanBody: new THREE.MeshStandardMaterial({ color: 0xd8d4c8, roughness: 0.46, metalness: 0.32, vertexColors: true }),
    vanGlass: new THREE.MeshStandardMaterial({ color: 0x1c2836, roughness: 0.14, metalness: 0.82 }),
    tire: new THREE.MeshStandardMaterial({ color: 0x1a1b1e, roughness: 0.92, metalness: 0.05 }),
    water: new THREE.MeshStandardMaterial({
      color: 0x13283c,
      roughness: 0.16,
      metalness: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2
    }),
    mirrorFrame: new THREE.MeshStandardMaterial({ color: 0x1b2028, roughness: 0.42, metalness: 0.65 }),
    colliderHit: new THREE.MeshBasicMaterial({ visible: false })
  };
}

function makeContactShadowTex(aniso) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0.0, 'rgba(6, 7, 10, 0.72)');
  grad.addColorStop(0.42, 'rgba(6, 7, 10, 0.40)');
  grad.addColorStop(0.76, 'rgba(6, 7, 10, 0.12)');
  grad.addColorStop(1.0, 'rgba(6, 7, 10, 0.0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = aniso;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function ensureUv12(geo) {
  if (!geo?.attributes?.uv) return geo;
  const uv = geo.attributes.uv;
  if (!geo.attributes.uv1) geo.setAttribute('uv1', uv.clone());
  if (!geo.attributes.uv2) geo.setAttribute('uv2', uv.clone());
  return geo;
}

function createCharacterAssets(aniso = 2) {
  // Deep 3D window alcove proud of facade wall (anchor sits at b.d/2 + 0.46)
  const winSillB = new THREE.BoxGeometry(2.28, 0.14, 0.68);
  winSillB.translate(0, -1.17, -0.10);
  const winSillT = new THREE.BoxGeometry(2.28, 0.14, 0.68);
  winSillT.translate(0, 1.17, -0.10);
  const winJambL = new THREE.BoxGeometry(0.14, 2.20, 0.66);
  winJambL.translate(-1.02, 0, -0.10);
  const winJambR = new THREE.BoxGeometry(0.14, 2.20, 0.66);
  winJambR.translate(1.02, 0, -0.10);
  const winFrameMerged = mergeGeometries([winSillB, winSillT, winJambL, winJambR], false);
  winSillB.dispose(); winSillT.dispose(); winJambL.dispose(); winJambR.dispose();

  const charShadow = new THREE.PlaneGeometry(0.86, 0.86);
  charShadow.rotateX(-Math.PI / 2);

  const G = {
    winBack: new THREE.PlaneGeometry(1.90, 2.22),
    winFrameMerged,
    winSash: new THREE.PlaneGeometry(1.90, 0.44),
    mrFrame: new THREE.PlaneGeometry(2.44, 2.95),
    helmet: new THREE.SphereGeometry(0.198, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
    decoyStick: new THREE.CylinderGeometry(0.022, 0.024, 1.45, 6),
    hTorso: new THREE.BoxGeometry(0.82, 1.08, 0.72),
    hHead: new THREE.BoxGeometry(0.52, 0.52, 0.62),
    charShadow
  };

  const contactShadowTex = makeContactShadowTex(aniso);

  const M = {
    winTrim: new THREE.MeshStandardMaterial({ color: 0x292725, roughness: 0.8 }),
    winGlass: new THREE.MeshStandardMaterial({
      color: 0x8ab4d8,
      transparent: true,
      opacity: 0.24,
      roughness: 0.12,
      metalness: 0.75,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
      blending: THREE.CustomBlending,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor
    }),
    mrFrame: new THREE.MeshBasicMaterial({ color: 0x1d1b19, fog: false }),
    interior: new THREE.MeshBasicMaterial({
      color: 0xe8d4a6,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4
    }),
    hit: new THREE.MeshBasicMaterial({ visible: false }),
    contactShadow: new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
      blending: THREE.CustomBlending,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor
    }),
    helmet: new THREE.MeshStandardMaterial({ color: 0x2b3029, roughness: 0.58, metalness: 0.3 }),
    wehrmachtHelmet: new THREE.MeshStandardMaterial({ color: 0x3f453e, roughness: 0.56, metalness: 0.28 }),
    redArmyCoat: new THREE.MeshStandardMaterial({ color: 0x6b5c43, roughness: 0.9 }),
    gunWood: new THREE.MeshStandardMaterial({ color: 0x5c3a22, roughness: 0.75 }),
    laserRed: new THREE.MeshBasicMaterial({
      color: 0xff2a20,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
      blending: THREE.CustomBlending,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
      fog: false
    })
  };

  return { G, M };
}

function buildCharacterInto(root, type, assets, glowTex, isMR, faction = 'modern', pbr = null) {
  const { G, M } = assets;
  const back = new THREE.Mesh(G.winBack, M.interior);
  back.position.z = -0.34;
  root.add(back);

  if (!isMR) {
    const frame = new THREE.Mesh(G.winFrameMerged, M.winTrim);
    const sash = new THREE.Mesh(G.winSash, M.winGlass);
    sash.position.set(0, 0.90, 0.24);
    sash.renderOrder = 2;
    root.add(frame, sash);
  }

  const fig = new THREE.Group();
  fig.position.set((Math.random() - 0.5) * 0.34, -1.10, 0.18);
  fig.scale.set(1, 0.35, 1);
  root.add(fig);

  if (type === 'decoy') {
    const stick = new THREE.Mesh(G.decoyStick, M.gunWood);
    stick.position.set(0, 0.78, 0.05);
    const helmMat = faction === 'wehrmacht' ? M.wehrmachtHelmet : faction === 'red_army' ? M.redArmyCoat : M.helmet;
    const helm = new THREE.Mesh(G.helmet, helmMat);
    helm.position.set(0, 1.48, 0.05);
    helm.rotation.z = 0.14;
    const hh = new THREE.Mesh(G.hHead, M.hit);
    hh.position.y = 1.48;
    const ht = new THREE.Mesh(G.hHead, M.hit);
    ht.position.y = 1.15;
    fig.add(stick, helm, hh, ht);
    return { fig, ht, hh, gun: null, glint: null, arm: null, mixer: null, rootLock: null };
  }

  const isE = type === 'enemy' || type === 'ace';
  const isAce = type === 'ace';

  let mixer = null;
  let charAnchors = null;
  let rootLock = null;
  if (pbr) {
    const built = pbr.instantiateCharacterSync(isE ? 'enemy' : 'civ', faction, isAce);
    fig.add(built.root);
    mixer = built.mixer;
    charAnchors = built.root?.userData?.anchors || null;
    rootLock = built.root?.userData?.rootLock || null;
  }

  const ht = new THREE.Mesh(G.hTorso, M.hit);
  if (charAnchors?.bodyHitbox) ht.position.copy(charAnchors.bodyHitbox.position);
  else ht.position.y = 0.86;
  const hh = new THREE.Mesh(G.hHead, M.hit);
  if (charAnchors?.headHitbox) hh.position.copy(charAnchors.headHitbox.position);
  else hh.position.y = 1.5;
  fig.add(ht, hh);

  let gun = null;
  let glint = null;

  if (isE) {
    gun = new THREE.Group();
    if (charAnchors?.grip) gun.position.copy(charAnchors.grip.position);
    else gun.position.set(-0.08, 1.30, 0.24);
    if (pbr) {
      const wModel = pbr.instantiateWeaponSync(faction === 'wehrmacht' ? 'mosin' : 'sniper');
      wModel.rotation.y = Math.PI; // flip so -Z barrel points +Z outward from window
      wModel.scale.set(1.45, 1.45, 1.28);
      wModel.traverse((o) => {
        if (o.isMesh && o.material && !Array.isArray(o.material)) {
          o.material = o.material.clone();
          o.material.color.setHex(faction === 'wehrmacht' ? 0x6b4b32 : 0x22262b);
          o.material.metalness = 0.55;
          o.material.roughness = 0.42;
        }
      });
      gun.add(wModel);
    }
    if (faction === 'syndicate') {
      const lsr = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 34, 4), M.laserRed);
      lsr.rotation.x = Math.PI / 2;
      lsr.position.set(0, 0.02, 17.5);
      gun.add(lsr);
    }
    fig.add(gun);

    const glintColor = isAce ? 0xcce8ff : 0xff3b2a;
    const glintSize = isAce ? 1.85 : 2.6;
    const glintMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: glintColor,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      transparent: true
    });
    glint = new THREE.Sprite(glintMat);
    glint.scale.set(glintSize, glintSize, 1);
    glint.position.set(0, 0.09, 0.58);
    glint.renderOrder = 3;
    glint.visible = false;
    gun.add(glint);
  }

  return { fig, ht, hh, gun, glint, arm: null, mixer, rootLock };
}

/* ---------------- Sistema de fachadas PBR compartidas ---------------- */
function createFacadeSystem(aniso, brickSet) {
  const N = 6;
  const albCanv = Array.from({ length: N }, () => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    return c;
  });
  const emiCanv = Array.from({ length: N }, () => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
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

  const normClone = brickSet ? brickSet.normal.clone() : null;
  if (normClone) {
    normClone.repeat.set(3, 3);
    normClone.needsUpdate = false;
  }

  const sharedMats = Array.from({ length: N }, (_, i) => {
    return new THREE.MeshStandardMaterial({
      map: albBase[i],
      emissive: 0xffffff,
      emissiveMap: emiBase[i],
      emissiveIntensity: 0.3,
      normalMap: normClone,
      normalScale: new THREE.Vector2(0.55, 0.55),
      aoMap: brickSet?.orm || null,
      aoMapIntensity: 0.5,
      vertexColors: true,
      roughness: i === 2 ? 0.34 : 0.86,
      metalness: i === 2 ? 0.45 : 0.06
    });
  });

  function paint(p, rng, archStyle = '') {
    const theme = p.archTheme || 'urban';
    const indWalls = ['#7d4438', '#4f575e', '#8c5242', '#3d454d', '#6e493d', '#5d656d'];
    const conWalls = ['#9a9892', '#82858a', '#aba69c', '#74787e', '#8e8a82', '#95999e'];
    const viaWalls = ['#7a828a', '#8c6d58', '#5c6670', '#969288', '#68717a', '#877d72'];
    for (let i = 0; i < N; i++) {
      const g = albCanv[i].getContext('2d');
      const ge = emiCanv[i].getContext('2d');
      const W = 512;
      const H = 512;
      const cell = 64;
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
      g.fillStyle = wallPalette[i % wallPalette.length];
      g.fillRect(0, 0, W, H);
      ge.fillStyle = '#000000';
      ge.fillRect(0, 0, W, H);

      for (let n = 0; n < 2200; n++) {
        const alpha = i === 2 && theme === 'urban' && !archStyle ? 0.04 : 0.1;
        g.fillStyle = rng() < 0.5 ? `rgba(0,0,0,${alpha})` : `rgba(255,255,255,${alpha * 0.7})`;
        g.fillRect(rng() * W, rng() * H, 2 + rng() * 3, 2);
      }

      if (theme === 'arctic') {
        g.fillStyle = 'rgba(28,18,10,0.28)';
        for (let y = 0; y < H; y += 16) g.fillRect(0, y, W, 3);
      } else if (archStyle === 'industrial' && i % 2 === 1) {
        // Vertical corrugated iron ribs on factory halls
        for (let x = 0; x < W; x += 8) {
          g.fillStyle = x % 16 === 0 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.08)';
          g.fillRect(x, 0, 4, H);
        }
        g.fillStyle = '#c89228';
        g.fillRect(0, H - 14, W, 8);
      } else if (archStyle === 'construction') {
        for (let r = 0; r < 8; r++) {
          const y = r * cell;
          g.fillStyle = 'rgba(0,0,0,0.34)';
          g.fillRect(0, y + cell - 9, W, 9);
          if (r % 2 === 0) {
            g.fillStyle = '#d95f26';
            g.fillRect(0, y + cell - 15, W, 5);
          }
        }
      } else {
        for (let r = 0; r < 8; r++) {
          const y = r * cell;
          g.fillStyle = 'rgba(0,0,0,0.24)';
          g.fillRect(0, y + cell - 6, W, 6);
          g.fillStyle = 'rgba(255,255,255,0.07)';
          g.fillRect(0, y, W, 3);
        }
      }

      if (theme === 'noir' && i % 2 === 0) {
        const neonC = i === 0 ? '#3df2ff' : i === 2 ? '#ff4796' : '#ffb94d';
        g.fillStyle = neonC;
        g.fillRect(10, 24, 8, H - 48);
        ge.fillStyle = neonC;
        ge.fillRect(10, 24, 8, H - 48);
      }

      for (let r = 0; r < 8; r++) {
        for (let cx = 0; cx < 8; cx++) {
          const x = cx * cell + 11;
          const y = r * cell + 9;
          const ww = 42;
          const wh = 44;
          const isLit = rng() < p.litP;
          g.fillStyle = 'rgba(0,0,0,0.45)';
          g.fillRect(x - 3, y - 3, ww + 6, wh + 6);

          if (isLit) {
            const warm =
              theme === 'noir'
                ? rng() < 0.45 ? '#5de8ff' : rng() < 0.7 ? '#ff69a8' : '#ffd27d'
                : rng() < 0.78 ? p.lit : '#cde4ff';
            const gr = g.createLinearGradient(x, y, x, y + wh);
            gr.addColorStop(0, warm);
            gr.addColorStop(1, '#6e5234');
            g.fillStyle = gr;
            g.fillRect(x, y, ww, wh);
            ge.fillStyle = warm;
            ge.fillRect(x + 2, y + 2, ww - 4, wh - 4);
          } else {
            const gr = g.createLinearGradient(x, y, x + ww * 0.5, y + wh);
            gr.addColorStop(0, theme === 'stalingrad' ? '#252629' : '#364859');
            gr.addColorStop(0.5, p.win);
            gr.addColorStop(1, '#0d1118');
            g.fillStyle = gr;
            g.fillRect(x, y, ww, wh);
          }

          if (theme === 'stalingrad') {
            if (rng() < 0.45) {
              const grS = g.createLinearGradient(x, y - 16, x, y + 8);
              grS.addColorStop(0, 'rgba(12,10,10,0)');
              grS.addColorStop(1, 'rgba(12,10,10,0.68)');
              g.fillStyle = grS;
              g.fillRect(x - 4, y - 14, ww + 8, 22);
            }
            if (rng() < 0.55) {
              g.fillStyle = '#dce5ee';
              g.fillRect(x - 4, y + wh, ww + 8, 5);
            }
            if (rng() < 0.6) {
              g.fillStyle = '#24201e';
              g.fillRect(x + ww / 2 - 1.5, y, 2.5, wh * 0.65);
            }
          } else if (theme === 'arctic') {
            g.fillStyle = '#e5eef5';
            g.fillRect(x - 5, y + wh, ww + 10, 6);
            g.fillStyle = '#332417';
            g.fillRect(x + ww / 2 - 1.5, y, 3, wh);
            g.fillRect(x, y + wh * 0.45, ww, 2.5);
          } else if (theme === 'desert') {
            g.fillStyle = '#6e5235';
            g.fillRect(x - 2, y, 6, wh);
            g.fillRect(x + ww - 4, y, 6, wh);
            g.fillStyle = 'rgba(235,212,175,0.4)';
            g.fillRect(x - 4, y + wh + 1, ww + 8, 4);
          } else {
            if (rng() < 0.35) {
              const ch = Math.floor((0.2 + rng() * 0.35) * wh);
              g.fillStyle = 'rgba(25,24,28,0.45)';
              g.fillRect(x, y, ww, ch);
              ge.fillStyle = '#000000';
              ge.fillRect(x, y, ww, ch);
            }
            g.fillStyle = i === 2 ? '#455566' : '#242220';
            g.fillRect(x + ww / 2 - 1.5, y, 3, wh);
            g.fillRect(x, y + wh * 0.42, ww, 2.5);
            ge.fillStyle = '#000000';
            ge.fillRect(x + ww / 2 - 1.5, y, 3, wh);
            ge.fillRect(x, y + wh * 0.42, ww, 2.5);
            g.fillStyle = 'rgba(220,214,200,0.35)';
            g.fillRect(x - 4, y + wh + 1, ww + 8, 4);
          }
        }
      }

      if (theme === 'stalingrad') {
        for (let k = 0; k < 7; k++) {
          const bx = rng() * W;
          const by = rng() * H;
          const br = 12 + rng() * 24;
          g.fillStyle = 'rgba(20,16,15,0.58)';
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
      const isGlass = i === 2 && (theme === 'urban' || theme === 'noir');
      sharedMats[i].emissiveIntensity = p.emissiveI;
      sharedMats[i].roughness = isGlass ? 0.32 : 0.86;
      sharedMats[i].metalness = isGlass ? 0.48 : 0.06;
    }
  }

  return { paint, sharedMats };
}

function makeWorldUvBox(w, h, d, matrix) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  const pos = geo.attributes.position;
  // BoxGeometry vertex order: 4 vertices per face (+X, -X, +Y, -Y, +Z, -Z)
  const faceDims = [
    [d, h], [d, h],
    [w, d], [w, d],
    [w, h], [w, h]
  ];
  for (let f = 0; f < 6; f++) {
    const [su, sv] = faceDims[f];
    for (let v = 0; v < 4; v++) {
      const idx = f * 4 + v;
      uv.setXY(idx, uv.getX(idx) * su, uv.getY(idx) * sv);
    }
  }
  geo.applyMatrix4(matrix);
  ensureUv12(geo);

  // Analytical Ambient Occlusion baked into vertex colors
  const count = pos.count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const wy = pos.getY(i);
    const wz = pos.getZ(i);
    let ao = 1.0;
    if (wy >= -0.05 && wy < 0.22) ao *= 0.62;
    else if (wy >= 0.22 && wy < 0.65) ao *= 0.84;
    if (wz < -1.7 && wy >= 0 && wy < 0.68) ao *= 0.72; // murder-hole shadow depth
    colors[i * 3] = ao;
    colors[i * 3 + 1] = ao;
    colors[i * 3 + 2] = ao;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

function buildFacadeWallGeo(w, h, d, cols, dcols, rows, matrix, tintColor = null) {
  // Build 4-sided wall box (skipping top/bottom caps to avoid windows on roofs)
  const planes = [
    { dir: [0, 0, 1], rotY: 0, pw: w, ph: h, tz: d / 2, tx: 0, rx: cols / 8, ry: rows / 8 },
    { dir: [0, 0, -1], rotY: Math.PI, pw: w, ph: h, tz: -d / 2, tx: 0, rx: cols / 8, ry: rows / 8 },
    { dir: [1, 0, 0], rotY: Math.PI / 2, pw: d, ph: h, tz: 0, tx: w / 2, rx: dcols / 8, ry: rows / 8 },
    { dir: [-1, 0, 0], rotY: -Math.PI / 2, pw: d, ph: h, tz: 0, tx: -w / 2, rx: dcols / 8, ry: rows / 8 }
  ];
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3(1, 1, 1);
  const tr = tintColor ? tintColor.r : 1;
  const tg = tintColor ? tintColor.g : 1;
  const tb = tintColor ? tintColor.b : 1;
  const parts = planes.map((pl) => {
    const g = new THREE.PlaneGeometry(pl.pw, pl.ph);
    const uv = g.attributes.uv;
    const pAttr = g.attributes.position;
    const colsArr = new Float32Array(pAttr.count * 3);
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * pl.rx, uv.getY(i) * pl.ry);
      const localY = pAttr.getY(i);
      const ao = localY < 0 ? 0.72 : 1.0;
      colsArr[i * 3] = tr * ao;
      colsArr[i * 3 + 1] = tg * ao;
      colsArr[i * 3 + 2] = tb * ao;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colsArr, 3));
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), pl.rotY);
    m.compose(new THREE.Vector3(pl.tx, 0, pl.tz), q, s);
    g.applyMatrix4(m);
    g.applyMatrix4(matrix);
    return g;
  });
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  ensureUv12(merged);
  return merged;
}

/* ---------------- Mundo principal ---------------- */
export async function createWorld(scene, renderer, glowTex, pbr) {
  const aniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const mats = await createMaterials(pbr, aniso);
  let brickSet = null;
  try {
    brickSet = await pbr.loadPbrTextureSet('brick_pbr');
  } catch {}
  const charAssets = createCharacterAssets(aniso);
  const facades = createFacadeSystem(aniso, brickSet);
  const mirrorEcoMat = new THREE.MeshStandardMaterial({
    color: 0x9cb6cc,
    roughness: 0.08,
    metalness: 0.96,
    envMapIntensity: 1.45
  });

  // Max 1 dynamic DirectionalLight (HDRI IBL via PMREM handles ambient + bounce)
  const sun = new THREE.DirectionalLight(0xfff4df, 2.35);
  sun.position.set(-85, 130, 45);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 45;
  sun.shadow.camera.far = 225;
  sun.shadow.camera.left = -12;
  sun.shadow.camera.right = 12;
  sun.shadow.camera.top = 12;
  sun.shadow.camera.bottom = -12;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 4;
  skyCanvas.height = 256;
  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(950, 28, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })
  );
  sky.renderOrder = -2;
  scene.add(sky);

  const sunDisc = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xfffbe8,
      blending: THREE.AdditiveBlending,
      fog: false,
      depthWrite: false,
      transparent: true
    })
  );
  sunDisc.renderOrder = -1;
  scene.add(sunDisc);

  const starGeo = new THREE.BufferGeometry();
  const sp = [];
  for (let i = 0; i < 650; i++) {
    const th = Math.random() * Math.PI * 2;
    const ph = Math.random() * 1.32;
    const r = 880;
    sp.push(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th));
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xd8e2ff, size: 1.7, sizeAttenuation: false, fog: false })
  );
  scene.add(stars);

  const W_COUNT = 380;
  const wPos = new Float32Array(W_COUNT * 3);
  const wPhase = new Float32Array(W_COUNT);
  for (let i = 0; i < W_COUNT; i++) {
    wPos[i * 3] = (Math.random() - 0.5) * 34;
    wPos[i * 3 + 1] = -3 + Math.random() * 20;
    wPos[i * 3 + 2] = -20 + Math.random() * 30;
    wPhase[i] = Math.random() * Math.PI * 2;
  }
  const wGeo = new THREE.BufferGeometry();
  wGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3));
  const wMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.14, transparent: true, opacity: 0.78, depthWrite: false });
  const weatherPoints = new THREE.Points(wGeo, wMat);
  weatherPoints.visible = false;
  weatherPoints.frustumCulled = false;
  scene.add(weatherPoints);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200), mats.streetAsphalt);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = BASE;
  scene.add(ground);
  const groundPlainMat = new THREE.MeshStandardMaterial({ color: 0xbfc6cc, roughness: 0.94, metalness: 0.02 });

  // Instanced traffic (3 draw calls total instead of 42)
  const streetTraffic = new THREE.Group();
  scene.add(streetTraffic);
  const CAR_COUNT = 14;
  const carInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1.9, 1.1, 4.1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.36, metalness: 0.55 }),
    CAR_COUNT
  );
  const headInst = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(2.6, 2.6),
    new THREE.MeshBasicMaterial({ map: glowTex, color: 0xfff0c2, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
    CAR_COUNT
  );
  const tailInst = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(2.2, 2.2),
    new THREE.MeshBasicMaterial({ map: glowTex, color: 0xff3322, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
    CAR_COUNT
  );
  carInst.frustumCulled = false;
  headInst.frustumCulled = false;
  tailInst.frustumCulled = false;
  streetTraffic.add(carInst, headInst, tailInst);

  const cars = [];
  {
    const bodyColors = [0x303844, 0x7c8288, 0x22262c, 0x8a332b, 0xc8c4b8, 0x2c4b6e];
    const tmpCol = new THREE.Color();
    for (let i = 0; i < CAR_COUNT; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const laneZ = -15 - (i % 4) * 4.4;
      const x = (i - 7) * 28;
      cars.push({ x, y: -7.5, z: laneZ, dir, spd: 9 + (i % 5) * 2.6 });
      tmpCol.setHex(bodyColors[i % bodyColors.length]);
      carInst.setColorAt(i, tmpCol);
    }
    if (carInst.instanceColor) carInst.instanceColor.needsUpdate = true;
  }

  const mapGroup = new THREE.Group();
  scene.add(mapGroup);
  const cityGroup = new THREE.Group();
  scene.add(cityGroup);

  const roofMat = new THREE.MeshStandardMaterial({ color: 0x5d5953, roughness: 0.9, metalness: 0.05 });

  const state = {
    currentMap: MAPS[0],
    groundY: -7.5,
    palette: SKIES.day,
    skyKey: 'day',
    coverOcc: [],
    solidBoxes: [],
    walkSurfaces: [],
    climbables: [],
    hintPoints: [],
    tacticalMirrors: [],
    mirrorMeshes: [],
    buildings: [],
    cityMeshes: [],
    occluders: [],
    playerDecoy: null,
    onThunder: null,
    splatActive: false,
    mirrorMode: 'auto',
    mirrorActiveMode: 'RT'
  };

  let lightningTimer = 11;
  let lightningFlash = 0;
  let wClock = 0;
  let frameCounter = 0;
  let manualExposure = 1.0;
  let manualTemp = 0.0;
  let mirrorGoodSamples = 0;
  let mirrorBadSamples = 0;

  // Static batch accumulators for buildScenario
  let staticBuckets = new Map();
  let propBuckets = new Map();
  let contactShadowGeos = [];
  let coverOccGeos = [];

  function paintSky(p) {
    const g = skyCanvas.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, p.top);
    gr.addColorStop(0.28, p.mid);
    gr.addColorStop(0.48, p.bot);
    gr.addColorStop(0.54, p.fog);
    gr.addColorStop(1, p.fog);
    g.fillStyle = gr;
    g.fillRect(0, 0, 4, 256);
    skyTex.needsUpdate = true;
  }

  function applyFogForPalette(p, skyKey = state.skyKey) {
    if (state.splatActive) {
      scene.fog = null;
      return;
    }
    const baseCol = new THREE.Color(p.fog);
    const hdrCol = pbr.getHorizonColor(skyKey, p.fog);
    const blended = baseCol.clone().lerp(hdrCol, 0.45);
    const density = THREE.MathUtils.clamp(2.1 / Math.max(120, p.fogFar || 380), 0.0022, 0.0092);
    scene.fog = new THREE.FogExp2(blended, density);
  }

  function setExposureAndTemp(exposure = 1.0, temp = 0.0) {
    manualExposure = THREE.MathUtils.clamp(exposure, 0.45, 1.9);
    manualTemp = THREE.MathUtils.clamp(temp, -1.0, 1.0);
    pbr.setEnvironmentExposureScale(manualExposure);
    const p = state.palette;
    sun.intensity = (p.sunI ?? 2.0) * manualExposure;
    sun.color.set(p.sunC || '#fff4df');
    if (manualTemp > 0.01) {
      sun.color.lerp(new THREE.Color(0xffcfa0), manualTemp * 0.45);
    } else if (manualTemp < -0.01) {
      sun.color.lerp(new THREE.Color(0xb6d6ff), -manualTemp * 0.45);
    }
  }

  function applyPalette(p, skyKey = 'day') {
    state.palette = p;
    state.skyKey = skyKey;
    paintSky(p);
    stars.visible = !!p.stars && !state.splatActive;
    sun.position.set(p.sunPos[0], p.sunPos[1], p.sunPos[2]);
    setExposureAndTemp(manualExposure, manualTemp);
    pbr.applyEnvironment(skyKey).then(() => {
      if (state.skyKey === skyKey && !state.splatActive) {
        applyFogForPalette(p, skyKey);
      }
    });
    applyFogForPalette(p, skyKey);

    const spv = new THREE.Vector3(p.sunPos[0], p.sunPos[1], p.sunPos[2]).normalize().multiplyScalar(840);
    sunDisc.position.copy(spv);
    sunDisc.material.color.set(p.discColor);
    sunDisc.scale.set(p.discSize * 3.2, p.discSize * 3.2, 1);
    roofMat.color.set(p.roof);
    charAssets.M.interior.color.set(p.interior);

    if (p.groundFlat) {
      ground.material = groundPlainMat;
      groundPlainMat.color.set(p.groundColor || '#bfc6cc');
    } else {
      ground.material = mats.streetAsphalt;
      mats.streetAsphalt.color.set(p.groundTint || '#ffffff');
    }

    const wKind = p.weather || 'none';
    weatherPoints.visible = wKind !== 'none' && mapGroup.visible;
    if (wKind === 'snow') {
      wMat.color.set(0xedf4fc);
      wMat.size = 0.14;
      wMat.opacity = 0.82;
    } else if (wKind === 'rain') {
      wMat.color.set(0x9ec8e8);
      wMat.size = 0.085;
      wMat.opacity = 0.56;
    } else if (wKind === 'dust') {
      wMat.color.set(0xd9b382);
      wMat.size = 0.17;
      wMat.opacity = 0.42;
    }

    headInst.visible = !!p.streetLights;
    tailInst.visible = !!p.streetLights;
  }

  function clearMap() {
    state.tacticalMirrors.forEach((m) => m.rt.dispose());
    state.tacticalMirrors = [];
    state.mirrorMeshes = [];
    state.coverOcc = [];
    state.solidBoxes = [];
    state.walkSurfaces = [];
    state.climbables = [];
    state.hintPoints = [];
    state.playerDecoy = null;
    staticBuckets = new Map();
    propBuckets = new Map();
    contactShadowGeos = [];
    coverOccGeos = [];
    for (const ch of mapGroup.children.slice()) {
      ch.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
      });
      mapGroup.remove(ch);
    }
  }

  function pushStaticGeo(matKey, geo) {
    if (!staticBuckets.has(matKey)) staticBuckets.set(matKey, []);
    staticBuckets.get(matKey).push(geo);
  }

  function normalizeGeoForMerge(geo) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (g === geo) g = geo.clone();
    dequantizeGeometry(g);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      const n = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    }
    ensureUv12(g);
    for (const key of Object.keys(g.attributes)) {
      if (key !== 'position' && key !== 'normal' && key !== 'uv' && key !== 'uv1' && key !== 'uv2') {
        g.deleteAttribute(key);
      }
    }
    return g;
  }

  function pushContactShadowDecal(w, d, x, baseY, z) {
    if (baseY < -0.5) return;
    const decal = new THREE.PlaneGeometry(Math.max(0.45, w * 1.18), Math.max(0.45, d * 1.18));
    decal.rotateX(-Math.PI / 2);
    decal.translate(x, baseY + 0.018, z);
    contactShadowGeos.push(decal);
  }

  function addBox(w, h, d, x, y, z, matOrKey, opts = {}) {
    const matKey = typeof matOrKey === 'string' ? matOrKey : null;
    const mat = matKey ? (mats[matKey] || mats.concrete) : matOrKey;

    if (opts.solid !== false && !opts.ry) {
      state.solidBoxes.push({
        minX: x - w / 2, maxX: x + w / 2,
        minZ: z - d / 2, maxZ: z + d / 2,
        minY: y - h / 2, maxY: y + h / 2
      });
    }
    if (opts.walk) {
      state.walkSurfaces.push({
        minX: x - w / 2 - 0.05, maxX: x + w / 2 + 0.05,
        minZ: z - d / 2 - 0.05, maxZ: z + d / 2 + 0.05,
        topY: y + h / 2
      });
    }

    const m4 = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, opts.ry || 0, 0)),
      new THREE.Vector3(1, 1, 1)
    );

    if (opts.cover !== false) {
      const occ = new THREE.BoxGeometry(w, h, d);
      occ.applyMatrix4(m4);
      coverOccGeos.push(occ);
    }

    if (matKey && !opts.dynamic && !opts.ry) {
      pushStaticGeo(matKey, makeWorldUvBox(w, h, d, m4));
      return null;
    }

    const m = new THREE.Mesh(makeWorldUvBox(w, h, d, new THREE.Matrix4()), mat);
    m.position.set(x, y, z);
    if (opts.ry) m.rotation.y = opts.ry;
    m.castShadow = opts.castShadow !== false;
    m.receiveShadow = opts.receiveShadow !== false;
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    mapGroup.add(m);
    return m;
  }

  function addProp(slot, w, h, d, x, baseY, z, opts = {}) {
    let grp = null;
    const parts = !opts.dynamic ? pbr.extractPropParts(slot) : [];
    if (parts.length > 0) {
      const box = new THREE.Box3();
      for (const pt of parts) {
        pt.geometry.computeBoundingBox();
        if (pt.geometry.boundingBox) box.union(pt.geometry.boundingBox);
      }
      const size = box.getSize(new THREE.Vector3());
      const sx = w / Math.max(0.001, size.x);
      const sy = h / Math.max(0.001, size.y);
      const sz = d / Math.max(0.001, size.z);
      const scVec = opts.uniformScale
        ? new THREE.Vector3(Math.min(sx, sy, sz), Math.min(sx, sy, sz), Math.min(sx, sy, sz))
        : new THREE.Vector3(sx, sy, sz);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, opts.yaw || 0, 0));
      const m4 = new THREE.Matrix4().compose(new THREE.Vector3(x, baseY, z), q, scVec);
      for (const pt of parts) {
        const g = normalizeGeoForMerge(pt.geometry);
        g.applyMatrix4(m4);
        pt.geometry.dispose();
        const matKey = pt.material;
        if (!propBuckets.has(matKey)) propBuckets.set(matKey, []);
        propBuckets.get(matKey).push(g);
      }
    } else {
      grp = pbr.instantiatePropSync(slot, [w, h, d], {
        anchor: 'bottom',
        yaw: opts.yaw || 0,
        uniformScale: !!opts.uniformScale,
        castShadow: opts.castShadow !== false,
        receiveShadow: opts.receiveShadow !== false
      });
      grp.position.set(x, baseY, z);
      mapGroup.add(grp);
    }

    if (opts.contactShadow !== false) {
      pushContactShadowDecal(w, d, x, baseY, z);
    }

    if (opts.solid !== false) {
      state.solidBoxes.push({
        minX: x - w / 2, maxX: x + w / 2,
        minZ: z - d / 2, maxZ: z + d / 2,
        minY: baseY, maxY: baseY + h
      });
    }
    if (opts.walk) {
      state.walkSurfaces.push({
        minX: x - w / 2 - 0.05, maxX: x + w / 2 + 0.05,
        minZ: z - d / 2 - 0.05, maxZ: z + d / 2 + 0.05,
        topY: baseY + h
      });
    }
    if (opts.cover !== false) {
      const occ = new THREE.BoxGeometry(w, h, d);
      occ.translate(x, baseY + h / 2, z);
      coverOccGeos.push(occ);
    }
    return grp;
  }

  function addHintPoint(kind, title, x, y, z, radius = 0.42) {
    state.hintPoints.push({
      id: `${kind}_${state.hintPoints.length}`,
      kind,
      title,
      pos: new THREE.Vector3(x, y, z),
      radius
    });
  }

  function addClimbCrate(w, h, d, x, baseY, z, matKey, landDx = 0, landDz = 0, label = 'bloque', propSlot = null) {
    const slot =
      propSlot ||
      (matKey === 'brick' || matKey === 'sandstone' || matKey === 'scorchedBrick'
        ? 'concrete_barrier'
        : matKey === 'steel'
          ? 'utility_box'
          : 'military_crate');

    addProp(slot, w, h, d, x, baseY, z, { walk: true, solid: true, cover: true });
    addBox(w + 0.02, 0.028, d + 0.02, x, baseY + h + 0.015, z, 'hazard', { cover: false, solid: false });

    state.climbables.push({
      kind: 'ledge',
      label,
      minX: x - w / 2 - 0.52, maxX: x + w / 2 + 0.52,
      minZ: z - d / 2 - 0.52, maxZ: z + d / 2 + 0.52,
      baseY,
      topY: baseY + h + 0.03,
      landX: x + landDx,
      landZ: z + landDz
    });
    addHintPoint('crate', label || 'Bloque escalable', x, baseY + h + 0.34, z, 0.52);
  }

  function addLadder(x, z, baseY, topY, facingYaw, landX, landZ) {
    const h = topY - baseY;
    const grp = pbr.instantiatePropSync('ladder', [0.58, h + 0.35, 0.16], {
      anchor: 'bottom',
      yaw: facingYaw,
      castShadow: true,
      receiveShadow: true
    });
    grp.position.set(x, baseY, z);
    mapGroup.add(grp);

    state.climbables.push({
      kind: 'ladder',
      label: 'escalera',
      minX: x - 0.62, maxX: x + 0.62,
      minZ: z - 0.62, maxZ: z + 0.62,
      baseY,
      topY,
      landX,
      landZ
    });
    addHintPoint('ladder', 'Escalera', x, baseY + Math.min(1.45, h * 0.55), z, 0.52);
    return grp;
  }

  function addStairs(x, zStart, zEnd, w, baseY, topY, stepsCount) {
    const dz = (zEnd - zStart) / stepsCount;
    const dy = (topY - baseY) / stepsCount;
    for (let s = 0; s < stepsCount; s++) {
      const sy = baseY + dy * (s + 1);
      const sz = zStart + dz * (s + 0.5);
      addBox(w, sy - baseY, Math.abs(dz), x, baseY + (sy - baseY) / 2, sz, 'steel', { walk: true });
    }
    state.climbables.push({
      kind: 'ledge',
      label: 'escalera',
      minX: x - w / 2 - 0.4, maxX: x + w / 2 + 0.4,
      minZ: Math.min(zStart, zEnd) - 0.4, maxZ: Math.max(zStart, zEnd) + 0.4,
      baseY,
      topY,
      landX: x,
      landZ: zEnd + Math.sign(zEnd - zStart) * 0.45
    });
    addHintPoint('stairs', 'Escalera de acceso', x, baseY + 1.05, zStart + Math.sign(zEnd - zStart) * 0.35, 0.62);
  }

  function addTacticalMirror(x, y, z, yaw, pitch = 0.03) {
    const rt = new THREE.WebGLRenderTarget(256, 256, { depthBuffer: true });
    rt.texture.wrapS = THREE.RepeatWrapping;
    rt.texture.repeat.x = -1;
    rt.texture.offset.x = 1;
    rt.texture.minFilter = THREE.LinearFilter;
    rt.texture.magFilter = THREE.LinearFilter;
    rt.texture.colorSpace = THREE.SRGBColorSpace;

    const cam = new THREE.PerspectiveCamera(40, 0.5 / 0.38, 0.25, 950);
    const mGroup = new THREE.Group();
    mGroup.position.set(x, y, z);
    mGroup.rotation.order = 'YXZ';
    mGroup.rotation.set(pitch, yaw, 0);

    const glassMat = new THREE.MeshBasicMaterial({ map: rt.texture, fog: false });
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.36), glassMat);
    glass.position.z = 0.025;
    mGroup.add(glass);
    mapGroup.add(mGroup);

    mGroup.updateMatrixWorld(true);
    const baseMat = mGroup.matrixWorld.clone();

    const frameG = makeWorldUvBox(0.54, 0.42, 0.045, baseMat.clone());
    pushStaticGeo('mirrorFrame', frameG);

    const armOffset = new THREE.Matrix4().makeTranslation(yaw < 0 ? 0.28 : -0.28, 0, -0.04);
    const armG = makeWorldUvBox(0.24, 0.045, 0.045, baseMat.clone().multiply(armOffset));
    pushStaticGeo('mirrorFrame', armG);

    const hoodOffset = new THREE.Matrix4().makeTranslation(0, 0.215, 0.02);
    const hoodG = makeWorldUvBox(0.56, 0.03, 0.09, baseMat.clone().multiply(hoodOffset));
    pushStaticGeo('brass', hoodG);

    const normalWorld = new THREE.Vector3(0, 0, 1).applyQuaternion(mGroup.getWorldQuaternion(new THREE.Quaternion())).normalize();
    const worldPos = mGroup.getWorldPosition(new THREE.Vector3());
    cam.position.copy(worldPos).addScaledVector(normalWorld, 0.06);

    const sphere = new THREE.Sphere(worldPos.clone(), 0.42);
    state.mirrorMeshes.push(glass);
    state.tacticalMirrors.push({ rt, rtMat: glassMat, cam, glass, group: mGroup, normalWorld, worldPos, sphere });
    if (state.mirrorActiveMode === 'ECO') glass.material = mirrorEcoMat;
    addHintPoint('mirror', 'Espejo táctico', x, y + 0.34, z, 0.42);
  }

  function addPlayerDecoyRig(x, y, z) {
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.95, 8), mats.logWood);
    stick.position.y = -0.35;
    stick.castShadow = true;
    const helm = new THREE.Mesh(charAssets.G.helmet, charAssets.M.helmet);
    helm.position.set(0, 0.16, 0);
    helm.rotation.z = -0.15;
    helm.castShadow = true;
    grp.add(stick, helm);
    mapGroup.add(grp);
    state.playerDecoy = {
      grp,
      baseY: y,
      curOff: 0,
      raised: false,
      worldPos: new THREE.Vector3(x, y + 0.64, z)
    };
    addHintPoint('decoy', 'Casco señuelo', x, y + 0.52, z, 0.48);
    return state.playerDecoy;
  }

  function buildFrontParapetWithMurderHoles(halfW, frontZ, wallMatKey) {
    state.walkSurfaces.push({ minX: -halfW, maxX: halfW, minZ: frontZ - 0.1, maxZ: 9.8, topY: 0 });
    addBox(halfW * 2 + 0.4, 1.15, 0.32, 0, 0.575, 9.55, wallMatKey);
    addBox(0.32, 1.15, 11.9, -halfW - 0.15, 0.575, 3.7, wallMatKey);
    addBox(0.32, 1.15, 11.9, halfW + 0.15, 0.575, 3.7, wallMatKey);

    addBox(2.8, 1.08, 0.32, -halfW + 1.4, 0.54, frontZ, wallMatKey);
    addBox(1.5, 0.58, 0.32, -3.15, 0.79, frontZ, wallMatKey);
    addBox(1.5, 0.08, 0.34, -3.15, 0.04, frontZ, 'steel');
    addBox(2.1, 1.08, 0.32, -1.35, 0.54, frontZ, wallMatKey);
    addBox(1.4, 0.1, 0.12, 0.4, 1.04, frontZ, 'steel');
    for (let bx = -0.2; bx <= 1.01; bx += 0.3) {
      addBox(0.04, 1.02, 0.04, bx, 0.51, frontZ, 'steel', { cover: false, solid: false });
    }
    state.solidBoxes.push({ minX: -0.3, maxX: 1.1, minZ: frontZ - 0.16, maxZ: frontZ + 0.16, minY: 0, maxY: 1.1 });
    addBox(2.0, 1.08, 0.32, 2.1, 0.54, frontZ, wallMatKey);
    addBox(1.5, 0.58, 0.32, 3.85, 0.79, frontZ, wallMatKey);
    addBox(1.5, 0.08, 0.34, 3.85, 0.04, frontZ, 'steel');
    const remW = Math.max(1.6, halfW - 4.6);
    addBox(remW, 1.08, 0.32, 4.6 + remW / 2, 0.54, frontZ, wallMatKey);
    addHintPoint('loophole', 'Tronera baja', -3.15, 0.92, frontZ + 0.24, 0.55);
    addHintPoint('loophole', 'Tronera baja', 3.85, 0.92, frontZ + 0.24, 0.55);
  }

  function commitStaticBatch() {
    for (const [matKey, geos] of staticBuckets.entries()) {
      if (!geos.length) continue;
      const merged = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, mats[matKey] || mats.concrete);
      mesh.castShadow = matKey !== 'mirrorFrame' && matKey !== 'brass';
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      mapGroup.add(mesh);
    }
    staticBuckets.clear();

    for (const [mat, geos] of propBuckets.entries()) {
      if (!geos.length || !mat) continue;
      const merged = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      mapGroup.add(mesh);
    }
    propBuckets.clear();

    if (contactShadowGeos.length) {
      const mergedCS = mergeGeometries(contactShadowGeos, false);
      contactShadowGeos.forEach((g) => g.dispose());
      contactShadowGeos = [];
      if (mergedCS) {
        const csMesh = new THREE.Mesh(mergedCS, charAssets.M.contactShadow);
        csMesh.renderOrder = 1;
        csMesh.matrixAutoUpdate = false;
        csMesh.updateMatrix();
        mapGroup.add(csMesh);
      }
    }

    if (coverOccGeos.length) {
      const mergedOcc = mergeGeometries(coverOccGeos, false);
      coverOccGeos.forEach((g) => g.dispose());
      coverOccGeos = [];
      if (mergedOcc) {
        const occMesh = new THREE.Mesh(mergedOcc, mats.colliderHit);
        occMesh.matrixAutoUpdate = false;
        occMesh.updateMatrix();
        mapGroup.add(occMesh);
        state.coverOcc.push(occMesh);
      }
    }
  }

  function addBaseSlab(w, d, slabH, cz, plinthMat, floorMat) {
    const gy = state.groundY;
    addBox(w - 0.2, slabH, d - 0.2, 0, -slabH / 2, cz, floorMat, { solid: false });
    const plinthH = Math.max(0.35, -gy - slabH);
    addBox(w, plinthH, d, 0, -slabH - plinthH / 2, cz, plinthMat, { walk: false, castShadow: false });
  }

  function addSpawnShelter(sx, sz, wallMatKey, roofMatKey, openSide = 1) {
    // Full head-to-toe L-baffled shelter room with a 2.2m unobstructed side doorway
    addBox(3.4, 2.45, 0.32, sx, 1.225, sz - 1.4, wallMatKey);
    addBox(0.32, 2.45, 3.0, sx - openSide * 1.56, 1.225, sz, wallMatKey);
    addBox(3.4, 2.45, 0.32, sx, 1.225, sz + 1.4, wallMatKey);
    addBox(0.32, 2.45, 0.56, sx + openSide * 1.56, 1.225, sz - 1.12, wallMatKey);
    addBox(3.6, 0.2, 3.2, sx, 2.55, sz, roofMatKey, { walk: false });
    addTacticalMirror(sx + openSide * 1.66, 1.42, sz - 0.92, -0.52 * openSide);
  }

  const mapHelpers = {
    BASE, mats, pbr, mapGroup, cityGroup, charAssets, state, makeWorldUvBox,
    addBox, addBaseSlab, addSpawnShelter, addProp, addHintPoint, addClimbCrate, addLadder, addStairs,
    addTacticalMirror, addPlayerDecoyRig, buildFrontParapetWithMurderHoles
  };

  function buildScenario(mapId) {
    const mDef = getMapDef(mapId);
    state.currentMap = mDef;
    state.groundY = mDef.groundY ?? -7.5;
    ground.position.y = state.groundY;
    clearMap();

    streetTraffic.visible = !mDef.noTraffic && mapGroup.visible && !state.splatActive;

    const custom = CUSTOM_MAPS.get(mapId);
    if (custom) {
      custom.builder.buildScenario(mapHelpers);
      commitStaticBatch();
      mapGroup.updateMatrixWorld(true);
      syncOccluders();
      return;
    }

    const frontZ = -2.15;

    if (mDef.id === 'terraza') {
      addBaseSlab(15.4, 12.2, 0.16, 3.7, 'concreteDark', 'deck');
      buildFrontParapetWithMurderHoles(7.5, frontZ, 'concrete');
      addSpawnShelter(4.8, 4.6, 'brick', 'concreteDark', -1);

      addBox(1.18, 2.25, 0.44, -1.65, 1.125, -1.35, 'concrete');
      addBox(1.26, 0.12, 0.5, -1.65, 2.28, -1.35, 'steel');
      addBox(1.18, 2.25, 0.44, 1.85, 1.125, -1.35, 'concrete');
      addBox(1.26, 0.12, 0.5, 1.85, 2.28, -1.35, 'steel');
      addProp('sandbag', 1.45, 0.34, 0.42, -1.35, 1.08, -2.12);
      addProp('sandbag', 1.45, 0.34, 0.42, 2.1, 1.08, -2.12);

      addBox(0.42, 2.1, 1.8, -4.6, 1.05, -0.6, 'brick');
      addBox(2.4, 0.72, 0.9, 5.2, 0.98, -0.5, 'steelLight');
      addBox(0.18, 0.62, 0.18, 4.15, 0.31, -0.5, 'steel');
      addBox(0.18, 0.62, 0.18, 6.25, 0.31, -0.5, 'steel');

      addProp('sandbag', 1.8, 1.05, 0.58, -3.4, 0, 1.8);
      addClimbCrate(1.15, 0.85, 1.15, 0.2, 0, 2.5, 'crate', 0, 0, 'caja táctica', 'military_crate');
      addProp('wooden_crate', 0.95, 1.35, 0.95, 2.3, 0, 1.7);
      addProp('ammo_box', 0.65, 0.45, 0.45, 1.4, 0, 2.1, { yaw: 0.4 });

      const platX = -1.6, platZ = 5.8, platY = 2.4;
      addBox(0.28, platY, 0.28, platX - 1.7, platY / 2, platZ - 1.3, 'steel');
      addBox(0.28, platY, 0.28, platX + 1.7, platY / 2, platZ - 1.3, 'steel');
      addBox(0.28, platY, 0.28, platX - 1.7, platY / 2, platZ + 1.3, 'steel');
      addBox(0.28, platY, 0.28, platX + 1.7, platY / 2, platZ + 1.3, 'steel');
      addBox(3.8, 0.22, 3.0, platX, platY - 0.11, platZ, 'steel', { walk: true });
      addProp('sandbag', 1.5, 0.98, 0.36, platX - 1.05, platY, platZ - 1.4);
      addBox(1.1, 1.02, 0.32, platX + 1.25, platY + 0.51, platZ - 1.4, 'steel');
      addProp('propane_tank', 1.65, 2.0, 1.65, platX - 0.7, platY, platZ + 0.55);

      addLadder(platX + 1.98, platZ - 0.2, 0, platY, -Math.PI / 2, platX + 1.15, platZ - 0.2);
      addClimbCrate(1.2, 0.8, 1.2, platX - 2.6, 0, platZ - 1.8, 'crate', 0, 0, 'caja baja', 'wooden_crate');
      addClimbCrate(1.2, 1.6, 1.2, platX - 2.6, 0, platZ - 0.5, 'crate', 0.8, 0, 'caja alta', 'military_crate');

      addTacticalMirror(-0.92, 1.45, -1.12, -0.56);
      addTacticalMirror(1.12, 1.45, -1.12, 0.56);
      addTacticalMirror(-4.25, 1.38, -0.35, -0.45);
      addPlayerDecoyRig(0.45, 0.82, frontZ + 0.32);
    } else if (mDef.id === 'obra') {
      addBaseSlab(16.2, 12.6, 0.16, 3.8, 'concrete', 'concreteDark');
      buildFrontParapetWithMurderHoles(7.8, frontZ, 'orangeBarrier');
      addSpawnShelter(5.0, 5.2, 'concrete', 'rust', -1);

      addBox(0.95, 2.8, 0.95, -2.4, 1.4, -1.1, 'concrete');
      addBox(0.95, 2.8, 0.95, 2.3, 1.4, -1.1, 'concrete');
      addProp('concrete_barrier', 1.6, 1.15, 0.95, -0.1, 0, -1.15);
      addBox(3.2, 0.55, 0.45, 5.1, 0.86, -0.9, 'rust');
      addBox(0.35, 0.58, 0.45, 3.65, 0.29, -0.9, 'concrete');
      addBox(0.35, 0.58, 0.45, 6.55, 0.29, -0.9, 'concrete');

      const sx = -4.5, sz = 3.2;
      addBox(3.4, 0.16, 2.6, sx, 1.4 - 0.08, sz, 'crate', { walk: true });
      addBox(1.6, 1.0, 0.25, sx - 0.8, 1.4 + 0.5, sz - 1.25, 'orangeBarrier');
      addStairs(sx + 2.35, sz + 1.8, sz - 0.4, 1.15, 0, 1.4, 5);
      addBox(2.8, 0.16, 2.2, sx - 0.2, 2.8 - 0.08, sz + 0.2, 'crate', { walk: true });
      addProp('sandbag', 1.5, 0.96, 0.34, sx - 0.7, 2.8, sz - 0.82);
      addBox(0.9, 1.85, 0.24, sx + 0.75, 2.8 + 0.92, sz - 0.82, 'steel');
      for (const dx of [-1.6, 1.4]) {
        for (const dz of [-1.2, 1.2]) {
          addBox(0.12, 3.8, 0.12, sx + dx, 1.9, sz + dz, 'hazard');
        }
      }
      addLadder(sx + 1.32, sz + 0.3, 1.4, 2.8, -Math.PI / 2, sx + 0.6, sz + 0.3);
      addLadder(sx - 1.72, sz + 0.4, 0, 2.8, Math.PI / 2, sx - 0.8, sz + 0.4);

      addClimbCrate(1.35, 0.9, 1.35, 0.75, 0, 2.5, 'crate', 0, 0, 'pallet bajo', 'wooden_crate');
      addClimbCrate(1.45, 1.7, 1.45, 0.75, 0, 4.0, 'crate', 0, 0, 'pallet alto', 'military_crate');
      addProp('sandbag', 1.2, 0.85, 0.35, 0.75, 1.7, 3.35);

      addTacticalMirror(-1.75, 1.45, -0.92, -0.55);
      addTacticalMirror(1.65, 1.45, -0.92, 0.55);
      addTacticalMirror(sx + 0.35, 1.4 + 1.38, sz - 1.05, -0.48);
      addPlayerDecoyRig(0.45, 0.82, frontZ + 0.32);
    } else if (mDef.id === 'puerto') {
      addBaseSlab(17.0, 12.6, 0.18, 3.8, 'concreteDark', 'deck');
      const canal = new THREE.Mesh(new THREE.PlaneGeometry(900, 38), mats.water);
      canal.rotation.x = -Math.PI / 2;
      canal.position.set(0, state.groundY + 0.32, -20.5);
      mapGroup.add(canal);
      buildFrontParapetWithMurderHoles(8.2, frontZ, 'concreteDark');
      addSpawnShelter(-5.2, 6.0, 'contRed', 'steel', 1);

      // Mooring bollards along the dock edge
      for (const bx of [-6.8, -2.6, 2.8, 6.8]) {
        addBox(0.32, 0.52, 0.32, bx, 0.26, -1.85, 'rust');
      }

      const c1x = -4.6, c1z = 1.4, c1h = 2.55;
      addBox(2.4, c1h, 3.6, c1x, c1h / 2, c1z, 'contOlive', { walk: true });
      addProp('sandbag', 1.5, 0.92, 0.36, c1x + 0.35, c1h, c1z - 1.62);
      addLadder(c1x + 1.32, c1z + 0.3, 0, c1h, -Math.PI / 2, c1x + 0.4, c1z + 0.3);

      const c2x = 4.8, c2z = 4.2, c2h = 2.55;
      addBox(2.5, c2h, 5.2, c2x, c2h / 2, c2z, 'contBlue', { walk: true });
      addBox(1.4, 0.95, 0.34, c2x - 0.35, c2h + 0.475, c2z - 2.42, 'steel');
      addClimbCrate(1.3, 0.88, 1.3, c2x - 1.95, 0, c2z + 1.2, 'crate', 0, 0, 'carga 1', 'wooden_crate');
      addClimbCrate(1.3, 1.75, 1.3, c2x - 1.95, 0, c2z - 0.2, 'crate', 1.1, 0, 'carga 2', 'military_crate');

      addBox(1.25, 2.2, 0.5, -1.55, 1.1, -1.25, 'brick');
      addBox(1.25, 2.2, 0.5, 1.65, 1.1, -1.25, 'brick');
      addBox(2.2, 0.65, 0.65, 0.05, 0.95, -0.45, 'rust');
      addBox(0.22, 0.62, 0.4, -0.95, 0.31, -0.45, 'steel');
      addBox(0.22, 0.62, 0.4, 1.05, 0.31, -0.45, 'steel');
      addClimbCrate(1.2, 1.05, 1.2, 1.3, 0, 2.1, 'crate', 0, 0, 'cajón de muelle', 'military_crate');
      addProp('barrel', 0.85, 1.05, 0.85, -2.1, 0, 2.2);

      addTacticalMirror(-0.78, 1.45, -1.05, -0.56);
      addTacticalMirror(0.88, 1.45, -1.05, 0.56);
      addTacticalMirror(c1x + 1.34, 1.42, c1z - 1.55, -0.48);
      addPlayerDecoyRig(0.45, 0.82, frontZ + 0.32);
    } else {
      addBaseSlab(16.6, 12.8, 0.18, 3.9, 'concrete', 'asphaltDeck');
      buildFrontParapetWithMurderHoles(8.0, frontZ, 'concrete');
      addSpawnShelter(-4.9, 6.6, 'concreteDark', 'steelLight', 1);

      addBox(1.2, 2.25, 0.48, -1.75, 1.125, -1.25, 'concreteDark');
      addBox(1.2, 2.25, 0.48, 1.95, 1.125, -1.25, 'concreteDark');
      addProp('concrete_barrier', 2.2, 1.05, 0.6, -4.8, 0, -0.6);

      const vx = -2.9, vz = 2.4;
      for (const [wx, wz] of [[-1.0, -1.4], [1.0, -1.4], [-1.0, 1.3], [1.0, 1.3]]) {
        addBox(0.38, 0.62, 0.68, vx + wx, 0.31, vz + wz, 'tire');
      }
      addBox(2.15, 1.36, 3.4, vx, 0.54 + 0.68, vz + 0.3, 'vanBody', { walk: true });
      pushContactShadowDecal(2.75, 4.4, vx, 0, vz + 0.1);
      addClimbCrate(2.05, 0.56, 1.25, vx, 0.52, vz - 1.95, 'steel', 0, 1.2, 'capot', 'utility_box');
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.55, 0.12), mats.vanGlass);
      windshield.position.set(vx, 1.52, vz - 1.38);
      windshield.rotation.x = -0.35;
      mapGroup.add(windshield);
      state.climbables.push({
        kind: 'ledge',
        label: 'techo camioneta',
        minX: vx - 1.45, maxX: vx + 1.45, minZ: vz - 2.7, maxZ: vz + 2.2,
        baseY: 0,
        topY: 1.9,
        landX: vx,
        landZ: vz + 0.3
      });
      addHintPoint('crate', 'Techo camioneta', vx, 2.05, vz + 0.3, 0.65);

      const gx = 3.6, gz = 5.0, gy = 3.0;
      addBox(0.36, gy + 1.2, 0.36, gx - 2.3, (gy + 1.2) / 2, gz, 'steel');
      addBox(0.36, gy + 1.2, 0.36, gx + 2.3, (gy + 1.2) / 2, gz, 'steel');
      addBox(5.2, 0.22, 2.2, gx, gy - 0.11, gz, 'steelLight', { walk: true });
      const signMat = new THREE.MeshStandardMaterial({ color: 0x185c3b, roughness: 0.55, metalness: 0.25, vertexColors: true });
      addBox(2.6, 1.15, 0.12, gx - 0.4, gy + 0.58, gz - 1.05, signMat);
      addProp('sandbag', 1.1, 0.95, 0.34, gx + 1.75, gy, gz - 1.0);
      addLadder(gx - 2.52, gz, 0, gy, Math.PI / 2, gx - 1.6, gz);

      addClimbCrate(1.25, 0.95, 1.25, 1.1, 0, 2.0, 'crate', 0, 0, 'caja vial', 'military_crate');
      addProp('sandbag', 1.6, 1.05, 0.45, 4.9, 0, 1.2);

      addTacticalMirror(-1.02, 1.45, -1.02, -0.56);
      addTacticalMirror(1.22, 1.45, -1.02, 0.56);
      addTacticalMirror(vx + 1.28, 1.38, vz - 1.2, -0.46);
      addPlayerDecoyRig(0.45, 0.82, frontZ + 0.32);
    }

    commitStaticBatch();
    mapGroup.updateMatrixWorld(true);
    syncOccluders();
  }

  function clearCity() {
    for (const m of cityGroup.children.slice()) {
      m.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const arr = Array.isArray(o.material) ? o.material : [o.material];
          arr.forEach((mt) => {
            if (!facades.sharedMats.includes(mt) && mt !== roofMat && mt !== mats.concrete && mt !== mats.oliveSteel && mt !== mats.rust && mt !== mats.snow) {
              // keep template materials from pbr intact
            }
          });
        }
      });
      cityGroup.remove(m);
    }
    state.buildings = [];
    state.cityMeshes = [];
  }

  function buildCity(seed, p) {
    clearCity();
    const preset = state.currentMap.cityPreset;
    const gy = state.groundY;
    const mapSalt = (MAPS.findIndex((m) => m.id === state.currentMap.id) + 1) * 313 + state.currentMap.id.charCodeAt(0) * 19;
    const rng = mulberry(seed * 7919 + 17 + mapSalt);
    facades.paint(p, rng, state.currentMap.archStyle || '');

    const wallBuckets = Array.from({ length: 6 }, () => []);
    const roofBucket = [];
    const extraByMat = new Map();
    const _eM4 = new THREE.Matrix4();
    const _ePos = new THREE.Vector3();
    const _eQuat = new THREE.Quaternion();
    const _eEuler = new THREE.Euler();
    const _eScale = new THREE.Vector3(1, 1, 1);

    function pushExtraBox(mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
      _eEuler.set(rx, ry, rz);
      _eQuat.setFromEuler(_eEuler);
      _ePos.set(x, y, z);
      _eM4.compose(_ePos, _eQuat, _eScale);
      const g = makeWorldUvBox(w, h, d, _eM4);
      if (!extraByMat.has(mat)) extraByMat.set(mat, []);
      extraByMat.get(mat).push(g);
    }

    const lookDummy = new THREE.Object3D();
    const _tint = new THREE.Color();

    function enqueueBuilding(x, z, cols, dcols, rows, styleIdx, active, opts = {}) {
      const w = cols * 3.05;
      const d = dcols * 3.05;
      const h = rows * 3.55;
      const y = gy + h / 2;

      lookDummy.position.set(x, y, z);
      if (opts.fixedYaw !== undefined) {
        lookDummy.rotation.set(0, opts.fixedYaw, 0);
      } else {
        lookDummy.lookAt(0, y, 0);
      }
      lookDummy.updateMatrix();
      const matW = lookDummy.matrix.clone();

      const shade = 0.88 + rng() * 0.18;
      _tint.setRGB(
        shade * (0.95 + rng() * 0.08),
        shade * (0.95 + rng() * 0.08),
        shade * (0.94 + rng() * 0.09)
      );
      wallBuckets[styleIdx % 6].push(buildFacadeWallGeo(w, h, d, cols, dcols, rows, matW, _tint));

      const crown = new THREE.BoxGeometry(w + 0.5, 0.55, d + 0.5);
      crown.translate(0, h / 2 + 0.25, 0);
      crown.applyMatrix4(matW);
      roofBucket.push(crown);

      if (opts.sawtooth) {
        // Sawtooth industrial factory shed roof teeth
        const teeth = Math.max(2, Math.round(cols / 2));
        const tw = (w - 0.4) / teeth;
        for (let t = 0; t < teeth; t++) {
          const lx = -w / 2 + 0.2 + (t + 0.5) * tw;
          const tooth = new THREE.BoxGeometry(tw * 0.92, 2.2, d - 0.4);
          tooth.rotateZ(0.28);
          tooth.translate(lx, h / 2 + 1.05, 0);
          tooth.applyMatrix4(matW);
          roofBucket.push(tooth);
        }
      } else if (!opts.noHut && rows >= 4 && rng() < 0.55) {
        const hutW = 2.2 + rng() * 2.5;
        const hutH = 2.0 + rng() * 1.8;
        const hut = new THREE.BoxGeometry(hutW, hutH, hutW);
        hut.translate((rng() - 0.5) * (w * 0.4), h / 2 + hutH / 2 + 0.4, (rng() - 0.5) * (d * 0.3));
        hut.applyMatrix4(matW);
        roofBucket.push(hut);
      }

      if (active) {
        state.buildings.push({
          w, d, h, cols, rows,
          dist: Math.hypot(x, z),
          matrixWorld: matW,
          occupied: new Set()
        });
      }
      return { w, d, h };
    }

    const placed = [];

    // 1. Hero Factory Complex right across the harbor canal in Puerto y Fábrica
    if (preset === 'harbor') {
      const factoryWings = [
        { x: -31, z: -48, cols: 6, dcols: 4, rows: 3, style: 0 },
        { x: -12, z: -45, cols: 6, dcols: 5, rows: 4, style: 1 },
        { x: 9, z: -46, cols: 7, dcols: 5, rows: 4, style: 2 },
        { x: 30, z: -49, cols: 6, dcols: 4, rows: 3, style: 3 }
      ];
      for (const fw of factoryWings) {
        enqueueBuilding(fw.x, fw.z, fw.cols, fw.dcols, fw.rows, fw.style, true, { sawtooth: true, fixedYaw: 0 });
        placed.push({ x: fw.x, z: fw.z, r: Math.max(fw.cols, fw.dcols) * 3.05 * 0.72 });
      }
      // Opposite concrete quay wall along z = -39.5
      pushExtraBox(mats.concreteDark, 150, 2.4, 5.5, 0, gy + 1.0, -39.5);
      // Overhead steel pipe bridges connecting the factory halls
      pushExtraBox(mats.rust, 14, 1.3, 1.5, -21.5, gy + 9.2, -46.5);
      pushExtraBox(mats.steel, 14, 1.3, 1.5, -1.5, gy + 10.6, -45.5);
      pushExtraBox(mats.rust, 14, 1.3, 1.5, 19.5, gy + 9.2, -47.5);

      // 3 Towering Factory Smokestacks (28m, 35m, 26m)
      for (const [sx, sz, sh] of [[-21, -56, 29], [-2, -59, 36], [21, -55, 27]]) {
        pushExtraBox(mats.brick, 3.8, 7.0, 3.8, sx, gy + 3.5, sz);
        pushExtraBox(mats.brick, 2.5, sh - 7, 2.5, sx, gy + 7 + (sh - 7) / 2, sz);
        pushExtraBox(mats.rust, 2.9, 1.2, 2.9, sx, gy + sh - 1.4, sz);
        pushExtraBox(mats.concreteDark, 2.8, 0.9, 2.8, sx, gy + sh + 0.3, sz);
      }

      // 2 Giant Port Gantry Cranes + stacked quay containers
      for (const [cx, cz] of [[-24, -38.2], [23, -38.5]]) {
        pushExtraBox(mats.orangeBarrier, 0.85, 19.5, 0.85, cx - 3.6, gy + 9.75, cz - 2.2);
        pushExtraBox(mats.orangeBarrier, 0.85, 19.5, 0.85, cx + 3.6, gy + 9.75, cz - 2.2);
        pushExtraBox(mats.orangeBarrier, 0.85, 19.5, 0.85, cx - 3.6, gy + 9.75, cz + 2.2);
        pushExtraBox(mats.orangeBarrier, 0.85, 19.5, 0.85, cx + 3.6, gy + 9.75, cz + 2.2);
        pushExtraBox(mats.hazard, 8.6, 1.2, 5.4, cx, gy + 19.6, cz);
        pushExtraBox(mats.orangeBarrier, 2.2, 1.35, 22.0, cx, gy + 20.6, cz + 4.5);
        pushExtraBox(mats.steel, 2.6, 2.1, 3.0, cx, gy + 18.2, cz + 1.5);
      }
      pushExtraBox(mats.contRed, 6.2, 2.6, 2.6, -13, gy + 3.5, -38.5);
      pushExtraBox(mats.contBlue, 6.2, 2.6, 2.6, -13, gy + 6.1, -38.5);
      pushExtraBox(mats.contOlive, 6.2, 2.6, 2.6, 11, gy + 3.5, -38.5);

      // Industrial Silo Battery (GLB propane tanks scaled along factory wharf)
      for (const tx of [-41, -37.2, 39, 42.8]) {
        const silo = pbr.instantiatePropSync('propane_tank', [3.2, 6.8, 3.2], { anchor: 'bottom', castShadow: false, receiveShadow: true });
        silo.position.set(tx, gy + 2.1, -41.5);
        cityGroup.add(silo);
      }
    } else if (preset === 'canyon') {
      // Obra en Altura: 2 Yellow/Orange Tower Cranes + 2 Open Concrete Building Skeletons
      for (const [cx, cz, ch, jibDir] of [[-17, -34, 35, 1], [19, -44, 41, -1]]) {
        pushExtraBox(mats.hazard, 1.35, ch, 1.35, cx, gy + ch / 2, cz);
        pushExtraBox(mats.orangeBarrier, 2.4, 2.2, 2.4, cx, gy + ch - 2.2, cz);
        pushExtraBox(mats.hazard, 25.0, 1.15, 1.2, cx + jibDir * 7.5, gy + ch + 0.5, cz);
        pushExtraBox(mats.concreteDark, 3.2, 2.0, 1.8, cx - jibDir * 4.6, gy + ch - 0.5, cz);
        pushExtraBox(mats.steel, 0.16, 9.0, 0.16, cx + jibDir * 15.5, gy + ch - 4.2, cz);
        pushExtraBox(mats.rust, 4.6, 0.65, 0.65, cx + jibDir * 15.5, gy + ch - 8.8, cz);
      }
      // Half-built concrete structural skeleton right across the yard
      for (const [sx, sz, floors] of [[-9.5, -26, 4], [10.5, -29, 5]]) {
        for (let f = 1; f <= floors; f++) {
          const fy = gy + f * 3.4;
          pushExtraBox(mats.concrete, 9.2, 0.34, 7.2, sx, fy, sz);
          pushExtraBox(mats.orangeBarrier, 9.0, 0.9, 0.14, sx, fy + 0.55, sz + 3.5);
        }
        for (const dx of [-4.2, 0, 4.2]) {
          for (const dz of [-3.2, 3.2]) {
            pushExtraBox(mats.concreteDark, 0.52, floors * 3.4, 0.52, sx + dx, gy + (floors * 3.4) / 2, sz + dz);
          }
        }
        placed.push({ x: sx, z: sz, r: 7.5 });
      }
      // Construction yard props below
      for (const [px, pz, slot] of [[-4.5, -12, 'concrete_barrier'], [3.8, -13, 'wooden_crate'], [-1.2, -14.5, 'barrel']]) {
        const pr = pbr.instantiatePropSync(slot, [1.8, 1.2, 1.2], { anchor: 'bottom', castShadow: false });
        pr.position.set(px, gy, pz);
        cityGroup.add(pr);
      }
    } else if (preset === 'viaduct') {
      // Autopista Cortada: Broken girder chasm (-2.2..-19) + continuing elevated highway (-20..-145)
      for (const bx of [-5.8, -2.1, 2.1, 5.8]) {
        pushExtraBox(mats.rust, 0.45, 0.75, 4.6, bx, -0.55, -4.4);
        pushExtraBox(mats.rust, 0.45, 0.75, 3.8, bx, -0.62, -18.2, 0.08, 0, 0);
      }
      // Continuing elevated highway deck & piers
      pushExtraBox(mats.asphaltDeck, 15.6, 0.65, 124, 0, -0.42, -82);
      pushExtraBox(mats.concrete, 0.55, 1.05, 124, -7.6, 0.35, -82);
      pushExtraBox(mats.concrete, 0.55, 1.05, 124, 7.6, 0.35, -82);
      pushExtraBox(mats.hazard, 0.35, 0.08, 120, 0, -0.06, -82);
      const pierH = Math.max(2.0, -gy - 0.65);
      for (let pz = -24; pz >= -134; pz -= 22) {
        pushExtraBox(mats.concreteDark, 1.6, pierH, 1.8, -5.2, -0.65 - pierH / 2, pz);
        pushExtraBox(mats.concreteDark, 1.6, pierH, 1.8, 5.2, -0.65 - pierH / 2, pz);
        pushExtraBox(mats.concrete, 13.6, 0.85, 2.0, 0, -0.95, pz);
      }
      // 2 Green Overhead Highway Sign Portals
      const portalSignMat = new THREE.MeshStandardMaterial({ color: 0x165a3a, roughness: 0.5, metalness: 0.22, vertexColors: true });
      for (const gz of [-29, -64]) {
        pushExtraBox(mats.steelLight, 0.42, 6.2, 0.42, -8.1, 3.0, gz);
        pushExtraBox(mats.steelLight, 0.42, 6.2, 0.42, 8.1, 3.0, gz);
        pushExtraBox(mats.steelLight, 17.0, 0.45, 0.45, 0, 5.9, gz);
        pushExtraBox(portalSignMat, 10.5, 2.1, 0.18, 0, 5.5, gz + 0.25);
      }
    }

    let tries = 0;
    const targetCount =
      preset === 'arctic_forest' ? 14 :
      preset === 'harbor' ? 20 :
      preset === 'desert_town' ? 22 : 25;

    while (state.buildings.length < targetCount && tries < 950) {
      tries++;
      const spread = preset === 'viaduct' ? 2.15 : preset === 'arctic_forest' ? 1.55 : 1.9;
      const ang = (rng() * 2 - 1) * spread;
      const minD =
        preset === 'harbor' ? 48 :
        preset === 'arctic_forest' ? 26 :
        preset === 'desert_town' ? 28 :
        preset === 'canyon' ? 32 :
        preset === 'stalingrad_plaza' ? 38 : 34;
      const spanD = preset === 'arctic_forest' ? 72 : preset === 'desert_town' ? 85 : 110;
      const dist = minD + rng() * spanD;
      const x = Math.sin(ang) * dist;
      const z = -Math.cos(ang) * dist;
      if (z > -16) continue;
      if (preset === 'stalingrad_plaza' && Math.abs(x) < 18 && z > -50) continue;
      if (preset === 'viaduct' && Math.abs(x) < 13.5 && z > -145) continue;
      if (preset === 'harbor' && Math.abs(x) < 42 && z > -60) continue;

      const cols =
        preset === 'arctic_forest' ? 3 + Math.floor(rng() * 2) :
        preset === 'harbor' ? 5 + Math.floor(rng() * 5) :
        4 + Math.floor(rng() * 4);
      const dcols = preset === 'arctic_forest' ? 3 + Math.floor(rng() * 2) : 4 + Math.floor(rng() * 3);
      const rad = Math.max(cols, dcols) * 3.05 * 0.72;
      if (placed.some((p0) => Math.hypot(p0.x - x, p0.z - z) < p0.r + rad + 4.2)) continue;

      let rows;
      if (preset === 'arctic_forest') rows = 2 + Math.floor(rng() * 2); // 2-3 story timber cabins/outposts
      else if (preset === 'harbor') rows = 3 + Math.floor(rng() * 3); // 3-5 story industrial halls
      else if (preset === 'desert_town') rows = 2 + Math.floor(rng() * 3); // 2-4 story adobe compounds
      else if (preset === 'stalingrad_plaza') rows = 3 + Math.floor(rng() * 3); // 3-5 story 1940s brick blocks
      else if (preset === 'viaduct') rows = 3 + Math.floor(rng() * 4); // 3-6 story highway warehouses
      else if (preset === 'canyon') rows = 4 + Math.floor(rng() * 5); // 4-8 story construction zone
      else if (preset === 'noir_towers') rows = 10 + Math.floor(rng() * 10); // 10-19 story neon skyscrapers
      else rows = 4 + Math.floor(rng() * 6); // 4-9 story downtown buildings

      const styleIdx = Math.floor(rng() * 6);
      enqueueBuilding(x, z, cols, dcols, rows, styleIdx, true, {
        sawtooth: preset === 'harbor' && rng() < 0.65,
        noHut: preset === 'arctic_forest'
      });
      placed.push({ x, z, r: rad });
    }

    const bgCount = preset === 'arctic_forest' ? 16 : 28;
    for (let i = 0; i < bgCount; i++) {
      const ang = (i / bgCount) * Math.PI * 2 + rng() * 0.08;
      const dist = preset === 'arctic_forest' ? 155 + rng() * 65 : 215 + rng() * 85;
      const bgRows =
        preset === 'arctic_forest' ? 2 + Math.floor(rng() * 2) :
        preset === 'harbor' || preset === 'desert_town' || preset === 'stalingrad_plaza' ? 3 + Math.floor(rng() * 3) :
        preset === 'noir_towers' ? 12 + Math.floor(rng() * 14) :
        6 + Math.floor(rng() * 8);
      enqueueBuilding(
        Math.sin(ang) * dist,
        -Math.cos(ang) * dist,
        5 + Math.floor(rng() * 4),
        4 + Math.floor(rng() * 4),
        bgRows,
        Math.floor(rng() * 6),
        false,
        { noHut: preset === 'arctic_forest' }
      );
    }

    // Merge into 6 wall meshes + 1 roof mesh + merged landmark buckets
    for (let i = 0; i < 6; i++) {
      const bucket = wallBuckets[i];
      if (!bucket.length) continue;
      const merged = mergeGeometries(bucket, false);
      bucket.forEach((g) => g.dispose());
      if (!merged) continue;
      const m = new THREE.Mesh(merged, facades.sharedMats[i]);
      m.matrixAutoUpdate = false;
      m.updateMatrix();
      cityGroup.add(m);
      state.cityMeshes.push(m);
    }
    if (roofBucket.length) {
      const mergedRoof = mergeGeometries(roofBucket, false);
      roofBucket.forEach((g) => g.dispose());
      if (mergedRoof) {
        const rm = new THREE.Mesh(mergedRoof, roofMat);
        rm.matrixAutoUpdate = false;
        rm.updateMatrix();
        cityGroup.add(rm);
        state.cityMeshes.push(rm);
      }
    }
    for (const [mat, geos] of extraByMat.entries()) {
      if (!geos.length) continue;
      const merged = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      if (!merged) continue;
      const em = new THREE.Mesh(merged, mat);
      em.matrixAutoUpdate = false;
      em.updateMatrix();
      cityGroup.add(em);
      state.cityMeshes.push(em);
    }

    const custom = CUSTOM_MAPS.get(state.currentMap.id);
    if (custom && custom.builder.buildCityExtras) {
      custom.builder.buildCityExtras(mapHelpers, rng);
    }

    cityGroup.updateMatrixWorld(true);
    syncOccluders();
  }

  function syncOccluders() {
    state.occluders = [ground, ...state.coverOcc, ...(state.cityMeshes || [])];
  }

  const _vInc = new THREE.Vector3();
  const _vRef = new THREE.Vector3();
  const _vLook = new THREE.Vector3();
  const _carM = new THREE.Matrix4();
  const _carQ = new THREE.Quaternion();
  const _carS = new THREE.Vector3(1, 1, 1);
  const _mirrorFrustum = new THREE.Frustum();
  const _mirrorProjScreen = new THREE.Matrix4();

  function applyMirrorEcoVisual(isEco) {
    state.mirrorActiveMode = isEco ? 'ECO' : 'RT';
    for (const m of state.tacticalMirrors) {
      m.glass.material = isEco ? mirrorEcoMat : m.rtMat;
    }
  }

  function setMirrorMode(modeName = 'auto') {
    state.mirrorMode = modeName;
    mirrorGoodSamples = 0;
    mirrorBadSamples = 0;
    if (modeName === 'eco') applyMirrorEcoVisual(true);
    else if (modeName === 'rt') applyMirrorEcoVisual(false);
  }

  function updateMirrorPerf(fps, cadenceMs, isXR = false, targetHz = 72) {
    if (state.mirrorMode !== 'auto') return;
    if (!isXR) {
      // Non-XR desktop displays cap at 60 Hz; never drop to ECO due to Quest 72 Hz threshold
      if (fps > 0 && fps < 40) {
        mirrorGoodSamples = 0;
        mirrorBadSamples++;
        if (mirrorBadSamples >= 4 && state.mirrorActiveMode !== 'ECO') applyMirrorEcoVisual(true);
      } else if (fps >= 50) {
        mirrorBadSamples = 0;
        mirrorGoodSamples++;
        if (mirrorGoodSamples >= 6 && state.mirrorActiveMode !== 'RT') applyMirrorEcoVisual(false);
      }
      return;
    }

    // Quest 3 WebXR hysteresis (13.89 ms @ 72 Hz, 11.11 ms @ 90 Hz)
    const recoverFps = Math.min(Math.max(66, targetHz - 2), 70);
    if (fps > 0 && (fps < 68 || cadenceMs > 14.8)) {
      mirrorGoodSamples = 0;
      mirrorBadSamples++;
      if (mirrorBadSamples >= 3 && state.mirrorActiveMode !== 'ECO') {
        applyMirrorEcoVisual(true);
      }
    } else if (fps >= recoverFps && cadenceMs <= 14.2) {
      mirrorBadSamples = 0;
      mirrorGoodSamples++;
      if (mirrorGoodSamples >= 6 && state.mirrorActiveMode !== 'RT') {
        applyMirrorEcoVisual(false);
      }
    }
  }

  function updateWorld(dt) {
    wClock += dt;
    frameCounter++;

    if (streetTraffic.visible) {
      const baseCarY = state.groundY;
      for (let i = 0; i < CAR_COUNT; i++) {
        const c = cars[i];
        c.x += c.dir * c.spd * dt;
        if (c.x > 220) c.x = -220;
        else if (c.x < -220) c.x = 220;
        const yaw = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        _carQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
        _carM.compose(new THREE.Vector3(c.x, baseCarY + 0.65, c.z), _carQ, _carS);
        carInst.setMatrixAt(i, _carM);
        _carM.compose(new THREE.Vector3(c.x + c.dir * 2.3, baseCarY + 0.7, c.z), _carQ, _carS);
        headInst.setMatrixAt(i, _carM);
        _carM.compose(new THREE.Vector3(c.x - c.dir * 2.3, baseCarY + 0.7, c.z), _carQ, _carS);
        tailInst.setMatrixAt(i, _carM);
      }
      carInst.instanceMatrix.needsUpdate = true;
      headInst.instanceMatrix.needsUpdate = true;
      tailInst.instanceMatrix.needsUpdate = true;
    }

    const pd = state.playerDecoy;
    if (pd) {
      const targetOff = pd.raised ? 0.52 : 0;
      pd.curOff += (targetOff - pd.curOff) * Math.min(1, dt * 12);
      pd.grp.position.y = pd.baseY + pd.curOff;
      pd.grp.rotation.z = pd.raised ? Math.sin(wClock * 7) * 0.07 : 0;
      pd.worldPos.set(pd.grp.position.x, pd.grp.position.y + 0.16, pd.grp.position.z);
    }

    const wk = state.palette.weather || 'none';
    if (wk !== 'none' && weatherPoints.visible) {
      const arr = wGeo.attributes.position.array;
      for (let i = 0; i < W_COUNT; i++) {
        const idx = i * 3;
        const ph = wPhase[i];
        if (wk === 'snow') {
          arr[idx] += Math.sin(wClock * 1.4 + ph) * 0.85 * dt;
          arr[idx + 1] -= 2.35 * dt;
          arr[idx + 2] += Math.cos(wClock * 1.1 + ph) * 0.4 * dt;
        } else if (wk === 'rain') {
          arr[idx] -= 1.6 * dt;
          arr[idx + 1] -= 16.5 * dt;
        } else if (wk === 'dust') {
          arr[idx] += 7.4 * dt;
          arr[idx + 1] -= 0.7 * dt;
        }
        if (arr[idx + 1] < -3) arr[idx + 1] = 17;
        if (arr[idx] > 17) arr[idx] = -17;
        else if (arr[idx] < -17) arr[idx] = 17;
      }
      wGeo.attributes.position.needsUpdate = true;
    }

    if (state.palette.lightning && mapGroup.visible) {
      lightningTimer -= dt;
      if (lightningTimer <= 0) {
        lightningTimer = 9 + Math.random() * 10;
        lightningFlash = 1.0;
        if (state.onThunder) state.onThunder();
      }
      if (lightningFlash > 0) {
        lightningFlash = Math.max(0, lightningFlash - dt * 4.2);
        sun.intensity = state.palette.sunI + lightningFlash * 2.8;
        scene.environmentIntensity = state.palette.envI + lightningFlash * 0.75;
      }
    }
  }

  function renderMirrors(viewerPos, mode, mainCamera = null) {
    if (mode === 'mr' || !mapGroup.visible || !state.tacticalMirrors.length) return false;
    if (state.mirrorActiveMode === 'ECO') return false;
    if (frameCounter % 3 !== 0) return false;

    if (mainCamera) {
      mainCamera.updateMatrixWorld();
      _mirrorProjScreen.multiplyMatrices(mainCamera.projectionMatrix, mainCamera.matrixWorldInverse);
      _mirrorFrustum.setFromProjectionMatrix(_mirrorProjScreen);
    }

    let nearest = -1;
    let bestD = 42.25; // 6.5m squared
    state.tacticalMirrors.forEach((m, idx) => {
      if (mainCamera && !_mirrorFrustum.intersectsSphere(m.sphere)) return;
      const d = m.worldPos.distanceToSquared(viewerPos);
      if (d < bestD) {
        bestD = d;
        nearest = idx;
      }
    });
    if (nearest < 0) return false;

    const xr = renderer.xr;
    const prevEn = xr.enabled;
    const prevRT = renderer.getRenderTarget();
    xr.enabled = false;
    for (const g of state.mirrorMeshes) g.visible = false;

    const m = state.tacticalMirrors[nearest];
    _vInc.copy(m.worldPos).sub(viewerPos);
    const dist = _vInc.length();
    if (dist > 0.05) _vInc.divideScalar(dist);
    else _vInc.set(0, 0, -1);
    const dn = _vInc.dot(m.normalWorld);
    if (dn < -0.05) {
      _vRef.copy(_vInc).addScaledVector(m.normalWorld, -2 * dn).normalize();
    } else {
      _vRef.set(-m.normalWorld.x * 0.9, 0.04, -0.92).normalize();
    }
    if (_vRef.z > -0.25) {
      _vRef.z = -0.55;
      _vRef.normalize();
    }
    _vRef.y = Math.max(-0.32, Math.min(0.38, _vRef.y));
    _vLook.copy(m.cam.position).addScaledVector(_vRef, 85);
    m.cam.lookAt(_vLook);
    renderer.setRenderTarget(m.rt);
    renderer.render(scene, m.cam);

    renderer.setRenderTarget(prevRT);
    for (const g of state.mirrorMeshes) g.visible = true;
    xr.enabled = prevEn;
    return true;
  }

  function setWorldVisible(v) {
    const splat = state.splatActive;
    sky.visible = v && !splat;
    sunDisc.visible = v && !splat;
    stars.visible = v && !splat && !!state.palette.stars;
    ground.visible = v && !splat;
    streetTraffic.visible = v && !splat && !state.currentMap.noTraffic;
    weatherPoints.visible = v && (state.palette.weather || 'none') !== 'none';
    mapGroup.visible = v;
    cityGroup.visible = v && !splat;
  }

  function setMrPassThroughMode(mrActive, showExterior = false) {
    if (!mrActive) {
      setWorldVisible(true);
      applyFogForPalette(state.palette, state.skyKey);
      return;
    }
    // 0 draw calls for interior/rooftop virtual room in Quest MR Passthrough
    sky.visible = false;
    sunDisc.visible = false;
    stars.visible = false;
    ground.visible = false;
    weatherPoints.visible = false;
    mapGroup.visible = false;
    cityGroup.visible = !!showExterior;
    streetTraffic.visible = !!showExterior && !state.currentMap.noTraffic;
    scene.fog = null;
  }

  function setScopePassMode(active) {
    if (active) {
      weatherPoints.userData._prevV = weatherPoints.visible;
      weatherPoints.visible = false;
    } else if (weatherPoints.userData._prevV !== undefined) {
      weatherPoints.visible = weatherPoints.userData._prevV;
    }
  }

  function setSplatActive(active) {
    state.splatActive = !!active;
    applyFogForPalette(state.palette, state.skyKey);
    setWorldVisible(true);
    // Keep map invisible visually while physics colliders stay active
    if (active) {
      mapGroup.traverse((o) => {
        if (o.isMesh && o.material !== mats.colliderHit) o.visible = false;
      });
    } else {
      mapGroup.traverse((o) => {
        if (o.isMesh && o.material !== mats.colliderHit) o.visible = true;
      });
    }
  }

  function setExternalMapActive(active) {
    state.externalMapActive = !!active;
    setSplatActive(active || state.splatActive);
  }

  return {
    BASE,
    MAPS,
    SKIES,
    charAssets,
    state,
    applyPalette,
    setExposureAndTemp,
    setMirrorMode,
    updateMirrorPerf,
    buildScenario,
    buildCity,
    buildCharacterInto,
    updateWorld,
    renderMirrors,
    setWorldVisible,
    setMrPassThroughMode,
    setScopePassMode,
    setSplatActive,
    setExternalMapActive
  };
}
