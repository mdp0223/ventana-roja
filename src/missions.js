import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { registerMap } from './world.js';

export const EXTRA_WEAPONS = [
  {
    id: 'mosin',
    icon: '★',
    name: 'Mosin-Nagant PU',
    unlockLv: 99,
    unlockOp: 'stalingrado',
    mag: 5,
    reserve: 15,
    fireInterval: 0.72,
    reloadTime: 1.85,
    auto: false,
    spread: 0.00025,
    bloomPerShot: 0.002,
    maxBloom: 0.007,
    pitchKick: 0.032,
    yawKick: 0.005,
    moveMul: 0.94,
    swayBase: 0.0017,
    dmgBody: 110,
    dmgHead: 220,
    effRange: 240,
    scopeFovVR: 5.2,
    scopeFovFlat: 6.8,
    recoilKick: 0.015,
    headPts: 175,
    bodyPts: 110,
    reticle: 'pu_soviet',
    desc: 'Acero y abedul · Mira PU ×9 · [V] Munición perforante AP · 5 balas'
  },
  {
    id: 'm28',
    icon: '❄️',
    name: 'M/28-30 Finlandés',
    unlockLv: 99,
    unlockOp: 'finlandia',
    mag: 5,
    reserve: 15,
    fireInterval: 0.48,
    reloadTime: 1.55,
    auto: false,
    spread: 0.0003,
    bloomPerShot: 0.002,
    maxBloom: 0.006,
    pitchKick: 0.024,
    yawKick: 0.004,
    moveMul: 0.97,
    swayBase: 0.0012,
    dmgBody: 105,
    dmgHead: 210,
    effRange: 210,
    scopeFovVR: 9.2,
    scopeFovFlat: 12.6,
    recoilKick: 0.011,
    headPts: 165,
    bodyPts: 110,
    reticle: 'iron_precision',
    desc: 'Sin reflejo delator · [V] Ojo Ártico (cámara lenta) · 5 balas'
  },
  {
    id: 'wa2000',
    icon: '🤫',
    name: 'Bullpup Silenciado',
    unlockLv: 99,
    unlockOp: 'noir',
    mag: 10,
    reserve: 20,
    fireInterval: 0.25,
    reloadTime: 1.5,
    auto: false,
    spread: 0.00035,
    bloomPerShot: 0.0025,
    maxBloom: 0.008,
    pitchKick: 0.014,
    yawKick: 0.003,
    moveMul: 0.96,
    swayBase: 0.0013,
    dmgBody: 100,
    dmgHead: 195,
    effRange: 135,
    silenced: true,
    scopeFovVR: 6.2,
    scopeFovFlat: 8.2,
    recoilKick: 0.007,
    headPts: 160,
    bodyPts: 105,
    reticle: 'noir_thermal',
    desc: 'Silenciado · [V] Visor térmico esmeralda real · 10 balas'
  }
];

