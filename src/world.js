import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dequantizeGeometry } from './pbr-pipeline.js';
import {
  createToonGradientMap,
  makeToonMat,
  createComicMaterialLibrary,
  paintIllustratedSky,
  createIllustratedFacadeSystem,
  createStylizedVehicleGeometry,
  buildMissionLandscapeAndStreets,
  makeHighwaySignMaterial
} from './stylized-art.js';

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
    id: 'mirador',
    icon: '🪟',
    name: 'Edificio Mirador',
    short: 'Nivel 1 · Frente único: tus ventanas, calle y edificios',
    desc: 'Segundo piso interior con múltiples ventanas hacia una sola avenida frontal (espalda y costados cubiertos, sin peligro 360°). Enemigos en la calle y en los edificios de enfrente.',
    bounds: { minX: -9.2, maxX: 9.2, minZ: -2.0, maxZ: 7.4 },
    spawn: { x: 0.0, y: 0, z: 4.8, yaw: 0 },
    groundY: -4.8,
    archStyle: 'downtown',
    cityPreset: 'avenue_front',
    frontOnly: true,
    noTraffic: true
  },
  {
    id: 'terraza',
    icon: '🏢',
    name: 'Terraza Central',
    short: 'Balcón 2.º piso · Avenida urbana',
    desc: 'Balcón amplio sobre avenida con tránsito en vivo, caseta de escalera cubierta, doble plataforma elevada (+2.4 m / +1.9 m), nido oeste y troneras.',
    bounds: { minX: -9.0, maxX: 9.0, minZ: -2.05, maxZ: 10.2 },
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
    desc: 'Primer piso en obra frente a grúas torre y edificios en hormigón armado, con doble andamio en altura (+2.8 m / +1.95 m) y núcleo de ascensor cubierto.',
    bounds: { minX: -9.4, maxX: 9.4, minZ: -2.05, maxZ: 10.4 },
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
    desc: 'Muelle al ras del canal frente al complejo fabril de ladrillo y chapa con chimeneas altas, silos, pasarela elevada y tiradores en muelle opuesto.',
    bounds: { minX: -9.8, maxX: 9.8, minZ: -2.05, maxZ: 10.4 },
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
    desc: 'Puente vial colapsado frente a la continuación de la autopista elevada, pórtico de hierro, puesto alto oeste (+2.1 m) y galpones laterales.',
    bounds: { minX: -9.6, maxX: 9.6, minZ: -2.05, maxZ: 10.4 },
    spawn: { x: -4.9, y: 0, z: 6.85, yaw: -1.24 },
    groundY: -6.0,
    archStyle: 'viaduct',
    cityPreset: 'viaduct'
  },
  {
    id: 'mostar',
    icon: '🕌',
    name: 'Mostar 1993',
    short: 'Puente Viejo · Río Neretva, mezquitas y ruinas',
    desc: 'Puesto de piedra caliza sobre el río Neretva frente al Stari Most, las torres Tara y Halebija, mezquitas con minaretes y edificios dañados por la guerra.',
    bounds: { minX: -9.4, maxX: 9.4, minZ: -2.05, maxZ: 9.8 },
    spawn: { x: 0.0, y: 0, z: 5.4, yaw: 0.0 },
    groundY: -10.5,
    archStyle: 'mostar',
    cityPreset: 'mostar_bridge',
    noTraffic: true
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
    top: '#1d2542', mid: '#6f485d', bot: '#eb8852', fog: '#8d6462', fogNear: 75, fogFar: 410, skyTone: 'dusk',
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
  },
  balkans_war: {
    top: '#38628c', mid: '#7f9cb5', bot: '#d8ccb8', fog: '#b8b2a6', fogNear: 78, fogFar: 460,
    wall: ['#d4cbb8', '#c6ba9f', '#a68d76', '#b8afa0', '#8c6d5a', '#cec5b4'],
    win: '#1c2026', lit: '#ffd796', litP: 0.08, emissiveI: 0.35,
    sunI: 2.3, sunC: '#fff0d4', sunPos: [-95, 110, 50], envI: 0.90,
    roof: '#7a5c4b', groundFlat: true, groundColor: '#8a8579', interior: '#d8c4a0',
    stars: false, discColor: '#fff5dd', discSize: 38, streetLights: false, weather: 'dust', archTheme: 'mostar'
  },
  vietnam_jungle: {
    top: '#2e4a44', mid: '#638070', bot: '#b8c4a6', fog: '#8fa388', fogNear: 46, fogFar: 320,
    wall: ['#75734b', '#60533c', '#576444', '#867855', '#4b5539', '#6e6549'],
    win: '#141912', lit: '#ffd480', litP: 0.14, emissiveI: 0.55,
    sunI: 1.95, sunC: '#f7eac8', sunPos: [-80, 112, 48], envI: 0.86,
    roof: '#56593b', groundFlat: true, groundColor: '#4e5b3c', interior: '#c9a66b',
    stars: false, discColor: '#f8eed2', discSize: 34, streetLights: false, weather: 'rain', archTheme: 'vietnam'
  }
};

