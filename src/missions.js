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
  },
  {
    id: 'm40',
    icon: '🦅',
    name: 'USMC M40',
    unlockLv: 99,
    unlockOp: 'vietnam',
    unlockSide: 'usmc',
    mag: 5,
    reserve: 15,
    fireInterval: 0.64,
    reloadTime: 1.75,
    auto: false,
    spread: 0.00018,
    bloomPerShot: 0.0018,
    maxBloom: 0.006,
    pitchKick: 0.028,
    yawKick: 0.004,
    moveMul: 0.94,
    swayBase: 0.0015,
    dmgBody: 115,
    dmgHead: 225,
    effRange: 250,
    scopeFovVR: 5.0,
    scopeFovFlat: 6.4,
    recoilKick: 0.013,
    headPts: 175,
    bodyPts: 115,
    reticle: 'm40_redfield',
    desc: 'Cerrojo USMC Vietnam · Mira Redfield · [V] Pulso Pluma Blanca · 5 balas'
  },
  {
    id: 'svd',
    icon: '🌴',
    name: 'SVD Dragunov',
    unlockLv: 99,
    unlockOp: 'vietnam',
    unlockSide: 'vietcong',
    mag: 10,
    reserve: 20,
    fireInterval: 0.30,
    reloadTime: 1.60,
    auto: false,
    spread: 0.00042,
    bloomPerShot: 0.0032,
    maxBloom: 0.011,
    pitchKick: 0.019,
    yawKick: 0.004,
    moveMul: 0.95,
    swayBase: 0.0016,
    dmgBody: 95,
    dmgHead: 195,
    effRange: 220,
    scopeFovVR: 6.4,
    scopeFovFlat: 8.6,
    recoilKick: 0.009,
    headPts: 160,
    bodyPts: 105,
    reticle: 'pso1_chevron',
    desc: 'Semiautomático PSO-1 ×4 · [V] Telémetro (-35% retroceso) · 10 balas'
  },
  {
    id: 'kar98k',
    icon: '✠',
    name: 'Karabiner 98k ZF39',
    unlockLv: 99,
    unlockOp: 'stalingrado',
    unlockSide: 'wehrmacht',
    mag: 5,
    reserve: 15,
    fireInterval: 0.68,
    reloadTime: 1.82,
    auto: false,
    spread: 0.00022,
    bloomPerShot: 0.002,
    maxBloom: 0.007,
    pitchKick: 0.031,
    yawKick: 0.0045,
    moveMul: 0.94,
    swayBase: 0.0016,
    dmgBody: 112,
    dmgHead: 225,
    effRange: 245,
    scopeFovVR: 5.3,
    scopeFovFlat: 6.9,
    recoilKick: 0.014,
    headPts: 175,
    bodyPts: 112,
    reticle: 'zf39_german',
    desc: 'Cerrojo Mauser · Mira ZF39 · [V] Munición SmK perforante · 5 balas'
  },
  {
    id: 'psg1',
    icon: '🔴',
    name: 'PSG-1 Sindicato',
    unlockLv: 99,
    unlockOp: 'noir',
    unlockSide: 'syndicate',
    mag: 10,
    reserve: 20,
    fireInterval: 0.28,
    reloadTime: 1.55,
    auto: false,
    spread: 0.00028,
    bloomPerShot: 0.0024,
    maxBloom: 0.008,
    pitchKick: 0.015,
    yawKick: 0.003,
    moveMul: 0.95,
    swayBase: 0.0013,
    dmgBody: 98,
    dmgHead: 200,
    effRange: 185,
    scopeFovVR: 5.8,
    scopeFovFlat: 7.8,
    recoilKick: 0.008,
    headPts: 165,
    bodyPts: 108,
    reticle: 'syndicate_red',
    desc: 'Semiautomático táctico · [V] Láser carmesí balístico · 10 balas'
  },
  {
    id: 'm76',
    icon: '⛰️',
    name: 'Zastava M76',
    unlockLv: 99,
    unlockOp: 'mostar',
    unlockSide: 'west_bank',
    mag: 10,
    reserve: 20,
    fireInterval: 0.34,
    reloadTime: 1.65,
    auto: false,
    spread: 0.00034,
    bloomPerShot: 0.0028,
    maxBloom: 0.009,
    pitchKick: 0.020,
    yawKick: 0.004,
    moveMul: 0.94,
    swayBase: 0.0015,
    dmgBody: 102,
    dmgHead: 205,
    effRange: 230,
    scopeFovVR: 6.0,
    scopeFovFlat: 8.0,
    recoilKick: 0.010,
    headPts: 165,
    bodyPts: 108,
    reticle: 'zrak_balkans',
    desc: 'Semiautomático 7.92 mm · Mira ZRAK · [V] Calibración viento · 10 balas'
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
    },
    sides: [
      {
        id: 'ussr',
        icon: '★',
        shortLabel: 'URSS · Zaitsev',
        label: 'Ejército Rojo · Vassili Zaitsev',
        subtitle: 'Almacén Univermag · Vassili vs. Mayor König',
        desc: 'Ruinas del almacén Univermag bajo la nieve. Tiradores de la Wehrmacht y el Mayor König acechan desde las ventanas bombardeadas: usá troneras bajas, espejos rotos y tu casco señuelo para exponerlo sin herir civiles.',
        mapId: 'stalingrado',
        sky: 'winter_war',
        weaponId: 'mosin',
        faction: 'wehrmacht',
        soundProfile: 'stalingrado',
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
        id: 'wehrmacht',
        icon: '✠',
        shortLabel: 'Wehrmacht · König',
        label: 'Wehrmacht · Mayor Erwin König',
        subtitle: 'Fábrica Octubre Rojo · König vs. Vassili Zaitsev',
        desc: 'Pasarela de hierro en la fábrica Octubre Rojo bombardeada. Con el Kar98k ZF39 y munición SmK perforante, cazá a los francotiradores soviéticos y batí a Vassili Zaitsev al otro lado de la plaza nevada.',
        mapId: 'stalingrado_alt',
        sky: 'winter_war',
        weaponId: 'kar98k',
        faction: 'red_army',
        soundProfile: 'stalingrado',
        ace: { name: 'VASSILI ZAITSEV', hp: 3, aimT: 2.75, relocateT: 2.6, decoys: 2 },
        radio: {
          start: ['OBSERVADOR WEHRMACHT', 'Mayor König: Zaitsev controla la plaza desde Univermag. Vigilá las troneras y no confíes en cascos fijos.'],
          aceSpawn: ['OBSERVADOR WEHRMACHT', '¡Atención! Vassili Zaitsev acaba de tomar posición frente a la fábrica.'],
          aceHit: ['MAYOR KÖNIG', 'Impacto confirmado sobre el ruso. Se ocultó entre los escombros…'],
          decoyBait: ['OBSERVADOR WEHRMACHT', 'Disparó al casco señuelo sobre la viga. ¡Fuego sobre esa ventana!'],
          enemyDecoy: ['MAYOR KÖNIG', 'Un truco viejo soviético: solo era un gorro en un palo.'],
          win: ['COMANDO 6.º EJÉRCITO', 'Sector de la fábrica despejado. El duelo de Stalingrado es suyo, Mayor.']
        }
      }
    ]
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
    },
    sides: [
      {
        id: 'finland',
        icon: '❄️',
        shortLabel: 'Finlandia · Simo',
        label: 'Guardia Blanca · Simo Häyhä',
        subtitle: 'Línea del río Kollaa · Simo Häyhä',
        desc: 'Trinchera de troncos y nieve entre pinos congelados. Despejá la patrulla roja y al Comisario Kórov con el M/28-30 de miras abiertas bajo ventisca ártica.',
        mapId: 'finlandia',
        sky: 'arctic',
        weaponId: 'm28',
        faction: 'red_army',
        soundProfile: 'finlandia',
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
        id: 'red_army',
        icon: '★',
        shortLabel: 'URSS · Kórov',
        label: 'Ejército Rojo · Comisario Kórov',
        subtitle: 'Fortín de Carelia · Kórov vs. «La Muerte Blanca»',
        desc: 'Fortín de troncos soviético frente al bosque helado. Los tiradores fineses vestidos de blanco casi no producen brillo de mira: sobreviví a la emboscada y neutralizá al mismísimo Simo Häyhä.',
        mapId: 'finlandia_alt',
        sky: 'arctic',
        weaponId: 'mosin',
        faction: 'finnish_white',
        soundProfile: 'finlandia',
        ace: { name: 'SIMO HÄYHÄ · «MUERTE BLANCA»', hp: 3, aimT: 2.45, relocateT: 2.4, decoys: 2, stealthGlint: true },
        radio: {
          start: ['COMANDO ROJO', '¡Cuidado con los árboles blancos! Los fineses usan miras abiertas y apenas reflejan luz.'],
          aceSpawn: ['COMANDO ROJO', '¡Alerta máxima! «La Muerte Blanca» está cazando nuestro fortín desde la nieve.'],
          aceHit: ['COMISARIO KÓROV', '¡Le acerté entre los pinos! Se deslizó como un fantasma hacia otro puesto…'],
          decoyBait: ['VIGÍA SOVIÉTICO', '¡Mordió el casco falso! Ráfaga de pólvora en la espesura blanca.'],
          enemyDecoy: ['COMISARIO KÓROV', 'Maldita nieve… era un casco vacío clavado en un tronco.'],
          win: ['COMANDO ROJO', 'El bosque de Kollaa quedó abierto. Sobreviviste a la Muerte Blanca.']
        }
      }
    ]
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
    },
    sides: [
      {
        id: 'coalition',
        icon: '🎯',
        shortLabel: 'Coalición · Overwatch',
        label: 'Coalición · Overwatch 2',
        subtitle: 'Vigilancia en azotea · El Olímpico',
        desc: 'Polvo en suspensión y calles llenas de vecinos. Cubrí la plaza desde el techo de adobe, trepá al minarete (+2.6 m) y cazá al francotirador rival antes de que cierre el ángulo.',
        mapId: 'desierto',
        sky: 'desert',
        weaponId: 'sniper',
        faction: 'insurgent',
        soundProfile: 'desierto',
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
        id: 'insurgent',
        icon: '🏜️',
        shortLabel: 'Defensor · Olímpico',
        label: 'Defensor Local · «El Olímpico»',
        subtitle: 'Terraza del minarete · «El Olímpico» vs. Overwatch',
        desc: 'Desde la terraza del minarete con tu SVD Dragunov, defendé el mercado de adobe frente al equipo de tiradores de la Coalición y vencé al líder Overwatch Alfa sin herir a tus vecinos.',
        mapId: 'desierto_alt',
        sky: 'desert',
        weaponId: 'svd',
        faction: 'coalition',
        soundProfile: 'desierto',
        ace: { name: 'TIRADOR OVERWATCH ALFA', hp: 3, aimT: 2.45, relocateT: 2.5, decoys: 2 },
        radio: {
          start: ['VIGÍA DEL MERCADO', 'Helicóptero sobrevolando la plaza. Equipos tácticos de la Coalición tomaron los edificios sur.'],
          aceSpawn: ['VIGÍA DEL MERCADO', '¡El francotirador líder Overwatch Alfa nos fijó desde la azotea opuesta!'],
          aceHit: ['EL OLÍMPICO', 'Buen impacto con el Dragunov. Está cambiando de terraza entre el polvo…'],
          decoyBait: ['VIGÍA DEL MERCADO', '¡Le dispararon al casco! Tenés su ángulo limpio en la ventana.'],
          enemyDecoy: ['EL OLÍMPICO', 'Solo un casco táctico en un palo. Guardá munición para el brillo real.'],
          win: ['VIGÍA DEL MERCADO', 'La plaza quedó libre y los vecinos a salvo. Gran tiro, Olímpico.']
        }
      }
    ]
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
    },
    sides: [
      {
        id: 'agency',
        icon: '🤫',
        shortLabel: 'Agencia · Ventana Roja',
        label: 'Agencia · Agente Ventana Roja',
        subtitle: 'Penthouse Continental · El Sombra',
        desc: 'Tormenta eléctrica, neones reflejados y láseres rojos cruzando la lluvia. Con tu bullpup silenciado, eliminá a los sicarios del Sindicato y vencé a «El Sombra» sin tocar a los huéspedes.',
        mapId: 'noir',
        sky: 'noir_rain',
        weaponId: 'wa2000',
        faction: 'syndicate',
        soundProfile: 'noir',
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
        id: 'syndicate',
        icon: '🔴',
        shortLabel: 'Sindicato · El Sombra',
        label: 'Sindicato · «El Sombra»',
        subtitle: 'Torre del Sindicato · «El Sombra» vs. Ventana Roja',
        desc: 'Azotea corporativa bañada en neón carmesí. Con tu PSG-1 y láser balístico, repelé la incursión de la Agencia y eliminá al agente «Ventana Roja» entre relámpagos.',
        mapId: 'noir_alt',
        sky: 'noir_rain',
        weaponId: 'psg1',
        faction: 'agency',
        soundProfile: 'noir',
        ace: { name: 'AGENTE «VENTANA ROJA»', hp: 3, aimT: 2.35, relocateT: 2.4, decoys: 2 },
        radio: {
          start: ['CONTROL SINDICATO', 'Intrusos de la Agencia en el Continental. Activá el láser carmesí del PSG-1 entre la lluvia.'],
          aceSpawn: ['CONTROL SINDICATO', '¡El agente «Ventana Roja» está en el edificio de enfrente! Cuidado con su mira térmica.'],
          aceHit: ['EL SOMBRA', 'Le alcancé el hombro bajo la lluvia. Cambió de piso…'],
          decoyBait: ['CONTROL SINDICATO', 'Disparó al maniquí de la cornisa. ¡Tenés tiro abierto con el PSG-1!'],
          enemyDecoy: ['EL SOMBRA', 'Un señuelo en la penumbra. Seguí los reflejos del láser real.'],
          win: ['CONTROL SINDICATO', 'La Torre sigue bajo control del Sindicato. Nadie sale del Continental.']
        }
      }
    ]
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
    },
    sides: [
      {
        id: 'east_bank',
        icon: '🕌',
        shortLabel: 'Orilla Este · Stari Most',
        label: 'Defensor Orilla Este · Stari Most',
        subtitle: 'Río Neretva · Stari Most bajo fuego',
        desc: 'Puesto de piedra caliza sobre el río Neretva frente al puente histórico de Mostar, las torres Tara y Halebija, mezquitas con minaretes y edificios en guerra.',
        mapId: 'mostar',
        sky: 'balkans_war',
        weaponId: 'sniper',
        faction: 'balkans_def',
        soundProfile: 'mostar',
        ace: { name: 'FRANCOTIRADOR DEL PUENTE', hp: 2, aimT: 2.7, relocateT: 2.7, decoys: 1 },
        radio: {
          start: ['OBSERVADOR NERETVA', 'Sector del Stari Most activo. Enemigos entre las cabeceras del puente, las mezquitas y las casas del cañón.'],
          aceSpawn: ['OBSERVADOR NERETVA', '¡Atención! Francotirador veterano ubicado frente al río Neretva.'],
          aceHit: ['TIRADOR', 'Impacto limpio sobre el puente. Se desplazó detrás de las torres.'],
          decoyBait: ['OBSERVADOR NERETVA', 'Cayó en el señuelo de piedra. ¡Fuego contra esa ventana!'],
          enemyDecoy: ['OBSERVADOR NERETVA', 'Era un casco falso en la baranda del puente. ¡Atento al brillo real!'],
          win: ['OBSERVADOR NERETVA', 'Paso del Neretva despejado. Gran precisión sobre Mostar.']
        }
      },
      {
        id: 'west_bank',
        icon: '⛰️',
        shortLabel: 'Orilla Oeste · Colina Hum',
        label: 'Tirador Orilla Oeste · Colina Hum',
        subtitle: 'Terraza Cañón Oeste · Duelo en el Neretva',
        desc: 'Desde la terraza caliza y campanario derruido en la orilla oeste con tu Zastava M76, controlá el cruce del Stari Most frente a las posiciones enemigas de las torres.',
        mapId: 'mostar_alt',
        sky: 'balkans_war',
        weaponId: 'm76',
        faction: 'modern',
        soundProfile: 'mostar',
        ace: { name: 'VIGÍA DE LA TORRE TARA', hp: 3, aimT: 2.6, relocateT: 2.6, decoys: 1 },
        radio: {
          start: ['OBSERVADOR HUM', 'Posición oeste establecida sobre el cañón. Usá la calibración ZRAK [V] para compensar el viento del río.'],
          aceSpawn: ['OBSERVADOR HUM', 'Tirador experto en las torres de Mostar abriendo fuego sobre nuestra terraza.'],
          aceHit: ['TIRADOR OESTE', 'Impacto de 7.92 mm sobre el muro. Cambió de tronera…'],
          decoyBait: ['OBSERVADOR HUM', '¡Mordió el casco en el parapeto! Devolvé fuego sobre esa ventana.'],
          enemyDecoy: ['TIRADOR OESTE', 'Un casco señuelo sobre la piedra. No reveles tu posición.'],
          win: ['OBSERVADOR HUM', 'Cañón oeste asegurado. Control total del cruce del Neretva.']
        }
      }
    ]
  },
  {
    id: 'vietnam',
    era: 'Vietnam · Monzón 1968',
    icon: '🌴',
    name: 'Voces en la Jungla',
    subtitle: 'Río de los Perfumes · Hanoi Hannah vs. Pluma Blanca',
    desc: 'Base de fuego en la selva monzónica frente al río y búnkeres de bambú. Entre pasadas de Huey y transmisiones psicológicas por altoparlante de Hanoi Hannah, cazá a «La Cobra» o cambiá de bando al Viet Cong.',
    mapId: 'vietnam',
    sky: 'vietnam_jungle',
    weaponId: 'm40',
    faction: 'vietcong',
    kills: 6,
    conc: 3,
    aimT: 2.95,
    idleT: [1.15, 2.35],
    civEvery: 5.2,
    civMax: 3,
    maxDist: 185,
    hitChance: 0.60,
    manualReloadDefault: true,
    roles: ['spotter', 'suppressor'],
    ace: { name: '«LA COBRA» · FRANCOTIRADOR NVA', hp: 3, aimT: 2.45, relocateT: 2.5, decoys: 2 },
    radio: {
      start: ['BASE DE FUEGO ALPHA', 'Lluvia monzónica y estática en el canal. Hanoi Hannah transmite desde el otro lado del río para quebrarte: mantené la calma, Marine.'],
      aceSpawn: ['BASE DE FUEGO ALPHA', '¡Alerta! «La Cobra» está moviéndose entre los búnkeres de bambú.'],
      aceHit: ['PLUMA BLANCA', 'Impacto limpio con el M40. Se escabulló en la espesura…'],
      decoyBait: ['BASE DE FUEGO ALPHA', 'Dispararon al casco M1 sobre los sacos. ¡Tenés la línea de fuego!'],
      enemyDecoy: ['PLUMA BLANCA', 'Solo era un sombrero de paja en una caña. Ojo a la selva real.'],
      win: ['COMANDO USMC', 'Sector del río asegurado. Ni la selva ni la radio pudieron quebrarte.']
    },
    sides: [
      {
        id: 'usmc',
        icon: '🦅',
        shortLabel: 'EE.UU. · Pluma Blanca',
        label: 'USMC · «Pluma Blanca»',
        subtitle: 'Base de fuego en la selva · Altoparlante Hanoi Hannah',
        desc: 'Torre de vigilancia de madera y sacos de arena bajo la lluvia tropical. Escuchás la radio propagandística de Hanoi Hannah burlándose de los estadounidenses mientras cazás al Viet Cong y a «La Cobra» con tu rifle M40.',
        mapId: 'vietnam',
        sky: 'vietnam_jungle',
        weaponId: 'm40',
        faction: 'vietcong',
        soundProfile: 'vietnam_us',
        ace: { name: '«LA COBRA» · FRANCOTIRADOR NVA', hp: 3, aimT: 2.45, relocateT: 2.5, decoys: 2 },
        radio: {
          start: ['BASE DE FUEGO ALPHA', 'Lluvia monzónica y estática en el canal. Hanoi Hannah transmite desde el otro lado del río para quebrarte: mantené la calma, Marine.'],
          aceSpawn: ['BASE DE FUEGO ALPHA', '¡Alerta! «La Cobra» está moviéndose entre los búnkeres de bambú.'],
          aceHit: ['PLUMA BLANCA', 'Impacto limpio con el M40. Se escabulló en la espesura…'],
          decoyBait: ['BASE DE FUEGO ALPHA', 'Dispararon al casco M1 sobre los sacos. ¡Tenés la línea de fuego!'],
          enemyDecoy: ['PLUMA BLANCA', 'Solo era un sombrero de paja en una caña. Ojo a la selva real.'],
          win: ['COMANDO USMC', 'Sector del río asegurado. Ni la selva ni la radio pudieron quebrarte.']
        }
      },
      {
        id: 'vietcong',
        icon: '🌴',
        shortLabel: 'NVA/VC · La Cobra',
        label: 'NVA / Viet Cong · «La Cobra»',
        subtitle: 'Búnker de bambú · Interceptando radio USMC',
        desc: 'Trinchera de bambú y tierra en la ladera frente al río. Con tu SVD Dragunov y la radio VHF capturada interceptando el pánico de las torres estadounidenses, batí a los Marines y al legendario «Pluma Blanca».',
        mapId: 'vietnam_alt',
        sky: 'vietnam_jungle',
        weaponId: 'svd',
        faction: 'usmc',
        soundProfile: 'vietnam_vc',
        ace: { name: '«PLUMA BLANCA» · AS USMC', hp: 3, aimT: 2.38, relocateT: 2.45, decoys: 2 },
        radio: {
          start: ['RADIO NVA · SECTOR SUR', 'Frecuencia de los Marines interceptada. Apuntá desde las troneras de bambú hacia su base de fuego.'],
          aceSpawn: ['RADIO NVA · SECTOR SUR', '¡Atención! «Pluma Blanca» acaba de subir a la torre estadounidense con su M40.'],
          aceHit: ['LA COBRA', '¡Le di en la torre de madera! Cambió de cobertura entre los sacos…'],
          decoyBait: ['VIGÍA VC', 'El Marine mordió el señuelo de bambú. ¡Fuego rápido con el Dragunov!'],
          enemyDecoy: ['LA COBRA', 'Era un casco M1 vacío sobre una estaca. Buscá el reflejo real.'],
          win: ['RADIO NVA · SECTOR SUR', 'La base de fuego cayó en silencio. Selva libre al anochecer.']
        }
      }
    ]
  }
];