export const SPECIAL_OPS = [
  {
    id: 'stalingrado',
    era: 'URSS · Invierno 1942',
    icon: '❄️',
    name: 'Duelo en Stalingrado',
    subtitle: 'Vassili Zaitsev vs. Mayor Erwin König',
    desc: 'Ruinas del almacén Univermag bajo la nieve. Tiradores de la Wehrmacht y el Mayor König acechan desde las ventanas bombardeadas: usá troneras bajas, espejos rotos y tu casco señuelo para exponerlo sin herir civiles.',
    mapId: 'stalingrado',
    sky: 'winter_war',
    weaponId: 'mosin',
    faction: 'wehrmacht',
    kills: 4,
    conc: 2,
    aimT: 3.6,
    idleT: [1.6, 2.8],
    civEvery: 6.5,
    civMax: 2,
    maxDist: 175,
    hitChance: 0.50,
    manualReloadDefault: false,
    roles: [],
    ace: { name: 'MAYOR ERWIN KÖNIG', hp: 2, aimT: 2.9, relocateT: 2.8, decoys: 2 },
    radio: {
      start: ['COMISARIO DANÍLOV', 'Vassili: König sabe que estás en el segundo piso. Usá el señuelo (T) y las troneras bajas.'],
      aceSpawn: ['RADIO FRENTE', '¡Brillo frío en las ruinas! El Mayor König está buscando tu silueta.'],
      aceHit: ['VASSILI', '¡Le di! Cambió de ventana entre el humo… atento al próximo sector.'],
      decoyBait: ['DANÍLOV', '¡Mordió el señuelo! Seguí la estela de pólvora en esa ventana.'],
      enemyDecoy: ['VASSILI', '¡Maldición! Era un casco enemigo en un palo. ¡Cuidá tu posición!'],
      win: ['COMISARIO DANÍLOV', 'Stalingrado resiste. El Mayor König cayó y el frente es nuestro.']
    }
  },
  {
    id: 'finlandia',
    era: 'Carelia · Invierno 1939',
    icon: '🌲',
    name: 'La Muerte Blanca',
    subtitle: 'Línea del río Kollaa · Simo Häyhä',
    desc: 'Trinchera de troncos y nieve entre pinos congelados. Despejá la patrulla roja y al Comisario Kórov con el M/28-30 de miras abiertas bajo ventisca ártica.',
    mapId: 'finlandia',
    sky: 'arctic',
    weaponId: 'm28',
    faction: 'red_army',
    kills: 5,
    conc: 2,
    aimT: 3.2,
    idleT: [1.3, 2.6],
    civEvery: 6.2,
    civMax: 2,
    maxDist: 185,
    hitChance: 0.56,
    manualReloadDefault: false,
    roles: ['spotter'],
    ace: { name: 'COMISARIO KÓROV', hp: 2, aimT: 2.7, relocateT: 2.9, decoys: 1 },
    radio: {
      start: ['OBSERVADOR KOLLAA', '−28 °C en la línea. Mantené la respiración firme (Shift) entre los pinos nevados.'],
      aceSpawn: ['VIGÍA FINÉS', 'Tirador de élite soviético detectado en los puestos de madera.'],
      aceHit: ['SIMO', 'Un disparo limpio. Está cambiando de cabaña…'],
      decoyBait: ['VIGÍA FINÉS', 'Dispararon al casco sobre la trinchera. Posición revelada.'],
      enemyDecoy: ['OBSERVADOR', 'Era un señuelo en la nieve, no desperdicies munición.'],
      win: ['COMANDO KOLLAA', 'La línea de nieve sigue intacta. Gran puntería, Simo.']
    }
  },
  {
    id: 'desierto',
    era: 'Desierto · Año 2006',
    icon: '🏜️',
    name: 'Tormenta de Arena',
    subtitle: 'Vigilancia en azotea · El Olímpico',
    desc: 'Polvo en suspensión y calles llenas de vecinos. Cubrí la plaza desde el techo de adobe, trepá al minarete (+2.6 m) y cazá al francotirador rival antes de que cierre el ángulo.',
    mapId: 'desierto',
    sky: 'desert',
    weaponId: 'sniper',
    faction: 'insurgent',
    kills: 6,
    conc: 3,
    aimT: 3.0,
    idleT: [1.2, 2.5],
    civEvery: 4.0,
    civMax: 4,
    maxDist: 999,
    hitChance: 0.62,
    manualReloadDefault: true,
    roles: ['spotter', 'suppressor'],
    ace: { name: '«EL OLÍMPICO» · TIRADOR RIVAL', hp: 3, aimT: 2.5, relocateT: 2.6, decoys: 2 },
    radio: {
      start: ['OVERWATCH 2', 'Visibilidad reducida por tormenta de arena. Mucho movimiento civil en balcones.'],
      aceSpawn: ['OVERWATCH 2', 'Tirador experto en los edificios de enfrente. Cuidado con sus señuelos.'],
      aceHit: ['TIRADOR', 'Impacto confirmado en el objetivo prioritario. Se repliega a otro piso.'],
      decoyBait: ['OVERWATCH 2', 'Cayó en la trampa del casco. ¡Tenés tiro franco al humo!'],
      enemyDecoy: ['OVERWATCH 2', 'Señuelo enemigo neutralizado. Seguí buscando el brillo real.'],
      win: ['OVERWATCH 2', 'Azotea asegurada sin bajas inocentes. Excelente disciplina de tiro.']
    }
  },
  {
    id: 'noir',
    era: 'Cine Noir · Lluvia Nocturna',
    icon: '🌧️',
    name: 'Protocolo Ventana Roja',
    subtitle: 'Penthouse Continental · El Sombra',
    desc: 'Tormenta eléctrica, neones reflejados y láseres rojos cruzando la lluvia. Con tu bullpup silenciado, eliminá a los sicarios del Sindicato y vencé a «El Sombra» sin tocar a los huéspedes.',
    mapId: 'noir',
    sky: 'noir_rain',
    weaponId: 'wa2000',
    faction: 'syndicate',
    kills: 6,
    conc: 3,
    aimT: 2.8,
    idleT: [1.1, 2.3],
    civEvery: 3.6,
    civMax: 4,
    maxDist: 999,
    hitChance: 0.68,
    manualReloadDefault: true,
    roles: ['spotter', 'suppressor'],
    ace: { name: '«EL SOMBRA» · SICARIO JEFE', hp: 3, aimT: 2.4, relocateT: 2.5, decoys: 1 },
    radio: {
      start: ['OPERADORA', 'Lluvia intensa sobre el distrito financiero. Sus láseres delatan cuándo están por disparar.'],
      aceSpawn: ['OPERADORA', '«El Sombra» entró en línea de tiro. Mueve rápido entre torres de neón.'],
      aceHit: ['OPERADORA', '¡Buen tiro silenciado! Se ocultó tras la cortina, preparate.'],
      decoyBait: ['OPERADORA', 'Picó el anzuelo en la baranda. ¡Fuego sobre esa ventana!'],
      enemyDecoy: ['OPERADORA', 'Solo era un maniquí con sombrero. Ojo a los láseres reales.'],
      win: ['OPERADORA', 'Contrato cerrado bajo la lluvia. Limpio y silencioso.']
    }
  },
  {
    id: 'mostar',
    era: 'Bosnia · Verano 1993',
    icon: '🕌',
    name: 'El Puente de Mostar',
    subtitle: 'Río Neretva · Stari Most bajo fuego',
    desc: 'Puesto de piedra caliza sobre el río Neretva frente al puente histórico de Mostar, las torres Tara y Halebija, mezquitas con minaretes y edificios en guerra.',
    mapId: 'mostar',
    sky: 'balkans_war',
    weaponId: 'sniper',
    faction: 'modern',
    kills: 5,
    conc: 2,
    aimT: 3.3,
    idleT: [1.4, 2.7],
    civEvery: 5.5,
    civMax: 3,
    maxDist: 175,
    hitChance: 0.54,
    manualReloadDefault: true,
    roles: ['spotter', 'suppressor'],
    ace: { name: 'FRANCOTIRADOR DEL PUENTE', hp: 2, aimT: 2.7, relocateT: 2.7, decoys: 1 },
    radio: {
      start: ['OBSERVADOR NERETVA', 'Sector del Stari Most activo. Enemigos entre las cabeceras del puente, las mezquitas y las casas del cañón.'],
      aceSpawn: ['OBSERVADOR NERETVA', '¡Atención! Francotirador veterano ubicado frente al río Neretva.'],
      aceHit: ['TIRADOR', 'Impacto limpio sobre el puente. Se desplazó detrás de las torres.'],
      decoyBait: ['OBSERVADOR NERETVA', 'Cayó en el señuelo de piedra. ¡Fuego contra esa ventana!'],
      enemyDecoy: ['OBSERVADOR NERETVA', 'Era un casco falso en la baranda del puente. ¡Atento al brillo real!'],
      win: ['OBSERVADOR NERETVA', 'Paso del Neretva despejado. Gran precisión sobre Mostar.']
    }
  }
];