async function createMaterials(pbr, aniso, toonGrad) {
  const base = createComicMaterialLibrary(aniso, toonGrad);
  if (!pbr?.createPbrMaterial) return base;

  // Stylized-PBR Pro: blend illustrated "dibujito detallado" readability with compressed KTX2 normal/ORM relief & HDRI reflections
  const specs = [
    ['deck', 'concreto', { tile: 2.6, color: 0xb6b1a6, roughness: 0.90, metalness: 0.04, disableMetalMap: true, normalScale: 1.20, aoMapIntensity: 1.0, envMapIntensity: 0.95, vertexColors: true }],
    ['concrete', 'concreto', { tile: 2.8, color: 0xd4d0c6, roughness: 0.88, metalness: 0.04, disableMetalMap: true, normalScale: 1.25, aoMapIntensity: 1.0, envMapIntensity: 0.95, vertexColors: true }],
    ['concreteDark', 'fundido', { tile: 2.6, color: 0xa6aab4, roughness: 0.78, metalness: 0.10, disableMetalMap: true, normalScale: 1.20, aoMapIntensity: 1.0, envMapIntensity: 1.0, vertexColors: true }],
    ['darkMarble', 'fundido', { tile: 2.2, color: 0x323b4f, roughness: 0.28, metalness: 0.26, disableMetalMap: true, normalScale: 0.65, aoMapIntensity: 1.0, envMapIntensity: 1.45, vertexColors: true }],
    ['brick', 'brick_pbr', { tile: 2.4, color: 0xd4856e, roughness: 0.92, metalness: 0.02, disableMetalMap: true, normalScale: 1.45, aoMapIntensity: 1.0, envMapIntensity: 0.85, vertexColors: true }],
    ['scorchedBrick', 'brick_pbr', { tile: 2.4, color: 0x6f5a52, roughness: 0.95, metalness: 0.02, disableMetalMap: true, normalScale: 1.50, aoMapIntensity: 1.0, envMapIntensity: 0.75, vertexColors: true }],
    ['logWood', 'madera', { tile: 2.0, color: 0xc29568, roughness: 0.84, metalness: 0.02, disableMetalMap: true, normalScale: 1.30, aoMapIntensity: 1.0, envMapIntensity: 0.85, vertexColors: true }],
    ['crate', 'madera', { tile: 1.8, color: 0xd4aa76, roughness: 0.82, metalness: 0.04, disableMetalMap: true, normalScale: 1.30, aoMapIntensity: 1.0, envMapIntensity: 0.85, vertexColors: true }],
    ['bark', 'madera', { tile: 1.6, color: 0x76543c, roughness: 0.92, metalness: 0.02, disableMetalMap: true, normalScale: 1.35, aoMapIntensity: 1.0, envMapIntensity: 0.7, vertexColors: true }],
    ['steel', 'metal_crudo', { tile: 1.8, color: 0x7d8794, roughness: 0.42, metalness: 0.86, normalScale: 1.05, aoMapIntensity: 1.0, envMapIntensity: 1.4, vertexColors: true }],
    ['steelLight', 'metal_crudo', { tile: 1.8, color: 0xbac4d2, roughness: 0.36, metalness: 0.88, normalScale: 1.00, aoMapIntensity: 1.0, envMapIntensity: 1.45, vertexColors: true }],
    ['oliveSteel', 'metal_pintado', { tile: 2.0, color: 0x5d704e, roughness: 0.46, metalness: 0.58, normalScale: 0.95, aoMapIntensity: 1.0, envMapIntensity: 1.2, vertexColors: true }],
    ['orangeBarrier', 'metal_pintado', { tile: 1.8, color: 0xeb7434, roughness: 0.46, metalness: 0.35, disableMetalMap: true, normalScale: 0.85, aoMapIntensity: 1.0, envMapIntensity: 1.15, vertexColors: true }],
    ['rust', 'oxido', { tile: 2.0, color: 0xb8704e, roughness: 0.88, metalness: 0.32, normalScale: 1.30, aoMapIntensity: 1.0, envMapIntensity: 0.95, vertexColors: true }],
    ['contRed', 'corrugated_pbr', { tile: 2.2, color: 0xc24838, roughness: 0.52, metalness: 0.60, normalScale: 1.35, aoMapIntensity: 1.0, envMapIntensity: 1.25, vertexColors: true }],
    ['contBlue', 'corrugated_pbr', { tile: 2.2, color: 0x356e9c, roughness: 0.52, metalness: 0.60, normalScale: 1.35, aoMapIntensity: 1.0, envMapIntensity: 1.25, vertexColors: true }],
    ['contOlive', 'corrugated_pbr', { tile: 2.2, color: 0x5c734c, roughness: 0.54, metalness: 0.54, normalScale: 1.35, aoMapIntensity: 1.0, envMapIntensity: 1.2, vertexColors: true }],
    ['streetAsphalt', 'asphalt_pbr', { tile: 2.8, color: 0xb0b6c0, roughness: 0.88, metalness: 0.04, disableMetalMap: true, normalScale: 1.25, aoMapIntensity: 1.0, envMapIntensity: 0.95, vertexColors: false }],
    ['asphaltDeck', 'asphalt_pbr', { tile: 2.6, color: 0xc4c8ce, roughness: 0.86, metalness: 0.04, disableMetalMap: true, normalScale: 1.20, aoMapIntensity: 1.0, envMapIntensity: 0.95, vertexColors: true }],
    ['sandstone', 'sand_pbr', { tile: 2.6, color: 0xdac096, roughness: 0.94, metalness: 0.02, disableMetalMap: true, normalScale: 1.35, aoMapIntensity: 1.0, envMapIntensity: 0.85, vertexColors: true }],
    ['sandbag', 'sand_pbr', { tile: 1.6, color: 0xc2b08a, roughness: 0.95, metalness: 0.02, disableMetalMap: true, normalScale: 1.35, aoMapIntensity: 1.0, envMapIntensity: 0.8, vertexColors: true }],
    ['snow', 'snow_asphalt_pbr', { tile: 2.8, color: 0xeaf2f8, roughness: 0.70, metalness: 0.04, disableMetalMap: true, normalScale: 0.95, aoMapIntensity: 1.0, envMapIntensity: 1.15, vertexColors: true }],
    ['ice', 'snow_asphalt_pbr', { tile: 2.2, color: 0xc2e2f5, roughness: 0.22, metalness: 0.14, disableMetalMap: true, normalScale: 0.65, aoMapIntensity: 1.0, envMapIntensity: 1.45, vertexColors: true }],
    ['limestone', 'revoque', { tile: 2.6, color: 0xe0d6c2, roughness: 0.90, metalness: 0.02, disableMetalMap: true, normalScale: 1.30, aoMapIntensity: 1.0, envMapIntensity: 0.9, vertexColors: true }],
    ['hillRock', 'revoque', { tile: 3.4, color: 0x909486, roughness: 0.94, metalness: 0.02, disableMetalMap: true, normalScale: 1.25, aoMapIntensity: 1.0, envMapIntensity: 0.8, vertexColors: true }],
    ['vanBody', 'metal_pintado', { tile: 1.8, color: 0xe2dfd4, roughness: 0.34, metalness: 0.44, disableMetalMap: true, normalScale: 0.45, aoMapIntensity: 1.0, envMapIntensity: 1.35, vertexColors: true }]
  ];

  const built = await Promise.all(specs.map(([key, setName, opts]) => pbr.createPbrMaterial(setName, opts).then((m) => [key, m])));
  for (const [key, mat] of built) {
    if (mat) base[key] = mat;
  }
  for (const key of ['sidewalk', 'cobblestone', 'terracotta', 'slateRoof', 'jungleMud', 'bamboo', 'roadAvenue', 'roadCrosswalk']) {
    const src = base[key];
    if (src?.isMeshToonMaterial) {
      base[key] = new THREE.MeshStandardMaterial({
        map: src.map || null,
        bumpMap: src.map || null,
        bumpScale: 0.08,
        color: src.color ? src.color.clone() : 0xffffff,
        roughness: 0.86,
        metalness: 0.04,
        envMapIntensity: 0.85,
        vertexColors: !!src.vertexColors,
        polygonOffset: !!src.polygonOffset,
        polygonOffsetFactor: src.polygonOffsetFactor || 0,
        polygonOffsetUnits: src.polygonOffsetUnits || 0
      });
    }
  }
  if (base.vanGlass) base.vanGlass.envMapIntensity = 1.6;
  if (base.water) base.water.envMapIntensity = 1.45;
  if (base.neretvaWater) base.neretvaWater.envMapIntensity = 1.45;
  if (base.jungleWater) base.jungleWater.envMapIntensity = 1.35;
  return base;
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

  const binocTube = new THREE.CylinderGeometry(0.036, 0.044, 0.19, 8);
  binocTube.rotateX(Math.PI / 2);

  const G = {
    winBack: new THREE.PlaneGeometry(1.90, 2.22),
    winFrameMerged,
    winSash: new THREE.PlaneGeometry(1.90, 0.44),
    winPane: new THREE.PlaneGeometry(1.88, 1.85),
    binocBody: new THREE.BoxGeometry(0.24, 0.09, 0.16),
    binocTube,
    mgDrum: new THREE.CylinderGeometry(0.085, 0.085, 0.11, 10),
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
    arcticHelmet: new THREE.MeshStandardMaterial({ color: 0xdce6ee, roughness: 0.65, metalness: 0.1 }),
    usmcHelmet: new THREE.MeshStandardMaterial({ color: 0x4b5c3b, roughness: 0.62, metalness: 0.2 }),
    vcHat: new THREE.MeshStandardMaterial({ color: 0x5c4f36, roughness: 0.85, metalness: 0.05 }),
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

function buildCharacterInto(root, type, assets, glowTex, isMR, faction = 'modern', pbr = null, opts = {}) {
  const { G, M } = assets;
  const isStreet = !!opts.isStreet;
  const role = opts.role || 'sniper';

  let frameMesh = null;
  let glassPane = null;
  if (!isStreet && !opts.hasPrebuiltWindow) {
    const back = new THREE.Mesh(G.winBack, M.interior);
    back.position.z = -0.34;
    root.add(back);

    if (!isMR) {
      frameMesh = new THREE.Mesh(G.winFrameMerged, M.winTrim);
      frameMesh.userData.isWindowFrame = true;
      glassPane = new THREE.Mesh(G.winPane, M.winGlass);
      glassPane.position.set(0, -0.02, 0.25);
      glassPane.renderOrder = 2;
      glassPane.userData.breakableGlass = true;
      glassPane.userData.broken = false;
      glassPane.userData.glassOrigin = 'enemy_window';
      root.add(frameMesh, glassPane);
    }
  }

  const fig = new THREE.Group();
  fig.position.set((Math.random() - 0.5) * (isStreet ? 0.22 : 0.34), isStreet ? -0.58 : -1.10, isStreet ? 0.08 : 0.18);
  fig.scale.set(1, 0.35, 1);
  root.add(fig);

  if (type === 'decoy') {
    const stick = new THREE.Mesh(G.decoyStick, M.gunWood);
    stick.position.set(0, 0.78, 0.05);
    const helmMat = faction === 'wehrmacht'
      ? M.wehrmachtHelmet
      : faction === 'red_army'
        ? M.redArmyCoat
        : faction === 'finnish_white'
          ? M.arcticHelmet
          : faction === 'usmc'
            ? M.usmcHelmet
            : faction === 'vietcong'
              ? M.vcHat
              : M.helmet;
    const helm = new THREE.Mesh(G.helmet, helmMat);
    helm.position.set(0, 1.48, 0.05);
    helm.rotation.z = 0.14;
    const hh = new THREE.Mesh(G.hHead, M.hit);
    hh.position.y = 1.48;
    const ht = new THREE.Mesh(G.hHead, M.hit);
    ht.position.y = 1.15;
    fig.add(stick, helm, hh, ht);
    return { fig, ht, hh, gun: null, glint: null, arm: null, mixer: null, rootLock: null, glassPane, frameMesh };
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
    if (role === 'spotter') {
      gun.position.set(0, 1.46, 0.22);
      const bBody = new THREE.Mesh(G.binocBody, M.winTrim);
      const tL = new THREE.Mesh(G.binocTube, M.winTrim);
      tL.position.set(-0.06, 0, 0.08);
      const tR = new THREE.Mesh(G.binocTube, M.winTrim);
      tR.position.set(0.06, 0, 0.08);
      gun.add(bBody, tL, tR);
    } else {
      if (charAnchors?.grip) gun.position.copy(charAnchors.grip.position);
      else gun.position.set(-0.08, 1.30, 0.24);
      if (pbr) {
        const factionWeaponMap = {
          wehrmacht: 'kar98k',
          red_army: 'mosin',
          finnish_white: 'm28',
          vietcong: 'svd',
          insurgent: 'svd',
          usmc: 'm40',
          agency: 'wa2000',
          syndicate: 'psg1',
          balkans_def: 'm76'
        };
        const wId = role === 'suppressor' ? 'lmg' : (factionWeaponMap[faction] || 'sniper');
        const wModel = pbr.instantiateWeaponSync(wId);
        wModel.rotation.y = Math.PI; // flip so -Z barrel points +Z outward from window
        wModel.scale.set(1.45, 1.45, 1.28);
        wModel.traverse((o) => {
          if (o.isMesh && o.material && !Array.isArray(o.material)) {
            o.material = o.material.clone();
            o.material.color.setHex(
              role === 'suppressor' ? 0x2c3036
                : (faction === 'wehrmacht' || faction === 'red_army' || faction === 'vietcong') ? 0x6b4b32 : 0x22262b
            );
            o.material.metalness = 0.55;
            o.material.roughness = 0.42;
          }
        });
        gun.add(wModel);
      }
      if (role === 'suppressor') {
        const drum = new THREE.Mesh(G.mgDrum, M.winTrim);
        drum.position.set(0, -0.06, 0.22);
        gun.add(drum);
      }
      if (faction === 'syndicate' || faction === 'agency') {
        const lsr = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 34, 4), M.laserRed);
        lsr.rotation.x = Math.PI / 2;
        lsr.position.set(0, 0.02, 17.5);
        gun.add(lsr);
      }
    }
    fig.add(gun);

    const isStealthAce = isAce && !!opts.stealthGlint;
    const glintColor = isAce ? 0xcce8ff : role === 'spotter' ? 0x46e6ff : role === 'suppressor' ? 0xff9426 : 0xff3b2a;
    const glintSize = isStealthAce ? 0.95 : isAce ? 1.85 : role === 'spotter' ? 2.2 : role === 'suppressor' ? 2.85 : 2.6;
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
    glint.position.set(0, role === 'spotter' ? 0.02 : 0.09, role === 'spotter' ? 0.22 : 0.58);
    glint.renderOrder = 3;
    glint.visible = false;
    gun.add(glint);
  }

  return { fig, ht, hh, gun, glint, arm: null, mixer, rootLock, glassPane, frameMesh };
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
  const toonGrad = createToonGradientMap();
  const mats = await createMaterials(pbr, aniso, toonGrad);
  const charAssets = createCharacterAssets(aniso);
  const facades = createIllustratedFacadeSystem(aniso, toonGrad);
  const mirrorEcoMat = new THREE.MeshStandardMaterial({
    color: 0x9cb6cc,
    roughness: 0.08,
    metalness: 0.96,
    envMapIntensity: 1.45
  });

  // Hemisphere fill + 1 dynamic DirectionalLight (ideal for clean illustrated toon + PBR weapons)
  const hemi = new THREE.HemisphereLight(0xaad0f4, 0x5d5347, 0.72);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff4df, 2.35);
  sun.position.set(-85, 130, 45);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 15;
  sun.shadow.camera.far = 240;
  sun.shadow.camera.left = -26;
  sun.shadow.camera.right = 26;
  sun.shadow.camera.top = 26;
  sun.shadow.camera.bottom = -26;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 1024;
  skyCanvas.height = 512;
  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.wrapS = THREE.RepeatWrapping;
  skyTex.colorSpace = THREE.SRGBColorSpace;
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(950, 32, 20),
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

  const groundGeo = new THREE.PlaneGeometry(3200, 3200);
  {
    const gUv = groundGeo.attributes.uv;
    for (let i = 0; i < gUv.count; i++) {
      gUv.setXY(i, gUv.getX(i) * 1400, gUv.getY(i) * 1400);
    }
    ensureUv12(groundGeo);
  }
  const ground = new THREE.Mesh(groundGeo, mats.streetAsphalt);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = BASE;
  ground.receiveShadow = true;
  scene.add(ground);
  const groundPlainMat = new THREE.MeshStandardMaterial({ color: 0xbfc6cc, roughness: 0.90, metalness: 0.02, envMapIntensity: 0.82 });
  const makeGroundBiomeMat = (srcMat, fallbackHex) => {
    const m = srcMat?.clone ? srcMat.clone() : groundPlainMat.clone();
    m.vertexColors = false;
    if (fallbackHex) m.color.set(fallbackHex);
    return m;
  };
  const groundBiomeMats = {
    snow: makeGroundBiomeMat(mats.snow, 0xdbe5ec),
    desert: makeGroundBiomeMat(mats.sandstone, 0xb89668),
    mud: makeGroundBiomeMat(mats.jungleMud, 0x5c6946)
  };

  // Stylized instanced traffic (4 draw calls total for 14 detailed low-poly cars)
  const streetTraffic = new THREE.Group();
  scene.add(streetTraffic);
  const CAR_COUNT = 14;
  const vehGeo = createStylizedVehicleGeometry();
  const carInst = new THREE.InstancedMesh(
    vehGeo.bodyGeo,
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.34, metalness: 0.45, envMapIntensity: 1.35, vertexColors: true }),
    CAR_COUNT
  );
  const carCabinInst = new THREE.InstancedMesh(
    vehGeo.cabinGeo,
    mats.vanGlass,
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
  carCabinInst.frustumCulled = false;
  headInst.frustumCulled = false;
  tailInst.frustumCulled = false;
  streetTraffic.add(carInst, carCabinInst, headInst, tailInst);

  const cars = [];
  {
    const bodyColors = [0x39587a, 0x9aa2ab, 0x2c323b, 0xb04136, 0xd8d1be, 0xc78934];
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

  const roofMat = new THREE.MeshStandardMaterial({ color: 0x5d5953, roughness: 0.88, metalness: 0.06, envMapIntensity: 0.85 });
  const winBackMat = new THREE.MeshBasicMaterial({ map: mats.windowInteriorTex, color: 0xffffff });
  const curtainMat = new THREE.MeshStandardMaterial({ map: mats.curtainTex, color: 0xe6dfd0, roughness: 0.92, metalness: 0.02, envMapIntensity: 0.75, side: THREE.DoubleSide });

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
    windowSlots: [],
    cityGlassPanes: [],
    ambientWindows: null,
    searchlights: null,
    streetSpots: [],
    glassPanes: [],
    cityMeshes: [],
    occluders: [],
    destructibleCovers: [],
    playerDecoy: null,
    armoryStation: null,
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
    paintIllustratedSky(skyCanvas, p, state.currentMap?.id);
    skyTex.needsUpdate = true;
  }

  function applyFogForPalette(p, skyKey = state.skyKey) {
    if (state.splatActive) {
      scene.fog = null;
      return;
    }
    const baseCol = new THREE.Color(p.fog);
    const hdrCol = pbr.getHorizonColor(skyKey, p.fog);
    const blended = baseCol.clone().lerp(hdrCol, 0.35);
    const density = THREE.MathUtils.clamp(2.0 / Math.max(120, p.fogFar || 380), 0.0020, 0.0088);
    scene.fog = new THREE.FogExp2(blended, density);
  }

  function setExposureAndTemp(exposure = 1.0, temp = 0.0) {
    manualExposure = THREE.MathUtils.clamp(exposure, 0.45, 1.9);
    manualTemp = THREE.MathUtils.clamp(temp, -1.0, 1.0);
    pbr.setEnvironmentExposureScale(manualExposure);
    const p = state.palette;
    sun.intensity = (p.sunI ?? 2.0) * 1.15 * manualExposure;
    let hemiIntensity = ((p.envI ?? 0.85) * 0.48) * manualExposure;
    if (state.currentMap?.id === 'mirador') {
      hemiIntensity = Math.max(hemiIntensity, 0.72 * manualExposure);
    }
    hemi.intensity = hemiIntensity;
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
    hemi.color.set(p.mid || '#8db6d8');
    hemi.groundColor.set(p.groundColor || p.roof || '#5c5347');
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

    if (p.weather === 'snow' && p.groundFlat) {
      ground.material = groundBiomeMats.snow;
      groundBiomeMats.snow.color.set(p.groundColor || '#dce6ee');
    } else if (skyKey === 'desert' && p.groundFlat) {
      ground.material = groundBiomeMats.desert;
      groundBiomeMats.desert.color.set(p.groundColor || '#b89468');
    } else if (skyKey === 'vietnam_jungle' && p.groundFlat) {
      ground.material = groundBiomeMats.mud;
      groundBiomeMats.mud.color.set(p.groundColor || '#5c6946');
    } else if (p.groundFlat) {
      ground.material = mats.streetAsphalt;
      mats.streetAsphalt.color.set(p.groundColor || '#bfc6cc');
    } else {
      ground.material = mats.streetAsphalt;
      mats.streetAsphalt.color.set(p.groundTint || '#ffffff');
    }
    const wetStreets = p.weather === 'rain';
    mats.streetAsphalt.roughness = wetStreets ? 0.30 : 0.88;
    mats.streetAsphalt.envMapIntensity = wetStreets ? 1.55 : 0.95;
    if (mats.asphaltDeck) {
      mats.asphaltDeck.roughness = wetStreets ? 0.34 : 0.86;
      mats.asphaltDeck.envMapIntensity = wetStreets ? 1.45 : 0.95;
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
    state.glassPanes = [];
    state.destructibleCovers = [];
    state.playerDecoy = null;
    if (state.armoryStation?.signTex) state.armoryStation.signTex.dispose();
    state.armoryStation = null;
    staticBuckets = new Map();
    propBuckets = new Map();
    contactShadowGeos = [];
    coverOccGeos = [];
    for (const ch of mapGroup.children.slice()) {
      ch.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.userData?.destructibleCover && o.material?.dispose) o.material.dispose();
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

  function classifyCoverMaterial(matKey) {
    if (matKey === 'crate' || matKey === 'bark') {
      return { coverMat: 'wood', canCollapse: true, minScaleY: 0.14, hpMul: 0.48, dmgMul: 1.45, penetrable: true, ricochet: false };
    }
    if (matKey === 'logWood' || matKey === 'bamboo') {
      return { coverMat: 'wood', canCollapse: false, minScaleY: 0.92, hpMul: 1.30, dmgMul: 0.78, penetrable: true, ricochet: false };
    }
    if (matKey === 'sandbag') {
      return { coverMat: 'sandbag', canCollapse: true, minScaleY: 0.32, hpMul: 1.0, dmgMul: 1.0, penetrable: false, ricochet: false };
    }
    if (matKey === 'steel' || matKey === 'steelLight' || matKey === 'oliveSteel' || matKey === 'rust'
      || matKey === 'contRed' || matKey === 'contBlue' || matKey === 'contOlive' || matKey === 'orangeBarrier') {
      return { coverMat: 'metal', canCollapse: false, minScaleY: 1.0, hpMul: 3.0, dmgMul: 0.18, penetrable: false, ricochet: true };
    }
    return { coverMat: 'masonry', canCollapse: false, minScaleY: 1.0, hpMul: 2.6, dmgMul: 0.45, penetrable: false, ricochet: false };
  }

  function addBox(w, h, d, x, y, z, matOrKey, opts = {}) {
    const matKey = typeof matOrKey === 'string' ? matOrKey : null;
    const mat = matKey ? (mats[matKey] || mats.concrete) : matOrKey;
    const bnd = state.currentMap?.bounds;
    const isOuterWall = !!bnd && (Math.abs(x) >= Math.max(Math.abs(bnd.minX), Math.abs(bnd.maxX)) - 0.15 || z >= bnd.maxZ - 0.2);
    const isLintel = y - h / 2 > 1.75;
    const isThinColumn = w <= 0.45 && d <= 0.45;
    const isDestructible = opts.destructible !== false
      && opts.solid !== false
      && opts.cover !== false
      && !opts.walk
      && !opts.ry
      && !isOuterWall
      && !isLintel
      && !isThinColumn
      && !!matKey
      && y > 0.15
      && h >= 0.55
      && h <= 2.65
      && w <= 4.6
      && d <= 1.2;

    let boxRef = null;
    if (opts.solid !== false && !opts.ry) {
      boxRef = {
        minX: x - w / 2, maxX: x + w / 2,
        minZ: z - d / 2, maxZ: z + d / 2,
        minY: y - h / 2, maxY: y + h / 2
      };
      state.solidBoxes.push(boxRef);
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

    if (isDestructible) {
      const matProfile = classifyCoverMaterial(matKey);
      const cloneMat = mat.clone();
      const geo = makeWorldUvBox(w, h, d, new THREE.Matrix4());
      const m = new THREE.Mesh(geo, cloneMat);
      m.position.set(x, y, z);
      m.castShadow = opts.castShadow !== false;
      m.receiveShadow = opts.receiveShadow !== false;
      const baseHp = Math.round(90 + Math.min(80, w * h * 18));
      const entry = {
        mesh: m,
        solidBox: boxRef,
        baseY: y,
        baseH: h,
        minY: y - h / 2,
        ...matProfile,
        maxHp: Math.round(baseHp * matProfile.hpMul),
        hp: 0,
        stage: 0,
        destroyed: false,
        origColor: cloneMat.color ? cloneMat.color.clone() : null
      };
      entry.hp = entry.maxHp;
      m.userData.destructibleCover = entry;
      state.destructibleCovers.push(entry);
      mapGroup.add(m);
      return m;
    }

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
    const isDestrProp = !opts.walk
      && opts.destructible !== false
      && opts.solid !== false
      && opts.cover !== false
      && (slot === 'sandbag' || slot === 'wooden_crate');
    let grp = null;
    const parts = !opts.dynamic && !isDestrProp ? pbr.extractPropParts(slot) : [];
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

    let boxRef = null;
    if (opts.solid !== false) {
      boxRef = {
        minX: x - w / 2, maxX: x + w / 2,
        minZ: z - d / 2, maxZ: z + d / 2,
        minY: baseY, maxY: baseY + h
      };
      state.solidBoxes.push(boxRef);
    }
    if (opts.walk) {
      state.walkSurfaces.push({
        minX: x - w / 2 - 0.05, maxX: x + w / 2 + 0.05,
        minZ: z - d / 2 - 0.05, maxZ: z + d / 2 + 0.05,
        topY: baseY + h
      });
    }
    if (isDestrProp && grp) {
      const matProfile = classifyCoverMaterial(slot === 'sandbag' ? 'sandbag' : 'crate');
      const hitMesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
      );
      hitMesh.position.set(x, baseY + h / 2, z);
      if (opts.yaw) hitMesh.rotation.y = opts.yaw;
      hitMesh.renderOrder = -10;
      const baseHp = Math.round(90 + Math.min(80, w * h * 18));
      const entry = {
        mesh: hitMesh,
        visualObj: grp,
        baseVisualScaleY: grp.scale.y || 1,
        solidBox: boxRef,
        baseY: baseY + h / 2,
        baseH: h,
        minY: baseY,
        ...matProfile,
        maxHp: Math.round(baseHp * matProfile.hpMul),
        hp: 0,
        stage: 0,
        destroyed: false,
        origColor: null
      };
      entry.hp = entry.maxHp;
      hitMesh.userData.destructibleCover = entry;
      state.destructibleCovers.push(entry);
      mapGroup.add(hitMesh);
    } else if (opts.cover !== false) {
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

  function addArmoryRack(x, z, yaw = 0) {
    // Mesa táctica del Armero (0 draw calls extra: usa el batch estático)
    addBox(1.86, 0.08, 0.58, x, 0.84, z, 'wood', { walk: false, castShadow: true });
    const legC = Math.cos(yaw), legS = Math.sin(yaw);
    for (const [lx, lz] of [[-0.84, -0.22], [0.84, -0.22], [-0.84, 0.22], [0.84, 0.22]]) {
      const wx = x + lx * legC + lz * legS;
      const wz = z - lx * legS + lz * legC;
      addBox(0.08, 0.80, 0.08, wx, 0.40, wz, 'steel', { walk: false, cover: false, castShadow: false });
    }
    addProp('ammo_box', 0.62, 0.42, 0.42, x + 1.15 * legC, 0, z - 1.15 * legS, { yaw: yaw - 0.35 });

    const rackGroup = new THREE.Group();
    rackGroup.position.set(x, 0.88, z);
    rackGroup.rotation.y = yaw;
    mapGroup.add(rackGroup);

    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 128;
    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.56, 0.39),
      new THREE.MeshBasicMaterial({ map: signTex, fog: false })
    );
    signMesh.position.set(0, 0.42, -0.24);
    rackGroup.add(signMesh);

    // Caja visual de granadas sobre el borde derecho de la mesa
    const grenadeCluster = new THREE.Group();
    grenadeCluster.position.set(0.78, 0.06, 0.14);
    const grBodyGeo = new THREE.SphereGeometry(0.042, 10, 8);
    grBodyGeo.scale(0.85, 1.15, 0.85);
    const grBodyMat = new THREE.MeshStandardMaterial({ color: 0x3b4d32, roughness: 0.55, metalness: 0.25 });
    const grCapMat = new THREE.MeshStandardMaterial({ color: 0x9aa3a8, roughness: 0.35, metalness: 0.75 });
    const grCapGeo = new THREE.CylinderGeometry(0.016, 0.018, 0.024, 8);
    for (const [gx, gz] of [[-0.05, -0.02], [0.04, -0.03], [0, 0.05]]) {
      const b = new THREE.Mesh(grBodyGeo, grBodyMat);
      b.position.set(gx, 0.04, gz);
      const c = new THREE.Mesh(grCapGeo, grCapMat);
      c.position.set(gx, 0.095, gz);
      grenadeCluster.add(b, c);
    }
    rackGroup.add(grenadeCluster);

    addHintPoint('armory', 'Armero táctico', x, 1.32, z, 0.92);
    state.armoryStation = {
      pos: new THREE.Vector3(x, 0, z),
      yaw,
      group: rackGroup,
      slotOffsets: [-0.62, -0.21, 0.21, 0.62],
      signCanvas,
      signTex,
      signMesh,
      grenadeCluster
    };
    return state.armoryStation;
  }

  function addSpawnShelter(sx, sz, wallMatKey, roofMatKey, openSide = 1) {
    // Full head-to-toe L-baffled shelter room with a 2.2m unobstructed side doorway
    addBox(3.4, 2.45, 0.32, sx, 1.225, sz - 1.4, wallMatKey);
    addBox(0.32, 2.45, 3.0, sx - openSide * 1.56, 1.225, sz, wallMatKey, { destructible: false });
    addBox(3.4, 2.45, 0.32, sx, 1.225, sz + 1.4, wallMatKey, { destructible: false });
    addBox(0.32, 2.45, 0.56, sx + openSide * 1.56, 1.225, sz - 1.12, wallMatKey, { destructible: false });
    addBox(3.6, 0.2, 3.2, sx, 2.55, sz, roofMatKey, { walk: false, destructible: false });
    addTacticalMirror(sx + openSide * 1.66, 1.42, sz - 0.92, -0.52 * openSide);
    addArmoryRack(sx - openSide * 0.1, sz - 0.94, 0);
  }

  function addBreakableGlass(w, h, x, y, z, ry = 0) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), charAssets.M.winGlass);
    mesh.position.set(x, y, z);
    mesh.rotation.y = ry;
    mesh.renderOrder = 2;
    mesh.userData = { breakableGlass: true, broken: false, glassW: w, glassH: h };
    mapGroup.add(mesh);
    state.glassPanes.push(mesh);
    return mesh;
  }

  const mapHelpers = {
    BASE, mats, pbr, mapGroup, cityGroup, charAssets, state, makeWorldUvBox,
    addBox, addBaseSlab, addSpawnShelter, addArmoryRack, addProp, addHintPoint, addClimbCrate, addLadder, addStairs,
    addTacticalMirror, addPlayerDecoyRig, buildFrontParapetWithMurderHoles, addBreakableGlass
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

    if (mDef.id === 'mirador') {
      addBaseSlab(19.4, 10.4, 0.18, 2.8, 'concreteDark', 'deck');
      state.walkSurfaces.push({ minX: -9.2, maxX: 9.2, minZ: -2.1, maxZ: 7.6, topY: 0 });
      // Back & side solid interior walls (front-only single avenue danger, no 360°)
      addBox(19.4, 3.6, 0.34, 0, 1.8, 7.65, 'brick');
      addBox(0.34, 3.6, 10.0, -9.45, 1.8, 2.75, 'brick');
      addBox(0.34, 3.6, 10.0, 9.45, 1.8, 2.75, 'brick');
      addBox(19.6, 0.22, 10.2, 0, 3.68, 2.75, 'concreteDark', { walk: false, dynamic: true, castShadow: false });

      // Interior warm ceiling fixtures & point lights so indoor walls/cover are clearly lit
      const miradorLights = [
        { x: -3.8, y: 3.25, z: 2.2, i: 22, d: 20, col: 0xffe9c4 },
        { x: 3.8, y: 3.25, z: 2.2, i: 22, d: 20, col: 0xffe9c4 },
        { x: 0.0, y: 3.2, z: 5.4, i: 18, d: 16, col: 0xfff1d6 }
      ];
      for (const fl of miradorLights) {
        addBox(0.9, 0.08, 0.32, fl.x, 3.53, fl.z, 'steel', { cover: false, castShadow: false });
        addBox(0.78, 0.05, 0.22, fl.x, 3.49, fl.z, 'lampGlow', { cover: false, castShadow: false });
        const pt = new THREE.PointLight(fl.col, fl.i, fl.d, 1.35);
        pt.position.set(fl.x, fl.y, fl.z);
        pt.castShadow = false;
        mapGroup.add(pt);
      }

      // Front facade with 4 wide arched/pillared windows at x = -6.8, -2.5, +2.5, +6.8
      for (const px of [-8.7, -4.65, 0.0, 4.65, 8.7]) {
        addBox(1.25, 3.6, 0.42, px, 1.8, frontZ, 'brick');
      }
      for (const wx of [-6.8, -2.5, 2.5, 6.8]) {
        addBox(2.4, 1.05, 0.36, wx, 0.525, frontZ, 'concrete');
        addBox(2.4, 0.95, 0.38, wx, 3.125, frontZ, 'brick');
      }
      addHintPoint('loophole', 'Ventana central izq.', -2.5, 1.18, frontZ + 0.26, 0.62);
      addHintPoint('loophole', 'Ventana central der.', 2.5, 1.18, frontZ + 0.26, 0.62);
      addBreakableGlass(2.15, 1.55, -6.8, 1.85, frontZ);
      addBreakableGlass(2.15, 1.55, 6.8, 1.85, frontZ);
      addBreakableGlass(2.15, 1.55, -2.5, 1.85, frontZ);

      // Central interior cover wall in front of spawn (0, 0, 4.8) + interior props
      addBox(3.8, 2.45, 0.36, 0, 1.225, 2.7, 'concrete');
      addArmoryRack(0.0, 3.22, 0);
      addProp('sandbag', 1.75, 1.02, 0.52, -2.4, 0, 0.6);
      addProp('wooden_crate', 0.95, 1.25, 0.95, 2.7, 0, 0.45);
      addProp('ammo_box', 0.68, 0.45, 0.45, 1.85, 0, 1.15, { yaw: 0.35 });

      // Elevated West mezzanine (+2.1 m) inside the apartment
      const mx = -6.6, mz = 3.6, my = 2.1;
      addBox(0.24, my, 0.24, mx - 1.7, my / 2, mz - 1.2, 'steel');
      addBox(0.24, my, 0.24, mx + 1.7, my / 2, mz - 1.2, 'steel');
      addBox(0.24, my, 0.24, mx - 1.7, my / 2, mz + 1.2, 'steel');
      addBox(0.24, my, 0.24, mx + 1.7, my / 2, mz + 1.2, 'steel');
      addBox(3.8, 0.2, 2.8, mx, my - 0.1, mz, 'concreteDark', { walk: true });
      addBox(3.5, 0.92, 0.24, mx, my + 0.46, mz - 1.26, 'concrete');
      addLadder(mx + 1.98, mz - 0.2, 0, my, -Math.PI / 2, mx + 1.1, mz - 0.2);
      addStairs(mx + 2.55, mz + 2.0, mz + 0.1, 1.1, 0, my, 5);

      // Elevated East crate vantage
      addClimbCrate(1.25, 0.85, 1.25, 6.5, 0, 1.5, 'crate', 0, 0, 'caja este baja', 'wooden_crate');
      addClimbCrate(1.25, 1.65, 1.25, 6.5, 0, 0.1, 'crate', 0.85, 0, 'caja este alta', 'military_crate');
      addProp('sandbag', 1.35, 0.92, 0.38, 6.5, 1.65, -0.55);

      addTacticalMirror(-4.05, 1.48, frontZ + 0.35, -0.52);
      addTacticalMirror(0.55, 1.48, frontZ + 0.35, 0.48);
      addTacticalMirror(4.05, 1.48, frontZ + 0.35, 0.52);
      addPlayerDecoyRig(-1.75, 0.86, frontZ + 0.37);
    } else if (mDef.id === 'terraza') {
      addBaseSlab(18.6, 13.4, 0.16, 4.1, 'concreteDark', 'deck');
      buildFrontParapetWithMurderHoles(8.8, frontZ, 'concrete');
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

      // New East elevated platform (+1.9 m) & West nest
      const epX = 6.6, epZ = 7.4, epY = 1.9;
      addBox(0.24, epY, 0.24, epX - 1.2, epY / 2, epZ - 1.0, 'steel');
      addBox(0.24, epY, 0.24, epX + 1.2, epY / 2, epZ - 1.0, 'steel');
      addBox(0.24, epY, 0.24, epX - 1.2, epY / 2, epZ + 1.0, 'steel');
      addBox(0.24, epY, 0.24, epX + 1.2, epY / 2, epZ + 1.0, 'steel');
      addBox(2.8, 0.2, 2.4, epX, epY - 0.1, epZ, 'steel', { walk: true });
      addProp('sandbag', 1.6, 0.95, 0.36, epX, epY, epZ - 1.05);
      addLadder(epX - 1.48, epZ, 0, epY, Math.PI / 2, epX - 0.8, epZ);

      addBox(0.38, 2.1, 2.2, -7.4, 1.05, 1.4, 'brick');
      addTacticalMirror(-7.05, 1.42, 0.45, 0.48);
      addTacticalMirror(-0.92, 1.45, -1.12, -0.56);
      addTacticalMirror(1.12, 1.45, -1.12, 0.56);
      addTacticalMirror(-4.25, 1.38, -0.35, -0.45);
      addPlayerDecoyRig(0.45, 0.82, frontZ + 0.32);
    } else if (mDef.id === 'obra') {
      addBaseSlab(19.4, 13.6, 0.16, 4.2, 'concrete', 'concreteDark');
      buildFrontParapetWithMurderHoles(9.2, frontZ, 'orangeBarrier');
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

      // East scaffold (+1.95 m) + catwalk
      const esx = 6.8, esz = 2.6, esy = 1.95;
      addBox(2.8, 0.18, 2.8, esx, esy - 0.09, esz, 'crate', { walk: true });
      addBox(2.2, 0.95, 0.22, esx, esy + 0.475, esz - 1.3, 'orangeBarrier');
      addBox(0.12, 2.6, 0.12, esx - 1.3, 1.3, esz - 1.3, 'hazard');
      addBox(0.12, 2.6, 0.12, esx + 1.3, 1.3, esz - 1.3, 'hazard');
      addBox(0.12, 2.6, 0.12, esx - 1.3, 1.3, esz + 1.3, 'hazard');
      addBox(0.12, 2.6, 0.12, esx + 1.3, 1.3, esz + 1.3, 'hazard');
      addLadder(esx - 1.48, esz, 0, esy, Math.PI / 2, esx - 0.75, esz);

      addClimbCrate(1.35, 0.9, 1.35, 0.75, 0, 2.5, 'crate', 0, 0, 'pallet bajo', 'wooden_crate');
      addClimbCrate(1.45, 1.7, 1.45, 0.75, 0, 4.0, 'crate', 0, 0, 'pallet alto', 'military_crate');
      addProp('sandbag', 1.2, 0.85, 0.35, 0.75, 1.7, 3.35);

      addTacticalMirror(-1.75, 1.45, -0.92, -0.55);
      addTacticalMirror(1.65, 1.45, -0.92, 0.55);
      addTacticalMirror(sx + 0.35, 1.4 + 1.38, sz - 1.05, -0.48);
      addPlayerDecoyRig(0.45, 0.82, frontZ + 0.32);
    } else if (mDef.id === 'puerto') {
      addBaseSlab(20.0, 13.6, 0.18, 4.2, 'concreteDark', 'deck');
      const canal = new THREE.Mesh(new THREE.PlaneGeometry(900, 38), mats.water);
      canal.rotation.x = -Math.PI / 2;
      canal.position.set(0, state.groundY + 0.32, -20.5);
      mapGroup.add(canal);
      buildFrontParapetWithMurderHoles(9.5, frontZ, 'concreteDark');
      addSpawnShelter(-5.2, 6.0, 'contRed', 'steel', 1);

      for (const bx of [-8.0, -2.6, 2.8, 8.0]) {
        addBox(0.32, 0.52, 0.32, bx, 0.26, -1.85, 'rust');
      }

      const c1x = -4.6, c1z = 1.4, c1h = 2.55;
      addBox(2.4, c1h, 3.6, c1x, c1h / 2, c1z, 'contOlive', { walk: true });
      addProp('sandbag', 1.5, 0.92, 0.36, c1x + 0.35, c1h, c1z - 1.62);
      addLadder(c1x + 1.32, c1z + 0.3, 0, c1h, -Math.PI / 2, c1x + 0.4, c1z + 0.3);
      // Catwalk bridge extending from c1 toward center
      addBox(2.6, 0.16, 1.35, -2.1, c1h - 0.08, 2.3, 'steel', { walk: true });

      const c2x = 4.8, c2z = 4.2, c2h = 2.55;
      addBox(2.5, c2h, 5.2, c2x, c2h / 2, c2z, 'contBlue', { walk: true });
      addBox(1.4, 0.95, 0.34, c2x - 0.35, c2h + 0.475, c2z - 2.42, 'steel');
      addClimbCrate(1.3, 0.88, 1.3, c2x - 1.95, 0, c2z + 1.2, 'crate', 0, 0, 'carga 1', 'wooden_crate');
      addClimbCrate(1.3, 1.75, 1.3, c2x - 1.95, 0, c2z - 0.2, 'crate', 1.1, 0, 'carga 2', 'military_crate');

      // Forward East watchpost
      addBox(0.38, 2.15, 2.2, 7.6, 1.075, -0.3, 'brick');
      addTacticalMirror(7.28, 1.45, -1.25, -0.45);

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
    } else if (mDef.id === 'mostar') {
      addBaseSlab(19.2, 12.6, 0.18, 3.9, 'sandstone', 'concrete');
      buildFrontParapetWithMurderHoles(9.2, frontZ, 'sandstone');
      // Central protective baffle wall & light roof covering spawn (0, 0, 5.4) facing forward toward Stari Most
      addBox(3.6, 2.5, 0.42, 0, 1.25, 3.2, 'sandstone');
      addBox(4.0, 0.2, 2.8, 0, 2.55, 4.4, 'scorchedBrick', { walk: false });
      addArmoryRack(0.0, 3.74, 0);
      addTacticalMirror(1.92, 1.44, 3.35, 0.45);

      // Bombed limestone & sandstone ruin flank bays with breakable window panes (leaving center view clear to bridge)
      addBox(1.15, 2.6, 0.44, -8.7, 1.3, -1.25, 'limestone');
      addBox(1.15, 2.6, 0.44, -6.5, 1.3, -1.25, 'limestone');
      addBox(2.4, 0.32, 0.46, -7.6, 2.68, -1.25, 'scorchedBrick');
      addBreakableGlass(1.95, 1.48, -7.6, 1.82, -1.25);

      addBox(1.15, 2.6, 0.44, 6.3, 1.3, -1.25, 'limestone');
      addBox(1.15, 2.6, 0.44, 8.5, 1.3, -1.25, 'limestone');
      addBox(2.4, 0.32, 0.46, 7.4, 2.68, -1.25, 'scorchedBrick');
      addBreakableGlass(1.95, 1.48, 7.4, 1.82, -1.25);

      addProp('sandbag', 1.75, 1.02, 0.5, -2.1, 0, -1.85);
      addProp('concrete_barrier', 1.9, 1.05, 0.55, 4.1, 0, -0.95);
      addProp('barrel_stove', 0.88, 1.28, 0.88, 6.2, 0, 2.1);

      // West limestone & timber sniper lookout tower (+2.25 m)
      const wx = -5.2, wz = 4.4, wy = 2.25;
      for (const [dx, dz] of [[-1.5, -1.1], [1.5, -1.1], [-1.5, 1.1], [1.5, 1.1]]) {
        addBox(0.32, wy, 0.32, wx + dx, wy / 2, wz + dz, 'limestone');
      }
      addBox(3.4, 0.22, 2.6, wx, wy - 0.11, wz, 'logWood', { walk: true });
      addProp('sandbag', 1.65, 0.96, 0.36, wx, wy, wz - 1.12);
      addBox(1.05, 1.1, 0.3, wx - 1.05, wy + 0.55, wz - 1.12, 'sandstone');
      addLadder(wx + 1.82, wz, 0, wy, -Math.PI / 2, wx + 1.0, wz);
      addStairs(wx + 2.45, wz + 1.8, wz - 0.1, 1.05, 0, wy, 5);

      // Elevated East crate vantage (+1.65 m)
      addClimbCrate(1.25, 0.85, 1.25, 6.8, 0, 2.6, 'crate', 0, 0, 'caja caliza', 'wooden_crate');
      addClimbCrate(1.25, 1.65, 1.25, 6.8, 0, 1.2, 'crate', 0.85, 0, 'mirador este', 'military_crate');
      addProp('sandbag', 1.35, 0.92, 0.38, 6.8, 1.65, 0.45);

      addTacticalMirror(-3.65, 1.44, -1.02, -0.52);
      addTacticalMirror(1.52, 1.44, -1.02, 0.52);
      addTacticalMirror(wx + 1.35, wy + 1.38, wz - 0.95, -0.45);
      addPlayerDecoyRig(0.35, 0.84, frontZ + 0.34);
    } else {
      addBaseSlab(19.6, 13.6, 0.18, 4.2, 'concrete', 'asphaltDeck');
      buildFrontParapetWithMurderHoles(9.3, frontZ, 'concrete');
      addSpawnShelter(-4.9, 6.6, 'concreteDark', 'steelLight', 1);

      addBox(1.2, 2.25, 0.48, -1.75, 1.125, -1.25, 'concreteDark');
      addBox(1.2, 2.25, 0.48, 1.95, 1.125, -1.25, 'concreteDark');
      addProp('concrete_barrier', 2.2, 1.05, 0.6, -4.8, 0, -0.6);

      // West elevated gantry post (+2.1 m)
      const wgx = -7.2, wgz = 4.2, wgy = 2.1;
      addBox(0.26, wgy, 0.26, wgx - 1.1, wgy / 2, wgz - 1.0, 'steel');
      addBox(0.26, wgy, 0.26, wgx + 1.1, wgy / 2, wgz - 1.0, 'steel');
      addBox(0.26, wgy, 0.26, wgx - 1.1, wgy / 2, wgz + 1.0, 'steel');
      addBox(0.26, wgy, 0.26, wgx + 1.1, wgy / 2, wgz + 1.0, 'steel');
      addBox(2.6, 0.18, 2.4, wgx, wgy - 0.09, wgz, 'steelLight', { walk: true });
      addProp('concrete_barrier', 2.1, 0.95, 0.5, wgx, wgy, wgz - 0.95);
      addLadder(wgx + 1.42, wgz, 0, wgy, -Math.PI / 2, wgx + 0.75, wgz);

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
    setExposureAndTemp(manualExposure, manualTemp);
  }

  const viaductSignMats = [
    makeHighwaySignMaterial(aniso, toonGrad, 'AV. CENTRAL · KM 14', 'PUENTE CORTADO · DESVÍO →'),
    makeHighwaySignMaterial(aniso, toonGrad, 'SALIDA PUERTO 500m', 'ZONA PORTUARIA ↑')
  ];

  function clearCity() {
    for (const m of cityGroup.children.slice()) {
      m.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
      });
      cityGroup.remove(m);
    }
    state.buildings = [];
    state.windowSlots = [];
    state.cityGlassPanes = [];
    state.ambientWindows = null;
    state.searchlights = null;
    state.streetSpots = [];
    state.cityMeshes = [];
  }

  function buildCity(seed, p) {
    clearCity();
    const preset = state.currentMap.cityPreset;
    const gy = state.groundY;
    paintSky(p);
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

    function pushExtraGeo(mat, geo, x, y, z, rx = 0, ry = 0, rz = 0, shade = 1.0) {
      let g = geo.index ? geo.toNonIndexed() : geo;
      if (g === geo) g = geo.clone();
      _eEuler.set(rx, ry, rz);
      _eQuat.setFromEuler(_eEuler);
      _ePos.set(x, y, z);
      _eM4.compose(_ePos, _eQuat, _eScale);
      g.applyMatrix4(_eM4);
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) {
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      }
      ensureUv12(g);
      const n = g.attributes.position.count;
      const cols = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        cols[i * 3] = shade;
        cols[i * 3 + 1] = shade;
        cols[i * 3 + 2] = shade;
      }
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      for (const k of Object.keys(g.attributes)) {
        if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'uv1' && k !== 'uv2' && k !== 'color') {
          g.deleteAttribute(k);
        }
      }
      if (!extraByMat.has(mat)) extraByMat.set(mat, []);
      extraByMat.get(mat).push(g);
    }

    const lookDummy = new THREE.Object3D();
    const _tint = new THREE.Color();

    function enqueueBuilding(x, z, cols, dcols, rows, styleIdx, active, opts = {}) {
      const w = cols * 3.05;
      const d = dcols * 3.05;
      const h = rows * 3.55;
      const baseY = opts.baseY ?? gy;
      const y = baseY + h / 2;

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

      if (preset === 'mostar_bridge' && !opts.sawtooth) {
        // Pitched Balkan terracotta roof on stone town buildings
        const pitch = new THREE.ConeGeometry(1, 2.6, 4);
        pitch.rotateY(Math.PI / 4);
        pitch.scale(w * 0.74, 1, d * 0.74);
        pitch.translate(0, h / 2 + 1.55, 0);
        const pg = pitch.toNonIndexed();
        pitch.dispose();
        pg.applyMatrix4(matW);
        ensureUv12(pg);
        const pn = pg.attributes.position.count;
        const pCols = new Float32Array(pn * 3).fill(0.95);
        pg.setAttribute('color', new THREE.BufferAttribute(pCols, 3));
        for (const k of Object.keys(pg.attributes)) {
          if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'uv1' && k !== 'uv2' && k !== 'color') pg.deleteAttribute(k);
        }
        if (!extraByMat.has(mats.terracotta)) extraByMat.set(mats.terracotta, []);
        extraByMat.get(mats.terracotta).push(pg);
      } else if ((preset === 'stalingrad_plaza' || preset === 'arctic_forest') && !opts.sawtooth) {
        const snowCap = new THREE.BoxGeometry(w + 0.3, 0.24, d + 0.3);
        snowCap.translate(0, h / 2 + 0.56, 0);
        snowCap.applyMatrix4(matW);
        const sg = snowCap.toNonIndexed();
        snowCap.dispose();
        ensureUv12(sg);
        const sn = sg.attributes.position.count;
        const sCols = new Float32Array(sn * 3).fill(0.96);
        sg.setAttribute('color', new THREE.BufferAttribute(sCols, 3));
        for (const k of Object.keys(sg.attributes)) {
          if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'uv1' && k !== 'uv2' && k !== 'color') sg.deleteAttribute(k);
        }
        if (!extraByMat.has(mats.snow)) extraByMat.set(mats.snow, []);
        extraByMat.get(mats.snow).push(sg);
      } else if (preset === 'vietnam_jungle' && !opts.sawtooth) {
        const thatch = new THREE.ConeGeometry(1, 1.9, 4);
        thatch.rotateY(Math.PI / 4);
        thatch.scale(w * 0.78, 1, d * 0.78);
        thatch.translate(0, h / 2 + 1.2, 0);
        const tg = thatch.toNonIndexed();
        thatch.dispose();
        tg.applyMatrix4(matW);
        ensureUv12(tg);
        const tn = tg.attributes.position.count;
        tg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(tn * 3).fill(0.92), 3));
        for (const k of Object.keys(tg.attributes)) {
          if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'uv1' && k !== 'uv2' && k !== 'color') tg.deleteAttribute(k);
        }
        if (!extraByMat.has(mats.sandbag)) extraByMat.set(mats.sandbag, []);
        extraByMat.get(mats.sandbag).push(tg);
      }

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
      } else if (!opts.noHut && rows >= 4 && rng() < 0.65) {
        const hutW = 2.2 + rng() * 2.5;
        const hutH = 2.0 + rng() * 1.8;
        const hut = new THREE.BoxGeometry(hutW, hutH, hutW);
        hut.translate((rng() - 0.5) * (w * 0.4), h / 2 + hutH / 2 + 0.4, (rng() - 0.5) * (d * 0.3));
        hut.applyMatrix4(matW);
        roofBucket.push(hut);
        // Rooftop antenna / vent box
        if (rng() < 0.7) {
          const ant = new THREE.BoxGeometry(0.18, 3.2 + rng() * 2.5, 0.18);
          ant.translate((rng() - 0.5) * (w * 0.35), h / 2 + 1.9, (rng() - 0.5) * (d * 0.25));
          ant.applyMatrix4(matW);
          roofBucket.push(ant);
        }
      }

      if (active) {
        const isDarkB = (styleIdx % 6 === 0) || rng() < 0.26;
        state.buildings.push({
          id: 'b_' + state.buildings.length,
          spotterBoostUntil: 0,
          w, d, h, cols, rows,
          styleIdx: styleIdx % 6,
          litProfile: isDarkB ? 0.0 : (0.35 + rng() * 0.65),
          dist: Math.hypot(x, z),
          matrixWorld: matW,
          occupied: new Set()
        });
      }
      return { w, d, h };
    }

    const placed = [];

    if (preset === 'mostar_bridge') {
      const cliffY = gy + 4.8;
      // 1. Emerald Neretva river flowing down the canyon (X in -17..+17)
      const neretva = new THREE.Mesh(new THREE.PlaneGeometry(34, 380), mats.neretvaWater);
      neretva.rotation.x = -Math.PI / 2;
      neretva.position.set(0, gy + 0.35, -155);
      cityGroup.add(neretva);

      // Rocky limestone canyon cliffs flanking the river
      pushExtraBox(mats.hillRock, 110, 4.8, 340, -69.5, gy + 2.4, -155);
      pushExtraBox(mats.hillRock, 110, 4.8, 340, 69.5, gy + 2.4, -155);
      pushExtraBox(mats.hillRock, 4.2, 2.2, 180, -14.8, gy + 1.1, -85);
      pushExtraBox(mats.hillRock, 4.2, 2.2, 180, 14.8, gy + 1.1, -85);

      // 2. Stari Most (Old Bridge of Mostar) at x = 0, z = -34
      const brZ = -34.0;
      const archY = (u) => cliffY + 9.2 * (1 - 0.72 * u * u - 0.28 * Math.abs(u));
      const deckY = (u) => (gy + 15.1) - 5.9 * Math.abs(u);
      // Stone abutments on left & right canyon walls
      pushExtraBox(mats.limestone, 4.2, 9.4, 5.2, -14.8, gy + 4.7, brZ);
      pushExtraBox(mats.limestone, 4.2, 9.4, 5.2, 14.8, gy + 4.7, brZ);

      const segs = 14;
      for (let i = 0; i < segs; i++) {
        const u0 = -1 + (2 * i) / segs;
        const u1 = -1 + (2 * (i + 1)) / segs;
        const um = (u0 + u1) * 0.5;
        const x0 = u0 * 14.0;
        const x1 = u1 * 14.0;
        const y0 = archY(u0);
        const y1 = archY(u1);
        const ym = (y0 + y1) * 0.5;
        const dx = x1 - x0;
        const dy = y1 - y0;
        const segLen = Math.hypot(dx, dy) + 0.16;
        const angZ = Math.atan2(dy, dx);
        pushExtraBox(mats.limestone, segLen, 0.95, 4.1, um * 14.0, ym, brZ, 0, 0, angZ);

        // Steep humpback stone deck & spandrel infill + side parapets
        const dm = deckY(um);
        const dAngZ = -Math.sign(um || 0.001) * Math.atan2(5.9, 14.0);
        pushExtraBox(mats.limestone, segLen * 0.98, 0.45, 4.0, um * 14.0, dm, brZ, 0, 0, dAngZ);
        const spH = Math.max(0.4, dm - ym);
        pushExtraBox(mats.sandstone, dx * 0.96, spH, 3.6, um * 14.0, ym + spH * 0.5, brZ);
        pushExtraBox(mats.limestone, segLen * 0.96, 0.85, 0.28, um * 14.0, dm + 0.48, brZ + 1.85, 0, 0, dAngZ);
        pushExtraBox(mats.limestone, segLen * 0.96, 0.85, 0.28, um * 14.0, dm + 0.48, brZ - 1.85, 0, 0, dAngZ);
      }
      // 1993 war-time sandbag & timber protective screens on bridge ends
      pushExtraBox(mats.sandbag, 3.2, 1.15, 0.7, -11.2, gy + 10.6, brZ + 1.1);
      pushExtraBox(mats.sandbag, 3.2, 1.15, 0.7, 11.2, gy + 10.6, brZ + 1.1);
      pushExtraBox(mats.logWood, 2.8, 1.4, 0.45, -8.8, gy + 11.8, brZ + 1.5, 0, 0, 0.32);
      pushExtraBox(mats.logWood, 2.8, 1.4, 0.45, 8.8, gy + 11.8, brZ + 1.5, 0, 0, -0.32);

      // Halebija Tower (west, x = -17.8) & Tara Tower (east, x = +17.8)
      pushExtraBox(mats.limestone, 6.4, 15.5, 6.4, -17.8, gy + 7.75, brZ);
      pushExtraBox(mats.scorchedBrick, 2.8, 4.2, 0.45, -17.8, gy + 11.5, brZ + 3.25);
      pushExtraGeo(mats.slateRoof, new THREE.ConeGeometry(4.9, 4.2, 4), -17.8, gy + 17.5, brZ, 0, Math.PI / 4, 0, 0.92);

      pushExtraBox(mats.limestone, 6.8, 16.5, 6.8, 17.8, gy + 8.25, brZ);
      pushExtraBox(mats.scorchedBrick, 3.1, 3.8, 0.45, 17.8, gy + 12.2, brZ + 3.45);
      pushExtraGeo(mats.slateRoof, new THREE.ConeGeometry(5.2, 4.6, 8), 17.8, gy + 18.7, brZ, 0, 0, 0, 0.92);

      // 3. Ottoman Mosques with domes & minarets
      const pushMosque = (mx, my, mz, sc, damaged = false) => {
        const bw = 9.2 * sc, bh = 7.6 * sc, bd = 9.2 * sc;
        pushExtraBox(mats.limestone, bw, bh, bd, mx, my + bh / 2, mz);
        // Octagonal drum & lead main dome
        pushExtraGeo(mats.limestone, new THREE.CylinderGeometry(3.7 * sc, 3.9 * sc, 1.9 * sc, 8), mx, my + bh + 0.95 * sc, mz, 0, 0, 0, 0.95);
        pushExtraGeo(mats.slateRoof, new THREE.SphereGeometry(3.65 * sc, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.52), mx, my + bh + 1.85 * sc, mz, 0, 0, 0, 0.92);
        // Front porch columns & 3 small domes
        for (const ox of [-2.8 * sc, 0, 2.8 * sc]) {
          pushExtraBox(mats.limestone, 0.55 * sc, 4.2 * sc, 0.55 * sc, mx + ox, my + 2.1 * sc, mz + bd / 2 + 1.7 * sc);
          pushExtraGeo(mats.slateRoof, new THREE.SphereGeometry(1.15 * sc, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.52), mx + ox, my + 4.35 * sc, mz + bd / 2 + 0.85 * sc, 0, 0, 0, 0.9);
        }
        // Tall pencil minaret (or shell-damaged minaret)
        const minX = mx + (mx >= 0 ? -bw * 0.56 : bw * 0.56);
        const minZ = mz + bd * 0.35;
        const shaftH = damaged ? 11.2 * sc : 16.5 * sc;
        pushExtraBox(mats.limestone, 1.9 * sc, 4.2 * sc, 1.9 * sc, minX, my + 2.1 * sc, minZ);
        pushExtraGeo(mats.limestone, new THREE.CylinderGeometry(0.66 * sc, 0.82 * sc, shaftH, 10), minX, my + 4.2 * sc + shaftH * 0.5, minZ, 0, 0, 0, 0.96);
        if (damaged) {
          pushExtraBox(mats.scorchedBrick, 1.3 * sc, 1.4 * sc, 1.3 * sc, minX, my + 4.2 * sc + shaftH, minZ);
        } else {
          // Serefe balcony + conical lead spire
          pushExtraGeo(mats.limestone, new THREE.CylinderGeometry(1.08 * sc, 0.72 * sc, 0.75 * sc, 10), minX, my + 4.2 * sc + shaftH * 0.76, minZ, 0, 0, 0, 0.92);
          pushExtraGeo(mats.slateRoof, new THREE.ConeGeometry(0.72 * sc, 4.2 * sc, 10), minX, my + 4.2 * sc + shaftH + 2.1 * sc, minZ, 0, 0, 0, 0.94);
        }
      };

      pushMosque(18.5, cliffY, -47.5, 1.15, false); // Koski Mehmed Pasha (right bank behind Tara Tower)
      pushMosque(-21.5, cliffY, -49.0, 1.05, true); // Damaged West Bank Mosque (behind Halebija Tower)
      pushMosque(32.0, cliffY + 0.4, -82.0, 1.2, false); // Karadjoz Bey Mosque

      // 4. Hero riverside Mostar Old Town buildings + war ruins
      const heroBanks = [
        { x: -25.5, z: -25.0, cols: 4, dcols: 3, rows: 3, style: 0 },
        { x: -33.0, z: -42.0, cols: 5, dcols: 4, rows: 4, style: 1 },
        { x: -22.5, z: -50.0, cols: 4, dcols: 3, rows: 3, style: 2 },
        { x: -38.0, z: -72.0, cols: 5, dcols: 4, rows: 4, style: 4 },
        { x: 25.5, z: -25.0, cols: 4, dcols: 3, rows: 3, style: 3 },
        { x: 34.0, z: -43.0, cols: 5, dcols: 4, rows: 4, style: 5 },
        { x: 23.0, z: -69.0, cols: 4, dcols: 4, rows: 4, style: 0 },
        { x: 39.0, z: -74.0, cols: 5, dcols: 4, rows: 3, style: 2 }
      ];
      for (const hb of heroBanks) {
        enqueueBuilding(hb.x, hb.z, hb.cols, hb.dcols, hb.rows, hb.style, true, { baseY: cliffY });
        placed.push({ x: hb.x, z: hb.z, r: Math.max(hb.cols, hb.dcols) * 3.05 * 0.72 });
      }
      // Low terracotta-roofed old bazaar shops & bombed brick shells along riverbanks
      pushExtraBox(mats.sandstone, 6.2, 4.2, 4.4, -22.5, cliffY + 2.1, -39.5);
      pushExtraGeo(mats.terracotta, new THREE.ConeGeometry(4.4, 2.2, 4), -22.5, cliffY + 5.2, -39.5, 0, Math.PI / 4, 0, 0.94);
      pushExtraBox(mats.scorchedBrick, 7.0, 5.4, 0.55, 22.8, cliffY + 2.7, -40.5, 0, -0.22);
      pushExtraBox(mats.scorchedBrick, 6.4, 4.8, 0.55, -16.8, cliffY + 2.4, -21.5, 0, 0.28);

      // Street/bridge-level cover spots
      state.streetSpots.push(
        { pos: new THREE.Vector3(-11.2, gy + 10.6, brZ + 2.3), yaw: 0, dist: Math.hypot(-11.2, brZ + 2.3), groupKey: 'bridge_w', occupied: false },
        { pos: new THREE.Vector3(11.2, gy + 10.6, brZ + 2.3), yaw: 0, dist: Math.hypot(11.2, brZ + 2.3), groupKey: 'bridge_e', occupied: false },
        { pos: new THREE.Vector3(-15.2, cliffY + 1.15, -22.5), yaw: 0, dist: Math.hypot(-15.2, -22.5), groupKey: 'bank_w', occupied: false },
        { pos: new THREE.Vector3(15.2, cliffY + 1.15, -22.5), yaw: 0, dist: Math.hypot(15.2, -22.5), groupKey: 'bank_e', occupied: false }
      );
    } else if (preset === 'avenue_front') {
      // Opposite sidewalk along z = -31.5
      pushExtraBox(mats.sidewalk, 110, 0.32, 7.0, 0, gy + 0.16, -32.0);
      // 3 Hero buildings directly facing the player apartment (fixedYaw = 0)
      const heroFront = [
        { x: -21, z: -36, cols: 5, dcols: 4, rows: 4, style: 0 },
        { x: 0, z: -38, cols: 6, dcols: 4, rows: 4, style: 2 },
        { x: 21, z: -36, cols: 5, dcols: 4, rows: 4, style: 4 }
      ];
      for (const hb of heroFront) {
        enqueueBuilding(hb.x, hb.z, hb.cols, hb.dcols, hb.rows, hb.style, true, { fixedYaw: 0 });
        placed.push({ x: hb.x, z: hb.z, r: Math.max(hb.cols, hb.dcols) * 3.05 * 0.72 });
      }
      // Street-level stylized vehicles, barricades & kiosk with registered shooter spots behind them
      const parkedCarGeo = createStylizedVehicleGeometry();
      const carPositions = [
        { x: -13.0, z: -21.0, col: mats.contRed, gKey: 'street_w', yaw: Math.PI / 2 },
        { x: -3.5, z: -24.5, col: mats.vanBody, gKey: 'street_c', yaw: -Math.PI / 2 },
        { x: 8.5, z: -22.0, col: mats.contBlue, gKey: 'street_e', yaw: Math.PI / 2 },
        { x: 17.5, z: -26.0, col: mats.contOlive, gKey: 'street_e', yaw: -Math.PI / 2 }
      ];
      for (const cp of carPositions) {
        pushExtraGeo(cp.col, parkedCarGeo.bodyGeo, cp.x, gy + 0.62, cp.z, 0, cp.yaw, 0, 1.0);
        pushExtraGeo(mats.vanGlass, parkedCarGeo.cabinGeo, cp.x, gy + 0.62, cp.z, 0, cp.yaw, 0, 1.0);
        state.streetSpots.push({
          pos: new THREE.Vector3(cp.x, gy + 1.15, cp.z - 1.35),
          yaw: 0,
          dist: Math.hypot(cp.x, cp.z - 1.35),
          groupKey: cp.gKey,
          occupied: false
        });
      }
      parkedCarGeo.bodyGeo.dispose();
      parkedCarGeo.cabinGeo.dispose();
      for (const [bx, bz, gKey] of [[-8.5, -18.5, 'street_w'], [3.5, -19.0, 'street_c']]) {
        pushExtraBox(mats.concreteDark, 3.2, 1.15, 0.75, bx, gy + 0.575, bz);
        state.streetSpots.push({
          pos: new THREE.Vector3(bx, gy + 1.15, bz - 1.0),
          yaw: 0,
          dist: Math.hypot(bx, bz - 1.0),
          groupKey: gKey,
          occupied: false
        });
      }
      // Corner kiosk with awning
      pushExtraBox(mats.brick, 4.2, 2.5, 3.2, 14.5, gy + 1.25, -22.0);
      pushExtraBox(mats.awningRed, 4.5, 0.22, 1.2, 14.5, gy + 2.35, -20.2, 0.22);
    } else if (preset === 'harbor') {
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
      state.streetSpots.push(
        { pos: new THREE.Vector3(-10.0, gy + 3.2, -37.2), yaw: 0, dist: Math.hypot(-10, -37.2), groupKey: 'street_w', occupied: false },
        { pos: new THREE.Vector3(11.0, gy + 3.2, -37.2), yaw: 0, dist: Math.hypot(11, -37.2), groupKey: 'street_e', occupied: false }
      );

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
      // 2 Green Overhead Highway Sign Portals with legible illustrated lettering
      const portalDefs = [
        { gz: -29, mat: viaductSignMats[0] },
        { gz: -64, mat: viaductSignMats[1] }
      ];
      for (const pd0 of portalDefs) {
        pushExtraBox(mats.steelLight, 0.42, 6.2, 0.42, -8.1, 3.0, pd0.gz);
        pushExtraBox(mats.steelLight, 0.42, 6.2, 0.42, 8.1, 3.0, pd0.gz);
        pushExtraBox(mats.steelLight, 17.0, 0.45, 0.45, 0, 5.9, pd0.gz);
        const signGeo = new THREE.BoxGeometry(10.5, 2.1, 0.18);
        signGeo.translate(0, 5.5, pd0.gz + 0.25);
        const sm = new THREE.Mesh(signGeo, pd0.mat);
        sm.matrixAutoUpdate = false;
        sm.updateMatrix();
        cityGroup.add(sm);
        state.cityMeshes.push(sm);
      }
    }

    let tries = 0;
    const targetCount =
      preset === 'mostar_bridge' ? 16 :
      preset === 'avenue_front' ? 8 :
      preset === 'arctic_forest' || preset === 'vietnam_jungle' || preset === 'vietnam_us_base' ? 14 :
      preset === 'harbor' ? 20 :
      preset === 'desert_town' ? 22 : 25;

    while (state.buildings.length < targetCount && tries < 950) {
      tries++;
      const isNam = preset === 'vietnam_jungle' || preset === 'vietnam_us_base';
      const spread = preset === 'avenue_front' ? 0.82 : preset === 'mostar_bridge' ? 1.55 : preset === 'viaduct' ? 2.15 : preset === 'arctic_forest' || isNam ? 1.55 : 1.9;
      const ang = (rng() * 2 - 1) * spread;
      const minD =
        preset === 'mostar_bridge' ? 42 :
        preset === 'avenue_front' ? 54 :
        preset === 'harbor' ? 48 :
        preset === 'arctic_forest' ? 26 :
        isNam ? 32 :
        preset === 'desert_town' ? 28 :
        preset === 'canyon' ? 32 :
        preset === 'stalingrad_plaza' ? 38 : 34;
      const spanD = preset === 'avenue_front' ? 38 : preset === 'mostar_bridge' ? 76 : preset === 'arctic_forest' || isNam ? 74 : preset === 'desert_town' ? 85 : 110;
      const dist = minD + rng() * spanD;
      const x = Math.sin(ang) * dist;
      const z = -Math.cos(ang) * dist;
      if (z > -16) continue;
      if (isNam && Math.abs(z + 24.5) < 9.5) continue;
      if (preset === 'mostar_bridge' && Math.abs(x) < 17) continue;
      if (preset === 'avenue_front' && (z > -44 || Math.abs(ang) > 0.82)) continue;
      if (preset === 'stalingrad_plaza' && Math.abs(x) < 18 && z > -50) continue;
      if (preset === 'viaduct' && Math.abs(x) < 13.5 && z > -145) continue;
      if (preset === 'harbor' && Math.abs(x) < 42 && z > -60) continue;

      const cols =
        preset === 'arctic_forest' || isNam ? 3 + Math.floor(rng() * 2) :
        preset === 'harbor' ? 5 + Math.floor(rng() * 5) :
        4 + Math.floor(rng() * 4);
      const dcols = preset === 'arctic_forest' || isNam ? 3 + Math.floor(rng() * 2) : 4 + Math.floor(rng() * 3);
      const rad = Math.max(cols, dcols) * 3.05 * 0.72;
      if (placed.some((p0) => Math.hypot(p0.x - x, p0.z - z) < p0.r + rad + 4.2)) continue;

      let rows;
      if (preset === 'mostar_bridge') rows = 3 + Math.floor(rng() * 2); // 3-4 story Mostar stone blocks
      else if (preset === 'avenue_front') rows = 4 + Math.floor(rng() * 3); // 4-6 story front avenue blocks
      else if (preset === 'arctic_forest') rows = 2 + Math.floor(rng() * 2); // 2-3 story timber cabins/outposts
      else if (preset === 'vietnam_jungle') rows = 1 + Math.floor(rng() * 2); // 1-2 story bamboo huts / jungle bunkers
      else if (preset === 'vietnam_us_base') rows = 2 + Math.floor(rng() * 2); // 2-3 story US fire-base barracks / guard towers
      else if (preset === 'harbor') rows = 3 + Math.floor(rng() * 3); // 3-5 story industrial halls
      else if (preset === 'desert_town') rows = 2 + Math.floor(rng() * 3); // 2-4 story adobe compounds
      else if (preset === 'stalingrad_plaza') rows = 3 + Math.floor(rng() * 3); // 3-5 story 1940s brick blocks
      else if (preset === 'viaduct') rows = 3 + Math.floor(rng() * 4); // 3-6 story highway warehouses
      else if (preset === 'canyon') rows = 4 + Math.floor(rng() * 5); // 4-8 story construction zone
      else if (preset === 'noir_towers') rows = 10 + Math.floor(rng() * 10); // 10-19 story neon skyscrapers
      else rows = 4 + Math.floor(rng() * 6); // 4-9 story downtown buildings

      const styleIdx = Math.floor(rng() * 6);
      enqueueBuilding(x, z, cols, dcols, rows, styleIdx, true, {
        baseY: preset === 'mostar_bridge' ? gy + 4.8 : undefined,
        sawtooth: preset === 'harbor' && rng() < 0.65,
        noHut: preset === 'arctic_forest' || preset === 'mostar_bridge' || isNam
      });
      placed.push({ x, z, r: rad });
    }

    const isNamBg = preset === 'vietnam_jungle' || preset === 'vietnam_us_base';
    const bgCount = preset === 'arctic_forest' || isNamBg ? 14 : 28;
    for (let i = 0; i < bgCount; i++) {
      const ang = (i / bgCount) * Math.PI * 2 + rng() * 0.08;
      const dist = preset === 'arctic_forest' || isNamBg ? 155 + rng() * 65 : 215 + rng() * 85;
      const bx = Math.sin(ang) * dist;
      const bz = -Math.cos(ang) * dist;
      if (preset === 'mostar_bridge' && Math.abs(bx) < 28 && bz < 10) continue;
      const bgRows =
        preset === 'mostar_bridge' ? 2 + Math.floor(rng() * 2) :
        preset === 'arctic_forest' || isNamBg ? 1 + Math.floor(rng() * 2) :
        preset === 'harbor' || preset === 'desert_town' || preset === 'stalingrad_plaza' ? 3 + Math.floor(rng() * 3) :
        preset === 'noir_towers' ? 12 + Math.floor(rng() * 14) :
        6 + Math.floor(rng() * 8);
      enqueueBuilding(
        bx,
        bz,
        5 + Math.floor(rng() * 4),
        4 + Math.floor(rng() * 4),
        bgRows,
        Math.floor(rng() * 6),
        false,
        {
          baseY: preset === 'mostar_bridge' ? gy + 4.8 : undefined,
          noHut: preset === 'arctic_forest' || preset === 'mostar_bridge' || isNamBg
        }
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
    const flushExtraByMat = () => {
      for (const [mat, geos] of extraByMat.entries()) {
        if (!geos.length) continue;
        const mixed = geos.some((g) => !!g.index) && geos.some((g) => !g.index);
        const batch = mixed ? geos.map((g) => (g.index ? g.toNonIndexed() : g)) : geos;
        const merged = mergeGeometries(batch, false);
        geos.forEach((g) => g.dispose());
        if (batch !== geos) batch.forEach((g) => g.dispose());
        if (!merged) continue;
        const em = new THREE.Mesh(merged, mat);
        em.matrixAutoUpdate = false;
        em.updateMatrix();
        cityGroup.add(em);
        state.cityMeshes.push(em);
      }
      extraByMat.clear();
    };
    flushExtraByMat();

    const custom = CUSTOM_MAPS.get(state.currentMap.id);
    if (custom && custom.builder.buildCityExtras) {
      custom.builder.buildCityExtras(mapHelpers, rng);
    }

    // Build mission-specific streets, trees, streetlamps & layered horizon landscape
    const landscape = buildMissionLandscapeAndStreets({
      preset,
      mapId: state.currentMap.id,
      gy,
      p,
      rng,
      mats,
      pushExtraBox,
      pushExtraGeo,
      cityGroup
    });
    flushExtraByMat();
    state.searchlights = landscape.searchlights || null;

    // Build persistent Living Windows Pool (decoupled from enemy spawns)
    const sortedB = state.buildings.slice().sort((a, b) => a.dist - b.dist);
    const winFrameGeos = [];
    const curtainEntries = [];
    const winQuat = new THREE.Quaternion();
    const winPos = new THREE.Vector3();
    const winM4 = new THREE.Matrix4();
    const winScale = new THREE.Vector3(1, 1, 1);
    const winFwd = new THREE.Vector3();
    const minWinY = gy + 1.35;
    const isWarTheme = p.archTheme === 'stalingrad' || p.archTheme === 'mostar' || p.archTheme === 'arctic' || p.archTheme === 'vietnam';

    for (const b of sortedB) {
      if (state.windowSlots.length >= 88) break;
      const maxSlotsB = b.dist < 95 ? 7 : 4;
      const minRow = b.rows <= 4 ? 0 : 1;
      const pickedKeys = new Set();
      let addedB = 0;
      let attempts = 0;
      while (addedB < maxSlotsB && attempts < 24 && state.windowSlots.length < 88) {
        attempts++;
        const c = Math.floor(rng() * b.cols);
        const r = minRow + Math.floor(rng() * Math.max(1, b.rows - minRow));
        const key = `${c}:${r}`;
        if (pickedKeys.has(key)) continue;
        const lx = -b.w / 2 + (c + 0.5) * 3.05;
        const ly = -b.h / 2 + (r + 0.5) * 3.55;
        const lz = b.d / 2 + 0.46;
        const wp = new THREE.Vector3(lx, ly, lz).applyMatrix4(b.matrixWorld);
        if (wp.y < minWinY) continue;
        pickedKeys.add(key);

        winQuat.setFromRotationMatrix(b.matrixWorld);
        winFwd.set(0, 0, 1).applyQuaternion(winQuat).normalize();

        const litProb = THREE.MathUtils.clamp((p.litP ?? 0.12) * (b.litProfile ?? 0.5) * 1.65, 0, 0.72);
        let lightMode = 'off';
        if (rng() < litProb) {
          const lr = rng();
          lightMode = lr < 0.58 ? 'warm' : lr < 0.80 ? 'cool' : lr < 0.92 ? 'tv' : 'dim';
        } else if (rng() < 0.14) {
          lightMode = 'dim';
        }

        const hasCurtain = rng() < (isWarTheme ? 0.42 : 0.62);
        const curtainSide = hasCurtain ? pick(['left', 'right', 'top'], rng) : null;

        // Frame geometry merged into 1 draw call
        winM4.compose(wp, winQuat, winScale);
        const fg = charAssets.G.winFrameMerged.clone();
        fg.applyMatrix4(winM4);
        winFrameGeos.push(fg);

        // Persistent invisible glass raycast collider (rendered via 1 single InstancedMesh)
        const gp = new THREE.Mesh(charAssets.G.winPane, mats.colliderHit);
        gp.position.copy(wp).addScaledVector(winFwd, 0.25);
        gp.quaternion.copy(winQuat);
        gp.updateMatrix();
        gp.userData = { breakableGlass: true, broken: false, glassOrigin: 'enemy_window' };
        cityGroup.add(gp);
        state.cityGlassPanes.push(gp);

        const slotObj = {
          id: 'ws_' + state.windowSlots.length,
          b,
          c,
          r,
          key,
          wp: wp.clone(),
          quat: winQuat.clone(),
          fwd: winFwd.clone(),
          dist: wp.length(),
          occupied: false,
          hasCurtain,
          curtainSide,
          lightMode,
          tvFlicker: lightMode === 'tv',
          instIdx: state.windowSlots.length,
          glassPane: gp
        };
        gp.userData.slot = slotObj;
        state.windowSlots.push(slotObj);
        if (hasCurtain) curtainEntries.push(slotObj);
        addedB++;
      }
    }

    if (winFrameGeos.length) {
      const mergedFrames = mergeGeometries(winFrameGeos, false);
      winFrameGeos.forEach((g) => g.dispose());
      if (mergedFrames) {
        const fm = new THREE.Mesh(mergedFrames, charAssets.M.winTrim);
        fm.userData.isWindowFrame = true;
        fm.matrixAutoUpdate = false;
        fm.updateMatrix();
        cityGroup.add(fm);
        state.cityMeshes.push(fm);
      }
    }

    const computeSlotColor = (modeName, outCol) => {
      if (modeName === 'warm') return outCol.set(p.interior || '#ffd38a');
      if (modeName === 'cool') return outCol.set(p.archTheme === 'noir' ? '#5ae8ff' : '#c2e2ff');
      if (modeName === 'tv') return outCol.set('#6cbcff');
      if (modeName === 'dim') return outCol.set(p.archTheme === 'noir' ? '#243044' : '#4a4035');
      return outCol.set(p.archTheme === 'stalingrad' ? '#121418' : '#101620');
    };

    if (state.windowSlots.length) {
      const backInst = new THREE.InstancedMesh(charAssets.G.winBack, winBackMat, state.windowSlots.length);
      const col = new THREE.Color();
      const baseColors = [];
      state.windowSlots.forEach((sl, idx) => {
        winPos.copy(sl.wp).addScaledVector(sl.fwd, -0.34);
        winM4.compose(winPos, sl.quat, winScale);
        backInst.setMatrixAt(idx, winM4);
        computeSlotColor(sl.lightMode, col);
        backInst.setColorAt(idx, col);
        baseColors.push(col.clone());
      });
      backInst.instanceMatrix.needsUpdate = true;
      if (backInst.instanceColor) backInst.instanceColor.needsUpdate = true;
      cityGroup.add(backInst);
      state.ambientWindows = {
        backInst,
        baseColors,
        nextToggleAt: 2.8,
        computeSlotColor,
        isWarBlackout: isWarTheme
      };

      // Render all window glass panes in 1 InstancedMesh draw call
      const glassInst = new THREE.InstancedMesh(charAssets.G.winPane, charAssets.M.winGlass, state.windowSlots.length);
      glassInst.renderOrder = 2;
      state.windowSlots.forEach((sl, idx) => {
        const gp = sl.glassPane;
        glassInst.setMatrixAt(idx, gp.matrix);
        gp.userData.glassInst = glassInst;
        gp.userData.glassInstId = idx;
        gp.userData.glassMatrix = gp.matrix.clone();
      });
      glassInst.instanceMatrix.needsUpdate = true;
      cityGroup.add(glassInst);
    }

    if (curtainEntries.length) {
      const cGeo = new THREE.PlaneGeometry(1, 1);
      const curtainInst = new THREE.InstancedMesh(cGeo, curtainMat, curtainEntries.length);
      const cCol = new THREE.Color();
      const cPalette = [0xcfc5b0, 0x8e9aa8, 0xa27568, 0x6d7c6a, 0x555c66];
      const localOff = new THREE.Vector3();
      const cScale = new THREE.Vector3();
      curtainEntries.forEach((sl, idx) => {
        if (sl.curtainSide === 'left') {
          localOff.set(-0.52, 0.0, 0.12);
          cScale.set(0.86, 2.12, 1);
        } else if (sl.curtainSide === 'right') {
          localOff.set(0.52, 0.0, 0.12);
          cScale.set(0.86, 2.12, 1);
        } else {
          localOff.set(0.0, 0.62, 0.12);
          cScale.set(1.86, 0.88, 1);
        }
        localOff.applyQuaternion(sl.quat);
        winPos.copy(sl.wp).add(localOff);
        winM4.compose(winPos, sl.quat, cScale);
        curtainInst.setMatrixAt(idx, winM4);
        cCol.setHex(cPalette[idx % cPalette.length]);
        curtainInst.setColorAt(idx, cCol);
      });
      curtainInst.instanceMatrix.needsUpdate = true;
      if (curtainInst.instanceColor) curtainInst.instanceColor.needsUpdate = true;
      cityGroup.add(curtainInst);
    }

    cityGroup.updateMatrixWorld(true);
    syncOccluders();
  }

  function syncOccluders() {
    const activeDestr = (state.destructibleCovers || [])
      .filter((dc) => !dc.destroyed && dc.mesh)
      .map((dc) => dc.mesh);
    state.occluders = [ground, ...state.coverOcc, ...activeDestr, ...(state.cityMeshes || [])];
  }

  const _damageTint = new THREE.Color(0x4a4540);
  function applyCoverStage(entry) {
    const minSy = entry.minScaleY ?? 0.14;
    const lockGeometry = !entry.canCollapse && minSy >= 0.999;
    if (!lockGeometry) {
      const tStage = entry.stage === 3 ? 1.0 : entry.stage === 2 ? 0.62 : entry.stage === 1 ? 0.28 : 0.0;
      const sy = 1.0 + (minSy - 1.0) * tStage;
      entry.mesh.scale.set(1, sy, 1);
      entry.mesh.position.y = entry.minY + (entry.baseH * sy) * 0.5;
      entry.mesh.updateMatrixWorld(true);
      if (entry.visualObj) {
        entry.visualObj.scale.y = (entry.baseVisualScaleY || 1) * sy;
        entry.visualObj.updateMatrixWorld(true);
      }
      if (entry.solidBox) {
        entry.solidBox.maxY = entry.minY + entry.baseH * sy;
      }
    }
    if (entry.origColor && entry.mesh.material?.color) {
      let darkK = 0;
      if (entry.canCollapse) {
        darkK = entry.stage === 3 ? 0.62 : entry.stage === 2 ? 0.30 : entry.stage === 1 ? 0.16 : 0;
      } else {
        const mul = entry.coverMat === 'metal' ? 0.5 : 1.0;
        darkK = (entry.stage === 3 ? 0.16 : entry.stage === 2 ? 0.10 : entry.stage === 1 ? 0.05 : 0) * mul;
      }
      entry.mesh.material.color.copy(entry.origColor).lerp(_damageTint, darkK);
    }
  }

  function damageCover(entry, amount) {
    if (!entry || entry.destroyed) {
      return { stageChanged: false, stage: 3, destroyed: Boolean(entry?.destroyed), coverMat: entry?.coverMat || 'masonry', canCollapse: Boolean(entry?.canCollapse) };
    }
    const scaledDmg = Math.max(0, amount * (entry.dmgMul ?? 1.0));
    entry.hp = Math.max(0, entry.hp - scaledDmg);
    const ratio = entry.hp / Math.max(1, entry.maxHp);
    const nextStage = ratio <= 0 ? 3 : ratio <= 0.34 ? 2 : ratio <= 0.68 ? 1 : 0;
    const stageChanged = nextStage !== entry.stage;
    entry.stage = nextStage;
    if (entry.canCollapse && nextStage === 3) {
      entry.destroyed = true;
      applyCoverStage(entry);
      syncOccluders();
    } else if (stageChanged) {
      applyCoverStage(entry);
    }
    return {
      stageChanged,
      stage: nextStage,
      destroyed: entry.destroyed,
      coverMat: entry.coverMat || 'masonry',
      canCollapse: Boolean(entry.canCollapse)
    };
  }

  function resetDestructibleCovers() {
    for (const entry of state.destructibleCovers || []) {
      entry.hp = entry.maxHp;
      entry.stage = 0;
      entry.destroyed = false;
      applyCoverStage(entry);
    }
    syncOccluders();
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

  const _ambCol = new THREE.Color();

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
        _carM.compose(new THREE.Vector3(c.x, baseCarY + 0.62, c.z), _carQ, _carS);
        carInst.setMatrixAt(i, _carM);
        carCabinInst.setMatrixAt(i, _carM);
        _carM.compose(new THREE.Vector3(c.x + c.dir * 2.3, baseCarY + 0.7, c.z), _carQ, _carS);
        headInst.setMatrixAt(i, _carM);
        _carM.compose(new THREE.Vector3(c.x - c.dir * 2.3, baseCarY + 0.7, c.z), _carQ, _carS);
        tailInst.setMatrixAt(i, _carM);
      }
      carInst.instanceMatrix.needsUpdate = true;
      carCabinInst.instanceMatrix.needsUpdate = true;
      headInst.instanceMatrix.needsUpdate = true;
      tailInst.instanceMatrix.needsUpdate = true;
    }

    // Living windows: subtle TV flicker + occasional empty-room light toggle
    const aw = state.ambientWindows;
    if (aw && cityGroup.visible && aw.backInst) {
      let dirtyColors = false;
      for (let i = 0; i < state.windowSlots.length; i++) {
        const sl = state.windowSlots[i];
        if (!sl.tvFlicker) continue;
        const pulse = 0.72 + 0.28 * Math.sin(wClock * 7.5 + i * 1.9) * Math.cos(wClock * 11.3 + i);
        _ambCol.copy(aw.baseColors[i]).multiplyScalar(pulse);
        aw.backInst.setColorAt(i, _ambCol);
        dirtyColors = true;
      }
      if (wClock >= aw.nextToggleAt && state.windowSlots.length) {
        aw.nextToggleAt = wClock + (aw.isWarBlackout ? 5.2 + Math.random() * 4.5 : 2.6 + Math.random() * 3.8);
        const cand = state.windowSlots[Math.floor(Math.random() * state.windowSlots.length)];
        if (cand && !cand.occupied && cand.b.litProfile > 0.05) {
          if (cand.lightMode === 'off') {
            cand.lightMode = Math.random() < 0.7 ? 'warm' : 'dim';
          } else if (cand.lightMode !== 'tv') {
            cand.lightMode = 'off';
          }
          aw.computeSlotColor(cand.lightMode, aw.baseColors[cand.instIdx]);
          aw.backInst.setColorAt(cand.instIdx, aw.baseColors[cand.instIdx]);
          dirtyColors = true;
        }
      }
      if (dirtyColors && aw.backInst.instanceColor) {
        aw.backInst.instanceColor.needsUpdate = true;
      }
    }

    if (state.searchlights && cityGroup.visible) {
      state.searchlights[0].rotation.z = -0.35 + Math.sin(wClock * 0.42) * 0.22;
      state.searchlights[1].rotation.z = 0.32 + Math.cos(wClock * 0.37) * 0.24;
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
    lights: { sun, hemi },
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
    setExternalMapActive,
    damageCover,
    resetDestructibleCovers
  };
}