export function resolveSpecialOp(op, sideIdx = 0) {
  if (!op) return null;
  const sides = Array.isArray(op.sides) && op.sides.length ? op.sides : null;
  const sIdx = sides && sideIdx === 1 && sides[1] ? 1 : 0;
  const side = sides ? sides[sIdx] : null;
  if (!side) {
    return {
      ...op,
      sideIdx: 0,
      sideId: 'default',
      sideLabel: op.name,
      sideShort: op.name,
      sideIcon: op.icon,
      soundProfile: op.id,
      starsKey: op.id,
      medalsKey: `ops:${op.id}`
    };
  }
  return {
    ...op,
    ...side,
    id: op.id,
    era: op.era,
    icon: op.icon,
    name: op.name,
    sideIdx: sIdx,
    sideId: side.id,
    sideLabel: side.label || side.shortLabel || op.name,
    sideShort: side.shortLabel || side.label || op.name,
    sideIcon: side.icon || op.icon,
    soundProfile: side.soundProfile || op.id,
    starsKey: sIdx === 0 ? op.id : `${op.id}:${side.id}`,
    medalsKey: sIdx === 0 ? `ops:${op.id}` : `ops:${op.id}:${side.id}`
  };
}

function buildStalingradCityExtras(h) {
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

  pushBox(mats.concrete, 9.6, 0.85, 9.6, 0, gy + 0.42, -23);
  pushBox(mats.snow, 8.8, 0.22, 8.8, 0, gy + 0.95, -23);
  pushBox(mats.concreteDark, 2.2, 2.6, 2.2, 0, gy + 1.4, -23);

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

function buildPineForestExtras(h, rng) {
  const { cityGroup, mats, state } = h;
  const gy = state.groundY;
  const count = 84;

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

function buildDesertCityExtras(h) {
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

function buildJungleExtras(h, rng, withSpeakerPole = true) {
  const { cityGroup, mats, state, pbr, makeWorldUvBox } = h;
  const gy = state.groundY;
  const count = 72;

  // Tropical jungle canopy trees (2 draw calls total)
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.28, 3.8, 6);
  trunkGeo.translate(0, 1.9, 0);
  const c1 = new THREE.IcosahedronGeometry(2.1, 1);
  c1.scale(1.25, 0.68, 1.25);
  c1.translate(0, 4.4, 0);
  const c2 = new THREE.IcosahedronGeometry(1.5, 1);
  c2.scale(1.1, 0.65, 1.1);
  c2.translate(1.1, 3.9, 0.45);
  const crownGeo = mergeGeometries([c1, c2], false);
  c1.dispose(); c2.dispose();

  const trunkInst = new THREE.InstancedMesh(trunkGeo, mats.bark || mats.logWood, count);
  const crownInst = new THREE.InstancedMesh(crownGeo, mats.jungleFoliage || mats.foliageDark, count);
  trunkInst.frustumCulled = false;
  crownInst.frustumCulled = false;
  cityGroup.add(trunkInst, crownInst);

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const col = new THREE.Color();
  let placed = 0;
  let guard = 0;
  while (placed < count && guard++ < 450) {
    const ang = (rng() * 2 - 1) * 1.65;
    const dist = 16 + rng() * 88;
    const px = Math.sin(ang) * dist;
    const pz = -Math.cos(ang) * dist;
    if (Math.abs(pz + 24.5) < 8.5) continue; // Keep river channel clear
    const blocksHut = state.buildings.some((b) => {
      const bx = b.matrixWorld.elements[12];
      const bz = b.matrixWorld.elements[14];
      return Math.hypot(px - bx, pz - bz) < Math.max(b.w, b.d) * 0.78;
    });
    if (blocksHut) continue;
    pos.set(px, gy, pz);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng() * Math.PI * 2);
    sc.setScalar(0.8 + rng() * 0.7);
    m4.compose(pos, q, sc);
    trunkInst.setMatrixAt(placed, m4);
    crownInst.setMatrixAt(placed, m4);
    col.setHSL(0.27 + rng() * 0.06, 0.48, 0.34 + rng() * 0.14);
    crownInst.setColorAt(placed, col);
    placed++;
  }
  trunkInst.count = placed;
  crownInst.count = placed;
  trunkInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;

  // Propaganda loudspeaker pole across the river + sandbag riverfront bunkers (1 merged mesh per material)
  const extraGeos = [];
  const eM4 = new THREE.Matrix4();
  const eQuat = new THREE.Quaternion();
  const eSc = new THREE.Vector3(1, 1, 1);
  const addGeo = (w, hh, d, x, y, z) => {
    eM4.compose(new THREE.Vector3(x, y, z), eQuat, eSc);
    extraGeos.push(makeWorldUvBox(w, hh, d, eM4));
  };
  if (withSpeakerPole) {
    addGeo(0.32, 11.5, 0.32, -18, gy + 5.75, -46);
    addGeo(1.1, 0.75, 0.9, -18, gy + 11.2, -45.4);
  }
  addGeo(4.8, 1.35, 1.2, -9.5, gy + 0.68, -33.5);
  addGeo(4.8, 1.35, 1.2, 9.5, gy + 0.68, -34.2);

  const merged = mergeGeometries(extraGeos, false);
  extraGeos.forEach((g) => g.dispose());
  if (merged) {
    const m = new THREE.Mesh(merged, mats.bamboo || mats.logWood);
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    cityGroup.add(m);
    state.cityMeshes.push(m);
  }

  for (const [px, pz, slot] of [[-5.5, -17.5, 'sandbag'], [6.0, -32.8, 'wooden_crate']]) {
    const pr = pbr.instantiatePropSync(slot, [1.8, 1.1, 0.8], { anchor: 'bottom', castShadow: false });
    pr.position.set(px, gy, pz);
    cityGroup.add(pr);
  }
}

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
      buildStalingradCityExtras(h);
    }
  }
);