// 1. STALINGRADO 1942
registerMap(
  {
    id: 'stalingrado',
    icon: '❄️',
    name: 'Stalingrado 1942',
    short: 'Ruina 1.º piso · Plaza bombardeada',
    desc: 'Planta baja elevada del almacén Univermag frente a la plaza en ruinas y la fábrica bombardeada. Iniciás en búnker cubierto.',
    bounds: { minX: -7.8, maxX: 7.8, minZ: -2.05, maxZ: 9.4 },
    spawn: { x: 5.0, y: 0, z: 5.65, yaw: 1.24 },
    groundY: -4.5,
    cityPreset: 'stalingrad_plaza',
    noTraffic: true
  },
  {
    buildScenario(h) {
      const { addBox, addBaseSlab, addSpawnShelter, addProp, addHintPoint, addClimbCrate, addLadder, addTacticalMirror, addPlayerDecoyRig } = h;
      const fz = -2.15;
      addBaseSlab(16.2, 12.6, 0.16, 3.7, 'scorchedBrick', 'snow');
      addSpawnShelter(5.0, 5.4, 'scorchedBrick', 'scorchedBrick', -1);

      addBox(16.2, 1.4, 0.36, 0, 0.7, 9.55, 'scorchedBrick');
      addBox(0.38, 2.1, 11.9, -7.95, 1.05, 3.7, 'scorchedBrick');
      addBox(0.38, 1.7, 11.9, 7.95, 0.85, 3.7, 'scorchedBrick');

      addBox(2.5, 1.25, 0.38, -6.5, 0.625, fz, 'scorchedBrick');
      addBox(1.8, 0.72, 0.38, -4.35, 0.82, fz, 'scorchedBrick');
      addBox(1.8, 0.08, 0.42, -4.35, 0.04, fz, 'snow');
      addBox(2.2, 1.22, 0.38, -2.35, 0.61, fz, 'scorchedBrick');
      addProp('sandbag', 2.3, 0.94, 0.45, -0.1, 0, fz);
      addBox(2.0, 1.32, 0.38, 2.05, 0.66, fz, 'scorchedBrick');
      addBox(1.8, 0.68, 0.38, 3.95, 0.82, fz, 'scorchedBrick');
      addBox(2.8, 1.22, 0.38, 6.25, 0.61, fz, 'scorchedBrick');
      h.state.walkSurfaces.push({ minX: -7.8, maxX: 7.8, minZ: fz - 0.1, maxZ: 9.6, topY: 0 });

      addBox(1.2, 2.45, 0.5, -1.65, 1.225, -1.2, 'scorchedBrick');
      addBox(1.2, 2.45, 0.5, 1.85, 1.225, -1.2, 'scorchedBrick');
      addBox(4.8, 0.32, 0.48, 0.1, 2.55, -1.2, 'scorchedBrick');

      addBox(2.8, 0.55, 0.55, 5.1, 0.88, -0.4, 'rust');
      addBox(0.24, 0.6, 0.3, 3.85, 0.3, -0.4, 'scorchedBrick');
      addBox(0.24, 0.6, 0.3, 6.35, 0.3, -0.4, 'scorchedBrick');

      addProp('sandbag', 1.8, 1.05, 0.55, -3.7, 0, 1.6);
      addClimbCrate(1.2, 0.85, 1.2, 0.25, 0, 2.4, 'crate', 0, 0, 'cajón soviético', 'military_crate');
      addProp('ammo_box', 0.72, 0.48, 0.48, -1.4, 0, 2.1, { yaw: -0.35 });

      const px = -2.2, pz = 5.8, py = 2.45;
      for (const dx of [-1.8, 1.8]) {
        for (const dz of [-1.2, 1.2]) {
          addBox(0.32, py, 0.32, px + dx, py / 2, pz + dz, 'scorchedBrick');
        }
      }
      addBox(4.0, 0.2, 2.9, px, py - 0.1, pz, 'logWood', { walk: true });
      addProp('sandbag', 1.6, 0.98, 0.36, px - 1.1, py, pz - 1.3);
      addBox(1.3, 1.05, 0.34, px + 1.2, py + 0.525, pz - 1.3, 'scorchedBrick');
      addLadder(px + 2.15, pz, 0, py, -Math.PI / 2, px + 1.2, pz);
      addClimbCrate(1.2, 0.82, 1.2, px - 2.6, 0, pz - 1.4, 'crate', 0, 0, 'escombros', 'wooden_crate');
      addClimbCrate(1.2, 1.62, 1.2, px - 2.6, 0, pz - 0.1, 'scorchedBrick', 0.85, 0, 'muro roto', 'concrete_barrier');

      addProp('barrel_stove', 0.92, 1.35, 0.92, 6.35, 0, 1.45);

      addTacticalMirror(-0.88, 1.42, -1.0, -0.56);
      addTacticalMirror(1.08, 1.42, -1.0, 0.56);
      addPlayerDecoyRig(-0.1, 0.78, fz + 0.34);
      addHintPoint('loophole', 'Tronera baja', -4.35, 0.96, fz + 0.26, 0.55);
      addHintPoint('loophole', 'Tronera baja', 3.95, 0.96, fz + 0.26, 0.55);
    },
    buildCityExtras(h) {
      const { mats, pbr, cityGroup, state, makeWorldUvBox } = h;
      const gy = state.groundY;
      const byMat = new Map();
      const m4 = new THREE.Matrix4();
      const pos = new THREE.Vector3();
      const quat = new THREE.Quaternion();
      const euler = new THREE.Euler();
      const sc = new THREE.Vector3(1, 1, 1);

      const pushBox = (mat, w, hh, d, x, y, z, ry = 0) => {
        euler.set(0, ry, 0);
        quat.setFromEuler(euler);
        pos.set(x, y, z);
        m4.compose(pos, quat, sc);
        const geo = makeWorldUvBox(w, hh, d, m4);
        if (!byMat.has(mat)) byMat.set(mat, []);
        byMat.get(mat).push(geo);
      };

      // Ruined snow plaza walls + shattered Krasny Oktyabr factory wing & broken smokestacks
      pushBox(mats.concrete, 9.6, 0.85, 9.6, 0, gy + 0.42, -23);
      pushBox(mats.snow, 8.8, 0.22, 8.8, 0, gy + 0.95, -23);
      pushBox(mats.concreteDark, 2.2, 2.6, 2.2, 0, gy + 1.4, -23);

      // Bombed brick wall fragments across the square
      pushBox(mats.scorchedBrick, 6.4, 2.3, 0.55, -10.5, gy + 1.15, -18, 0.25);
      pushBox(mats.scorchedBrick, 5.8, 1.9, 0.55, 11.2, gy + 0.95, -21, -0.32);
      pushBox(mats.scorchedBrick, 14.0, 6.8, 5.2, -25, gy + 3.4, -33, 0.18);
      pushBox(mats.scorchedBrick, 3.2, 21.0, 3.2, -27, gy + 10.5, -36);
      pushBox(mats.scorchedBrick, 2.8, 15.5, 2.8, 26, gy + 7.75, -38);
      pushBox(mats.rust, 11.0, 1.1, 1.2, -19, gy + 6.4, -32, 0.18);

      for (const [px, pz, slot, dims, yaw] of [
        [-5.2, -14, 'concrete_barrier', [2.4, 1.15, 0.75], 0.4],
        [6.4, -15.5, 'sandbag', [2.2, 1.05, 0.6], -0.3],
        [-2.8, -27, 'barrel_stove', [1.05, 1.45, 1.05], 0],
        [8.5, -28, 'concrete_barrier', [2.4, 1.15, 0.75], -0.55]
      ]) {
        const pr = pbr.instantiatePropSync(slot, dims, { anchor: 'bottom', yaw, castShadow: false });
        pr.position.set(px, gy, pz);
        cityGroup.add(pr);
      }

      for (const [mat, geos] of byMat.entries()) {
        const merged = mergeGeometries(geos, false);
        geos.forEach((g) => g.dispose());
        if (!merged) continue;
        const m = new THREE.Mesh(merged, mat);
        m.matrixAutoUpdate = false;
        m.updateMatrix();
        cityGroup.add(m);
        state.cityMeshes.push(m);
      }
    }
  }
);

// 2. FINLANDIA 1939 (LA MUERTE BLANCA)
registerMap(
  {
    id: 'finlandia',
    icon: '🌲',
    name: 'Carelia 1939',
    short: 'Trinchera a ras · Bosque de pinos',
    desc: 'Trinchera hundida en la nieve a nivel del bosque de pinos y puestos de madera soviéticos, con refugio techado al iniciar.',
    bounds: { minX: -8.0, maxX: 8.0, minZ: -2.05, maxZ: 9.4 },
    spawn: { x: 5.0, y: 0, z: 5.65, yaw: 1.24 },
    groundY: -0.6,
    cityPreset: 'arctic_forest',
    noTraffic: true
  },
  {
    buildScenario(h) {
      const { addBox, addBaseSlab, addSpawnShelter, addProp, addHintPoint, addClimbCrate, addLadder, addTacticalMirror, addPlayerDecoyRig } = h;
      const fz = -2.15;
      addBaseSlab(16.6, 12.6, 0.16, 3.7, 'logWood', 'snow');
      addSpawnShelter(5.0, 5.4, 'logWood', 'snow', -1);
      h.state.walkSurfaces.push({ minX: -8.0, maxX: 8.0, minZ: fz - 0.1, maxZ: 9.6, topY: 0 });

      addBox(16.6, 1.2, 0.36, 0, 0.6, 9.55, 'logWood');
      addBox(0.36, 1.35, 11.9, -8.1, 0.675, 3.7, 'logWood');
      addBox(0.36, 1.35, 11.9, 8.1, 0.675, 3.7, 'logWood');

      addBox(2.6, 1.12, 0.42, -6.6, 0.56, fz, 'logWood');
      addBox(1.8, 0.64, 0.42, -4.4, 0.8, fz, 'logWood');
      addBox(2.2, 1.15, 0.42, -2.4, 0.575, fz, 'snow');
      addBox(2.0, 0.88, 0.46, -0.2, 0.44, fz, 'snow');
      addBox(2.2, 1.15, 0.42, 2.0, 0.575, fz, 'logWood');
      addBox(1.8, 0.64, 0.42, 4.0, 0.8, fz, 'logWood');
      addBox(2.8, 1.12, 0.42, 6.4, 0.56, fz, 'snow');

      addBox(1.25, 2.2, 0.48, -1.8, 1.1, -1.2, 'logWood');
      addBox(1.25, 2.2, 0.48, 1.8, 1.1, -1.2, 'logWood');
      addBox(3.1, 0.65, 0.65, 5.0, 0.92, -0.5, 'logWood');
      addBox(0.45, 0.58, 0.5, 3.65, 0.29, -0.5, 'concreteDark');
      addBox(0.45, 0.58, 0.5, 6.35, 0.29, -0.5, 'concreteDark');

      const tx = -4.2, tz = 4.8, ty = 2.4;
      for (const dx of [-1.5, 1.5]) {
        for (const dz of [-1.2, 1.2]) {
          addBox(0.28, ty, 0.28, tx + dx, ty / 2, tz + dz, 'logWood');
        }
      }
      addBox(3.4, 0.2, 2.8, tx, ty - 0.1, tz, 'logWood', { walk: true });
      addBox(1.5, 0.96, 0.3, tx - 0.85, ty + 0.48, tz - 1.28, 'logWood');
      addBox(1.2, 0.96, 0.3, tx + 0.95, ty + 0.48, tz - 1.28, 'snow');
      addLadder(tx + 1.82, tz, 0, ty, -Math.PI / 2, tx + 0.9, tz);

      addClimbCrate(1.3, 0.88, 1.3, 0.4, 0, 2.6, 'crate', 0, 0, 'caja ártica', 'military_crate');
      addClimbCrate(1.35, 1.35, 1.35, 2.2, 0, 1.8, 'logWood', 0, 0, 'pila de leña', 'wooden_crate');
      addProp('barrel_stove', 0.85, 1.25, 0.85, 6.35, 0, 1.45);

      addTacticalMirror(-1.02, 1.42, -1.0, -0.56);
      addTacticalMirror(1.02, 1.42, -1.0, 0.56);
      addPlayerDecoyRig(-0.2, 0.72, fz + 0.34);
      addHintPoint('loophole', 'Tronera baja', -4.4, 0.94, fz + 0.26, 0.55);
      addHintPoint('loophole', 'Tronera baja', 4.0, 0.94, fz + 0.26, 0.55);
    },
    buildCityExtras(h, rng) {
      const { cityGroup, mats, state } = h;
      const gy = state.groundY;
      const count = 84;

      // Stylized 3-tier snow-capped comic pine trees (3 draw calls total, ~6K tris instead of ~840K)
      const trunkGeo = new THREE.CylinderGeometry(0.18, 0.30, 2.4, 6);
      trunkGeo.translate(0, 1.2, 0);

      const tier1 = new THREE.ConeGeometry(2.15, 3.0, 7);
      tier1.translate(0, 3.2, 0);
      const tier2 = new THREE.ConeGeometry(1.70, 2.7, 7);
      tier2.translate(0, 4.9, 0);
      const tier3 = new THREE.ConeGeometry(1.18, 2.3, 7);
      tier3.translate(0, 6.4, 0);
      const boughGeo = mergeGeometries([tier1, tier2, tier3], false);
      tier1.dispose(); tier2.dispose(); tier3.dispose();

      const snow1 = new THREE.ConeGeometry(1.75, 1.15, 7);
      snow1.translate(0, 4.05, 0);
      const snow2 = new THREE.ConeGeometry(1.38, 1.05, 7);
      snow2.translate(0, 5.7, 0);
      const snow3 = new THREE.ConeGeometry(0.98, 1.05, 7);
      snow3.translate(0, 7.08, 0);
      const snowGeo = mergeGeometries([snow1, snow2, snow3], false);
      snow1.dispose(); snow2.dispose(); snow3.dispose();

      const trunkInst = new THREE.InstancedMesh(trunkGeo, mats.bark || mats.logWood, count);
      const boughInst = new THREE.InstancedMesh(boughGeo, mats.foliageDark, count);
      const snowInst = new THREE.InstancedMesh(snowGeo, mats.snow, count);
      trunkInst.frustumCulled = false;
      boughInst.frustumCulled = false;
      snowInst.frustumCulled = false;
      cityGroup.add(trunkInst, boughInst, snowInst);

      const m4 = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const pos = new THREE.Vector3();
      const sc = new THREE.Vector3();
      const bCol = new THREE.Color();
      let placedTrees = 0;
      let guard = 0;
      while (placedTrees < count && guard++ < 420) {
        const ang = (rng() * 2 - 1) * 1.62;
        const dist = 14 + rng() * 88;
        const px = Math.sin(ang) * dist;
        const pz = -Math.cos(ang) * dist;
        // Keep direct cabin window fronts clear so targets remain visible between pines
        const blocksCabin = state.buildings.some((b) => {
          const bx = b.matrixWorld.elements[12];
          const bz = b.matrixWorld.elements[14];
          return Math.hypot(px - bx, pz - bz) < Math.max(b.w, b.d) * 0.72;
        });
        if (blocksCabin) continue;
        pos.set(px, gy, pz);
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng() * Math.PI * 2);
        const sVal = 0.72 + rng() * 0.65;
        sc.setScalar(sVal);
        m4.compose(pos, q, sc);
        trunkInst.setMatrixAt(placedTrees, m4);
        boughInst.setMatrixAt(placedTrees, m4);
        snowInst.setMatrixAt(placedTrees, m4);
        bCol.setHSL(0.35 + rng() * 0.04, 0.36, 0.36 + rng() * 0.14);
        boughInst.setColorAt(placedTrees, bCol);
        placedTrees++;
      }
      trunkInst.count = placedTrees;
      boughInst.count = placedTrees;
      snowInst.count = placedTrees;
      trunkInst.instanceMatrix.needsUpdate = true;
      boughInst.instanceMatrix.needsUpdate = true;
      snowInst.instanceMatrix.needsUpdate = true;
      if (boughInst.instanceColor) boughInst.instanceColor.needsUpdate = true;
    }
  }
);