// 1B. STALINGRADO ALT (WEHRMACHT - FÁBRICA OCTUBRE ROJO)
registerMap(
  {
    id: 'stalingrado_alt',
    icon: '✠',
    name: 'Fábrica Octubre Rojo',
    short: 'Nave bombardeada · Bando Wehrmacht',
    desc: 'Pasarela industrial destruida de la fábrica Octubre Rojo mirando hacia el almacén Univermag y la plaza nevada.',
    bounds: { minX: -7.8, maxX: 7.8, minZ: -2.05, maxZ: 9.4 },
    spawn: { x: -5.0, y: 0, z: 5.65, yaw: -1.24 },
    groundY: -4.5,
    cityPreset: 'stalingrad_plaza',
    noTraffic: true
  },
  {
    buildScenario(h) {
      const { addBox, addBaseSlab, addSpawnShelter, addProp, addHintPoint, addClimbCrate, addLadder, addTacticalMirror, addPlayerDecoyRig } = h;
      const fz = -2.15;
      addBaseSlab(16.2, 12.6, 0.16, 3.7, 'concreteDark', 'snow');
      addSpawnShelter(-5.0, 5.4, 'scorchedBrick', 'rust', 1);
      h.state.walkSurfaces.push({ minX: -7.8, maxX: 7.8, minZ: fz - 0.1, maxZ: 9.6, topY: 0 });

      h.buildFrontParapetWithMurderHoles(7.8, fz, 'concreteDark');
      addBox(1.25, 2.45, 0.5, -1.8, 1.225, -1.2, 'rust');
      addBox(1.25, 2.45, 0.5, 1.7, 1.225, -1.2, 'rust');
      addBox(4.8, 0.32, 0.48, -0.05, 2.55, -1.2, 'scorchedBrick');

      // Industrial gantry platform on right (+2.6 m)
      const gx = 4.2, gz = 5.2, gy = 2.6;
      for (const dx of [-1.6, 1.6]) {
        for (const dz of [-1.2, 1.2]) {
          addBox(0.28, gy, 0.28, gx + dx, gy / 2, gz + dz, 'rust');
        }
      }
      addBox(3.6, 0.2, 2.8, gx, gy - 0.1, gz, 'steel', { walk: true });
      addProp('concrete_barrier', 1.7, 1.0, 0.45, gx - 0.8, gy, gz - 1.2);
      addBox(1.2, 1.0, 0.32, gx + 1.0, gy + 0.5, gz - 1.2, 'rust');
      addLadder(gx - 1.92, gz, 0, gy, Math.PI / 2, gx - 1.0, gz);

      addClimbCrate(1.25, 0.88, 1.25, -0.4, 0, 2.4, 'crate', 0, 0, 'cajón alemán', 'military_crate');
      addProp('sandbag', 1.8, 1.05, 0.55, 2.8, 0, 1.5);
      addProp('barrel_stove', 0.92, 1.35, 0.92, -6.2, 0, 1.45);
      addTacticalMirror(-0.98, 1.42, -1.0, -0.56);
      addTacticalMirror(0.92, 1.42, -1.0, 0.56);
      addPlayerDecoyRig(0.1, 0.78, fz + 0.34);
      addHintPoint('loophole', 'Tronera hormigón', -4.2, 0.96, fz + 0.26, 0.55);
    },
    buildCityExtras(h) {
      buildStalingradCityExtras(h);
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
      buildPineForestExtras(h, rng);
    }
  }
);