// 3. TORMENTA DE ARENA 2006
registerMap(
  {
    id: 'desierto',
    icon: '🏜️',
    name: 'Tormenta de Arena',
    short: 'Patio de adobe · Minaretes',
    desc: 'Azotea baja de adobe frente al mercado polvoriento y minaretes de vigilancia, con cuarto techado seguro al empezar.',
    bounds: { minX: -7.8, maxX: 7.8, minZ: -2.05, maxZ: 9.4 },
    spawn: { x: -5.0, y: 0, z: 5.65, yaw: -1.24 },
    groundY: -3.6,
    cityPreset: 'desert_town',
    noTraffic: true
  },
  {
    buildScenario(h) {
      const { addBox, addBaseSlab, addSpawnShelter, addProp, addHintPoint, addClimbCrate, addLadder, addTacticalMirror, addPlayerDecoyRig } = h;
      const fz = -2.15;
      addBaseSlab(16.0, 12.4, 0.16, 3.7, 'sandstone', 'sandstone');
      addSpawnShelter(-5.0, 5.4, 'sandstone', 'sandstone', 1);
      h.state.walkSurfaces.push({ minX: -7.8, maxX: 7.8, minZ: fz - 0.1, maxZ: 9.6, topY: 0 });

      h.buildFrontParapetWithMurderHoles(7.8, fz, 'sandstone');
      addBox(1.2, 2.25, 0.44, -1.7, 1.125, -1.25, 'sandstone');
      addBox(1.2, 2.25, 0.44, 1.8, 1.125, -1.25, 'sandstone');
      addProp('sandbag', 1.8, 1.1, 0.58, -3.5, 0, 1.8);
      addClimbCrate(1.2, 0.9, 1.2, 0.2, 0, 2.4, 'crate', 0, 0, 'caja de suministros', 'military_crate');
      addProp('ammo_box', 0.72, 0.48, 0.48, -1.3, 0, 2.2, { yaw: 0.25 });

      const mx = 4.2, mz = 4.6, my = 2.6;
      addBox(3.6, my, 3.2, mx, my / 2, mz, 'sandstone', { walk: true });
      addBox(1.5, 1.0, 0.32, mx - 0.9, my + 0.5, mz - 1.44, 'sandstone');
      addProp('sandbag', 1.2, 0.98, 0.34, mx + 1.0, my, mz - 1.44);
      addLadder(mx - 1.94, mz, 0, my, Math.PI / 2, mx - 1.1, mz);
      addClimbCrate(1.25, 0.88, 1.25, mx + 2.5, 0, mz - 0.8, 'crate', 0, 0, 'bloque adobe 1', 'wooden_crate');
      addClimbCrate(1.25, 1.75, 1.25, mx + 2.5, 0, mz + 0.55, 'sandstone', -1.1, 0, 'bloque adobe 2', 'concrete_barrier');

      addProp('propane_tank', 1.8, 2.1, 1.8, -6.25, 0, 1.45);

      addTacticalMirror(-0.94, 1.45, -1.04, -0.56);
      addTacticalMirror(1.04, 1.45, -1.04, 0.56);
      addPlayerDecoyRig(0.45, 0.82, fz + 0.32);
    },
    buildCityExtras(h) {
      const { mats, pbr, cityGroup, state, makeWorldUvBox } = h;
      const gy = state.groundY;
      const geos = [];
      const m4 = new THREE.Matrix4();
      const pos = new THREE.Vector3();
      const quat = new THREE.Quaternion();
      const sc = new THREE.Vector3(1, 1, 1);

      const addSandBox = (w, hh, d, x, y, z) => {
        pos.set(x, y, z);
        m4.compose(pos, quat, sc);
        geos.push(makeWorldUvBox(w, hh, d, m4));
      };

      // Adobe compound courtyard walls & 2 tall desert minarets/watchtowers with domes
      addSandBox(12.0, 2.1, 0.45, -9, gy + 1.05, -15);
      addSandBox(10.5, 2.1, 0.45, 9.5, gy + 1.05, -17);
      const domeGeos = [];
      for (const [tx, tz, th] of [[-21, -42, 24], [23, -47, 27]]) {
        addSandBox(3.6, 7.0, 3.6, tx, gy + 3.5, tz);
        addSandBox(2.3, th - 7, 2.3, tx, gy + 7 + (th - 7) / 2, tz);
        addSandBox(3.1, 0.65, 3.1, tx, gy + th - 2.4, tz);
        addSandBox(1.5, 2.4, 1.5, tx, gy + th + 1.0, tz);
        const dg = new THREE.SphereGeometry(1.15, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
        dg.translate(tx, gy + th + 2.15, tz);
        const dn = dg.attributes.position.count;
        dg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(dn * 3).fill(1.0), 3));
        domeGeos.push(dg);
      }
      if (domeGeos.length) {
        const mergedDomes = mergeGeometries(domeGeos, false);
        domeGeos.forEach((g) => g.dispose());
        if (mergedDomes) {
          const dm = new THREE.Mesh(mergedDomes, mats.awningGold || mats.sandstone);
          dm.matrixAutoUpdate = false;
          dm.updateMatrix();
          cityGroup.add(dm);
          state.cityMeshes.push(dm);
        }
      }

      const merged = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      if (merged) {
        const m = new THREE.Mesh(merged, mats.sandstone);
        m.matrixAutoUpdate = false;
        m.updateMatrix();
        cityGroup.add(m);
        state.cityMeshes.push(m);
      }

      for (const [px, pz, slot] of [[-3.5, -12.5, 'wooden_crate'], [4.2, -13.5, 'barrel'], [0.5, -16, 'concrete_barrier']]) {
        const pr = pbr.instantiatePropSync(slot, [1.5, 1.1, 1.1], { anchor: 'bottom', castShadow: false });
        pr.position.set(px, gy, pz);
        cityGroup.add(pr);
      }
    }
  }
);

// 4. PROTOCOLO NOIR (LLUVIA NOCTURNA)
registerMap(
  {
    id: 'noir',
    icon: '🌧️',
    name: 'Penthouse Noir',
    short: 'Rascacielos nocturno · Neón y lluvia',
    desc: 'Único escenario en gran altura entre torres de neón bajo tormenta eléctrica, con lounge VIP blindado al comenzar.',
    bounds: { minX: -8.0, maxX: 8.0, minZ: -2.05, maxZ: 9.4 },
    spawn: { x: 5.0, y: 0, z: 5.65, yaw: 1.24 },
    groundY: -24.0,
    cityPreset: 'noir_towers',
    noTraffic: false
  },
  {
    buildScenario(h) {
      const { mats, mapGroup, addBox, addBaseSlab, addSpawnShelter, addProp, addClimbCrate, addLadder, addStairs, addTacticalMirror, addPlayerDecoyRig } = h;
      const fz = -2.15;
      addBaseSlab(16.4, 12.4, 0.16, 3.7, 'darkMarble', 'darkMarble');
      addSpawnShelter(5.0, 5.4, 'darkMarble', 'steel', -1);
      h.state.walkSurfaces.push({ minX: -8.0, maxX: 8.0, minZ: fz - 0.1, maxZ: 9.6, topY: 0 });

      h.buildFrontParapetWithMurderHoles(8.0, fz, 'darkMarble');
      const strip1 = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.05, 0.06), mats.neonCyan);
      strip1.position.set(-3.5, 1.12, fz + 0.14);
      const strip2 = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.05, 0.06), mats.neonMagenta);
      strip2.position.set(3.5, 1.12, fz + 0.14);
      mapGroup.add(strip1, strip2);

      addBox(1.15, 2.25, 0.42, -1.65, 1.125, -1.25, 'darkMarble');
      addBox(1.15, 2.25, 0.42, 1.85, 1.125, -1.25, 'darkMarble');
      addBox(2.2, 1.12, 0.58, -3.9, 0.56, 1.4, 'darkMarble');
      addClimbCrate(1.2, 0.9, 1.2, 0.2, 0, 2.4, 'steel', 0, 0, 'caja blindada', 'utility_box');
      addProp('barrel', 0.85, 1.05, 0.85, 3.8, 0, 2.1);

      const hx = -3.8, hz = 5.2, hy = 2.6;
      addBox(4.4, 0.22, 3.4, hx, hy - 0.11, hz, 'darkMarble', { walk: true });
      for (const dx of [-2.0, 2.0]) {
        for (const dz of [-1.5, 1.5]) {
          addBox(0.28, hy, 0.28, hx + dx, hy / 2, hz + dz, 'steel');
        }
      }
      addBox(1.8, 0.95, 0.25, hx - 1.1, hy + 0.475, hz - 1.55, 'darkMarble');
      addBox(1.3, 0.95, 0.25, hx + 1.2, hy + 0.475, hz - 1.55, 'steel');
      addStairs(hx + 2.85, hz + 1.4, hz - 1.0, 1.15, 0, hy, 7);
      addLadder(hx - 2.35, hz, 0, hy, Math.PI / 2, hx - 1.4, hz);

      addTacticalMirror(-0.9, 1.45, -1.04, -0.56);
      addTacticalMirror(1.1, 1.45, -1.04, 0.56);
      addPlayerDecoyRig(0.45, 0.82, fz + 0.32);
    }
  }
);