// 2B. FINLANDIA ALT (EJÉRCITO ROJO - FORTÍN SOVIÉTICO)
registerMap(
  {
    id: 'finlandia_alt',
    icon: '★',
    name: 'Fortín de Kollaa',
    short: 'Puesto soviético · Bando Ejército Rojo',
    desc: 'Fortín de troncos soviético y torreta de observación frente al bosque ártico nevado.',
    bounds: { minX: -8.0, maxX: 8.0, minZ: -2.05, maxZ: 9.4 },
    spawn: { x: -5.0, y: 0, z: 5.65, yaw: -1.24 },
    groundY: -0.6,
    cityPreset: 'arctic_forest',
    noTraffic: true
  },
  {
    buildScenario(h) {
      const { addBox, addBaseSlab, addSpawnShelter, addProp, addHintPoint, addClimbCrate, addLadder, addTacticalMirror, addPlayerDecoyRig } = h;
      const fz = -2.15;
      addBaseSlab(16.6, 12.6, 0.16, 3.7, 'logWood', 'snow');
      addSpawnShelter(-5.0, 5.4, 'logWood', 'snow', 1);
      h.state.walkSurfaces.push({ minX: -8.0, maxX: 8.0, minZ: fz - 0.1, maxZ: 9.6, topY: 0 });

      h.buildFrontParapetWithMurderHoles(8.0, fz, 'logWood');
      addBox(1.25, 2.2, 0.48, -1.8, 1.1, -1.2, 'logWood');
      addBox(1.25, 2.2, 0.48, 1.8, 1.1, -1.2, 'logWood');

      // Soviet watchtower on right (+2.3 m)
      const tx = 4.3, tz = 4.8, ty = 2.3;
      for (const dx of [-1.5, 1.5]) {
        for (const dz of [-1.2, 1.2]) {
          addBox(0.28, ty, 0.28, tx + dx, ty / 2, tz + dz, 'logWood');
        }
      }
      addBox(3.4, 0.2, 2.8, tx, ty - 0.1, tz, 'logWood', { walk: true });
      addBox(1.5, 0.96, 0.3, tx - 0.85, ty + 0.48, tz - 1.28, 'logWood');
      addProp('sandbag', 1.4, 0.96, 0.36, tx + 0.9, ty, tz - 1.28);
      addLadder(tx - 1.82, tz, 0, ty, Math.PI / 2, tx - 0.9, tz);

      addClimbCrate(1.3, 0.88, 1.3, -0.4, 0, 2.6, 'crate', 0, 0, 'caja roja', 'military_crate');
      addProp('barrel_stove', 0.85, 1.25, 0.85, -6.2, 0, 1.45);
      addTacticalMirror(-1.02, 1.42, -1.0, -0.56);
      addTacticalMirror(1.02, 1.42, -1.0, 0.56);
      addPlayerDecoyRig(0.2, 0.72, fz + 0.34);
      addHintPoint('loophole', 'Tronera fortín', -4.2, 0.94, fz + 0.26, 0.55);
    },
    buildCityExtras(h, rng) {
      buildPineForestExtras(h, rng);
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
      buildDesertCityExtras(h);
    }
  }
);

// 3B. TORMENTA DE ARENA ALT (TERRAZA DEL MINARETE)
registerMap(
  {
    id: 'desierto_alt',
    icon: '🏜️',
    name: 'Terraza del Minarete',
    short: 'Mercado de adobe · Bando El Olímpico',
    desc: 'Azotea del minarete frente a las posiciones de vigilancia de la Coalición sobre la plaza.',
    bounds: { minX: -7.8, maxX: 7.8, minZ: -2.05, maxZ: 9.4 },
    spawn: { x: 5.0, y: 0, z: 5.65, yaw: 1.24 },
    groundY: -3.6,
    cityPreset: 'desert_town',
    noTraffic: true
  },
  {
    buildScenario(h) {
      const { addBox, addBaseSlab, addSpawnShelter, addProp, addClimbCrate, addLadder, addTacticalMirror, addPlayerDecoyRig } = h;
      const fz = -2.15;
      addBaseSlab(16.0, 12.4, 0.16, 3.7, 'sandstone', 'sandstone');
      addSpawnShelter(5.0, 5.4, 'sandstone', 'sandstone', -1);
      h.state.walkSurfaces.push({ minX: -7.8, maxX: 7.8, minZ: fz - 0.1, maxZ: 9.6, topY: 0 });

      h.buildFrontParapetWithMurderHoles(7.8, fz, 'sandstone');
      addBox(1.2, 2.25, 0.44, -1.7, 1.125, -1.25, 'sandstone');
      addBox(1.2, 2.25, 0.44, 1.8, 1.125, -1.25, 'sandstone');
      addProp('sandbag', 1.8, 1.1, 0.58, 3.3, 0, 1.8);
      addClimbCrate(1.2, 0.9, 1.2, -0.2, 0, 2.4, 'crate', 0, 0, 'caja de adobe', 'wooden_crate');

      // Left minaret terrace (+2.8 m)
      const mx = -4.4, mz = 4.6, my = 2.8;
      addBox(3.6, my, 3.2, mx, my / 2, mz, 'sandstone', { walk: true });
      addBox(1.5, 1.0, 0.32, mx + 0.9, my + 0.5, mz - 1.44, 'sandstone');
      addProp('sandbag', 1.2, 0.98, 0.34, mx - 1.0, my, mz - 1.44);
      addLadder(mx + 1.94, mz, 0, my, -Math.PI / 2, mx + 1.1, mz);

      addTacticalMirror(-0.94, 1.45, -1.04, -0.56);
      addTacticalMirror(1.04, 1.45, -1.04, 0.56);
      addPlayerDecoyRig(-0.45, 0.82, fz + 0.32);
    },
    buildCityExtras(h) {
      buildDesertCityExtras(h);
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

// 4B. PROTOCOLO NOIR ALT (TORRE DEL SINDICATO)
registerMap(
  {
    id: 'noir_alt',
    icon: '🔴',
    name: 'Torre del Sindicato',
    short: 'Azotea carmesí · Bando El Sombra',
    desc: 'Azotea corporativa del Sindicato con neones carmesí y plataforma metálica elevada bajo lluvia nocturna.',
    bounds: { minX: -8.0, maxX: 8.0, minZ: -2.05, maxZ: 9.4 },
    spawn: { x: -5.0, y: 0, z: 5.65, yaw: -1.24 },
    groundY: -24.0,
    cityPreset: 'noir_towers',
    noTraffic: false
  },
  {
    buildScenario(h) {
      const { mats, mapGroup, addBox, addBaseSlab, addSpawnShelter, addProp, addClimbCrate, addLadder, addStairs, addTacticalMirror, addPlayerDecoyRig } = h;
      const fz = -2.15;
      addBaseSlab(16.4, 12.4, 0.16, 3.7, 'darkMarble', 'darkMarble');
      addSpawnShelter(-5.0, 5.4, 'darkMarble', 'steel', 1);
      h.state.walkSurfaces.push({ minX: -8.0, maxX: 8.0, minZ: fz - 0.1, maxZ: 9.6, topY: 0 });

      h.buildFrontParapetWithMurderHoles(8.0, fz, 'darkMarble');
      const strip1 = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.05, 0.06), mats.neonMagenta);
      strip1.position.set(0, 1.12, fz + 0.14);
      mapGroup.add(strip1);

      addBox(1.15, 2.25, 0.42, -1.65, 1.125, -1.25, 'darkMarble');
      addBox(1.15, 2.25, 0.42, 1.85, 1.125, -1.25, 'darkMarble');
      addBox(2.2, 1.12, 0.58, 3.9, 0.56, 1.4, 'steel');
      addClimbCrate(1.2, 0.9, 1.2, -0.2, 0, 2.4, 'steel', 0, 0, 'módulo blindado', 'utility_box');
      addProp('barrel', 0.85, 1.05, 0.85, -3.8, 0, 2.1);

      // Right elevated syndicate catwalk (+2.7 m)
      const hx = 4.0, hz = 5.2, hy = 2.7;
      addBox(4.4, 0.22, 3.4, hx, hy - 0.11, hz, 'darkMarble', { walk: true });
      for (const dx of [-2.0, 2.0]) {
        for (const dz of [-1.5, 1.5]) {
          addBox(0.28, hy, 0.28, hx + dx, hy / 2, hz + dz, 'steel');
        }
      }
      addBox(1.8, 0.95, 0.25, hx + 1.1, hy + 0.475, hz - 1.55, 'darkMarble');
      addBox(1.3, 0.95, 0.25, hx - 1.2, hy + 0.475, hz - 1.55, 'steel');
      addStairs(hx - 2.85, hz + 1.4, hz - 1.0, 1.15, 0, hy, 7);
      addLadder(hx + 2.35, hz, 0, hy, -Math.PI / 2, hx + 1.4, hz);

      addTacticalMirror(-0.9, 1.45, -1.04, -0.56);
      addTacticalMirror(1.1, 1.45, -1.04, 0.56);
      addPlayerDecoyRig(-0.45, 0.82, fz + 0.32);
    }
  }
);

// 5B. MOSTAR ALT (ORILLA OESTE - COLINA HUM)
registerMap(
  {
    id: 'mostar_alt',
    icon: '⛰️',
    name: 'Cañón Oeste · Mostar',
    short: 'Terraza caliza oeste · Bando Colina Hum',
    desc: 'Puesto de piedra caliza sobre la ladera oeste del río Neretva frente al Stari Most y las torres Tara y Halebija.',
    bounds: { minX: -9.4, maxX: 9.4, minZ: -2.05, maxZ: 9.8 },
    spawn: { x: 5.0, y: 0, z: 5.4, yaw: 1.15 },
    groundY: -9.5,
    archStyle: 'mostar',
    cityPreset: 'mostar_bridge',
    noTraffic: true
  },
  {
    buildScenario(h) {
      const { addBox, addBaseSlab, addSpawnShelter, addProp, addClimbCrate, addLadder, addStairs, addTacticalMirror, addPlayerDecoyRig, addBreakableGlass } = h;
      const fz = -2.15;
      addBaseSlab(19.2, 12.6, 0.18, 3.9, 'limestone', 'concrete');
      addSpawnShelter(5.0, 5.4, 'limestone', 'terracotta', -1);
      h.state.walkSurfaces.push({ minX: -9.4, maxX: 9.4, minZ: fz - 0.1, maxZ: 9.8, topY: 0 });

      h.buildFrontParapetWithMurderHoles(9.2, fz, 'limestone');
      addBox(1.15, 2.5, 0.44, -2.0, 1.25, -1.25, 'limestone');
      addBox(1.15, 2.5, 0.44, 0.4, 1.25, -1.25, 'limestone');
      addBox(2.6, 0.3, 0.46, -0.8, 2.58, -1.25, 'terracotta');
      addBreakableGlass(2.1, 1.45, -0.8, 1.78, -1.25);

      // West bell-tower ruin (+2.5 m)
      const wx = -5.4, wz = 4.4, wy = 2.5;
      for (const [dx, dz] of [[-1.5, -1.1], [1.5, -1.1], [-1.5, 1.1], [1.5, 1.1]]) {
        addBox(0.34, wy, 0.34, wx + dx, wy / 2, wz + dz, 'limestone');
      }
      addBox(3.4, 0.22, 2.6, wx, wy - 0.11, wz, 'logWood', { walk: true });
      addProp('sandbag', 1.65, 0.96, 0.36, wx, wy, wz - 1.12);
      addBox(1.1, 1.1, 0.3, wx - 1.0, wy + 0.55, wz - 1.12, 'limestone');
      addLadder(wx + 1.82, wz, 0, wy, -Math.PI / 2, wx + 1.0, wz);
      addStairs(wx + 2.45, wz + 1.8, wz - 0.1, 1.05, 0, wy, 6);

      addClimbCrate(1.25, 0.9, 1.25, 1.8, 0, 2.4, 'crate', 0, 0, 'cajón calizo', 'wooden_crate');
      addProp('concrete_barrier', 1.9, 1.05, 0.55, -3.5, 0, -0.8);
      addTacticalMirror(-1.5, 1.44, -1.02, -0.52);
      addTacticalMirror(1.5, 1.44, -1.02, 0.52);
      addPlayerDecoyRig(0.35, 0.84, fz + 0.34);
    }
  }
);

// 6A. VIETNAM 1968 (BANDO EE.UU. - BASE DE FUEGO / TORRE EN LA SELVA)
registerMap(
  {
    id: 'vietnam',
    icon: '🦅',
    name: 'Base de Fuego · Selva 1968',
    short: 'Torre de madera · Río y búnkeres VC',
    desc: 'Base de fuego estadounidense elevada con sacos de arena y torre de vigilancia (+2.6 m) frente al río turbio y la espesura del Viet Cong.',
    bounds: { minX: -8.2, maxX: 8.2, minZ: -2.05, maxZ: 9.6 },
    spawn: { x: 5.0, y: 0, z: 5.65, yaw: 1.24 },
    groundY: -3.2,
    cityPreset: 'vietnam_jungle',
    noTraffic: true
  },
  {
    buildScenario(h) {
      const { addBox, addBaseSlab, addSpawnShelter, addProp, addHintPoint, addClimbCrate, addLadder, addStairs, addTacticalMirror, addPlayerDecoyRig } = h;
      const fz = -2.15;
      addBaseSlab(16.8, 12.8, 0.18, 3.8, 'logWood', 'jungleMud');
      addSpawnShelter(5.0, 5.4, 'contOlive', 'contOlive', -1);
      h.state.walkSurfaces.push({ minX: -8.2, maxX: 8.2, minZ: fz - 0.1, maxZ: 9.8, topY: 0 });

      addBox(16.8, 1.15, 0.36, 0, 0.575, 9.65, 'logWood');
      addBox(0.36, 1.45, 12.0, -8.3, 0.725, 3.8, 'logWood');
      addBox(0.36, 1.45, 12.0, 8.3, 0.725, 3.8, 'logWood');

      // Sandbagged parapet with low prone murder-holes
      addBox(2.8, 1.18, 0.46, -6.7, 0.59, fz, 'logWood');
      addBox(1.8, 0.68, 0.44, -4.4, 0.84, fz, 'sandbag');
      addBox(2.2, 1.22, 0.46, -2.4, 0.61, fz, 'sandbag');
      addProp('sandbag', 2.2, 0.96, 0.48, -0.1, 0, fz);
      addBox(2.1, 1.24, 0.46, 2.05, 0.62, fz, 'sandbag');
      addBox(1.8, 0.68, 0.44, 4.0, 0.84, fz, 'sandbag');
      addBox(2.8, 1.18, 0.46, 6.4, 0.59, fz, 'logWood');

      // Timber bunker pillars
      addBox(1.1, 2.35, 0.44, -1.75, 1.175, -1.25, 'logWood');
      addBox(1.1, 2.35, 0.44, 1.75, 1.175, -1.25, 'logWood');
      addBox(4.6, 0.28, 0.48, 0, 2.48, -1.25, 'contOlive');

      // USMC Timber Watchtower (+2.6 m) on left
      const tx = -4.2, tz = 4.9, ty = 2.6;
      for (const dx of [-1.6, 1.6]) {
        for (const dz of [-1.2, 1.2]) {
          addBox(0.28, ty, 0.28, tx + dx, ty / 2, tz + dz, 'logWood');
        }
      }
      addBox(3.6, 0.20, 2.8, tx, ty - 0.1, tz, 'logWood', { walk: true });
      addProp('sandbag', 1.6, 0.96, 0.36, tx - 0.9, ty, tz - 1.22);
      addBox(1.2, 0.98, 0.32, tx + 1.0, ty + 0.49, tz - 1.22, 'logWood');
      addLadder(tx + 1.92, tz, 0, ty, -Math.PI / 2, tx + 1.0, tz);
      addStairs(tx + 2.45, tz + 1.8, tz - 0.2, 1.0, 0, ty, 6);

      addClimbCrate(1.25, 0.88, 1.25, 0.35, 0, 2.4, 'crate', 0, 0, 'caja USMC', 'military_crate');
      addProp('ammo_box', 0.72, 0.48, 0.48, -1.4, 0, 2.1, { yaw: -0.3 });
      addProp('barrel', 0.85, 1.05, 0.85, 6.4, 0, 1.45);
      addTacticalMirror(-0.98, 1.42, -1.04, -0.56);
      addTacticalMirror(0.98, 1.42, -1.04, 0.56);
      addPlayerDecoyRig(-0.1, 0.78, fz + 0.34);
      addHintPoint('loophole', 'Tronera de sacos', -4.4, 0.96, fz + 0.26, 0.55);
      addHintPoint('loophole', 'Tronera de sacos', 4.0, 0.96, fz + 0.26, 0.55);
    },
    buildCityExtras(h, rng) {
      buildJungleExtras(h, rng, true);
    }
  }
);

// 6B. VIETNAM 1968 ALT (BANDO NVA/VC - BÚNKER DE BAMBÚ EN LADERA)
registerMap(
  {
    id: 'vietnam_alt',
    icon: '🌴',
    name: 'Ladera de Bambú · Selva 1968',
    short: 'Búnker NVA · Bando Viet Cong',
    desc: 'Trinchera de bambú y tierra camuflada en la ladera frente al río y las torres de la base estadounidense.',
    bounds: { minX: -8.2, maxX: 8.2, minZ: -2.05, maxZ: 9.6 },
    spawn: { x: -5.0, y: 0, z: 5.65, yaw: -1.24 },
    groundY: -1.8,
    cityPreset: 'vietnam_us_base',
    noTraffic: true
  },
  {
    buildScenario(h) {
      const { addBox, addBaseSlab, addSpawnShelter, addProp, addHintPoint, addClimbCrate, addLadder, addTacticalMirror, addPlayerDecoyRig } = h;
      const fz = -2.15;
      addBaseSlab(16.8, 12.8, 0.18, 3.8, 'bamboo', 'jungleMud');
      addSpawnShelter(-5.0, 5.4, 'bamboo', 'logWood', 1);
      h.state.walkSurfaces.push({ minX: -8.2, maxX: 8.2, minZ: fz - 0.1, maxZ: 9.8, topY: 0 });

      addBox(16.8, 1.15, 0.36, 0, 0.575, 9.65, 'jungleMud');
      addBox(0.36, 1.45, 12.0, -8.3, 0.725, 3.8, 'bamboo');
      addBox(0.36, 1.45, 12.0, 8.3, 0.725, 3.8, 'bamboo');

      h.buildFrontParapetWithMurderHoles(8.1, fz, 'bamboo');
      addBox(1.2, 2.25, 0.44, -1.7, 1.125, -1.25, 'bamboo');
      addBox(1.2, 2.25, 0.44, 1.7, 1.125, -1.25, 'bamboo');

      // Elevated bamboo canopy perch on right (+2.4 m)
      const px = 4.3, pz = 4.8, py = 2.4;
      for (const dx of [-1.5, 1.5]) {
        for (const dz of [-1.2, 1.2]) {
          addBox(0.26, py, 0.26, px + dx, py / 2, pz + dz, 'bamboo');
        }
      }
      addBox(3.4, 0.2, 2.8, px, py - 0.1, pz, 'bamboo', { walk: true });
      addBox(1.5, 0.96, 0.32, px - 0.8, py + 0.48, pz - 1.25, 'bamboo');
      addProp('sandbag', 1.4, 0.92, 0.36, px + 0.9, py, pz - 1.25);
      addLadder(px - 1.82, pz, 0, py, Math.PI / 2, px - 0.95, pz);

      addClimbCrate(1.25, 0.88, 1.25, -0.3, 0, 2.4, 'crate', 0, 0, 'cajón NVA', 'wooden_crate');
      addProp('ammo_box', 0.72, 0.48, 0.48, 1.3, 0, 2.1, { yaw: 0.3 });
      addTacticalMirror(-0.98, 1.42, -1.04, -0.56);
      addTacticalMirror(0.98, 1.42, -1.04, 0.56);
      addPlayerDecoyRig(0.1, 0.78, fz + 0.34);
      addHintPoint('loophole', 'Tronera de bambú', -4.2, 0.96, fz + 0.26, 0.55);
    },
    buildCityExtras(h, rng) {
      buildJungleExtras(h, rng, false);
    }
  }
);
