import * as THREE from 'three';
import { createPbrPipeline } from './pbr-pipeline.js';
import { createSplatEnvironment } from './splat-environment.js';
import { BASE, MAPS, SKIES, getMapDef, createWorld } from './world.js';
import { EXTRA_WEAPONS, SPECIAL_OPS, resolveSpecialOp } from './missions.js';
import { createQuestMRManager } from './mr-quest.js';
import { createOpSoundscapeManager, OP_MUSIC_CHORDS } from './op-audio.js';

const $ = (id) => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const D2R = Math.PI / 180;
const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem(k);
      return v == null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  }
};

/* ---------------- Niveles de Campaña y Arsenal Completo ---------------- */
const LEVELS = [
  { name: 'Práctica en el barrio', time: 'day', kills: 3, conc: 2, aimT: 4.8, idleT: [2.4, 4.0], civEvery: 8.5, civMax: 1, maxDist: 86, hitChance: 0.32, lives: 4, manualReloadDefault: false, roles: [], parTime: 55 },
  { name: 'Mañana tranquila', time: 'day', kills: 4, conc: 2, aimT: 4.1, idleT: [2.0, 3.4], civEvery: 6.5, civMax: 2, maxDist: 108, hitChance: 0.42, lives: 4, manualReloadDefault: false, roles: [], parTime: 65 },
  { name: 'Hora pico', time: 'day', kills: 5, conc: 3, aimT: 3.5, idleT: [1.6, 2.9], civEvery: 5.2, civMax: 2, maxDist: 135, hitChance: 0.52, lives: 3, manualReloadDefault: false, roles: ['spotter'], parTime: 78 },
  { name: 'Atardecer', time: 'dusk', kills: 6, conc: 3, aimT: 3.0, idleT: [1.3, 2.5], civEvery: 4.2, civMax: 3, maxDist: 170, hitChance: 0.62, lives: 3, manualReloadDefault: true, roles: ['spotter', 'suppressor'], parTime: 92 },
  { name: 'Toque de queda', time: 'night', kills: 8, conc: 3, aimT: 2.6, idleT: [1.1, 2.2], civEvery: 3.6, civMax: 4, maxDist: 999, hitChance: 0.70, lives: 3, manualReloadDefault: true, roles: ['spotter', 'suppressor', 'suppressor'], parTime: 110 },
  { name: 'La última noche', time: 'night', kills: 10, conc: 4, aimT: 2.2, idleT: [0.9, 1.9], civEvery: 3.0, civMax: 4, maxDist: 999, hitChance: 0.78, lives: 3, manualReloadDefault: true, roles: ['spotter', 'spotter', 'suppressor', 'suppressor'], parTime: 130 }
];

const WEAPONS = [
  {
    id: 'sniper', icon: '🎯', name: 'Francotirador', unlockLv: 1,
    mag: 6, reserve: 12, fireInterval: 0.62, reloadTime: 1.75, auto: false,
    spread: 0.00015, bloomPerShot: 0.002, maxBloom: 0.006, pitchKick: 0.030, yawKick: 0.004, moveMul: 0.92, swayBase: 0.0018,
    dmgBody: 115, dmgHead: 220, effRange: 260,
    scopeFovVR: 4.8, scopeFovFlat: 6.2, recoilKick: 0.014,
    headPts: 150, bodyPts: 100, reticle: 'sniper',
    desc: 'Cerrojo quirúrgico · Mira ×12 · [V] Láser balístico · 6+12 balas'
  },
  {
    id: 'carbine', icon: '⚡', name: 'Carabina Táctica', unlockLv: 2,
    mag: 18, reserve: 36, fireInterval: 0.16, reloadTime: 1.35, auto: true,
    spread: 0.0026, bloomPerShot: 0.0058, maxBloom: 0.028, pitchKick: 0.011, yawKick: 0.0065, moveMul: 1.0, swayBase: 0.0011,
    dmgBody: 58, dmgHead: 145, effRange: 95,
    scopeFovVR: 8.2, scopeFovFlat: 11.5, recoilKick: 0.0055,
    headPts: 140, bodyPts: 100, reticle: 'carbine',
    desc: 'ACOG ×6 · [V] Selector Ráfaga ×3 / Auto / Semi + láser · 18+36 balas'
  },
  {
    id: 'lmg', icon: '🔥', name: 'Ametralladora', unlockLv: 3,
    mag: 45, reserve: 90, fireInterval: 0.102, reloadTime: 2.15, auto: true,
    spread: 0.011, bloomPerShot: 0.0095, maxBloom: 0.052, pitchKick: 0.015, yawKick: 0.012, moveMul: 0.84, swayBase: 0.0024,
    dmgBody: 42, dmgHead: 115, effRange: 75,
    scopeFovVR: 11.5, scopeFovFlat: 16.5, recoilKick: 0.0038,
    headPts: 125, bodyPts: 100, reticle: 'lmg',
    desc: 'Supresión + bípode auto · [V] Ventilar cañón / Turbo · 45+90 balas'
  },
  {
    id: 'bazooka', icon: '🚀', name: 'Bazooka RPG-7', unlockLv: 4,
    mag: 1, reserve: 3, fireInterval: 0.85, reloadTime: 2.3, auto: false,
    spread: 0.001, bloomPerShot: 0, maxBloom: 0.002, pitchKick: 0.045, yawKick: 0.008, moveMul: 0.82, swayBase: 0.0026,
    dmgBody: 200, dmgHead: 200, effRange: 200,
    rocket: true, blastRadius: 10.5,
    scopeFovVR: 9.8, scopeFovFlat: 13.8, recoilKick: 0.025,
    headPts: 130, bodyPts: 115, reticle: 'bazooka',
    warn: 'Radio 10.5m · ¡Ojo civiles!',
    desc: 'Cohete atraviesa vidrios · [V] Guiado láser SACLOS / Libre · 1+3 cohetes'
  },
  ...EXTRA_WEAPONS
];

/* ---------------- Renderer y Escena PBR Quest 3 ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, stencil: true, powerPreference: 'high-performance' });
renderer.info.autoReset = false;
renderer.setClearColor(0x000000, 0);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.domElement.id = 'game';
document.body.prepend(renderer.domElement);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
if (typeof renderer.xr.setFoveation === 'function') renderer.xr.setFoveation(1.0);
renderer.xr.addEventListener('sessionstart', () => {
  if (typeof renderer.xr.setFoveation === 'function') renderer.xr.setFoveation(1.0);
});
const canvas = renderer.domElement;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.04, 1100);
camera.rotation.order = 'YXZ';
const dolly = new THREE.Group();
scene.add(dolly);
const vrTurnRig = new THREE.Group();
vrTurnRig.rotation.order = 'YXZ';
dolly.add(vrTurnRig);
vrTurnRig.add(camera);
camera.position.set(0, 1.62, 0);
let vrYaw = 0, vrPitch = 0, lastHeadLocalYaw = 0;
let vrTurnMul = store.get('vr.turnMul', 1.0);
const _upAxis = new THREE.Vector3(0, 1, 0);
const _pitchAxis = new THREE.Vector3(1, 0, 0);
const _qYaw = new THREE.Quaternion();
const _qPitch = new THREE.Quaternion();
const _headFwd = new THREE.Vector3();
const _headYawOff = new THREE.Vector3();
const _headRigOff = new THREE.Vector3();
const _tmpHeadPos = new THREE.Vector3();
const _tmpHeadQuat = new THREE.Quaternion();

function shapeLookAxis(v, dz = 0.10) {
  const av = Math.abs(v);
  if (av <= dz) return 0;
  const u = Math.min(1, (av - dz) / (1 - dz));
  return Math.sign(v) * (0.42 * u + 0.58 * u * u);
}

function getXrLocalHeadPose(outPos, outQuat) {
  if (renderer.xr.isPresenting && lastXrFrame && lastRefSpace) {
    try {
      const vp = lastXrFrame.getViewerPose(lastRefSpace);
      if (vp?.transform) {
        const p = vp.transform.position;
        const o = vp.transform.orientation;
        outPos.set(p.x, p.y, p.z);
        if (outQuat) outQuat.set(o.x, o.y, o.z, o.w);
        return true;
      }
    } catch {}
  }
  outPos.copy(camera.position);
  if (outQuat) outQuat.copy(camera.quaternion);
  return false;
}

function getHeadOffsetXZ(yawAngle = vrYaw) {
  if (renderer.xr.isPresenting && mode === 'vr') {
    getXrLocalHeadPose(_tmpHeadPos, null);
    _qYaw.setFromAxisAngle(_upAxis, yawAngle);
    _headYawOff.copy(_tmpHeadPos).applyQuaternion(_qYaw);
    return { x: _headYawOff.x, z: _headYawOff.z };
  }
  return { x: camera.position.x, z: camera.position.z };
}

function syncVrTurnRig() {
  if (renderer.xr.isPresenting && mode === 'vr') {
    getXrLocalHeadPose(_tmpHeadPos, _tmpHeadQuat);
    _headFwd.set(0, 0, -1).applyQuaternion(_tmpHeadQuat);
    if (_headFwd.x * _headFwd.x + _headFwd.z * _headFwd.z > 1e-4) {
      lastHeadLocalYaw = Math.atan2(-_headFwd.x, -_headFwd.z);
    }
    const totalYaw = vrYaw + lastHeadLocalYaw;
    _qYaw.setFromAxisAngle(_upAxis, vrYaw);
    // Rotate pitch strictly around the current horizontal heading so physical head yaw never introduces roll
    _pitchAxis.set(Math.cos(totalYaw), 0, -Math.sin(totalYaw));
    _qPitch.setFromAxisAngle(_pitchAxis, vrPitch);
    vrTurnRig.quaternion.multiplyQuaternions(_qPitch, _qYaw);
    _headYawOff.copy(_tmpHeadPos).applyQuaternion(_qYaw);
    _headRigOff.copy(_tmpHeadPos).applyQuaternion(vrTurnRig.quaternion);
    vrTurnRig.position.copy(_headYawOff).sub(_headRigOff);
  } else {
    vrTurnRig.quaternion.identity();
    vrTurnRig.position.set(0, 0, 0);
  }
}

function makeGlowTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.24, 'rgba(255,255,255,0.68)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const glowTex = makeGlowTex();

function makeRingTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.strokeStyle = 'rgba(255,210,140,0.95)';
  g.lineWidth = 10;
  g.beginPath();
  g.arc(64, 64, 50, 0, Math.PI * 2);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const ringTex = makeRingTex();

const pbr = createPbrPipeline(renderer, scene);
const splatEnv = createSplatEnvironment(scene, renderer);

// Preload GLB assets + create PBR world
await pbr.preloadAll((f) => {
  const pct = Math.round(f * 100);
  if ($('assetPct')) $('assetPct').textContent = `${pct}%`;
  if ($('assetFill')) $('assetFill').style.width = `${pct}%`;
});
if ($('assetTxt')) $('assetTxt').textContent = 'Pipeline PBR listo · GLB + KTX2 + HDRI';
if ($('assetPct')) $('assetPct').textContent = '100%';
if ($('assetFill')) $('assetFill').style.width = '100%';

const world = await createWorld(scene, renderer, glowTex, pbr);
const targetsGroup = new THREE.Group();
scene.add(targetsGroup);
const mrGroup = new THREE.Group();
scene.add(mrGroup);
const questMR = createQuestMRManager(scene, world, targetsGroup);

/* ---------------- Estado global ---------------- */
let state = 'menu', mode = 'flat';
let gameMode = store.get('vr.gameMode', 'ops') === 'camp' ? 'camp' : 'ops';
let opIdx = Math.max(0, Math.min(SPECIAL_OPS.length - 1, store.get('vr.opIdx', 0)));
let opSides = store.get('vr.opSides', {}) || {};
let opsStars = store.get('vr.opsStars', {}) || {};
let unlocked = Math.min(LEVELS.length, Math.max(1, store.get('vr.unlocked', 1)));
let freeArsenal = store.get('vr.freeArsenal', false);
let best = store.get('vr.best', 0);
if (!store.get('vr.mapV2', false)) {
  store.set('vr.map', 'mirador');
  store.set('vr.mapV2', true);
}
let sel = Math.min(LEVELS.length - 1, Math.max(0, unlocked - 1));
let mapIdx = Math.max(0, MAPS.findIndex((m) => m.id === store.get('vr.map', 'mirador')));
let weaponIdx = Math.max(0, WEAPONS.findIndex((w) => w.id === store.get('vr.weapon', 'sniper')));
let earnedMedals = store.get('vr.medals', {}) || {};

let activeMapId = SPECIAL_OPS[0].mapId;
let activeFaction = 'modern';
let activeOp = null;
let aceState = null;
let levelIdx = 0, L = LEVELS[0], W = WEAPONS[0];
let kills = 0, lives = 3, maxLives = 3, civMistakes = 0, score = 0, levelStartScore = 0;
let streak = 0, currentRangeM = 0, currentWindMps = 0, rangefinderTick = 0;
let scopeZoomFactor = 1.0, zoomStepLast = 4;
let autoMrLightMul = 1.0;
let baseExpSlider = 1.0, baseTempSlider = 0.0;
let ammo = 6, reserveAmmo = 12, reloading = false, reloadT = 0, reloadDur = 1.75, activeReloadTried = false, fireCd = 0;
const weaponInventory = new Map();
let armorySlots = [];
let armoryGrenadeRefills = 1;
let grenadeCount = 3;
let grenadeCharging = false, grenadeChargeT = 0;
let vrHeldGrenade = null;
const ctrlWorldHist = [[], []];
let opsArmoryEnabled = !!store.get('vr.opsArmory', false);
let manualReloadPref = ['auto', 'on', 'off'].includes(store.get('vr.manualReloadPref', 'auto')) ? store.get('vr.manualReloadPref', 'auto') : 'auto';
let ammoAlertT = 0, lastEmptyToastT = -10;
const weaponState = {
  sniperLaser: true,
  carbineMode: 'burst3',
  carbineBurstLeft: 0,
  carbineBurstCd: 0,
  lmgHeat: 0,
  lmgOverheated: false,
  lmgOverheatT: 0,
  lmgTurbo: false,
  lmgBipod: false,
  bazookaGuided: true,
  mosinAp: false,
  m28Focus: false,
  waThermal: true,
  m40Focus: false,
  svdRangefinder: true,
  kar98Ap: false,
  psgLaser: true,
  m76Zeroed: true,
  perfectReloadBonus: false
};
let lastSuppressToastT = -10;
let enemyTimer = 0, civTimer = 0, decoyTimer = 0, hurtT = 0, time = 0, slowMoT = 0, slowMoDur = 0, slowMoCd = 0, pendingVictoryT = 0;
let roundShots = 0, roundHits = 0, roundDamageTaken = 0, roundDecoyBaited = 0, roundTime = 0, lastSpotterToastT = -10;
let triggerHeldVR = false, mouseFireHeld = false, keyFireHeld = false, touchFireHeld = false;

let decoyActiveT = 0, decoyCdT = 0;
let breathHeld = false, breathStamina = 3.5, breathExhausted = false, heartPulseT = 0;
let aimBloom = 0, vrRecoilPitch = 0, vrRecoilYaw = 0, playerMoveSpeed = 0;
let sprintHeld = false, vrSprintActive = false, stepSfxT = 0;
const playerCampPos = new THREE.Vector3();
let playerCampTime = 0;

/* ---------------- Telemetría de rendimiento (FPS / Draw Calls / Triángulos) ---------------- */
let hudVisible = false;
let perfVisible = false;
let vrTechHudEnabled = false;
let hintsEnabled = store.get('vr.hints', true);
let perfFrames = 0;
let perfLastT = performance.now();
let workTimeEmaMs = 4.2;
let cadenceEmaMs = 11.1;
let xrTargetHz = 72;
let scopeRenderedActive = false;
let lastXrFrame = null;
let lastRefSpace = null;
let perfStats = { fps: 60, ms: 4.2, cadenceMs: 11.1, calls: 0, tris: 0, scopeActive: false, targetHz: 72 };
let overlayToggleCd = 0;
let lastPanelKey = '';
let lastVrHelpKey = '';
let vrHelpHover = false;
let sharedMapApi = null;
let activeSharedMap = null;
let xrKit = null;

function isManualReloadDefault() {
  return !!(activeOp ? activeOp.manualReloadDefault : L?.manualReloadDefault);
}
function isManualReloadActive() {
  if (manualReloadPref === 'on') return true;
  if (manualReloadPref === 'off') return false;
  return isManualReloadDefault();
}
function isLimitedAmmoActive() {
  return gameMode === 'camp' || (gameMode === 'ops' && opsArmoryEnabled);
}
function isCampaignArmoryActive() {
  return isLimitedAmmoActive() && mode !== 'mr' && !activeSharedMap && !splatEnv.isActive() && !!world.state.armoryStation;
}
function shouldShowAmmoCorner() {
  if (isManualReloadActive()) return true;
  if (isLimitedAmmoActive() && (ammo <= 0 || reserveAmmo <= 0)) return true;
  if (grenadeCharging || !!vrHeldGrenade || reloading || ammo < W.mag) return true;
  if (state === 'playing' && roundTime < 14) return true;
  return false;
}
function ammoPairText() {
  return isLimitedAmmoActive() ? `${ammo}/${reserveAmmo}` : `${ammo}/${W.mag}`;
}
function getWeaponSpecBadge(w = W) {
  if (!w) return '';
  switch (w.id) {
    case 'sniper': return weaponState.sniperLaser ? 'LÁSER ON' : 'LÁSER OFF';
    case 'carbine': return weaponState.carbineMode === 'burst3' ? 'RÁFAGA ×3' : weaponState.carbineMode === 'semi' ? 'SEMI +PREC' : 'FULL AUTO';
    case 'lmg':
      if (weaponState.lmgOverheated) return 'SOBRECALENT.';
      return `${weaponState.lmgBipod ? 'BÍPODE · ' : ''}${weaponState.lmgTurbo ? 'TURBO 900' : 'ESTÁNDAR'} ${Math.round(weaponState.lmgHeat * 100)}%`;
    case 'bazooka': return weaponState.bazookaGuided ? 'GUIADO LÁSER' : 'TIRO LIBRE';
    case 'mosin': return weaponState.mosinAp ? 'BALA AP ×2' : 'ESTÁNDAR';
    case 'm28': return weaponState.m28Focus ? 'OJO ÁRTICO' : 'SIN REFLEJO';
    case 'wa2000': return weaponState.waThermal ? 'TÉRMICO ON' : 'ÓPTICA LÁSER';
    case 'm40': return weaponState.m40Focus ? 'PLUMA BLANCA' : 'REDFIELD ×9';
    case 'svd': return weaponState.svdRangefinder ? 'TELÉMETRO PSO-1' : 'CADENCIA RÁPIDA';
    case 'kar98k': return weaponState.kar98Ap ? 'BALA SmK AP ×2' : 'ZF39 ESTÁNDAR';
    case 'psg1': return weaponState.psgLaser ? 'LÁSER CARMESÍ' : 'ÓPTICA NOIR';
    case 'm76': return weaponState.m76Zeroed ? 'ZRAK CALIBRADA' : 'TIRO DIRECTO';
    default: return '';
  }
}
function syncManualReloadUI() {
  const selEl = $('manualReloadSel');
  if (selEl) selEl.value = manualReloadPref;
  const active = isManualReloadActive();
  const def = isManualReloadDefault();
  const hintEl = $('manualReloadHint');
  if (hintEl) {
    hintEl.textContent = manualReloadPref === 'auto'
      ? (def ? 'Esta misión inicia en MANUAL (Nv 4+)' : 'Esta misión inicia en AUTOMÁTICA (Nv 1–3)')
      : (active ? 'Forzada MANUAL en todos los niveles' : 'Forzada AUTOMÁTICA en todos los niveles');
  }
  const helpBtn = $('helpToggleReloadBtn');
  if (helpBtn) {
    helpBtn.textContent = active ? '🔄 Recarga: Manual (Desactivar)' : '🔄 Recarga: Automática (Activar manual)';
  }
}
function setManualReloadPref(pref) {
  manualReloadPref = pref === 'on' || pref === 'off' ? pref : 'auto';
  store.set('vr.manualReloadPref', manualReloadPref);
  syncManualReloadUI();
  syncHudVisibility();
  if (typeof updateAmmoCorner === 'function') updateAmmoCorner(true);
  if (typeof drawAlertVR === 'function') drawAlertVR();
}
function toggleManualReloadInGame() {
  const next = isManualReloadActive() ? 'off' : 'on';
  setManualReloadPref(next);
  toast(next === 'on' ? '🔄 Recarga manual ACTIVADA' : '🔄 Recarga automática ACTIVADA');
}

function updateHelpActionLabels() {
  const th = $('helpToggleHudBtn');
  if (th) th.textContent = hudVisible ? '👁️ HUD: Visible (Ocultar · H)' : '👁️ HUD: Oculto (Mostrar · H)';
  const tp = $('helpTogglePerfBtn');
  if (tp) tp.textContent = perfVisible ? '📊 FPS: Visible (P)' : '📊 FPS: Oculto (P)';
  const tht = $('helpToggleHintsBtn');
  if (tht) tht.textContent = hintsEnabled ? '💡 Mini ayudas (i): Sí' : '💡 Mini ayudas (i): No';
  const tt = $('helpTurnBtn');
  if (tt) tt.textContent = `🔄 Giro vista: ${vrTurnMul.toFixed(1)}×`;
  const tm = $('helpToggleMusicBtn');
  if (tm) tm.textContent = musicOn ? '🔊 Música: Sí (M)' : '🔇 Música: No (M)';
  syncManualReloadUI();
  syncOpsArmoryUI();
}
function syncOpsArmoryUI() {
  const chk = $('opsArmoryCheck');
  if (chk) chk.checked = opsArmoryEnabled;
  const hb = $('helpToggleOpsArmoryBtn');
  if (hb) hb.textContent = opsArmoryEnabled ? '📦 Armero Op. Esp.: Sí' : '📦 Armero Op. Esp.: No';
}
function setOpsArmoryEnabled(enabled) {
  opsArmoryEnabled = !!enabled;
  store.set('vr.opsArmory', opsArmoryEnabled);
  syncOpsArmoryUI();
  if (state === 'playing' && gameMode === 'ops') {
    for (const wp of WEAPONS) {
      if (!weaponInventory.has(wp.id)) {
        weaponInventory.set(wp.id, { mag: wp.mag, reserve: wp.reserve ?? wp.mag * 2 });
      }
    }
    weaponInventory.set(W.id, { mag: ammo, reserve: reserveAmmo });
    populateArmoryRack();
    updateHUD();
    updateAmmoCorner(true);
    if (typeof drawAlertVR === 'function') drawAlertVR();
  }
}

const VR_TURN_PRESETS = [0.5, 0.7, 1.0, 1.4, 1.9, 2.5, 3.0];
function syncVrTurnUI() {
  if ($('vrTurnSlider')) $('vrTurnSlider').value = String(vrTurnMul);
  if ($('vrTurnVal')) $('vrTurnVal').textContent = `${vrTurnMul.toFixed(1)}×`;
  updateHelpActionLabels();
}
function cycleVrTurnSpeed() {
  const idx = VR_TURN_PRESETS.findIndex((v) => v > vrTurnMul + 0.05);
  vrTurnMul = idx >= 0 ? VR_TURN_PRESETS[idx] : VR_TURN_PRESETS[0];
  store.set('vr.turnMul', vrTurnMul);
  syncVrTurnUI();
  toast(`🔄 Velocidad de giro: ${vrTurnMul.toFixed(1)}×`);
  if (renderer.xr.isPresenting) drawAlertVR();
}

function updateEnemyCounterUI() {
  const rem = Math.max(0, L.kills - kills);
  const aceAlive = !!(aceState && !aceState.defeated);
  if ($('enemyPill')) {
    const aceTxt = aceAlive ? ' + AS' : '';
    $('enemyPill').textContent = `🎯 ${rem}/${L.kills}${aceTxt} · ${hearts()}`;
  }
  drawVrHelpBtn();
}

function syncHudVisibility() {
  const inXr = renderer.xr.isPresenting;
  const playingOrHelp = state === 'playing' || state === 'help' || state === 'paused';
  const hideForScopeFlat = state === 'playing' && scoped;
  const hideForScopeVr = state === 'playing' && scopeRenderedActive;
  const manualOn = shouldShowAmmoCorner();
  rifleHudMesh.visible = hudVisible && rifle.visible;
  panel.visible = inXr && (state === 'scan' || (state === 'playing' && hudVisible));
  vrHelpBtn.visible = inXr && playingOrHelp && !hideForScopeVr;
  if (typeof vrAmmoCorner !== 'undefined') {
    vrAmmoCorner.visible = inXr && state === 'playing' && manualOn && !hideForScopeVr;
  }
  vrTechHud.visible = inXr && vrTechHudEnabled;
  if ($('hud')) $('hud').hidden = !(mode === 'flat' && playingOrHelp && hudVisible);
  if ($('topLeftBar')) $('topLeftBar').hidden = !(mode === 'flat' && playingOrHelp && !hideForScopeFlat);
  if ($('ammoCorner')) $('ammoCorner').hidden = !(mode === 'flat' && state === 'playing' && manualOn);
  if ($('perfBadge')) $('perfBadge').hidden = !perfVisible;
  if ($('vrTechHudCheck')) $('vrTechHudCheck').checked = !!perfVisible;
  if ($('hintsCheck')) $('hintsCheck').checked = !!hintsEnabled;
  updateHelpActionLabels();
}

function setHintsEnabled(v) {
  hintsEnabled = !!v;
  store.set('vr.hints', hintsEnabled);
  if (!hintsEnabled) {
    if ($('objHint')) $('objHint').hidden = true;
    vrInfoCard.visible = false;
    infoBadgeInst.visible = false;
  }
  syncHudVisibility();
}

function setHudVisible(v) {
  hudVisible = !!v;
  syncHudVisibility();
  if (hudVisible) {
    lastRifleHudKey = '';
    lastPanelKey = '';
    updateHUD();
  }
  drawAlertVR();
}

function setPerfVisible(v) {
  perfVisible = !!v;
  vrTechHudEnabled = !!v;
  syncHudVisibility();
  if (vrTechHudEnabled && renderer.xr.isPresenting) drawVrTechHud();
  drawAlertVR();
}

function getOpSideIdx(op) {
  if (!op || !Array.isArray(op.sides) || op.sides.length < 2) return 0;
  return opSides[op.id] === 1 ? 1 : 0;
}
function getResolvedOp(idx = opIdx, sideOverride = null) {
  const op = SPECIAL_OPS[idx] || SPECIAL_OPS[0];
  return resolveSpecialOp(op, sideOverride ?? getOpSideIdx(op));
}
function setOpSide(opId, sideIdx) {
  opSides[opId] = sideIdx === 1 ? 1 : 0;
  store.set('vr.opSides', opSides);
}
function toggleCurrentOpSide() {
  if (gameMode !== 'ops') {
    toast('Disponible solo en Operaciones Especiales');
    return;
  }
  const baseOp = SPECIAL_OPS[opIdx];
  const nextSide = getOpSideIdx(baseOp) === 0 ? 1 : 0;
  setOpSide(baseOp.id, nextSide);
  prepareCurrentContext();
  resetPlayerToMapSpawn();
  vrBadge = activeOp.era.toUpperCase();
  vrTitle = activeOp.name.toUpperCase();
  vrLines = [activeOp.sideLabel, activeOp.subtitle];
  drawAlertVR();
  drawPanel();
  toast(`${activeOp.sideIcon} Bando: ${activeOp.sideShort} · ${W.icon} ${W.name}`);
}

function isWeaponUnlocked(idx) {
  const wp = WEAPONS[idx];
  if (!wp) return false;
  if (freeArsenal) return true;
  if (activeOp && wp.id === activeOp.weaponId) return true;
  if (wp.unlockOp) {
    if (wp.unlockSide) {
      const op = SPECIAL_OPS.find((o) => o.id === wp.unlockOp);
      const sIdx = op?.sides?.findIndex((s) => s.id === wp.unlockSide) ?? -1;
      const key = sIdx === 1 ? `${wp.unlockOp}:${wp.unlockSide}` : wp.unlockOp;
      return (opsStars[key] || 0) > 0;
    }
    return (opsStars[wp.unlockOp] || 0) > 0;
  }
  return wp.unlockLv <= unlocked;
}
function ensureValidWeapon() {
  if (activeOp) {
    const sigIdx = WEAPONS.findIndex((w) => w.id === activeOp.weaponId);
    if (sigIdx >= 0 && !isWeaponUnlocked(weaponIdx)) weaponIdx = sigIdx;
  }
  if (!isWeaponUnlocked(weaponIdx)) weaponIdx = 0;
  W = WEAPONS[weaponIdx];
}
ensureValidWeapon();

/* ---------------- Modelos 3D .GLB de las 7 Armas + Retículas ---------------- */
function makeReticleTexture(retId) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 256);

  if (retId === 'pu_soviet') {
    g.strokeStyle = 'rgba(10,10,10,0.95)';
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(0, 128);
    g.lineTo(100, 128);
    g.moveTo(156, 128);
    g.lineTo(256, 128);
    g.stroke();
    g.fillStyle = 'rgba(10,10,10,0.95)';
    g.beginPath();
    g.moveTo(123, 256);
    g.lineTo(123, 140);
    g.lineTo(128, 128);
    g.lineTo(133, 140);
    g.lineTo(133, 256);
    g.closePath();
    g.fill();
  } else if (retId === 'iron_precision') {
    g.strokeStyle = 'rgba(12,14,18,0.88)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(128, 128, 34, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#121418';
    g.fillRect(126, 128, 4, 88);
    g.fillStyle = '#e8f4ff';
    g.beginPath();
    g.arc(128, 128, 2.5, 0, Math.PI * 2);
    g.fill();
  } else if (retId === 'noir_thermal') {
    g.strokeStyle = 'rgba(93,242,184,0.92)';
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(24, 128);
    g.lineTo(106, 128);
    g.moveTo(150, 128);
    g.lineTo(232, 128);
    g.moveTo(128, 24);
    g.lineTo(128, 106);
    g.moveTo(128, 150);
    g.lineTo(128, 232);
    g.stroke();
    g.strokeRect(108, 108, 40, 40);
    g.fillStyle = '#5df2b8';
    g.beginPath();
    g.arc(128, 128, 2.8, 0, Math.PI * 2);
    g.fill();
  } else if (retId === 'carbine') {
    g.strokeStyle = 'rgba(0,0,0,0.85)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(20, 128);
    g.lineTo(96, 128);
    g.moveTo(160, 128);
    g.lineTo(236, 128);
    g.moveTo(128, 152);
    g.lineTo(128, 236);
    g.stroke();
    g.strokeStyle = '#5dd39e';
    g.lineWidth = 3.5;
    g.beginPath();
    g.moveTo(114, 140);
    g.lineTo(128, 126);
    g.lineTo(142, 140);
    g.stroke();
  } else if (retId === 'lmg') {
    g.strokeStyle = '#ff5a36';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(128, 128, 28, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(64, 128);
    g.lineTo(94, 128);
    g.moveTo(162, 128);
    g.lineTo(192, 128);
    g.moveTo(128, 64);
    g.lineTo(128, 94);
    g.moveTo(128, 162);
    g.lineTo(128, 192);
    g.stroke();
    g.fillStyle = '#ff5a36';
    g.beginPath();
    g.arc(128, 128, 3.8, 0, Math.PI * 2);
    g.fill();
  } else if (retId === 'bazooka') {
    g.strokeStyle = 'rgba(255,105,60,0.92)';
    g.lineWidth = 3;
    g.setLineDash([9, 6]);
    g.beginPath();
    g.arc(128, 128, 72, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
    g.strokeStyle = 'rgba(0,0,0,0.88)';
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(24, 128);
    g.lineTo(232, 128);
    g.moveTo(128, 40);
    g.lineTo(128, 224);
    g.stroke();
    for (let y = 148; y <= 196; y += 16) {
      g.beginPath();
      g.moveTo(118, y);
      g.lineTo(138, y);
      g.stroke();
    }
    g.fillStyle = '#ff3b2a';
    g.beginPath();
    g.arc(128, 128, 4, 0, Math.PI * 2);
    g.fill();
  } else if (retId === 'm40_redfield') {
    g.strokeStyle = 'rgba(8,10,8,0.92)';
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(16, 128); g.lineTo(240, 128);
    g.moveTo(128, 16); g.lineTo(128, 240);
    g.stroke();
    g.lineWidth = 6.5;
    g.beginPath();
    g.moveTo(16, 128); g.lineTo(74, 128);
    g.moveTo(182, 128); g.lineTo(240, 128);
    g.moveTo(128, 182); g.lineTo(128, 240);
    g.stroke();
    g.strokeStyle = 'rgba(130,220,120,0.75)';
    g.lineWidth = 1.6;
    g.strokeRect(108, 102, 40, 14);
    g.fillStyle = '#a4ff8a';
    g.beginPath();
    g.arc(128, 128, 2.8, 0, Math.PI * 2);
    g.fill();
  } else if (retId === 'pso1_chevron') {
    g.strokeStyle = 'rgba(16,18,16,0.92)';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(22, 128); g.lineTo(106, 128);
    g.moveTo(150, 128); g.lineTo(234, 128);
    g.stroke();
    g.strokeStyle = '#ff4b36';
    g.lineWidth = 3.2;
    g.beginPath();
    g.moveTo(116, 138); g.lineTo(128, 126); g.lineTo(140, 138);
    g.moveTo(120, 152); g.lineTo(128, 142); g.lineTo(136, 152);
    g.stroke();
    // Stadiametric rangefinder curve bottom-left
    g.strokeStyle = 'rgba(20,24,20,0.85)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(46, 204); g.lineTo(104, 204);
    g.moveTo(46, 204); g.quadraticCurveTo(68, 182, 104, 174);
    g.stroke();
  } else if (retId === 'zf39_german') {
    g.strokeStyle = 'rgba(10,10,12,0.96)';
    g.lineWidth = 8.5;
    g.beginPath();
    g.moveTo(0, 128); g.lineTo(96, 128);
    g.moveTo(160, 128); g.lineTo(256, 128);
    g.stroke();
    g.fillStyle = 'rgba(10,10,12,0.96)';
    g.beginPath();
    g.moveTo(122, 256); g.lineTo(122, 138); g.lineTo(128, 126); g.lineTo(134, 138); g.lineTo(134, 256);
    g.closePath();
    g.fill();
  } else if (retId === 'syndicate_red') {
    g.strokeStyle = 'rgba(255,44,64,0.90)';
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(24, 128); g.lineTo(108, 128);
    g.moveTo(148, 128); g.lineTo(232, 128);
    g.moveTo(128, 24); g.lineTo(128, 108);
    g.moveTo(128, 148); g.lineTo(128, 232);
    g.stroke();
    g.beginPath();
    g.arc(128, 128, 22, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#ff2c40';
    g.beginPath();
    g.arc(128, 128, 3.2, 0, Math.PI * 2);
    g.fill();
  } else if (retId === 'zrak_balkans') {
    g.strokeStyle = 'rgba(12,14,16,0.92)';
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(20, 128); g.lineTo(236, 128);
    g.moveTo(128, 28); g.lineTo(128, 232);
    g.stroke();
    g.lineWidth = 5.5;
    g.beginPath();
    g.moveTo(20, 128); g.lineTo(70, 128);
    g.moveTo(186, 128); g.lineTo(236, 128);
    g.moveTo(128, 186); g.lineTo(128, 232);
    g.stroke();
    g.lineWidth = 2;
    for (const d of [-32, -16, 16, 32]) {
      g.beginPath();
      g.moveTo(128 + d, 123); g.lineTo(128 + d, 133);
      g.stroke();
    }
    g.fillStyle = '#f2c15a';
    g.beginPath();
    g.arc(128, 128, 2.8, 0, Math.PI * 2);
    g.fill();
  } else {
    g.strokeStyle = 'rgba(0,0,0,0.92)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, 128);
    g.lineTo(256, 128);
    g.moveTo(128, 0);
    g.lineTo(128, 256);
    g.stroke();
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(0, 128);
    g.lineTo(64, 128);
    g.moveTo(192, 128);
    g.lineTo(256, 128);
    g.moveTo(128, 192);
    g.lineTo(128, 256);
    g.stroke();
    g.lineWidth = 2;
    for (let d = -48; d <= 48; d += 16) {
      if (d === 0) continue;
      g.beginPath();
      g.moveTo(128 + d, 124);
      g.lineTo(128 + d, 132);
      g.moveTo(124, 128 + d);
      g.lineTo(132, 128 + d);
      g.stroke();
    }
    g.fillStyle = '#ff3b2a';
    g.beginPath();
    g.arc(128, 128, 3.5, 0, Math.PI * 2);
    g.fill();
  }

  const v = g.createRadialGradient(128, 128, 102, 128, 128, 128);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = v;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const reticleTextures = {};
WEAPONS.forEach((w) => {
  reticleTextures[w.id] = makeReticleTexture(w.reticle || w.id);
});

function updateFlatScopeSvg(w) {
  const svg = $('scopeSvg');
  if (!svg) return;
  const r = w.reticle || w.id;
  if (r === 'pu_soviet') {
    svg.innerHTML = `
      <line x1="0" y1="100" x2="80" y2="100" stroke="#080808" stroke-width="4.2"/>
      <line x1="120" y1="100" x2="200" y2="100" stroke="#080808" stroke-width="4.2"/>
      <polygon points="97,200 97,108 100,100 103,108 103,200" fill="#080808"/>`;
  } else if (r === 'iron_precision') {
    svg.innerHTML = `
      <circle cx="100" cy="100" r="24" fill="none" stroke="rgba(12,14,18,.88)" stroke-width="2.4"/>
      <rect x="98.5" y="100" width="3" height="65" fill="#101216"/>
      <circle cx="100" cy="100" r="1.6" fill="#e8f4ff"/>`;
  } else if (r === 'noir_thermal') {
    const thOn = weaponState.waThermal;
    svg.innerHTML = `
      <rect x="84" y="84" width="32" height="32" fill="none" stroke="${thOn ? '#5df2b8' : '#d9b36a'}" stroke-width="1.3"/>
      <line x1="20" y1="100" x2="82" y2="100" stroke="${thOn ? '#5df2b8' : '#d9b36a'}" stroke-width="1.4"/>
      <line x1="118" y1="100" x2="180" y2="100" stroke="${thOn ? '#5df2b8' : '#d9b36a'}" stroke-width="1.4"/>
      <line x1="100" y1="20" x2="100" y2="82" stroke="${thOn ? '#5df2b8' : '#d9b36a'}" stroke-width="1.4"/>
      <line x1="100" y1="118" x2="100" y2="180" stroke="${thOn ? '#5df2b8' : '#d9b36a'}" stroke-width="1.4"/>
      <text x="100" y="34" text-anchor="middle" fill="${thOn ? '#5df2b8' : '#d9b36a'}" font-size="6.4" font-family="monospace">${thOn ? 'TÉRMICO ON [V]' : 'ÓPTICA LÁSER [V]'}</text>
      <circle cx="100" cy="100" r="1.8" fill="${thOn ? '#5df2b8' : '#d9b36a'}"/>`;
  } else if (r === 'carbine') {
    svg.innerHTML = `
      <line x1="18" y1="100" x2="80" y2="100" stroke="rgba(0,0,0,.85)" stroke-width="1.1"/>
      <line x1="120" y1="100" x2="182" y2="100" stroke="rgba(0,0,0,.85)" stroke-width="1.1"/>
      <line x1="100" y1="118" x2="100" y2="182" stroke="rgba(0,0,0,.85)" stroke-width="1.1"/>
      <polyline points="91,109 100,99 109,109" fill="none" stroke="#5dd39e" stroke-width="2.2"/>`;
  } else if (r === 'lmg') {
    svg.innerHTML = `
      <circle cx="100" cy="100" r="21" fill="none" stroke="#ff5a36" stroke-width="1.8"/>
      <line x1="56" y1="100" x2="75" y2="100" stroke="#ff5a36" stroke-width="1.8"/>
      <line x1="125" y1="100" x2="144" y2="100" stroke="#ff5a36" stroke-width="1.8"/>
      <line x1="100" y1="56" x2="100" y2="75" stroke="#ff5a36" stroke-width="1.8"/>
      <line x1="100" y1="125" x2="100" y2="144" stroke="#ff5a36" stroke-width="1.8"/>
      <circle cx="100" cy="100" r="2.2" fill="#ff5a36"/>`;
  } else if (r === 'bazooka') {
    const gTxt = weaponState.bazookaGuided ? 'GUIADO LÁSER SACLOS [V] · CUIDADO CIVILES' : 'TIRO LIBRE [V] · CUIDADO CIVILES';
    svg.innerHTML = `
      <circle cx="100" cy="100" r="54" fill="rgba(226,81,61,.05)" stroke="rgba(255,105,60,.9)" stroke-width="1.8" stroke-dasharray="6 4"/>
      <text x="100" y="41" text-anchor="middle" fill="#ff8675" font-size="6.0" font-family="monospace">${gTxt}</text>
      <line x1="20" y1="100" x2="180" y2="100" stroke="rgba(0,0,0,.85)" stroke-width="1.2"/>
      <line x1="100" y1="48" x2="100" y2="178" stroke="rgba(0,0,0,.85)" stroke-width="1.2"/>
      <line x1="92" y1="116" x2="108" y2="116" stroke="rgba(0,0,0,.85)" stroke-width="1.2"/>
      <line x1="94" y1="130" x2="106" y2="130" stroke="rgba(0,0,0,.85)" stroke-width="1.2"/>
      <circle cx="100" cy="100" r="2.3" fill="${weaponState.bazookaGuided ? '#ffa82a' : '#e2513d'}"/>`;
  } else if (r === 'm40_redfield') {
    const fOn = weaponState.m40Focus;
    svg.innerHTML = `
      <line x1="12" y1="100" x2="188" y2="100" stroke="rgba(8,10,8,.9)" stroke-width="1.2"/>
      <line x1="100" y1="12" x2="100" y2="188" stroke="rgba(8,10,8,.9)" stroke-width="1.2"/>
      <line x1="12" y1="100" x2="58" y2="100" stroke="#080a08" stroke-width="3.4"/>
      <line x1="142" y1="100" x2="188" y2="100" stroke="#080a08" stroke-width="3.4"/>
      <line x1="100" y1="142" x2="100" y2="188" stroke="#080a08" stroke-width="3.4"/>
      <rect x="84" y="78" width="32" height="10" fill="none" stroke="${fOn ? '#9ef58a' : 'rgba(130,220,120,.65)'}" stroke-width="1.1"/>
      <text x="100" y="34" text-anchor="middle" fill="${fOn ? '#9ef58a' : '#c6d8be'}" font-size="6.0" font-family="monospace">${fOn ? 'PLUMA BLANCA ON [V]' : 'REDFIELD ×9 [V]'}</text>
      <circle cx="100" cy="100" r="1.9" fill="#9ef58a"/>`;
  } else if (r === 'pso1_chevron') {
    const rfOn = weaponState.svdRangefinder;
    svg.innerHTML = `
      <line x1="16" y1="100" x2="82" y2="100" stroke="rgba(16,18,16,.9)" stroke-width="1.4"/>
      <line x1="118" y1="100" x2="184" y2="100" stroke="rgba(16,18,16,.9)" stroke-width="1.4"/>
      <polyline points="90,108 100,99 110,108" fill="none" stroke="#ff4b36" stroke-width="2.1"/>
      <polyline points="93,119 100,111 107,119" fill="none" stroke="#ff4b36" stroke-width="1.6"/>
      <path d="M 38 158 L 82 158 M 38 158 Q 55 141 82 135" fill="none" stroke="rgba(20,24,20,.85)" stroke-width="1.3"/>
      <text x="100" y="34" text-anchor="middle" fill="${rfOn ? '#ff9d78' : '#b8c4bc'}" font-size="6.0" font-family="monospace">${rfOn ? 'TELÉMETRO PSO-1 [V]' : 'CADENCIA LIBRE [V]'}</text>`;
  } else if (r === 'zf39_german') {
    const apOn = weaponState.kar98Ap;
    svg.innerHTML = `
      <line x1="0" y1="100" x2="76" y2="100" stroke="#08080a" stroke-width="4.4"/>
      <line x1="124" y1="100" x2="200" y2="100" stroke="#08080a" stroke-width="4.4"/>
      <polygon points="96,200 96,108 100,99 104,108 104,200" fill="#08080a"/>
      <text x="100" y="34" text-anchor="middle" fill="${apOn ? '#ffd26a' : '#cfd6dc'}" font-size="6.0" font-family="monospace">${apOn ? 'MUNICIÓN SmK AP [V]' : 'ZF39 ESTÁNDAR [V]'}</text>`;
  } else if (r === 'syndicate_red') {
    const lOn = weaponState.psgLaser;
    svg.innerHTML = `
      <circle cx="100" cy="100" r="18" fill="none" stroke="${lOn ? '#ff2c40' : '#d9b36a'}" stroke-width="1.4"/>
      <line x1="18" y1="100" x2="80" y2="100" stroke="${lOn ? '#ff2c40' : '#d9b36a'}" stroke-width="1.3"/>
      <line x1="120" y1="100" x2="182" y2="100" stroke="${lOn ? '#ff2c40' : '#d9b36a'}" stroke-width="1.3"/>
      <line x1="100" y1="22" x2="100" y2="80" stroke="${lOn ? '#ff2c40' : '#d9b36a'}" stroke-width="1.3"/>
      <line x1="100" y1="120" x2="100" y2="182" stroke="${lOn ? '#ff2c40' : '#d9b36a'}" stroke-width="1.3"/>
      <text x="100" y="34" text-anchor="middle" fill="${lOn ? '#ff6a78' : '#d9b36a'}" font-size="6.0" font-family="monospace">${lOn ? 'LÁSER CARMESÍ ON [V]' : 'ÓPTICA PSG-1 [V]'}</text>
      <circle cx="100" cy="100" r="1.9" fill="${lOn ? '#ff2c40' : '#d9b36a'}"/>`;
  } else if (r === 'zrak_balkans') {
    const zOn = weaponState.m76Zeroed;
    svg.innerHTML = `
      <line x1="16" y1="100" x2="184" y2="100" stroke="rgba(12,14,16,.9)" stroke-width="1.2"/>
      <line x1="100" y1="22" x2="100" y2="184" stroke="rgba(12,14,16,.9)" stroke-width="1.2"/>
      <line x1="16" y1="100" x2="54" y2="100" stroke="#0c0e10" stroke-width="3.0"/>
      <line x1="146" y1="100" x2="184" y2="100" stroke="#0c0e10" stroke-width="3.0"/>
      <line x1="100" y1="146" x2="100" y2="184" stroke="#0c0e10" stroke-width="3.0"/>
      <line x1="88" y1="96" x2="88" y2="104" stroke="#0c0e10" stroke-width="1.2"/>
      <line x1="112" y1="96" x2="112" y2="104" stroke="#0c0e10" stroke-width="1.2"/>
      <text x="100" y="34" text-anchor="middle" fill="${zOn ? '#f2c15a' : '#cfd6dc'}" font-size="6.0" font-family="monospace">${zOn ? 'ZRAK VIENTO COMP. [V]' : 'TIRO DIRECTO [V]'}</text>
      <circle cx="100" cy="100" r="1.8" fill="#f2c15a"/>`;
  } else {
    svg.innerHTML = `
      <line x1="0" y1="100" x2="200" y2="100" stroke="rgba(0,0,0,.88)" stroke-width="0.9"/>
      <line x1="100" y1="0" x2="100" y2="200" stroke="rgba(0,0,0,.88)" stroke-width="0.9"/>
      <line x1="0" y1="100" x2="48" y2="100" stroke="rgba(0,0,0,.92)" stroke-width="3.2"/>
      <line x1="152" y1="100" x2="200" y2="100" stroke="rgba(0,0,0,.92)" stroke-width="3.2"/>
      <line x1="100" y1="152" x2="100" y2="200" stroke="rgba(0,0,0,.92)" stroke-width="3.2"/>
      <circle cx="100" cy="100" r="1.8" fill="#e2513d"/>`;
  }
}

const rifle = new THREE.Group();
rifle.visible = false;
const weaponModels = {};
for (const w of WEAPONS) {
  const mdl = pbr.instantiateWeaponSync(w.id);
  weaponModels[w.id] = mdl;
  rifle.add(mdl);
}
const bazookaWarheadNode = weaponModels.bazooka?.getObjectByName('warhead') || null;
const muzzleHeatRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.022, 0.006, 8, 16),
  new THREE.MeshBasicMaterial({ color: 0xff6a1a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
);
muzzleHeatRing.position.set(0, 0.022, -0.80);
muzzleHeatRing.visible = false;
rifle.add(muzzleHeatRing);

// Láser táctico compartido para armas con módulo láser (2 draw calls)
const weaponLaserGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -10)]);
const weaponLaserMat = new THREE.LineBasicMaterial({
  color: 0xff2b2b,
  transparent: true,
  opacity: 0.72,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  fog: false
});
const weaponLaserLine = new THREE.Line(weaponLaserGeo, weaponLaserMat);
weaponLaserLine.frustumCulled = false;
weaponLaserLine.visible = false;
scene.add(weaponLaserLine);

const weaponLaserDot = new THREE.Mesh(
  new THREE.SphereGeometry(0.028, 8, 8),
  new THREE.MeshBasicMaterial({ color: 0xff4b4b, transparent: true, opacity: 0.92, depthWrite: false, fog: false })
);
weaponLaserDot.frustumCulled = false;
weaponLaserDot.visible = false;
scene.add(weaponLaserDot);

// Tubo óptico compartido para visor en VR/MR
{
  const scopeMetal = new THREE.MeshStandardMaterial({ color: 0x202328, roughness: 0.35, metalness: 0.85 });
  const blackRing = new THREE.MeshBasicMaterial({ color: 0x050505 });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.28, 20, 1, true), scopeMetal);
  tube.rotation.x = Math.PI / 2;
  tube.position.set(0, 0.082, -0.075);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.031, 0.042, 32), blackRing);
  ring.position.set(0, 0.082, 0.066);
  rifle.add(tube, ring);
}

const scopeRT = new THREE.WebGLRenderTarget(384, 384, {
  samples: 0,
  minFilter: THREE.LinearFilter,
  magFilter: THREE.LinearFilter,
  generateMipmaps: false,
  depthBuffer: true,
  stencilBuffer: false,
});
scopeRT.texture.colorSpace = THREE.LinearSRGBColorSpace;
const scopeCam = new THREE.PerspectiveCamera(5, 1, 0.06, 1600);
scopeCam.position.set(0, 0.082, -0.26);
rifle.add(scopeCam);

const lensMat = new THREE.ShaderMaterial({
  toneMapped: true,
  uniforms: {
    tRT: { value: scopeRT.texture }, tVid: { value: null }, useVid: { value: 0 }, activeAim: { value: 0 },
    thermalMode: { value: 0 },
    eyeOffset: { value: new THREE.Vector2(0, 0) },
    M: { value: new THREE.Matrix3() }, tanS: { value: Math.tan(2.5 * D2R) }, tanCam: { value: new THREE.Vector2(1, 1) }
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: [
    'uniform sampler2D tRT; uniform sampler2D tVid; uniform float useVid; uniform float activeAim; uniform float thermalMode; uniform vec2 eyeOffset; uniform mat3 M; uniform float tanS; uniform vec2 tanCam;',
    'varying vec2 vUv;',
    'void main(){',
    '  float rimD=length(vUv-0.5);',
    '  vec3 col;',
    '  if(activeAim<0.5){',
    '    col=mix(vec3(0.04,0.09,0.08), vec3(0.012,0.02,0.028), smoothstep(0.0,0.5,rimD));',
    '  } else {',
    '    vec4 v=texture2D(tRT,vUv); col=v.rgb;',
    '    if(useVid>0.5){',
    '      vec3 d=M*normalize(vec3((vUv.x*2.0-1.0)*tanS,(vUv.y*2.0-1.0)*tanS,-1.0));',
    '      vec3 bg=vec3(0.0);',
    '      if(d.z<-0.01){ vec2 p=d.xy/(-d.z); vec2 uv=vec2(0.5+p.x/tanCam.x*0.5,0.5+p.y/tanCam.y*0.5);',
    '        if(uv.x>0.0&&uv.x<1.0&&uv.y>0.0&&uv.y<1.0) bg=texture2D(tVid,uv).rgb; }',
    '      col=mix(bg,v.rgb,v.a);',
    '    }',
    '    if(thermalMode>0.5){',
    '      float lum=dot(col, vec3(0.299,0.587,0.114));',
    '      float warmth=clamp((col.r - col.g)*1.9 + max(0.0, col.r - 0.65)*0.9, 0.0, 1.0);',
    '      float coolth=clamp((col.b - col.r)*1.6, 0.0, 1.0);',
    '      vec3 coldBg=mix(vec3(0.02,0.09,0.08), vec3(0.10,0.34,0.28), smoothstep(0.05,0.85,lum));',
    '      col=mix(coldBg, vec3(0.22,0.78,1.0), coolth*0.85);',
    '      col=mix(col, vec3(1.0,0.52,0.12), warmth);',
    '    }',
    '    float eb=length((vUv-0.5)-eyeOffset*0.65);',
    '    float vig=1.0-smoothstep(0.36,0.53,eb);',
    '    col*=mix(0.18,1.0,vig);',
    '  }',
    '  gl_FragColor=vec4(col,1.0);',
    '  #include <tonemapping_fragment>',
    '  #include <colorspace_fragment>',
    '}'
  ].join('\n')
});
const lens = new THREE.Mesh(new THREE.CircleGeometry(0.032, 36), lensMat);
lens.position.set(0, 0.082, 0.068);
lens.renderOrder = 1;
lens.frustumCulled = false;
rifle.add(lens);

const retMat = new THREE.MeshBasicMaterial({ map: reticleTextures.sniper, transparent: true, fog: false, depthWrite: false });
const ret = new THREE.Mesh(new THREE.CircleGeometry(0.032, 36), retMat);
ret.position.set(0, 0.082, 0.0685);
ret.renderOrder = 2;
ret.frustumCulled = false;
rifle.add(ret);

// Display OLED diegético en el riel lateral del rifle (1 draw call, update lazy)
const rifleHudCanvas = document.createElement('canvas');
rifleHudCanvas.width = 256;
rifleHudCanvas.height = 144;
const rifleHudTex = new THREE.CanvasTexture(rifleHudCanvas);
rifleHudTex.colorSpace = THREE.SRGBColorSpace;
const rifleHudMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(0.078, 0.044),
  new THREE.MeshBasicMaterial({ map: rifleHudTex, transparent: false, fog: false })
);
rifleHudMesh.position.set(-0.072, 0.088, 0.035);
rifleHudMesh.rotation.set(-0.08, 0.24, 0);
rifleHudMesh.visible = false;
rifle.add(rifleHudMesh);
let lastRifleHudKey = '';

function drawRifleHud() {
  if (!rifle.visible || !hudVisible) return;
  const distB = currentRangeM > 0 ? `${Math.min(999, currentRangeM)}m` : '---';
  const zoomStr = `${scopeZoomFactor.toFixed(1)}x`;
  const windStr = Math.abs(currentWindMps) < 0.2 ? '0.0' : `${currentWindMps > 0 ? '+' : ''}${currentWindMps.toFixed(1)}`;
  const estT = currentRangeM >= 25 ? currentRangeM / Math.max(180, getWeaponMuzzleVel(W)) : 0;
  const dropCm = estT > 0 ? Math.round(0.5 * 9.81 * estT * estT * 100) : 0;
  const o2 = Math.round((breathStamina / 3.5) * 10);
  const specBadge = getWeaponSpecBadge(W);
  const coverTag = coverRested ? '🧱APOYADO' : '';
  const key = `${distB}|${zoomStr}|${windStr}|${dropCm}|${ammo}|${reloading ? 1 : 0}|${o2}|${streak}|${W.id}|${specBadge}|${coverTag}`;
  if (key === lastRifleHudKey) return;
  lastRifleHudKey = key;

  const g = rifleHudCanvas.getContext('2d');
  g.fillStyle = '#060c10';
  g.fillRect(0, 0, 256, 144);
  g.strokeStyle = coverRested ? 'rgba(217, 179, 106, 0.95)' : 'rgba(93, 211, 158, 0.85)';
  g.lineWidth = 4;
  g.strokeRect(2, 2, 252, 140);

  const mono = '"IBM Plex Mono", ui-monospace, monospace';
  g.font = `700 20px ${mono}`;
  g.fillStyle = coverRested ? '#ffd77a' : '#5dd39e';
  g.fillText(`${distB}${coverTag ? ' ' + coverTag : ''}`, 14, 30);
  g.fillStyle = '#d9b36a';
  g.font = `700 17px ${mono}`;
  g.fillText(dropCm > 0 ? `Z ${zoomStr} V${windStr} ↓${dropCm}cm` : `ZOOM ${zoomStr} · V ${windStr}`, 14, 56);
  g.fillStyle = '#9cc4ff';
  g.font = `700 16px ${mono}`;
  g.fillText(specBadge.slice(0, 18), 14, 84);

  g.font = `700 22px ${mono}`;
  g.fillStyle = reloading ? '#5dd39e' : ammo <= 0 ? '#ff6f5c' : '#ece6d6';
  g.fillText(reloading ? 'RECARG...' : `BALAS ${ammoPairText()} 💣${grenadeCount}`, 14, 122);

  // Barra O2 pulmonar vertical al borde derecho
  g.fillStyle = 'rgba(255,255,255,0.14)';
  g.fillRect(226, 16, 14, 112);
  const fillH = Math.max(0, Math.min(112, (breathStamina / 3.5) * 112));
  g.fillStyle = breathExhausted ? '#e2513d' : breathHeld ? '#d9b36a' : '#5dd39e';
  g.fillRect(226, 128 - fillH, 14, fillH);
  rifleHudTex.needsUpdate = true;
}

const muzzle = new THREE.Object3D();
muzzle.position.set(0, 0.008, -0.96);
rifle.add(muzzle);
let recoil = 0;

function syncWeaponAttachments() {
  if (bazookaWarheadNode) {
    bazookaWarheadNode.visible = ammo > 0 && !reloading;
  }
  if (muzzleHeatRing) {
    const hot = W.id === 'lmg' && weaponState.lmgHeat > 0.35;
    muzzleHeatRing.visible = hot;
    if (hot) {
      const k = Math.min(1, (weaponState.lmgHeat - 0.35) / 0.65);
      muzzleHeatRing.material.opacity = 0.25 + k * 0.72;
      muzzleHeatRing.material.color.setHex(weaponState.lmgOverheated ? 0xff3b20 : 0xff8a2b);
    }
  }
}

const _laserOrig = new THREE.Vector3();
const _laserDir = new THREE.Vector3();
const _laserEnd = new THREE.Vector3();
function updateWeaponLaser() {
  let activeColor = 0;
  if (state === 'playing') {
    if (W.id === 'sniper' && weaponState.sniperLaser) activeColor = 0xff2b2b;
    else if (W.id === 'psg1' && weaponState.psgLaser) activeColor = 0xff1e2d;
    else if (W.id === 'svd' && weaponState.svdRangefinder) activeColor = 0xffb83a;
    else if (W.id === 'carbine' && weaponState.carbineMode !== 'auto') activeColor = 0x38ff7a;
    else if (W.id === 'bazooka' && weaponState.bazookaGuided) activeColor = 0xffa82a;
    else if (W.id === 'wa2000' && !weaponState.waThermal) activeColor = 0x44f2b0;
  }
  if (!activeColor) {
    weaponLaserLine.visible = false;
    weaponLaserDot.visible = false;
    return;
  }

  const inXr = renderer.xr.isPresenting;
  if (inXr) {
    if (!rifle.visible) {
      weaponLaserLine.visible = false;
      weaponLaserDot.visible = false;
      return;
    }
    muzzle.getWorldPosition(_laserOrig);
    scopeCam.getWorldDirection(_laserDir);
  } else {
    camera.getWorldPosition(_laserOrig);
    camera.getWorldDirection(_laserDir);
  }

  coverRay.set(_laserOrig, _laserDir);
  coverRay.far = 360;
  const hits = coverRay.intersectObjects(rayList, false);
  let hitPt = null;
  for (const h of hits) {
    if (h.object.userData?.breakableGlass) continue;
    hitPt = h.point;
    break;
  }
  if (hitPt) _laserEnd.copy(hitPt);
  else _laserEnd.copy(_laserOrig).addScaledVector(_laserDir, 220);

  weaponLaserMat.color.setHex(activeColor);
  weaponLaserDot.material.color.setHex(activeColor);
  weaponLaserDot.position.copy(_laserEnd);
  const dotScale = Math.max(0.7, Math.min(3.4, _laserEnd.distanceTo(_laserOrig) * 0.018));
  weaponLaserDot.scale.setScalar(dotScale);
  weaponLaserDot.visible = !!hitPt;

  if (!inXr && scoped) {
    weaponLaserLine.visible = false;
  } else {
    if (!inXr) {
      _laserOrig.set(0.16, -0.11, -0.35).applyMatrix4(camera.matrixWorld);
    }
    const posAttr = weaponLaserGeo.attributes.position;
    posAttr.setXYZ(0, _laserOrig.x, _laserOrig.y, _laserOrig.z);
    posAttr.setXYZ(1, _laserEnd.x, _laserEnd.y, _laserEnd.z);
    posAttr.needsUpdate = true;
    weaponLaserLine.visible = true;
  }
}

function setScopeFov(f) {
  scopeCam.fov = f;
  scopeCam.updateProjectionMatrix();
  lensMat.uniforms.tanS.value = Math.tan((f / 2) * D2R);
}

function setScopeZoom(z) {
  scopeZoomFactor = Math.max(1.0, Math.min(2.0, z));
  const stepQ = Math.round(scopeZoomFactor * 4);
  if (stepQ !== zoomStepLast) {
    zoomStepLast = stepQ;
    if (renderer.xr.isPresenting) haptic(0.18, 16);
  }
  const baseVr = mode === 'mr' ? Math.max(7.5, W.scopeFovVR) : W.scopeFovVR;
  setScopeFov(baseVr / scopeZoomFactor);
}

function applyWeaponVisuals() {
  ensureValidWeapon();
  scopeZoomFactor = 1.0;
  zoomStepLast = 4;
  for (const [id, mesh] of Object.entries(weaponModels)) {
    mesh.visible = id === W.id;
  }
  const activeMdl = weaponModels[W.id];
  const anchors = activeMdl?.userData?.anchors;
  if (anchors?.muzzle) {
    muzzle.position.copy(anchors.muzzle.position);
  } else {
    muzzle.position.set(0, 0.008, W.id === 'carbine' ? -0.78 : W.id === 'wa2000' ? -0.82 : W.id === 'bazooka' ? -0.92 : -0.98);
  }
  if (anchors?.scopeEye) {
    scopeCam.position.copy(anchors.scopeEye.position);
  } else {
    scopeCam.position.set(0, 0.082, -0.26);
  }
  retMat.map = reticleTextures[W.id];
  retMat.needsUpdate = true;
  setScopeFov(mode === 'mr' ? Math.max(7.5, W.scopeFovVR) : W.scopeFovVR);
  updateFlatScopeSvg(W);
  syncWeaponAttachments();
  drawRifleHud();
  if (typeof updateAmmoCorner === 'function') updateAmmoCorner(true);
}

/* ---------------- HUD VR: Muñeca, Radio, Boss y Cartel Central ---------------- */
const panelCanvas = document.createElement('canvas');
panelCanvas.width = 768;
panelCanvas.height = 384;
const panelTex = new THREE.CanvasTexture(panelCanvas);
panelTex.colorSpace = THREE.SRGBColorSpace;
const panel = new THREE.Mesh(
  new THREE.PlaneGeometry(0.46, 0.23),
  new THREE.MeshBasicMaterial({ map: panelTex, transparent: false, depthTest: false, depthWrite: false, fog: false })
);
panel.renderOrder = 993;
panel.frustumCulled = false;
panel.visible = false;
scene.add(panel);

const vrHudRig = new THREE.Group();
scene.add(vrHudRig);
const vrHudDir = new THREE.Vector3(0, 0, -1);
let vrHudSnapNext = true;
const _hudCamFwd = new THREE.Vector3();
const _hudTargetPos = new THREE.Vector3();

function updateLazyHudRig(dt, snap = false) {
  if (!renderer.xr.isPresenting) {
    vrHudSnapNext = true;
    return;
  }
  const eye = eyePos(V1);
  camera.getWorldDirection(_hudCamFwd);
  _hudCamFwd.y = THREE.MathUtils.clamp(_hudCamFwd.y, -0.35, 0.35);
  _hudCamFwd.normalize();
  if (snap || vrHudSnapNext) {
    vrHudDir.copy(_hudCamFwd);
    vrHudSnapNext = false;
  } else {
    const angle = vrHudDir.angleTo(_hudCamFwd);
    if (angle > 0.22) {
      vrHudDir.lerp(_hudCamFwd, Math.min(1, dt * 6.5)).normalize();
    }
  }
  _hudTargetPos.copy(eye).addScaledVector(vrHudDir, 1.22);
  vrHudRig.position.copy(_hudTargetPos);
  vrHudRig.lookAt(eye);
  vrHudRig.updateMatrixWorld(true);
}

const vrHelpCanvas = document.createElement('canvas');
vrHelpCanvas.width = 320;
vrHelpCanvas.height = 108;
const vrHelpTex = new THREE.CanvasTexture(vrHelpCanvas);
vrHelpTex.colorSpace = THREE.SRGBColorSpace;
const vrHelpBtn = new THREE.Mesh(
  new THREE.PlaneGeometry(0.185, 0.062),
  new THREE.MeshBasicMaterial({ map: vrHelpTex, transparent: false, depthTest: false, depthWrite: false, fog: false })
);
vrHelpBtn.position.set(-0.34, 0.28, 0);
vrHelpBtn.renderOrder = 994;
vrHelpBtn.frustumCulled = false;
vrHelpBtn.visible = false;
vrHudRig.add(vrHelpBtn);

const vrAmmoCanvas = document.createElement('canvas');
vrAmmoCanvas.width = 400;
vrAmmoCanvas.height = 204;
const vrAmmoTex = new THREE.CanvasTexture(vrAmmoCanvas);
vrAmmoTex.colorSpace = THREE.SRGBColorSpace;
const vrAmmoCorner = new THREE.Mesh(
  new THREE.PlaneGeometry(0.225, 0.115),
  new THREE.MeshBasicMaterial({ map: vrAmmoTex, transparent: false, depthTest: false, depthWrite: false, fog: false })
);
vrAmmoCorner.position.set(0.34, 0.28, 0);
vrAmmoCorner.renderOrder = 994;
vrAmmoCorner.frustumCulled = false;
vrAmmoCorner.visible = false;
vrHudRig.add(vrAmmoCorner);
let lastAmmoCornerKey = '';

function updateAmmoCorner(force = false) {
  const manualOn = shouldShowAmmoCorner();
  const inXr = renderer.xr.isPresenting;
  const spec = getWeaponSpecBadge(W);
  const lowThresh = Math.max(1, Math.ceil(W.mag * 0.25));
  const isEmpty = ammo <= 0;
  const isDry = isLimitedAmmoActive() && isEmpty && reserveAmmo <= 0;
  const isLow = !isEmpty && ammo <= lowThresh;
  const prog = reloading ? Math.max(0, Math.min(1, 1 - reloadT / Math.max(0.01, reloadDur))) : ammo / Math.max(1, W.mag);
  const progQ = Math.round(prog * 16);
  const pulseOn = isEmpty && Math.floor(time * 2.0) % 2 === 0;
  const resTag = isLimitedAmmoActive() ? `+${reserveAmmo}` : `/${W.mag}`;
  const vrGrenSt = vrHeldGrenade ? (vrHeldGrenade.pinPulled ? 2 : 1) : 0;
  const dev = getInputDeviceKind();
  const key = `${manualOn ? 1 : 0}|${inXr ? 1 : 0}|${dev}|${state}|${W.id}|${ammo}${resTag}|${grenadeCount}|${grenadeCharging ? 1 : 0}|${vrGrenSt}|${reloading ? 1 : 0}|${progQ}|${spec}|${pulseOn ? 1 : 0}|${ammoAlertT > 0 ? 1 : 0}|${weaponState.perfectReloadBonus ? 1 : 0}`;

  if ($('ammoCorner')) {
    const el = $('ammoCorner');
    el.hidden = !(mode === 'flat' && state === 'playing' && manualOn);
    if (!el.hidden && (force || key !== lastAmmoCornerKey)) {
      el.classList.toggle('empty', isEmpty && !reloading);
      el.classList.toggle('low', isLow && !reloading);
      el.classList.toggle('reloading', reloading);
      const statusTxt = reloading
        ? (!activeReloadTried && prog >= 0.42 && prog <= 0.72 ? '⚡ ¡PULSÁ [R] AHORA!' : 'RECARGANDO…')
        : isDry
          ? '¡SIN RESERVA! ARMERO'
          : isEmpty
            ? '¡SIN BALAS! RECARGÁ [R]'
            : isLow
              ? 'POCAS BALAS · [R]'
              : weaponState.perfectReloadBonus
                ? '⚡ RECARGA PERFECTA'
                : `💣 ×${grenadeCount} [G]`;
      const guideTxt = dev === 'touch'
        ? (reloading
          ? '⚡ Tocá [REC] en la zona dorada para recarga rápida'
          : isEmpty
            ? '🔄 Sin balas: tocá [REC] para recargar'
            : '🔄 Recargar: [REC] · 💣 Granada: mantené [💣] y soltá')
        : (grenadeCharging
          ? '💣 Soltá [G] para lanzar la granada al arco'
          : reloading
            ? (!activeReloadTried ? '⚡ Pulsá [R] en la zona dorada = recarga instantánea' : '🔄 Completando recarga…')
            : isEmpty
              ? '🔄 Sin balas: pulsá [R] (o tocá este cuadro) para recargar'
              : `🔄 Recarga: [R] · 💣 Granada (×${grenadeCount}): mantené [G] y soltá`);
      const barPct = Math.round(prog * 100);
      el.innerHTML = `
        <div class="ac-top"><span>${W.icon} ${W.name.slice(0, 14)}</span><span class="ac-spec">${spec}</span></div>
        <div class="ac-main"><span class="ac-count">${ammo}<small style="font-size:15px;color:var(--dim)">${resTag}</small></span><span class="ac-state">${statusTxt}</span></div>
        <div class="ac-bar"><div class="ac-fill" style="width:${barPct}%"></div>${reloading && !activeReloadTried ? '<div class="ac-sweet"></div>' : ''}</div>
        <div class="ac-guide">${guideTxt}</div>`;
    }
  }

  vrAmmoCorner.visible = inXr && state === 'playing' && manualOn && !scopeRenderedActive;
  if (vrAmmoCorner.visible && (force || key !== lastAmmoCornerKey)) {
    const g = vrAmmoCanvas.getContext('2d');
    const Wd = 400, Hd = 204;
    g.fillStyle = isEmpty && !reloading ? (pulseOn ? '#3b0b0b' : '#24080a') : '#080c14';
    g.fillRect(0, 0, Wd, Hd);
    g.strokeStyle = reloading ? '#5dd39e' : isEmpty ? '#ff5b47' : isLow ? '#ffb35c' : '#d9b36a';
    g.lineWidth = isEmpty && !reloading ? 6 : 4;
    g.strokeRect(3, 3, Wd - 6, Hd - 6);

    const mono = '"IBM Plex Mono", ui-monospace, monospace';
    const disp = '"Big Shoulders Stencil Display", Impact, sans-serif';
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#d9b36a';
    g.font = `700 18px ${mono}`;
    g.fillText(`${W.icon} ${W.name.toUpperCase().slice(0, 14)}`, 14, 30);

    g.textAlign = 'right';
    g.fillStyle = '#9ef5cb';
    g.font = `700 15px ${mono}`;
    g.fillText(spec.slice(0, 16), Wd - 14, 30);

    g.textAlign = 'left';
    g.fillStyle = isEmpty && !reloading ? '#ff8675' : '#ece6d6';
    g.font = `900 58px ${disp}`;
    g.fillText(`${ammo}${resTag}`, 14, 94);

    g.textAlign = 'right';
    g.font = `700 18px ${mono}`;
    g.fillStyle = vrGrenSt === 2 ? '#ff6f5c' : vrGrenSt === 1 ? '#6ec6ff' : reloading ? '#9ef5cb' : isEmpty ? '#ff8675' : isLow ? '#ffb35c' : '#5dd39e';
    const stLine = vrGrenSt === 2
      ? '¡GRANADA ARMADA!'
      : vrGrenSt === 1
        ? 'SEGURO PUESTO'
        : reloading
          ? 'RECARGANDO…'
          : isDry
            ? 'ANDÁ AL ARMERO'
            : isEmpty
              ? '¡RECARGAR! [A]'
              : `💣×${grenadeCount} · LISTO`;
    g.fillText(stLine, Wd - 14, 86);

    // Barra inferior + zona dorada de recarga activa
    g.fillStyle = 'rgba(255,255,255,0.14)';
    g.fillRect(14, 112, Wd - 28, 18);
    if (reloading && !activeReloadTried) {
      g.fillStyle = 'rgba(255,222,110,0.42)';
      g.fillRect(14 + (Wd - 28) * 0.42, 112, (Wd - 28) * 0.30, 18);
    }
    g.fillStyle = reloading ? '#5dd39e' : isEmpty ? '#e2513d' : isLow ? '#ffb35c' : '#d9b36a';
    g.fillRect(14, 112, Math.max(0, (Wd - 28) * prog), 18);

    g.textAlign = 'left';
    g.fillStyle = isEmpty && !reloading ? '#ffb4a8' : '#d8d2c2';
    g.font = `600 14.5px ${mono}`;
    const line1 = reloading
      ? (!activeReloadTried ? '⚡ PULSÁ [A] EN ZONA DORADA = RÁPIDA' : '🔄 COMPLETANDO RECARGA…')
      : isDry
        ? '📦 SIN RESERVA: CAMBIÁ EN EL ARMERO'
        : isEmpty
          ? '🔄 ¡RECARGÁ! [A] O MANO IZQ + [GRIP]'
          : '🔄 REC: [A] O MANO IZQ AL ARMA + [GRIP]';
    const line2 = vrGrenSt === 2
      ? '🔥 SOLTÁ GATILLO PARA LANZAR GRANADA'
      : vrGrenSt === 1
        ? '💣 PULSÁ [GRIP] PARA SACAR EL SEGURO'
        : `💣 GRANADA: MANO LIBRE [GAT]+[GRIP] (×${grenadeCount})`;
    g.fillText(line1, 14, 156);
    g.fillStyle = vrGrenSt === 2 ? '#ff9d78' : '#98a4b4';
    g.fillText(line2, 14, 184);
    vrAmmoTex.needsUpdate = true;
  }
  lastAmmoCornerKey = key;
}

function drawVrHelpBtn() {
  const isOpen = state === 'help' || state === 'paused';
  const rem = Math.max(0, L.kills - kills);
  const aceAlive = !!(aceState && !aceState.defeated);
  const key = `${isOpen ? 1 : 0}|${vrHelpHover ? 1 : 0}|${rem}/${L.kills}|${aceAlive ? 1 : 0}|${lives}/${maxLives}`;
  if (key === lastVrHelpKey) return;
  lastVrHelpKey = key;

  const g = vrHelpCanvas.getContext('2d');
  const Wd = 320, Hd = 108;
  g.fillStyle = vrHelpHover ? '#d9b36a' : isOpen ? '#12222d' : '#0b111b';
  g.fillRect(0, 0, Wd, Hd);
  g.strokeStyle = vrHelpHover ? '#ffffff' : isOpen ? '#5dd39e' : '#d9b36a';
  g.lineWidth = 4;
  g.strokeRect(2, 2, Wd - 4, Hd - 4);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = vrHelpHover ? '#080c13' : isOpen ? '#9ef5cb' : '#ece6d6';
  g.font = '700 32px "IBM Plex Mono", ui-monospace, monospace';
  g.fillText(isOpen ? '✕ CERRAR AYUDA' : '❓ AYUDA', Wd / 2, 40);
  g.fillStyle = vrHelpHover ? '#1a202c' : '#d9b36a';
  g.font = '600 18px "IBM Plex Mono", ui-monospace, monospace';
  g.fillText(isOpen ? 'DISPARÁ PARA SEGUIR' : `🎯 ${rem}/${L.kills}${aceAlive ? '+AS' : ''} · ${hearts()}`, Wd / 2, 80);
  vrHelpTex.needsUpdate = true;
}

const alertCanvas = document.createElement('canvas');
alertCanvas.width = 1024;
alertCanvas.height = 720;
const alertTex = new THREE.CanvasTexture(alertCanvas);
alertTex.colorSpace = THREE.SRGBColorSpace;
const alertMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(1.02, 0.72),
  new THREE.MeshBasicMaterial({ map: alertTex, transparent: false, depthTest: false, depthWrite: false, fog: false })
);
alertMesh.renderOrder = 997;
alertMesh.visible = false;
alertMesh.frustumCulled = false;
scene.add(alertMesh);
const alertDir = new THREE.Vector3(0, 0, -1);
let alertSnapNext = true;
let vrHoverBtnId = null;

const vrLaserGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1.6)]);
const vrLaserLine = new THREE.Line(
  vrLaserGeo,
  new THREE.LineBasicMaterial({ color: 0xd9b36a, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false, fog: false })
);
vrLaserLine.renderOrder = 998;
vrLaserLine.visible = false;
vrLaserLine.frustumCulled = false;
scene.add(vrLaserLine);
const vrLaserDot = new THREE.Mesh(
  new THREE.SphereGeometry(0.012, 8, 8),
  new THREE.MeshBasicMaterial({ color: 0x5dd39e, depthTest: false, depthWrite: false, fog: false })
);
vrLaserDot.renderOrder = 999;
vrLaserDot.visible = false;
scene.add(vrLaserDot);
const uiRay = new THREE.Raycaster();
const _helpInvMat = new THREE.Matrix4();
const _helpLocalOrig = new THREE.Vector3();
const _helpLocalDir = new THREE.Vector3();
const _helpHitWorld = new THREE.Vector3();

function testRayHitsHelp(orig, dir) {
  dolly.updateMatrixWorld(true);
  _helpInvMat.copy(vrHelpBtn.matrixWorld).invert();
  _helpLocalOrig.copy(orig).applyMatrix4(_helpInvMat);
  _helpLocalDir.copy(dir).transformDirection(_helpInvMat);
  if (Math.abs(_helpLocalDir.z) < 1e-4) return null;
  const t = -_helpLocalOrig.z / _helpLocalDir.z;
  if (t <= 0.1 || t > 3.5) return null;
  const hx = _helpLocalOrig.x + _helpLocalDir.x * t;
  const hy = _helpLocalOrig.y + _helpLocalDir.y * t;
  if (Math.abs(hx) > 0.092 || Math.abs(hy) > 0.040) return null;
  return _helpHitWorld.set(hx, hy, 0).applyMatrix4(vrHelpBtn.matrixWorld).clone();
}

function getVrHelpHitPoint(ctrl) {
  if (!vrHelpBtn.visible || !ctrl || (state === 'playing' && scopeRenderedActive)) return null;
  const cOrig = ctrl.getWorldPosition(new THREE.Vector3());
  const cDir = ctrl.getWorldDirection(new THREE.Vector3()).negate();
  return testRayHitsHelp(cOrig, cDir);
}

const toastCanvas = document.createElement('canvas');
toastCanvas.width = 720;
toastCanvas.height = 92;
const toastTex = new THREE.CanvasTexture(toastCanvas);
toastTex.colorSpace = THREE.SRGBColorSpace;
const toastMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(0.62, 0.079),
  new THREE.MeshBasicMaterial({ map: toastTex, transparent: false, depthTest: false, depthWrite: false, fog: false })
);
toastMesh.position.set(0, -0.22, 0);
toastMesh.renderOrder = 996;
toastMesh.frustumCulled = false;
toastMesh.visible = false;
vrHudRig.add(toastMesh);

const hurtSphere = new THREE.Mesh(
  new THREE.SphereGeometry(0.4, 16, 12),
  new THREE.MeshBasicMaterial({
    color: 0xc81e14,
    side: THREE.BackSide,
    transparent: true,
    opacity: 0,
    depthTest: false,
    depthWrite: false,
    fog: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor
  })
);
hurtSphere.renderOrder = 1000;
hurtSphere.visible = false;
camera.add(hurtSphere);

const vrTechCanvas = document.createElement('canvas');
vrTechCanvas.width = 480;
vrTechCanvas.height = 196;
const vrTechTex = new THREE.CanvasTexture(vrTechCanvas);
vrTechTex.colorSpace = THREE.SRGBColorSpace;
const vrTechHud = new THREE.Mesh(
  new THREE.PlaneGeometry(0.36, 0.146),
  new THREE.MeshBasicMaterial({ map: vrTechTex, transparent: false, depthTest: false, depthWrite: false, fog: false })
);
vrTechHud.position.set(-0.34, -0.2, 0);
vrTechHud.renderOrder = 995;
vrTechHud.frustumCulled = false;
vrTechHud.visible = false;
vrHudRig.add(vrTechHud);

function drawVrTechHud() {
  if (!vrTechHud.visible) return;
  const g = vrTechCanvas.getContext('2d');
  const Wd = 480, Hd = 196;
  g.fillStyle = '#080b11';
  g.fillRect(0, 0, Wd, Hd);
  g.strokeStyle = 'rgba(93,211,158,0.75)';
  g.lineWidth = 3;
  g.strokeRect(2, 2, Wd - 4, Hd - 4);

  const mr = questMR.getStats();
  const mono = '"IBM Plex Mono", ui-monospace, monospace';
  g.font = `700 22px ${mono}`;
  g.fillStyle = perfStats.fps >= 70 ? '#5dd39e' : '#d9b36a';
  g.fillText(`${perfStats.fps} FPS (${xrTargetHz}Hz) · ${perfStats.ms.toFixed(1)} ms`, 16, 36);

  g.font = `600 18px ${mono}`;
  g.fillStyle = perfStats.calls <= 200 ? '#ece6d6' : '#ff7b66';
  g.fillText(`DC ${perfStats.calls} · TRI ${(perfStats.tris / 1000).toFixed(0)}K`, 16, 68);

  g.fillStyle = '#98a0ae';
  g.fillText(`MIRA: ${scopeRenderedActive ? 'ACTIVA (384)' : 'IDLE (0 pases)'}`, 16, 98);
  g.fillText(`ESPEJOS: ${world.state.mirrorActiveMode} (${world.state.mirrorMode})`, 16, 126);

  if (mr.active) {
    g.fillStyle = '#5dd39e';
    g.fillText(`MR P:${mr.planes} M:${mr.meshes} PORTAL:${mr.portals}`, 16, 154);
    const dStr = mr.depthAutoPaused ? 'PAUSA >11ms' : mr.depthEnabled ? `ON (+${mr.depthDeltaMs.toFixed(1)}ms)` : 'OFF';
    g.fillStyle = '#d9b36a';
    g.fillText(`DEPTH: ${dStr}`, 16, 182);
  } else {
    g.fillStyle = '#7b8594';
    g.fillText('DISPARÁ A ❓ AYUDA ARRIBA DER.', 16, 172);
  }
  vrTechTex.needsUpdate = true;
}

/* ---------------- Mini Ayudas "i" Contextuales por Dispositivo ---------------- */
function makeInfoBadgeTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 256);
  g.beginPath();
  g.arc(128, 128, 112, 0, Math.PI * 2);
  g.fillStyle = '#091322';
  g.fill();
  g.lineWidth = 16;
  g.strokeStyle = '#e5be72';
  g.stroke();
  g.fillStyle = '#5dd39e';
  g.beginPath();
  g.arc(128, 70, 17, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#f8f5ec';
  g.fillRect(112, 102, 32, 92);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);
  return t;
}

const HINT_BADGE_CAP = 24;
const infoBadgeTex = makeInfoBadgeTex();
const infoBadgeMat = new THREE.MeshBasicMaterial({
  map: infoBadgeTex,
  alphaTest: 0.45,
  transparent: false,
  depthWrite: true,
  fog: false
});
const infoBadgeInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.18, 0.18), infoBadgeMat, HINT_BADGE_CAP);
infoBadgeInst.frustumCulled = false;
infoBadgeInst.renderOrder = 10;
infoBadgeInst.visible = false;
scene.add(infoBadgeInst);

const vrInfoCanvas = document.createElement('canvas');
vrInfoCanvas.width = 768;
vrInfoCanvas.height = 256;
const vrInfoTex = new THREE.CanvasTexture(vrInfoCanvas);
vrInfoTex.colorSpace = THREE.SRGBColorSpace;
vrInfoTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);
const vrInfoCard = new THREE.Mesh(
  new THREE.PlaneGeometry(0.76, 0.253),
  new THREE.MeshBasicMaterial({ map: vrInfoTex, transparent: false, depthTest: false, depthWrite: false, fog: false })
);
vrInfoCard.renderOrder = 995;
vrInfoCard.visible = false;
vrInfoCard.frustumCulled = false;
scene.add(vrInfoCard);

let lastVrInfoKey = '';
let lastDomHintKey = '';
const _hintM4 = new THREE.Matrix4();
const _hintQuat = new THREE.Quaternion();
const _hintPos = new THREE.Vector3();
const _hintScale = new THREE.Vector3(1, 1, 1);
const _hintToObj = new THREE.Vector3();
const _hintEyeFwd = new THREE.Vector3();
const _hintCtrlOrig = new THREE.Vector3();
const _hintCtrlDir = new THREE.Vector3();
const _hintDelta = new THREE.Vector3();

function getInputDeviceKind() {
  if (renderer.xr.isPresenting) return 'vr';
  if (window.matchMedia?.('(pointer: coarse)')?.matches || ('ontouchstart' in window && navigator.maxTouchPoints > 0)) {
    return 'touch';
  }
  return 'pc';
}

function getHintText(hint, dev) {
  const kind = hint.kind;
  let title = hint.title || 'Objeto';
  let tag = dev === 'vr' ? 'QUEST 3' : dev === 'touch' ? 'TÁCTIL' : 'PC';
  let action = '';
  let desc = '';

  if (kind === 'ladder') {
    title = 'Escalera';
    action = dev === 'vr'
      ? 'Presioná [X] cerca · o agarrá con 2 [Grip] e impulsate'
      : dev === 'touch'
        ? 'Tocá [SUBIR] abajo a la derecha'
        : 'Presioná [F] frente a la escalera';
    desc = 'Sube o baja a plataformas elevadas para mejor ángulo de tiro.';
  } else if (kind === 'stairs') {
    title = 'Escalera de acceso';
    action = dev === 'vr'
      ? 'Caminá con [Stick izq.] o presioná [X] cerca'
      : dev === 'touch'
        ? 'Subí con el joystick izquierdo o tocá [SUBIR]'
        : 'Subí caminando con [WASD] o presioná [F]';
    desc = 'Acceso directo a posición elevada con cobertura.';
  } else if (kind === 'crate') {
    title = hint.title || 'Bloque escalable';
    action = dev === 'vr'
      ? 'Presioná [X] cerca · o apoyá 2 [Grip] e impulsate'
      : dev === 'touch'
        ? 'Tocá [SUBIR] cerca del bloque'
        : 'Presioná [F] junto al bloque para subir';
    desc = 'Sirve como cobertura contra disparos y plataforma para trepar.';
  } else if (kind === 'mirror') {
    title = 'Espejo táctico';
    action = dev === 'vr'
      ? 'Mirá el reflejo cubierto · acercá la mira óptica al ojo'
      : dev === 'touch'
        ? 'Espiá sin exponerte · tocá [MIRA] apuntando al espejo'
        : 'Espiá sin exponerte · usá la mira ([Clic der.] o [E] + Rueda)';
    desc = 'Refleja las ventanas enemigas de enfrente sin asomar la cabeza.';
  } else if (kind === 'decoy') {
    title = 'Casco señuelo';
    if (decoyActiveT > 0) {
      action = 'Activo: ¡observá el humo en la ventana que dispara!';
    } else if (decoyCdT > 0) {
      action = `Recargando señuelo (${Math.ceil(decoyCdT)} s)`;
    } else {
      action = dev === 'vr'
        ? 'Presioná [Clic de stick] para levantarlo'
        : dev === 'touch'
          ? 'Tocá [SEÑUELO] abajo para levantarlo'
          : 'Presioná [T] para levantarlo sobre el muro';
    }
    desc = 'Engaña a los francotiradores para que disparen y delaten su ventana con humo.';
  } else if (kind === 'loophole') {
    title = 'Tronera baja';
    action = dev === 'vr'
      ? 'Agachate o acostate en la realidad (6DoF) para apuntar'
      : dev === 'touch'
        ? 'Tocá [POSTURA] hasta «Cuerpo a tierra»'
        : 'Presioná [Z] (cuerpo a tierra) o [C] (agachado)';
    desc = 'Permite disparar casi totalmente cubierto por el parapeto.';
  } else if (kind === 'armory') {
    if (gameMode !== 'camp') {
      title = 'Mesa táctica';
      action = 'En Campaña Urbana permite dejar tu arma y agarrar otra';
      desc = 'Cada arma conserva sus balas restantes al apoyarla en la mesa.';
    } else {
      const slot = getNearestArmorySlot();
      const inv = slot ? weaponInventory.get(slot.weapon.id) : null;
      const wLabel = slot ? `${slot.weapon.icon} ${slot.weapon.name} (${inv ? inv.mag + '+' + inv.reserve : ''})` : 'otra arma';
      title = 'Armero táctico';
      action = dev === 'vr'
        ? `Apretá [B] o Grip cerca para cambiar por ${wLabel}`
        : dev === 'touch'
          ? `Tocá [ARMA] para cambiar por ${wLabel}`
          : `Presioná [F] o [Q] para cambiar por ${wLabel}`;
      desc = armoryGrenadeRefills > 0
        ? 'Dejás tu arma actual acá y recargás +2 granadas si te faltan.'
        : 'Dejás tu arma actual con su munición restante y agarrás otra.';
    }
  }
  return { title, tag, action, desc };
}

function drawVrInfoCard(info) {
  const key = `${info.title}|${info.tag}|${info.action}|${info.desc}`;
  if (key === lastVrInfoKey) return;
  lastVrInfoKey = key;
  const g = vrInfoCanvas.getContext('2d');
  const Wd = 768, Hd = 256;
  const mono = '"IBM Plex Mono", ui-monospace, monospace';
  g.fillStyle = '#080d16';
  g.fillRect(0, 0, Wd, Hd);
  g.strokeStyle = '#e5be72';
  g.lineWidth = 5;
  g.strokeRect(3, 3, Wd - 6, Hd - 6);
  g.fillStyle = '#5dd39e';
  g.fillRect(3, 3, 9, Hd - 6);

  // "i" badge
  g.beginPath();
  g.arc(54, 48, 22, 0, Math.PI * 2);
  g.fillStyle = '#122033';
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = '#e5be72';
  g.stroke();
  g.fillStyle = '#5dd39e';
  g.beginPath();
  g.arc(54, 37, 3.8, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#f8f5ec';
  g.fillRect(51, 44, 6, 16);

  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  g.fillStyle = '#f4efe2';
  g.font = `700 30px ${mono}`;
  g.fillText(info.title.toUpperCase().slice(0, 26), 92, 58);

  g.textAlign = 'right';
  g.fillStyle = '#e5be72';
  g.font = `700 22px ${mono}`;
  g.fillText(info.tag, Wd - 24, 54);

  g.textAlign = 'left';
  g.fillStyle = '#5dd39e';
  g.font = `700 24px ${mono}`;
  g.fillText(info.action.slice(0, 48), 28, 126);

  g.fillStyle = '#c2cad6';
  g.font = `500 21px ${mono}`;
  const words = info.desc.split(' ');
  let line1 = '', line2 = '';
  for (const w of words) {
    if ((line1 + ' ' + w).trim().length <= 50 && !line2) line1 = (line1 + ' ' + w).trim();
    else line2 = (line2 + ' ' + w).trim();
  }
  g.fillText(line1, 28, 180);
  if (line2) g.fillText(line2.slice(0, 50), 28, 214);
  vrInfoTex.needsUpdate = true;
}

function updateObjectHints() {
  const canShow = state === 'playing' && hintsEnabled && mode !== 'mr' && !splatEnv.isActive() && !activeSharedMap && !scoped && !scopeRenderedActive;
  const list = world.state.hintPoints;
  if (!canShow || !list || !list.length) {
    infoBadgeInst.visible = false;
    vrInfoCard.visible = false;
    if ($('objHint') && !$('objHint').hidden) $('objHint').hidden = true;
    lastDomHintKey = '';
    return;
  }

  const eye = eyePos(V1);
  camera.getWorldDirection(_hintEyeFwd);
  const inXr = renderer.xr.isPresenting;
  const ptrCtrl = inXr ? (rifle.parent || ctrls.find((c) => c.userData.src) || null) : null;
  if (ptrCtrl) {
    ptrCtrl.getWorldPosition(_hintCtrlOrig);
    ptrCtrl.getWorldDirection(_hintCtrlDir).negate();
  }

  let bestHint = null;
  let bestScore = Infinity;
  let bestIdx = -1;
  let shownCount = 0;

  const evalRay = (orig, dir, maxR) => {
    _hintDelta.copy(_hintPos).sub(orig);
    const proj = _hintDelta.dot(dir);
    if (proj < 0.35 || proj > 9.5) return null;
    const d2 = Math.max(0, _hintDelta.lengthSq() - proj * proj);
    const perpD = Math.sqrt(d2);
    return perpD <= maxR ? perpD + proj * 0.04 : null;
  };

  for (let i = 0; i < list.length && shownCount < HINT_BADGE_CAP; i++) {
    const h = list[i];
    _hintPos.copy(h.pos);
    if (h.kind === 'decoy' && world.state.playerDecoy) {
      _hintPos.y = world.state.playerDecoy.worldPos.y + 0.34;
    }
    _hintPos.y += Math.sin(time * 2.6 + i) * 0.024;
    const d = _hintPos.distanceTo(eye);
    if (d > 11.5 || d < 0.42) continue;

    const rayScoreGaze = evalRay(eye, _hintEyeFwd, Math.max(0.32, h.radius * 0.85));
    const rayScoreCtrl = ptrCtrl ? evalRay(_hintCtrlOrig, _hintCtrlDir, Math.max(0.34, h.radius * 0.9)) : null;
    let score = null;
    if (rayScoreCtrl !== null) score = rayScoreCtrl;
    if (rayScoreGaze !== null && (score === null || rayScoreGaze < score)) score = rayScoreGaze;

    if (score === null && d <= 1.85) {
      _hintToObj.copy(_hintPos).sub(eye).divideScalar(d);
      if (_hintToObj.dot(_hintEyeFwd) > 0.38) {
        score = 2.0 + d;
      }
    }

    if (score !== null && score < bestScore) {
      bestScore = score;
      bestHint = h;
      bestIdx = shownCount;
    }

    h._renderPos = h._renderPos || new THREE.Vector3();
    h._renderPos.copy(_hintPos);
    h._dist = d;
    h._instIdx = shownCount++;
  }

  infoBadgeInst.visible = shownCount > 0;
  infoBadgeInst.count = shownCount;
  if (shownCount > 0) {
    _hintQuat.copy(camera.quaternion);
    let slot = 0;
    for (let i = 0; i < list.length && slot < shownCount; i++) {
      const h = list[i];
      if (h._instIdx !== slot || !h._renderPos) continue;
      // Compensación sub-lineal de escala: discreta de cerca y legible a distancia
      const distComp = THREE.MathUtils.clamp(0.56 + (h._dist || 2) * 0.18, 0.74, 2.45);
      const sc = (slot === bestIdx ? 1.18 : 0.92) * distComp;
      _hintScale.set(sc, sc, 1);
      _hintM4.compose(h._renderPos, _hintQuat, _hintScale);
      infoBadgeInst.setMatrixAt(slot, _hintM4);
      h._instIdx = -1;
      slot++;
    }
    infoBadgeInst.instanceMatrix.needsUpdate = true;
  }

  if (!bestHint) {
    vrInfoCard.visible = false;
    if ($('objHint') && !$('objHint').hidden) $('objHint').hidden = true;
    lastDomHintKey = '';
    return;
  }

  const dev = getInputDeviceKind();
  const info = getHintText(bestHint, dev);
  if (inXr) {
    if ($('objHint') && !$('objHint').hidden) $('objHint').hidden = true;
    lastDomHintKey = '';
    drawVrInfoCard(info);
    _hintPos.copy(bestHint._renderPos);
    _hintPos.y += 0.32;
    _hintToObj.copy(_hintPos).sub(eye);
    const cardDist = _hintToObj.length();
    const effCardDist = THREE.MathUtils.clamp(cardDist, 1.2, 4.2);
    if (cardDist > 0.001 && effCardDist !== cardDist) {
      _hintPos.copy(eye).addScaledVector(_hintToObj.divideScalar(cardDist), effCardDist);
    }
    vrInfoCard.position.copy(_hintPos);
    vrInfoCard.scale.setScalar(0.72 + effCardDist * 0.28);
    vrInfoCard.lookAt(eye);
    vrInfoCard.visible = true;
  } else {
    vrInfoCard.visible = false;
    const dKey = `${info.title}|${info.tag}|${info.action}|${info.desc}`;
    if (dKey !== lastDomHintKey) {
      lastDomHintKey = dKey;
      if ($('ohTitle')) $('ohTitle').textContent = info.title;
      if ($('ohTag')) $('ohTag').textContent = info.tag;
      if ($('ohAction')) $('ohAction').textContent = info.action;
      if ($('ohDesc')) $('ohDesc').textContent = info.desc;
    }
    if ($('objHint')) $('objHint').hidden = false;
  }
}

const vrThreatCanvas = document.createElement('canvas');
vrThreatCanvas.width = 128;
vrThreatCanvas.height = 128;
const vrThreatTex = new THREE.CanvasTexture(vrThreatCanvas);
vrThreatTex.colorSpace = THREE.SRGBColorSpace;
const vrThreatMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(0.42, 0.42),
  new THREE.MeshBasicMaterial({ map: vrThreatTex, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false })
);
vrThreatMesh.position.set(0, 0, -0.34);
vrThreatMesh.renderOrder = 997;
vrThreatMesh.frustumCulled = false;
vrThreatMesh.visible = false;
camera.add(vrThreatMesh);

let activeThreatPos = null;
let threatAlpha = 0;
let threatIsHit = false;
let threatDrawnIsHit = false;
let suppressionT = 0;
let coverRested = false;
let lastCoverToastT = -10;
const _coverProbe = new THREE.Vector3();
const _coverProbe2 = new THREE.Vector3();

function redrawThreatArc(isHit) {
  threatDrawnIsHit = isHit;
  const g = vrThreatCanvas.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  g.save();
  g.translate(64, 64);
  g.beginPath();
  g.arc(0, 0, 56, -Math.PI * 0.5 - 0.55, -Math.PI * 0.5 + 0.55);
  g.arc(0, 0, 40, -Math.PI * 0.5 + 0.55, -Math.PI * 0.5 - 0.55, true);
  g.closePath();
  g.fillStyle = isHit ? 'rgba(239, 68, 68, 0.92)' : 'rgba(251, 191, 36, 0.88)';
  g.fill();
  g.restore();
  vrThreatTex.needsUpdate = true;
}
redrawThreatArc(false);

function triggerDirectionalThreat(srcPos, isHit = false) {
  if (!srcPos) return;
  activeThreatPos = srcPos.clone();
  threatAlpha = isHit ? 1.0 : Math.max(threatAlpha, 0.85);
  threatIsHit = isHit || (threatIsHit && threatAlpha > 0.25);
  if (threatDrawnIsHit !== threatIsHit) redrawThreatArc(threatIsHit);
}

function updateCoverRestState() {
  if (state !== 'playing' || W.rocket || (!renderer.xr.isPresenting && !scoped)) {
    if (coverRested) {
      coverRested = false;
      drawRifleHud();
    }
    return false;
  }
  const boxes = world.state.solidBoxes || [];
  let rested = false;
  const probes = [_coverProbe];
  let padXZ = 0.22;
  let padY = 0.24;
  if (renderer.xr.isPresenting && rifle.visible) {
    _coverProbe.set(0, 0, -0.35);
    rifle.localToWorld(_coverProbe);
    _coverProbe2.set(0, -0.02, -0.58);
    rifle.localToWorld(_coverProbe2);
    probes.push(_coverProbe2);
    padXZ = 0.36;
    padY = 0.34;
  } else {
    eyePos(_coverProbe).addScaledVector(camera.getWorldDirection(V2), 0.45);
    _coverProbe.y -= 0.16;
  }
  const probeHitsBox = (b) => {
    if (!b) return false;
    for (const p of probes) {
      if (p.x >= b.minX - padXZ && p.x <= b.maxX + padXZ
        && p.z >= b.minZ - padXZ && p.z <= b.maxZ + padXZ
        && Math.abs(p.y - b.maxY) <= padY) {
        return true;
      }
    }
    return false;
  };
  for (const b of boxes) {
    if (probeHitsBox(b)) {
      rested = true;
      break;
    }
  }
  if (!rested) {
    for (const dc of world.state.destructibleCovers || []) {
      if (dc && !dc.destroyed && probeHitsBox(dc.solidBox)) {
        rested = true;
        break;
      }
    }
  }
  const changed = rested !== coverRested;
  if (rested && !coverRested) {
    if (renderer.xr.isPresenting) haptic(0.28, 22);
    if (time - lastCoverToastT > 8) {
      lastCoverToastT = time;
      toast('🧱 Arma apoyada en cobertura (−45% retroceso)');
    }
  }
  coverRested = rested;
  if (changed) drawRifleHud();
  return rested;
}

const HUD_OVERLAY_MESHES = [hurtSphere, vrThreatMesh, toastMesh, alertMesh, vrTechHud, panel, rifleHudMesh, vrHelpBtn, vrAmmoCorner, vrLaserLine, vrLaserDot, infoBadgeInst, vrInfoCard, weaponLaserLine, weaponLaserDot];

function setHudOverlaysHidden(hide) {
  for (const m of HUD_OVERLAY_MESHES) {
    if (hide) {
      m.userData.wasV = m.visible;
      m.visible = false;
    } else {
      m.visible = !!m.userData.wasV;
    }
  }
}

const _thermalBackup = new Map();
const _thermalEnemyEmissive = new THREE.Color(0xff4014);
const _thermalCivEmissive = new THREE.Color(0x1888cc);
function setThermalTargetsHighlight(enabled) {
  if (!enabled) {
    if (_thermalBackup.size === 0) return;
    for (const [mat, prev] of _thermalBackup.entries()) {
      mat.emissive.copy(prev.emissive);
      mat.emissiveIntensity = prev.intensity;
    }
    _thermalBackup.clear();
    return;
  }
  for (const t of targets) {
    if (!t.fig || !t.fig.visible || t.type === 'decoy') continue;
    const isHostile = t.type === 'enemy' || t.type === 'ace';
    t.fig.traverse((o) => {
      if (!o.isMesh || !o.material || Array.isArray(o.material)) return;
      const m = o.material;
      if (m.visible === false || !m.emissive) return;
      if (!_thermalBackup.has(m)) {
        _thermalBackup.set(m, { emissive: m.emissive.clone(), intensity: m.emissiveIntensity ?? 1 });
      }
      m.emissive.copy(isHostile ? _thermalEnemyEmissive : _thermalCivEmissive);
      m.emissiveIntensity = isHostile ? 1.35 : 0.65;
    });
  }
}

function renderScope(eyeVec) {
  if (!rifle.parent || !rifle.visible) {
    scopeRenderedActive = false;
    lensMat.uniforms.activeAim.value = 0;
    lensMat.uniforms.thermalMode.value = 0;
    return false;
  }
  rifle.updateMatrixWorld(true);
  const distToLens = lens.getWorldPosition(V2).distanceTo(eyeVec);
  const aimingNow = distToLens < 0.34 || (breathHeld && distToLens < 0.45) || (vrTwoHandBrace && distToLens < 0.42);
  if (!aimingNow) {
    scopeRenderedActive = false;
    lensMat.uniforms.activeAim.value = 0;
    lensMat.uniforms.thermalMode.value = 0;
    return false;
  }

  // Pancake optical eye-box offset relative to scope ocular lens
  const localEye = lens.worldToLocal(V3.copy(eyeVec));
  const zDist = Math.max(0.10, Math.abs(localEye.z));
  const braceDamp = vrTwoHandBrace ? 0.35 : 0.85;
  lensMat.uniforms.eyeOffset.value.set(
    THREE.MathUtils.clamp((localEye.x / zDist) * braceDamp, -0.35, 0.35),
    THREE.MathUtils.clamp((localEye.y / zDist) * braceDamp, -0.35, 0.35)
  );
  if (mode !== 'mr') lensMat.uniforms.useVid.value = 0;

  const isThermal = W.id === 'wa2000' && weaponState.waThermal;
  lensMat.uniforms.thermalMode.value = isThermal ? 1.0 : 0.0;
  scopeRenderedActive = true;
  lensMat.uniforms.activeAim.value = 1;
  scopeCam.updateMatrixWorld(true);
  const xr = renderer.xr;
  const en = xr.enabled;
  const prev = renderer.getRenderTarget();
  const prevAutoClear = renderer.autoClear;
  xr.enabled = false;
  renderer.autoClear = true;
  rifle.visible = false;
  world.setScopePassMode(true);
  if (isThermal) setThermalTargetsHighlight(true);
  try {
    renderer.setRenderTarget(scopeRT);
    renderer.render(scene, scopeCam);
  } finally {
    if (isThermal) setThermalTargetsHighlight(false);
    renderer.setRenderTarget(prev);
    renderer.autoClear = prevAutoClear;
    world.setScopePassMode(false);
    rifle.visible = true;
    xr.enabled = en;
  }
  return true;
}

/* ---------------- Objetivos, Ases Rivales y Trampas ---------------- */
let targets = [], rayList = [];
const ray = new THREE.Raycaster();
const coverRay = new THREE.Raycaster();
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), Q1 = new THREE.Quaternion();

function eyePos(out) {
  if (renderer.xr.isPresenting && lastXrFrame && lastRefSpace && getXrLocalHeadPose(out, null)) {
    return out.applyMatrix4(vrTurnRig.matrixWorld);
  }
  return camera.getWorldPosition(out);
}
function rebuildRay() {
  rayList = mode === 'mr' ? [] : world.state.occluders.slice();
  if (mode !== 'mr' && activeSharedMap?.colliderMeshes?.length) {
    rayList.push(...activeSharedMap.colliderMeshes);
  }
  if (mode !== 'mr' && world.state.glassPanes?.length) {
    for (const gp of world.state.glassPanes) {
      if (gp && !gp.userData?.broken) rayList.push(gp);
    }
  }
  if (mode !== 'mr' && world.state.cityGlassPanes?.length) {
    for (const gp of world.state.cityGlassPanes) {
      if (gp && !gp.userData?.broken) rayList.push(gp);
    }
  }
  for (const t of targets) {
    if (t.glassPane && !t.windowSlot && !t.glassPane.userData?.broken) rayList.push(t.glassPane);
    if (t.frameMesh) rayList.push(t.frameMesh);
    if (
      t.state === 'in' ||
      t.state === 'idle' ||
      t.state === 'aim' ||
      t.state === 'burst' ||
      t.state === 'reload' ||
      (t.state === 'cover' && t.stanceMode === 'posted_hidden')
    ) {
      rayList.push(t.ht, t.hh);
    }
  }
}
function countExposedEnemies() {
  let n = 0;
  for (const t of targets) {
    if (t.type === 'enemy' && (t.state === 'in' || t.state === 'idle' || t.state === 'aim' || t.state === 'burst' || t.state === 'reload')) n++;
  }
  return n;
}
function countActive(type) {
  let n = 0;
  for (const t of targets) {
    if (t.type === type && (t.state === 'in' || t.state === 'idle' || t.state === 'aim' || t.state === 'burst' || t.state === 'reload' || t.state === 'cover')) n++;
  }
  return n;
}

function pickSlot(maxDist, preferHigh = false, opts = {}) {
  const { preferStreet = false, preferredBuilding = null, preferDark = false, preferCurtain = false } = opts;
  const frontRefs = world.state.currentMap?.frontOnly
    ? [
        new THREE.Vector3(-6.8, 1.75, -1.9),
        new THREE.Vector3(-2.5, 1.75, -1.9),
        new THREE.Vector3(2.5, 1.75, -1.9),
        new THREE.Vector3(6.8, 1.75, -1.9)
      ]
    : [new THREE.Vector3(-2.2, 1.65, -1.55), new THREE.Vector3(2.2, 1.65, -1.55)];

  const hasLos = (wp) => {
    for (let i = 0; i < frontRefs.length; i++) {
      const checkFrom = frontRefs[i];
      const dir = wp.clone().sub(checkFrom);
      const dist = dir.length();
      dir.normalize();
      ray.set(checkFrom, dir);
      ray.far = Math.max(0.5, dist - 2.2);
      if (ray.intersectObjects(world.state.cityMeshes, false).length === 0) return true;
    }
    return false;
  };

  if (preferStreet && world.state.streetSpots?.length) {
    const freeStreet = world.state.streetSpots.filter((sp) => !sp.occupied && sp.dist <= maxDist);
    if (freeStreet.length) {
      const sp = pick(freeStreet);
      return {
        isStreet: true,
        streetSpot: sp,
        wp: sp.pos.clone(),
        b: { id: sp.groupKey || 'street', spotterBoostUntil: 0 }
      };
    }
  }

  // Prefer prebuilt Living Window slots (decoupled from enemy presence!)
  if (world.state.windowSlots?.length) {
    const basePool = world.state.windowSlots.filter((sl) => {
      if (sl.occupied || sl.b.occupied.has(sl.key)) return false;
      if (sl.dist > maxDist) return false;
      if (preferredBuilding && sl.b !== preferredBuilding) return false;
      if (preferHigh && sl.r < Math.floor(sl.b.rows * 0.45)) return false;
      return true;
    });
    const pickFromPool = (pool) => {
      if (!pool.length) return null;
      const tries = Math.min(pool.length * 2, 32);
      for (let k = 0; k < tries; k++) {
        const sl = pick(pool);
        if (hasLos(sl.wp)) {
          return { windowSlot: sl, b: sl.b, key: sl.key, wp: sl.wp.clone(), isStreet: false };
        }
      }
      return null;
    };
    if (preferDark && preferCurtain) {
      const hit = pickFromPool(basePool.filter((sl) => (sl.lightMode === 'off' || sl.lightMode === 'dim') && sl.hasCurtain));
      if (hit) return hit;
    }
    if (preferDark) {
      const hit = pickFromPool(basePool.filter((sl) => sl.lightMode === 'off' || sl.lightMode === 'dim'));
      if (hit) return hit;
    }
    if (preferCurtain) {
      const hit = pickFromPool(basePool.filter((sl) => sl.hasCurtain));
      if (hit) return hit;
    }
    const anyPre = pickFromPool(basePool);
    if (anyPre) return anyPre;
  }

  const minWinY = (world.state.groundY ?? -7.5) + 1.4;
  const tryBuildings = (cand) => {
    if (!cand.length) return null;
    for (let k = 0; k < 64; k++) {
      const b = pick(cand);
      const c = Math.floor(Math.random() * b.cols);
      const minRow = preferHigh ? Math.floor(b.rows * 0.45) : (b.rows <= 4 ? 0 : 1);
      const r = minRow + Math.floor(Math.random() * Math.max(1, b.rows - minRow));
      const key = `${c}:${r}`;
      if (b.occupied.has(key)) continue;
      const lx = -b.w / 2 + (c + 0.5) * 3.05;
      const ly = -b.h / 2 + (r + 0.5) * 3.55;
      const lz = b.d / 2 + 0.46;
      const wp = new THREE.Vector3(lx, ly, lz).applyMatrix4(b.matrixWorld);
      if (wp.y < minWinY) continue;
      if (!hasLos(wp)) continue;
      return { b, key, wp, isStreet: false };
    }
    return null;
  };

  if (preferredBuilding && preferredBuilding.cols) {
    const sameB = tryBuildings([preferredBuilding]);
    if (sameB) return sameB;
  }
  const cand = world.state.buildings.filter((b) => b.dist <= maxDist);
  return tryBuildings(cand);
}

function placement(preferHigh = false, prePickedSlot = null) {
  if (mode === 'mr') {
    const free = spots.filter((s) => !s.busy);
    if (!free.length) return null;
    const sp = pick(free);
    sp.busy = true;
    const root = new THREE.Group();
    root.position.copy(sp.pos);
    mrGroup.add(root);
    root.lookAt(eyePos(V1));
    const frame = new THREE.Mesh(world.charAssets.G.mrFrame, world.charAssets.M.mrFrame);
    frame.position.z = -0.05;
    root.add(frame);
    return { root, release: () => { sp.busy = false; }, building: null, isStreet: false, windowSlot: null };
  }
  const s = prePickedSlot || pickSlot(L.maxDist, preferHigh);
  if (!s) return null;
  if (s.isStreet && s.streetSpot) {
    s.streetSpot.occupied = true;
    const root = new THREE.Group();
    root.position.copy(s.wp);
    root.rotation.y = s.streetSpot.yaw || 0;
    targetsGroup.add(root);
    return { root, release: () => { s.streetSpot.occupied = false; }, building: s.b, isStreet: true, windowSlot: null };
  }
  if (s.windowSlot) {
    const ws = s.windowSlot;
    ws.occupied = true;
    ws.b.occupied.add(ws.key);
    const root = new THREE.Group();
    root.position.copy(ws.wp);
    root.quaternion.copy(ws.quat);
    targetsGroup.add(root);
    return {
      root,
      release: () => {
        ws.occupied = false;
        ws.b.occupied.delete(ws.key);
      },
      building: ws.b,
      isStreet: false,
      windowSlot: ws
    };
  }
  s.b.occupied.add(s.key);
  const root = new THREE.Group();
  root.position.copy(s.wp);
  root.quaternion.setFromRotationMatrix(s.b.matrixWorld);
  targetsGroup.add(root);
  return { root, release: () => s.b.occupied.delete(s.key), building: s.b, isStreet: false, windowSlot: null };
}

function applyDepthOcclusionToTree(rootObj) {
  if (!rootObj || !xrKit?.mr?.applyDepthOcclusion) return;
  rootObj.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    if (Array.isArray(o.material)) o.material.forEach((m) => xrKit.mr.applyDepthOcclusion(m));
    else xrKit.mr.applyDepthOcclusion(o.material);
  });
}

function applyEnemySkeletalPose(t, crouch01 = 0, aim01 = 1, flinch01 = 0, dead01 = 0) {
  const rb = t.fig?.userData?.rigBones;
  if (!rb) return false;
  const rotB = (b, ax, rad) => {
    if (!b || Math.abs(rad) < 1e-4) return;
    _fxQ.setFromAxisAngle(ax, rad);
    b.quaternion.multiply(_fxQ);
  };
  const axX = V1.set(1, 0, 0);
  const axY = V2.set(0, 1, 0);
  const axZ = V3.set(0, 0, 1);

  if (dead01 > 0) {
    t.fig.scale.y = 1.0;
    t.fig.position.y = t.baseY - dead01 * 0.56;
    let sideLean = 0.38;
    let backLean = 0.55;
    if (t.lastHitDir) {
      const cy = Math.cos(t.root.rotation.y);
      const sy = Math.sin(t.root.rotation.y);
      const localZ = -t.lastHitDir.x * sy - t.lastHitDir.z * cy;
      const localX = t.lastHitDir.x * cy - t.lastHitDir.z * sy;
      backLean = THREE.MathUtils.clamp(-localZ * 0.72, -0.68, 0.72) || 0.45;
      sideLean = THREE.MathUtils.clamp(localX * 0.55, -0.52, 0.52) || 0.32;
    }
    rotB(rb.lUpLeg, axX, -0.95 * dead01);
    rotB(rb.lLeg, axX, 1.55 * dead01);
    rotB(rb.rUpLeg, axX, -0.85 * dead01);
    rotB(rb.rLeg, axX, 1.45 * dead01);
    rotB(rb.spine, axX, backLean * dead01);
    rotB(rb.spine1, axZ, sideLean * dead01);
    rotB(rb.rArm, axZ, -0.85 * dead01);
    rotB(rb.lArm, axZ, 0.85 * dead01);
    rotB(rb.head, axX, -0.45 * dead01);
    return true;
  }

  t.fig.scale.y = 1.0;
  t.fig.position.y = t.baseY - crouch01 * 0.42;

  if (crouch01 > 0.01) {
    rotB(rb.lUpLeg, axX, -0.88 * crouch01);
    rotB(rb.lLeg, axX, 1.48 * crouch01);
    rotB(rb.rUpLeg, axX, -0.84 * crouch01);
    rotB(rb.rLeg, axX, 1.44 * crouch01);
    rotB(rb.spine, axX, 0.34 * crouch01);
  }

  // Shouldered aiming pose layered smoothly on top of Idle animation
  const armAmt = 0.45 + 0.55 * aim01;
  rotB(rb.rArm, axZ, 0.48 * armAmt);
  rotB(rb.rArm, axX, 1.05 * armAmt);
  rotB(rb.rFore, axX, 1.22 * armAmt);
  rotB(rb.lArm, axZ, 0.46 * armAmt);
  rotB(rb.lArm, axX, -1.28 * armAmt);
  rotB(rb.lFore, axX, -0.82 * armAmt);
  rotB(rb.head, axY, -0.14 * aim01);
  rotB(rb.head, axX, 0.08 * aim01);

  if (flinch01 > 0.01) {
    rotB(rb.spine1, axX, -0.42 * flinch01);
    rotB(rb.spine1, axY, Math.sin(flinch01 * 12) * 0.28 * flinch01);
    rotB(rb.head, axX, -0.35 * flinch01);
  }
  return true;
}

function spawn(type, prePickedSlot = null, persistent = false, role = 'sniper', spawnOpts = {}) {
  const pl = placement(type === 'ace', prePickedSlot);
  if (!pl) return false;
  const effRole = type === 'enemy' ? role : type === 'ace' ? 'ace' : 'civ';
  const parts = world.buildCharacterInto(pl.root, type, world.charAssets, glowTex, mode === 'mr', activeFaction, pbr, {
    isStreet: pl.isStreet,
    role: effRole,
    hasPrebuiltWindow: !!pl.windowSlot,
    stealthGlint: type === 'ace' && !!activeOp?.ace?.stealthGlint
  });
  const stanceMode = persistent && type === 'enemy' ? (spawnOpts.stanceMode || 'popout') : 'popout';
  let hideX = parts.fig.position.x;
  let hideZ = parts.fig.position.z;
  let hideScaleY = 0.35;
  if (stanceMode === 'posted_hidden') {
    if (pl.windowSlot?.curtainSide === 'left') {
      hideX = -0.36;
      hideZ = -0.05;
      hideScaleY = 0.90;
    } else if (pl.windowSlot?.curtainSide === 'right') {
      hideX = 0.36;
      hideZ = -0.05;
      hideScaleY = 0.90;
    } else if (pl.isStreet) {
      hideX = (Math.random() - 0.5) * 0.28;
      hideZ = 0.04;
      hideScaleY = 0.66;
    } else {
      hideX = (Math.random() < 0.5 ? -0.34 : 0.34);
      hideZ = -0.04;
      hideScaleY = 0.72;
    }
  }
  const t = {
    type,
    role: effRole,
    stanceMode,
    persistent: !!persistent,
    isStreet: !!pl.isStreet,
    windowSlot: pl.windowSlot || null,
    building: pl.building || null,
    root: pl.root,
    fig: parts.fig,
    baseX: parts.fig.position.x,
    baseY: parts.fig.position.y,
    baseZ: parts.fig.position.z,
    hideX,
    hideZ,
    hideScaleY,
    phase: Math.random() * Math.PI * 2,
    release: pl.release,
    state: persistent ? 'cover' : 'in',
    t: 0,
    dur: 0,
    hp: 100,
    maxHp: 100,
    flinchT: 0,
    burstLeft: 0,
    burstCd: 0,
    ht: parts.ht,
    hh: parts.hh,
    gun: parts.gun,
    glint: parts.glint,
    arm: parts.arm,
    mixer: parts.mixer,
    rootLock: parts.rootLock,
    glassPane: pl.windowSlot ? pl.windowSlot.glassPane : (parts.glassPane || null),
    frameMesh: parts.frameMesh || null
  };
  if (persistent) {
    if (stanceMode === 'posted_hidden') {
      t.fig.visible = true;
      if (!applyEnemySkeletalPose(t, 1 - (hideScaleY - 0.35) / 0.65, 0.1, 0, 0)) {
        t.fig.scale.y = hideScaleY;
      }
      t.fig.position.x = hideX;
      t.fig.position.z = hideZ;
    } else {
      t.fig.visible = false;
      if (!applyEnemySkeletalPose(t, 1.0, 0, 0, 0)) {
        t.fig.scale.y = 0.35;
      }
    }
  }
  applyDepthOcclusionToTree(t.fig);
  if (t.glassPane && !t.windowSlot) t.glassPane.userData.target = t;
  t.ht.userData.t = t;
  t.hh.userData.t = t;
  t.hh.userData.head = true;
  targets.push(t);
  rebuildRay();
  if (type === 'ace' && aceState) aceState.target = t;
  return t;
}

function spawnFixedEnemyRoster(count) {
  const baseRoles = (activeOp?.roles || L.roles || []).slice();
  const hasStreet = (world.state.streetSpots?.length || 0) > 0;
  const streetGoal = hasStreet ? Math.max(1, Math.min(world.state.streetSpots.length, Math.round(count * 0.45))) : 0;

  const assignedRoles = [];
  for (let i = 0; i < count; i++) assignedRoles.push(baseRoles[i] || 'sniper');
  assignedRoles.sort((a, b) => (a === 'spotter' ? -1 : b === 'spotter' ? 1 : 0));

  let spotterBuilding = null;
  let streetUsed = 0;
  let spawned = 0;
  for (let i = 0; i < count; i++) {
    const role = assignedRoles[i];
    const wantStreet = hasStreet && role !== 'spotter' && streetUsed < streetGoal && (i % 2 === 0 || (count - i) <= (streetGoal - streetUsed));
    // Mix natural tactical stances: posted_hidden (partially behind curtains/cover), shadow_ambush (dark windows), and popout
    const stanceMode = i % 3 === 1 ? 'posted_hidden' : i % 4 === 2 ? 'shadow_ambush' : 'popout';
    const slot =
      pickSlot(L.maxDist, false, {
        preferStreet: wantStreet,
        preferredBuilding: role === 'sniper' && !wantStreet ? spotterBuilding : null,
        preferDark: stanceMode === 'shadow_ambush',
        preferCurtain: stanceMode === 'posted_hidden'
      }) || pickSlot(999, false, { preferStreet: false });
    if (!slot) break;
    if (slot.isStreet) streetUsed++;
    const t = spawn('enemy', slot, true, role, { stanceMode });
    if (!t) break;
    if (role === 'spotter' && !t.isStreet && t.building) spotterBuilding = t.building;
    t.dur = i < L.conc ? 0.55 + i * 0.85 : 2.2 + i * 1.1;
    spawned++;
  }
  return spawned;
}

function removeTarget(t) {
  if (t.root.parent) t.root.parent.remove(t.root);
  t.release();
  if (t.glint) t.glint.material.dispose();
  if (t.mixer) t.mixer.stopAllAction();
  const i = targets.indexOf(t);
  if (i >= 0) targets.splice(i, 1);
  if (aceState && aceState.target === t) aceState.target = null;
  rebuildRay();
}
function targetPos(t) {
  return t.root.getWorldPosition(new THREE.Vector3());
}

const _aimLoc = new THREE.Vector3();

function updateTargets(dt) {
  const pd = world.state.playerDecoy;
  const decoyUp = !!(pd && pd.raised && decoyActiveT > 0);
  const aimFocus = decoyUp ? pd.worldPos : eyePos(V1);

  for (const t of targets.slice()) {
    t.t += dt;
    const flinch01 = t.flinchT > 0 ? Math.min(1, t.flinchT / 0.35) : 0;
    if (t.flinchT > 0) {
      t.flinchT = Math.max(0, t.flinchT - dt);
      if (!t.fig?.userData?.rigBones) t.fig.rotation.x = -0.22 * flinch01;
    } else if (t.state !== 'dead') {
      t.fig.rotation.x = 0;
    }
    if (t.mixer && t.state !== 'cover') t.mixer.update(dt);
    if (t.rootLock?.hipsBone && t.state !== 'cover') {
      t.rootLock.hipsBone.position.x = t.rootLock.restHipsX;
      t.rootLock.hipsBone.position.z = t.rootLock.restHipsZ;
    }

    const boosted = !!(t.building && t.building.spotterBoostUntil > time);

    if (t.state === 'cover') {
      if (t.stanceMode === 'posted_hidden') {
        t.fig.visible = true;
        t.fig.position.x += (t.hideX - t.fig.position.x) * Math.min(1, dt * 8);
        t.fig.position.z += (t.hideZ - t.fig.position.z) * Math.min(1, dt * 8);
        if (!applyEnemySkeletalPose(t, 0.55, 0.25, flinch01, 0)) {
          t.fig.scale.y = t.hideScaleY + Math.sin(t.t * 1.4 + t.phase) * 0.015;
        }
        t.fig.rotation.y = Math.sin(t.t * 0.9 + t.phase) * 0.14;
      } else {
        t.fig.visible = false;
      }
      if (t.glint) t.glint.visible = false;
      if ((decoyUp || boosted) && t.type === 'enemy' && countExposedEnemies() < L.conc) {
        t.dur = Math.min(t.dur, t.t + (decoyUp ? 0.35 : 0.65));
      }
      if (t.t >= t.dur && (t.type !== 'enemy' || countExposedEnemies() < L.conc)) {
        t.state = 'in';
        t.t = 0;
        t.fig.visible = true;
        if (t.stanceMode !== 'posted_hidden' && !applyEnemySkeletalPose(t, 1.0, 0.1, 0, 0)) {
          t.fig.scale.y = 0.35;
        }
        rebuildRay();
      }
    } else if (t.state === 'in') {
      const k = Math.min(1, t.t / 0.38);
      if (t.stanceMode === 'posted_hidden') {
        if (!applyEnemySkeletalPose(t, 0.55 * (1 - k), k * 0.7, flinch01, 0)) {
          t.fig.scale.y = t.hideScaleY + (0.94 - t.hideScaleY) * k;
        }
        t.fig.position.x = THREE.MathUtils.lerp(t.hideX, t.baseX * 0.55, k);
        t.fig.position.z = THREE.MathUtils.lerp(t.hideZ, t.baseZ, k);
      } else {
        if (!applyEnemySkeletalPose(t, 1 - k, k * 0.8, flinch01, 0)) {
          t.fig.scale.y = 0.35 + 0.65 * k;
        }
        t.fig.position.x = t.baseX + (1 - k) * (t.baseX >= 0 ? 0.32 : -0.32);
        t.fig.position.z = t.baseZ;
      }
      if (k >= 1) {
        t.state = 'idle';
        t.t = 0;
        if (t.type === 'decoy') t.dur = rand(7.0, 12.0);
        else if (t.type === 'ace') t.dur = rand(0.9, 1.8);
        else if (t.type === 'enemy') {
          const baseIdle = rand(L.idleT[0], L.idleT[1]);
          t.dur = boosted ? baseIdle * 0.6 : baseIdle;
        } else t.dur = rand(3.8, 7.8);
      }
    } else if (t.state === 'idle') {
      if (t.type === 'decoy') {
        t.fig.rotation.z = Math.sin(t.t * 2.8) * 0.08;
        if (t.t >= t.dur) {
          t.state = 'out';
          t.t = 0;
        }
        continue;
      }
      if (t.arm) t.arm.rotation.z = Math.sin(t.t * 5.5) * 0.45 - 0.35;

      if (t.type === 'enemy' || t.type === 'ace') {
        applyEnemySkeletalPose(t, 0, 0.55, flinch01, 0);
        t.fig.position.x = THREE.MathUtils.clamp(t.baseX + Math.sin(t.t * 1.65 + t.phase) * 0.36, -0.52, 0.52);
        t.fig.rotation.y = Math.sin(t.t * 2.15 + t.phase) * 0.48;
        if (t.gun) t.gun.rotation.set(0.06 + Math.sin(t.t * 1.5) * 0.05, 0, 0);
      } else {
        t.fig.position.x = Math.sin(t.t * 1.35 + t.phase) * 0.44;
        t.fig.rotation.y = Math.cos(t.t * 1.35 + t.phase) * 0.35;
      }

      if (decoyUp && (t.type === 'enemy' || t.type === 'ace') && t.role !== 'spotter') {
        t.state = 'aim';
        t.t = 0;
        t.dur = t.type === 'ace' ? (aceState ? aceState.def.aimT : 2.3) : Math.min(L.aimT, 2.2);
        sfx.cock(targetPos(t));
        continue;
      }
      if (t.t >= t.dur) {
        if (t.type === 'enemy' || t.type === 'ace') {
          t.state = 'aim';
          t.t = 0;
          if (t.role === 'spotter') {
            t.dur = 2.4;
            sfx.spotterPing(targetPos(t));
          } else {
            const rawAim = t.type === 'ace' && aceState ? aceState.def.aimT : t.role === 'suppressor' ? L.aimT * 0.85 : L.aimT;
            const noGlintMul = W.id === 'm28' ? 1.30 : 1.0;
            t.dur = (boosted ? rawAim * 0.58 : rawAim) * noGlintMul;
            sfx.cock(targetPos(t));
          }
        } else {
          t.state = 'out';
          t.t = 0;
        }
      }
    } else if (t.state === 'aim') {
      applyEnemySkeletalPose(t, 0, 1.0, flinch01, 0);
      t.root.updateWorldMatrix(true, true);
      _aimLoc.copy(aimFocus);
      t.root.worldToLocal(_aimLoc);
      const dx = _aimLoc.x - t.fig.position.x;
      const dz = Math.max(0.5, _aimLoc.z - t.fig.position.z);
      const dy = _aimLoc.y - (t.fig.position.y + 1.30);
      const targetYaw = THREE.MathUtils.clamp(Math.atan2(dx, dz) + 0.14, -0.75, 0.75);
      t.fig.rotation.y += (targetYaw - t.fig.rotation.y) * Math.min(1, dt * 8.5);
      const aimPitch = THREE.MathUtils.clamp(-Math.atan2(dy, Math.hypot(dx, dz)), -0.5, 0.55);
      if (t.gun) t.gun.rotation.set(aimPitch, -0.14, 0);

      if (((W.id === 'sniper' && weaponState.sniperLaser) || (W.id === 'psg1' && weaponState.psgLaser)) && weaponLaserDot.visible && t.type === 'enemy') {
        if (weaponLaserDot.position.distanceTo(targetPos(t)) < 1.5) {
          t.t += dt * 0.15;
        }
      }

      const isShadowAmbush = t.stanceMode === 'shadow_ambush';
      const isStealthAce = t.type === 'ace' && !!activeOp?.ace?.stealthGlint;
      const showGlint = isStealthAce ? (t.t >= t.dur * 0.55) : (!isShadowAmbush || t.t >= t.dur * 0.35);
      t.glint.visible = showGlint;
      if (showGlint) {
        const glintMul = isStealthAce ? 0.45 : isShadowAmbush ? 0.68 : 1.0;
        t.glint.material.opacity = glintMul * Math.min(1, t.t / 0.32) * (0.68 + 0.32 * Math.sin(t.t * (t.role === 'spotter' ? 10 : 16)));
        const gSc = ((t.role === 'suppressor' ? 2.45 : 2.2) + 0.9 * (0.5 + 0.5 * Math.sin(t.t * 14))) * glintMul;
        t.glint.scale.set(gSc, gSc, 1);
      }

      if (t.t >= t.dur) {
        if (t.role === 'spotter') {
          if (t.building) t.building.spotterBoostUntil = time + 5.5;
          if (time - lastSpotterToastT > 4.0) {
            lastSpotterToastT = time;
            toast('🔭 ¡Observador marcó tu posición! Tiran más rápido', 'bad');
          }
          t.state = 'out';
          t.t = 0;
          t.glint.visible = false;
        } else if (t.role === 'suppressor') {
          t.state = 'burst';
          t.t = 0;
          t.burstLeft = 5;
          t.burstCd = 0;
          t.glint.visible = true;
        } else {
          enemyFire(t, false);
          t.state = 'out';
          t.t = 0;
          t.glint.visible = false;
        }
      }
    } else if (t.state === 'burst') {
      applyEnemySkeletalPose(t, 0, 1.0, flinch01, 0);
      t.glint.visible = true;
      t.burstCd -= dt;
      if (t.burstCd <= 0 && t.burstLeft > 0) {
        enemyFire(t, true);
        t.burstLeft--;
        t.burstCd = 0.17;
      }
      if (t.burstLeft <= 0) {
        t.state = 'reload';
        t.t = 0;
        t.dur = 2.7;
        t.glint.visible = false;
      }
    } else if (t.state === 'reload') {
      applyEnemySkeletalPose(t, 0.35, 0.2, flinch01, 0);
      if (t.gun) t.gun.rotation.set(0.32 + Math.sin(t.t * 8) * 0.08, 0.15, 0);
      if (t.t >= t.dur) {
        t.state = 'out';
        t.t = 0;
      }
    } else if (t.state === 'out') {
      const k = 1 - Math.min(1, t.t / 0.3);
      if (t.stanceMode === 'posted_hidden') {
        if (!applyEnemySkeletalPose(t, 0.55 * (1 - k), k * 0.6, flinch01, 0)) {
          t.fig.scale.y = t.hideScaleY + (0.94 - t.hideScaleY) * k;
        }
        t.fig.position.x = THREE.MathUtils.lerp(t.hideX, t.baseX * 0.55, k);
        t.fig.position.z = THREE.MathUtils.lerp(t.hideZ, t.baseZ, k);
      } else {
        if (!applyEnemySkeletalPose(t, 1 - k, k * 0.5, flinch01, 0)) {
          t.fig.scale.y = 0.35 + 0.65 * k;
        }
        t.fig.position.x += (t.baseX >= 0 ? 0.35 : -0.35) * dt * 2.2;
      }
      if (k <= 0) {
        if (t.persistent) {
          t.state = 'cover';
          t.t = 0;
          t.dur = boosted ? rand(1.4, 2.5) : rand(2.2, 4.0);
          t.fig.visible = t.stanceMode === 'posted_hidden';
          if (t.glint) t.glint.visible = false;
          // Occasional tactical cover relocation so enemies aren't glued to one window all mission
          if (mode !== 'mr' && !t.windowSlot && Math.random() < 0.35) {
            const nextSlot = pickSlot(L.maxDist, false, { preferStreet: t.isStreet });
            if (nextSlot && nextSlot.wp && nextSlot.wp.distanceTo(t.root.position) < 14) {
              const oldRoot = t.root;
              const oldRel = t.release;
              const nextPl = placement(false, nextSlot);
              if (nextPl) {
                nextPl.root.add(t.fig);
                t.root = nextPl.root;
                t.release = nextPl.release;
                t.building = nextPl.building || null;
                oldRel?.();
                oldRoot.parent?.remove(oldRoot);
              }
            }
          }
          rebuildRay();
        } else {
          const wasAce = t.type === 'ace';
          removeTarget(t);
          if (wasAce && aceState && !aceState.defeated) {
            aceState.timer = aceState.def.relocateT;
          }
        }
      }
    } else if (t.state === 'dead') {
      const k = Math.min(1, t.t / 0.48);
      if (!applyEnemySkeletalPose(t, 0, 0, 0, k)) {
        t.fig.rotation.x = -k * 1.35;
        t.fig.position.y = t.baseY - k * 0.45;
      }
      if (t.t > 0.95) removeTarget(t);
    }
  }
}

/* ---------------- Efectos Instanciados (0 GC), Casquillos y Cohetes ---------------- */
const fxSprites = [];
const spriteAddPool = [];
const spriteNormPool = [];
const transientLines = [];
const rockets = [];
const playerBullets = [];

function getWeaponMuzzleVel(w = W) {
  if (!w) return 330;
  if (w.id === 'sniper' || w.id === 'mosin' || w.id === 'm40' || w.id === 'kar98k' || w.id === 'm28') return 390;
  if (w.id === 'svd' || w.id === 'psg1' || w.id === 'm76') return 345;
  if (w.id === 'wa2000') return 245;
  if (w.id === 'carbine' || w.id === 'lmg') return 310;
  return 330;
}

function classifyHitSurface(obj) {
  if (!obj) return 'concrete';
  if (obj.userData?.destructibleCover?.coverMat) return obj.userData.destructibleCover.coverMat;
  const hitMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
  const objName = String(obj.name || hitMat?.name || '').toLowerCase();
  if (obj.userData?.breakableGlass || objName.includes('glass')) return 'glass';
  if ((hitMat?.metalness ?? 0) >= 0.45 || objName.includes('metal') || objName.includes('car') || obj.userData?.isWindowFrame) return 'metal';
  if ((hitMat?.color && hitMat.color.r > hitMat.color.b * 1.25 && hitMat.color.g < 0.55)
    || objName.includes('wood') || objName.includes('crate') || objName.includes('door')) return 'wood';
  return 'concrete';
}
const grenades = [];

const _grenBodyGeo = new THREE.SphereGeometry(0.046, 12, 9);
_grenBodyGeo.scale(0.85, 1.15, 0.85);
const _grenCapGeo = new THREE.CylinderGeometry(0.017, 0.019, 0.028, 8);
const _grenSpoonGeo = new THREE.BoxGeometry(0.015, 0.056, 0.008);
const _grenLedGeo = new THREE.SphereGeometry(0.012, 6, 6);
const GRENADE_GLASS_BREAK_SPEED = 4.5;
const _grenPinGeo = new THREE.TorusGeometry(0.014, 0.0032, 6, 12);
const _grenBodyMat = new THREE.MeshStandardMaterial({ color: 0x3b4d32, roughness: 0.55, metalness: 0.25 });
const _grenCapMat = new THREE.MeshStandardMaterial({ color: 0x9aa3a8, roughness: 0.35, metalness: 0.78 });
const _grenPinMat = new THREE.MeshStandardMaterial({ color: 0xe6c86e, roughness: 0.3, metalness: 0.85 });

function makeGrenadeMesh() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(_grenBodyGeo, _grenBodyMat);
  const cap = new THREE.Mesh(_grenCapGeo, _grenCapMat);
  cap.position.y = 0.054;
  const spoon = new THREE.Mesh(_grenSpoonGeo, _grenCapMat);
  spoon.position.set(0.028, 0.025, 0);
  spoon.rotation.z = -0.18;
  const pinRing = new THREE.Mesh(_grenPinGeo, _grenPinMat);
  pinRing.position.set(-0.02, 0.056, 0);
  pinRing.rotation.y = Math.PI / 2;
  const led = new THREE.Mesh(_grenLedGeo, new THREE.MeshBasicMaterial({ color: 0xff2b20, fog: false }));
  led.position.set(0, 0.072, 0);
  led.name = 'led';
  g.add(body, cap, spoon, pinRing, led);
  return { grp: g, led, pinRing };
}

const heldGrenadeObj = makeGrenadeMesh();
const heldGrenadeMesh = heldGrenadeObj.grp;
heldGrenadeMesh.visible = false;
scene.add(heldGrenadeMesh);

const GREN_ARC_PTS = 24;
const grenadeArcGeo = new THREE.BufferGeometry().setFromPoints(
  Array.from({ length: GREN_ARC_PTS }, () => new THREE.Vector3())
);
const grenadeArcLine = new THREE.Line(
  grenadeArcGeo,
  new THREE.LineBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.85, depthWrite: false, fog: false })
);
grenadeArcLine.frustumCulled = false;
grenadeArcLine.renderOrder = 990;
grenadeArcLine.visible = false;
scene.add(grenadeArcLine);

const grenadeLandingRing = new THREE.Mesh(
  new THREE.RingGeometry(0.45, 0.58, 24),
  new THREE.MeshBasicMaterial({ color: 0xff9a3d, side: THREE.DoubleSide, transparent: true, opacity: 0.75, depthWrite: false, fog: false })
);
grenadeLandingRing.rotation.x = -Math.PI / 2;
grenadeLandingRing.renderOrder = 990;
grenadeLandingRing.visible = false;
scene.add(grenadeLandingRing);
HUD_OVERLAY_MESHES.push(grenadeArcLine, grenadeLandingRing, heldGrenadeMesh);

function hideGrenadePreview() {
  grenadeArcLine.visible = false;
  grenadeLandingRing.visible = false;
}

const _gPrevP = new THREE.Vector3();
const _gPrevNext = new THREE.Vector3();
const _gPrevV = new THREE.Vector3();
const _gPrevDir = new THREE.Vector3();
const _gPrevNrm = new THREE.Vector3();
function updateGrenadePreview(origin, velocity, armed = true) {
  _gPrevP.copy(origin);
  _gPrevV.copy(velocity);
  grenadeArcLine.material.color.setHex(armed ? 0xff7a35 : 0x7cc8f0);
  grenadeArcLine.material.opacity = armed ? 0.88 : 0.45;
  grenadeLandingRing.material.color.setHex(armed ? 0xff7a35 : 0x7cc8f0);
  grenadeLandingRing.material.opacity = armed ? 0.78 : 0.4;
  const posAttr = grenadeArcGeo.attributes.position;
  const stepDt = 0.07;
  let landed = false;
  let bouncedOnce = false;
  let landPt = null;
  for (let i = 0; i < GREN_ARC_PTS; i++) {
    posAttr.setXYZ(i, _gPrevP.x, _gPrevP.y, _gPrevP.z);
    if (!landed) {
      _gPrevV.y -= 9.81 * stepDt;
      _gPrevV.multiplyScalar(1 - 0.12 * stepDt);
      _gPrevNext.copy(_gPrevP).addScaledVector(_gPrevV, stepDt);
      const seg = _gPrevDir.subVectors(_gPrevNext, _gPrevP);
      const len = seg.length();
      let hitSurface = false;
      if (len > 0.01) {
        seg.divideScalar(len);
        coverRay.set(_gPrevP, seg);
        coverRay.far = len + 0.06;
        const hits = coverRay.intersectObjects(rayList, false);
        for (const h of hits) {
          if (h.face?.normal) {
            _decalNormalMat.getNormalMatrix(h.object.matrixWorld);
            _gPrevNrm.copy(h.face.normal).applyMatrix3(_decalNormalMat).normalize();
          } else {
            _gPrevNrm.copy(seg).negate();
          }
          if (_gPrevNrm.dot(seg) > 0) _gPrevNrm.negate();
          const impactSpd = Math.abs(_gPrevV.dot(_gPrevNrm));
          if (h.object.userData?.breakableGlass && impactSpd >= GRENADE_GLASS_BREAK_SPEED) {
            continue;
          }
          hitSurface = true;
          _gPrevP.copy(h.point).addScaledVector(_gPrevNrm, 0.065);
          if (!landPt) landPt = _gPrevP.clone();
          if (!bouncedOnce && _gPrevV.length() >= 1.2) {
            bouncedOnce = true;
            const vn = _gPrevV.dot(_gPrevNrm);
            const rest = Math.abs(_gPrevNrm.y) < 0.5 ? 0.52 : 0.38;
            if (vn < 0) _gPrevV.addScaledVector(_gPrevNrm, -vn * (1 + rest));
            const vnNew = _gPrevV.dot(_gPrevNrm);
            const vt = _gPrevV.clone().addScaledVector(_gPrevNrm, -vnNew);
            _gPrevV.copy(_gPrevNrm).multiplyScalar(vnNew).addScaledVector(vt, 0.76);
          } else {
            landed = true;
            landPt = _gPrevP.clone();
          }
          break;
        }
      }
      if (!hitSurface) _gPrevP.copy(_gPrevNext);
      if (!landed && _gPrevP.y <= world.state.groundY + 0.08) {
        _gPrevP.y = world.state.groundY + 0.08;
        if (!landPt) landPt = _gPrevP.clone();
        if (!bouncedOnce && Math.abs(_gPrevV.y) > 1.2) {
          bouncedOnce = true;
          _gPrevV.y = Math.abs(_gPrevV.y) * 0.38;
          _gPrevV.x *= 0.7;
          _gPrevV.z *= 0.7;
        } else {
          landed = true;
          landPt = _gPrevP.clone();
        }
      }
    }
  }
  posAttr.needsUpdate = true;
  grenadeArcLine.visible = true;
  if (landPt) {
    grenadeLandingRing.position.set(landPt.x, landPt.y + 0.05, landPt.z);
    grenadeLandingRing.visible = true;
  } else {
    grenadeLandingRing.visible = false;
  }
}

function spawnGrenade(origin, velocity) {
  const { grp, led, pinRing } = makeGrenadeMesh();
  if (pinRing) pinRing.visible = false;
  grp.position.copy(origin);
  scene.add(grp);
  grenades.push({
    grp,
    led,
    pos: origin.clone(),
    vel: velocity.clone(),
    spin: new THREE.Vector3(rand(-9, 9), rand(-9, 9), rand(-9, 9)),
    fuse: 2.6,
    age: 0,
    bounces: 0,
    resting: false,
    warnedSelf: false
  });
}

function throwGrenade(origin, velocity) {
  if (state !== 'playing' || grenadeCount <= 0) return false;
  grenadeCount--;
  spawnGrenade(origin, velocity);
  sfx.step();
  updateHUD();
  updateAmmoCorner(true);
  return true;
}

function clearGrenades() {
  for (const gr of grenades.slice()) {
    scene.remove(gr.grp);
  }
  grenades.length = 0;
  vrHeldGrenade = null;
  grenadeCharging = false;
  grenadeChargeT = 0;
  heldGrenadeMesh.visible = false;
  if (heldGrenadeObj.pinRing) heldGrenadeObj.pinRing.visible = true;
  heldGrenadeObj.led.material.color.setHex(0x6ec6ff);
  if (heldGrenadeMesh.parent !== scene) scene.add(heldGrenadeMesh);
  hideGrenadePreview();
}

function drawArmorySign() {
  const st = world.state.armoryStation;
  if (!st || !st.signCanvas || !st.signTex) return;
  const g = st.signCanvas.getContext('2d');
  const Wd = 512, Hd = 128;
  g.fillStyle = '#090e16';
  g.fillRect(0, 0, Wd, Hd);
  g.strokeStyle = '#d9b36a';
  g.lineWidth = 4;
  g.strokeRect(2, 2, Wd - 4, Hd - 4);

  const mono = '"IBM Plex Mono", ui-monospace, monospace';
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  g.fillStyle = '#d9b36a';
  g.font = `700 18px ${mono}`;
  g.fillText('ARMERO TÁCTICO · CAMBIAR ARMA ([F]/[Q]/[B])', 14, 28);

  g.fillStyle = '#5dd39e';
  g.textAlign = 'right';
  g.fillText(armoryGrenadeRefills > 0 ? '💣 +2 GRANADAS' : '💣 CAJA VACÍA', Wd - 14, 28);

  g.textAlign = 'left';
  const colW = (Wd - 24) / 4;
  for (let i = 0; i < 4; i++) {
    const sl = armorySlots[i];
    const x = 14 + i * colW;
    if (!sl) continue;
    const inv = weaponInventory.get(sl.weapon.id) || { mag: sl.weapon.mag, reserve: sl.weapon.reserve ?? sl.weapon.mag * 2 };
    const tot = inv.mag + inv.reserve;
    g.fillStyle = tot > 0 ? '#ece6d6' : '#ff6f5c';
    g.font = `700 16px ${mono}`;
    g.fillText(`${sl.weapon.icon} ${sl.weapon.name.slice(0, 9)}`, x, 68);
    g.fillStyle = tot > 0 ? '#9ef5cb' : '#ff6f5c';
    g.font = `600 15px ${mono}`;
    g.fillText(`${inv.mag}+${inv.reserve} bal.`, x, 98);
  }
  st.signTex.needsUpdate = true;
}

function clearArmoryRack() {
  const st = world.state.armoryStation;
  if (!st) {
    armorySlots = [];
    return;
  }
  for (const sl of armorySlots) {
    if (sl.mesh && sl.mesh.parent) sl.mesh.parent.remove(sl.mesh);
  }
  armorySlots = [];
}

function placeWeaponInArmorySlot(slotIdx, wIdx) {
  const st = world.state.armoryStation;
  if (!st) return null;
  const wp = WEAPONS[wIdx];
  const offX = st.slotOffsets[slotIdx] ?? 0;
  const mdl = pbr.instantiateWeaponSync(wp.id);
  mdl.scale.setScalar(0.54);
  mdl.rotation.set(0, Math.PI / 2, Math.PI / 2);
  mdl.position.set(offX, 0.08, 0.04);
  st.group.add(mdl);
  const worldPos = mdl.getWorldPosition(new THREE.Vector3());
  const slot = { slotIdx, weaponIdx: wIdx, weapon: wp, mesh: mdl, worldPos };
  armorySlots[slotIdx] = slot;
  return slot;
}

function populateArmoryRack() {
  clearArmoryRack();
  const st = world.state.armoryStation;
  if (!st) return;
  const showRack = isCampaignArmoryActive();
  st.group.visible = showRack;
  if (!showRack) return;

  st.group.updateMatrixWorld(true);
  if (st.grenadeCluster) st.grenadeCluster.visible = armoryGrenadeRefills > 0;

  // Armar lista de hasta 4 armas disponibles distintas a la actual (incluye préstamo táctico si faltan desbloqueos)
  const pool = [];
  for (let i = 0; i < WEAPONS.length; i++) {
    if (i === weaponIdx) continue;
    if (isWeaponUnlocked(i)) pool.push(i);
  }
  for (const id of ['carbine', 'sniper', 'lmg', 'bazooka', 'mosin', 'wa2000']) {
    if (pool.length >= 4) break;
    const idx = WEAPONS.findIndex((w) => w.id === id);
    if (idx >= 0 && idx !== weaponIdx && !pool.includes(idx)) pool.push(idx);
  }
  for (const idx of pool) {
    const wp = WEAPONS[idx];
    if (!weaponInventory.has(wp.id)) {
      weaponInventory.set(wp.id, { mag: wp.mag, reserve: wp.reserve ?? wp.mag * 2 });
    }
  }
  for (let s = 0; s < Math.min(4, pool.length); s++) {
    placeWeaponInArmorySlot(s, pool[s]);
  }
  drawArmorySign();
}

function getNearestArmorySlot(maxDist = 2.75) {
  const st = world.state.armoryStation;
  if (!isCampaignArmoryActive() || !st || !armorySlots.length) return null;
  const p = getPlayerWorldXZ();
  if (Math.hypot(p.x - st.pos.x, p.z - st.pos.z) > maxDist) return null;

  const lookOrig = renderer.xr.isPresenting ? eyePos(V1) : camera.getWorldPosition(V1);
  const lookDir = renderer.xr.isPresenting ? camera.getWorldDirection(V2) : camera.getWorldDirection(V2);
  let best = armorySlots[0];
  let bestScore = -Infinity;
  for (const sl of armorySlots) {
    if (!sl) continue;
    sl.mesh.getWorldPosition(sl.worldPos);
    const toSl = V3.subVectors(sl.worldPos, lookOrig).normalize();
    const dot = toSl.dot(lookDir);
    if (dot > bestScore) {
      bestScore = dot;
      best = sl;
    }
  }
  return best;
}

function swapWithArmorySlot(slotIdx = -1) {
  const st = world.state.armoryStation;
  if (!isCampaignArmoryActive() || !st || !armorySlots.length) return false;
  const targetSlot = slotIdx >= 0 ? armorySlots[slotIdx] : getNearestArmorySlot();
  if (!targetSlot) return false;

  const oldIdx = weaponIdx;
  const oldW = W;
  weaponInventory.set(oldW.id, { mag: ammo, reserve: reserveAmmo });

  const newIdx = targetSlot.weaponIdx;
  const newW = WEAPONS[newIdx];
  if (targetSlot.mesh && targetSlot.mesh.parent) targetSlot.mesh.parent.remove(targetSlot.mesh);
  placeWeaponInArmorySlot(targetSlot.slotIdx, oldIdx);

  weaponIdx = newIdx;
  W = newW;
  store.set('vr.weapon', W.id);
  const newInv = weaponInventory.get(W.id) || { mag: W.mag, reserve: W.reserve ?? W.mag * 2 };
  ammo = newInv.mag;
  reserveAmmo = newInv.reserve;
  reloading = false;
  reloadT = 0;
  activeReloadTried = false;
  fireCd = 0.2;
  weaponState.carbineBurstLeft = 0;
  weaponState.m28Focus = false;
  weaponState.m40Focus = false;
  weaponState.perfectReloadBonus = false;

  let grenMsg = '';
  if (armoryGrenadeRefills > 0 && grenadeCount < 3) {
    const gained = Math.min(2, 3 - grenadeCount);
    grenadeCount += gained;
    armoryGrenadeRefills--;
    if (st.grenadeCluster) st.grenadeCluster.visible = false;
    grenMsg = ` · 💣 +${gained} gran.`;
  }

  applyWeaponVisuals();
  drawArmorySign();
  sfx.cock(null);
  sfx.step();
  if (renderer.xr.isPresenting) haptic(0.45, 35);
  toast(`🔄 ${newW.icon} ${newW.name} (${ammo}+${reserveAmmo}) · Dejaste ${oldW.name}${grenMsg}`);
  updateHUD();
  updateAmmoCorner(true);
  return true;
}

const _zeroM = new THREE.Matrix4().makeScale(0, 0, 0);
const _fxM = new THREE.Matrix4();
const _fxQ = new THREE.Quaternion();
const _fxE = new THREE.Euler();
const _fxS = new THREE.Vector3(1, 1, 1);

const SHELL_CAP = 24;
const shells = [];
const shellGeo = new THREE.CylinderGeometry(0.0095, 0.011, 0.056, 6);
const shellMat = new THREE.MeshStandardMaterial({ color: 0xe3bd64, roughness: 0.28, metalness: 0.88 });
const shellInst = new THREE.InstancedMesh(shellGeo, shellMat, SHELL_CAP);
shellInst.frustumCulled = false;
for (let i = 0; i < SHELL_CAP; i++) shellInst.setMatrixAt(i, _zeroM);
shellInst.instanceMatrix.needsUpdate = true;
scene.add(shellInst);

const SPARK_CAP = 48;
const sparks = [];
const sparkGeo = new THREE.BoxGeometry(0.011, 0.011, 0.065);
const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false });
const sparkInst = new THREE.InstancedMesh(sparkGeo, sparkMat, SPARK_CAP);
sparkInst.frustumCulled = false;
for (let i = 0; i < SPARK_CAP; i++) sparkInst.setMatrixAt(i, _zeroM);
sparkInst.instanceMatrix.needsUpdate = true;
scene.add(sparkInst);

const TRACER_CAP = 16;
const enemyTracers = [];
const tracerGeo = new THREE.CylinderGeometry(0.035, 0.014, 2.8, 6);
tracerGeo.rotateX(Math.PI / 2);
const tracerMat = new THREE.MeshBasicMaterial({ color: 0xffc45c, fog: false });
const tracerInst = new THREE.InstancedMesh(tracerGeo, tracerMat, TRACER_CAP);
tracerInst.frustumCulled = false;
for (let i = 0; i < TRACER_CAP; i++) tracerInst.setMatrixAt(i, _zeroM);
tracerInst.instanceMatrix.needsUpdate = true;
scene.add(tracerInst);

function spawnEnemyTracer(muzzleOrigin, aimTarget, chance, isDecoy = false) {
  if (enemyTracers.length >= TRACER_CAP) {
    const old = enemyTracers.shift();
    if (old?.glow) {
      scene.remove(old.glow);
      old.glow.visible = false;
      if (spriteAddPool.length < 24) spriteAddPool.push(old.glow);
    }
  }
  const dir = aimTarget.clone().sub(muzzleOrigin);
  const totalDist = Math.max(0.5, dir.length());
  dir.divideScalar(totalDist);
  if (!isDecoy) {
    const distSound = muzzleOrigin.distanceTo(eyePos(V1));
    const delayMs = Math.min(650, Math.round((distSound / 343) * 1000));
    const srcCopy = muzzleOrigin.clone();
    setTimeout(() => {
      if (state === 'playing') xrKit?.audio?.playGunshot?.('sniper', srcCopy);
    }, delayMs);
  }
  const glow = allocSprite(true);
  glow.material.map = glowTex;
  glow.material.color.setHex(0xff8e36);
  glow.material.opacity = 0.92;
  glow.position.copy(muzzleOrigin);
  glow.scale.set(0.85, 0.85, 1);
  scene.add(glow);
  enemyTracers.push({
    muzzleOrigin: muzzleOrigin.clone(),
    aimTarget: aimTarget.clone(),
    pos: muzzleOrigin.clone(),
    dir,
    speed: 135,
    totalDist,
    traveled: 0,
    smokeAcc: 0,
    whizzed: false,
    chance,
    isDecoy,
    glow
  });
}

function clearEnemyTracers() {
  for (const tr of enemyTracers) {
    if (tr.glow) {
      scene.remove(tr.glow);
      tr.glow.visible = false;
      if (spriteAddPool.length < 24) spriteAddPool.push(tr.glow);
    }
  }
  enemyTracers.length = 0;
  for (let i = 0; i < TRACER_CAP; i++) tracerInst.setMatrixAt(i, _zeroM);
  tracerInst.instanceMatrix.needsUpdate = true;
  tracerInst.userData.hadActive = false;
}

const SHARD_CAP = 72;
const shards = [];
const shardGeo = new THREE.BoxGeometry(0.14, 0.14, 0.015);
const shardMat = new THREE.MeshStandardMaterial({
  color: 0xbce3ff,
  transparent: true,
  opacity: 0.78,
  roughness: 0.08,
  metalness: 0.65
});
const shardInst = new THREE.InstancedMesh(shardGeo, shardMat, SHARD_CAP);
shardInst.frustumCulled = false;
for (let i = 0; i < SHARD_CAP; i++) shardInst.setMatrixAt(i, _zeroM);
shardInst.instanceMatrix.needsUpdate = true;
scene.add(shardInst);

function shatterGlass(pane, hitPoint, shotDir, opts = {}) {
  const { silent = false, deferRebuild = false } = opts;
  if (!pane || pane.userData?.broken) return false;
  pane.userData.broken = true;
  pane.visible = false;
  if (pane.userData?.glassInst && pane.userData.glassInstId !== undefined) {
    pane.userData.glassInst.setMatrixAt(pane.userData.glassInstId, _zeroM);
    pane.userData.glassInst.instanceMatrix.needsUpdate = true;
  }
  const pt = hitPoint ? hitPoint.clone() : pane.getWorldPosition(new THREE.Vector3());
  const forward = (shotDir ? shotDir.clone() : new THREE.Vector3(0, 0, -1)).normalize();
  for (let i = 0; i < 14; i++) {
    if (shards.length >= SHARD_CAP) shards.shift();
    const v = forward.clone().multiplyScalar(rand(2.5, 6.5));
    v.x += rand(-3.4, 3.4);
    v.y += rand(-1.2, 3.8);
    v.z += rand(-3.4, 3.4);
    shards.push({
      pos: pt.clone().add(new THREE.Vector3(rand(-0.28, 0.28), rand(-0.28, 0.28), rand(-0.08, 0.08))),
      rot: new THREE.Vector3(rand(0, Math.PI), rand(0, Math.PI), rand(0, Math.PI)),
      v,
      spin: new THREE.Vector3(rand(-14, 14), rand(-14, 14), rand(-14, 14)),
      age: 0,
      life: rand(0.75, 1.25),
      scale: rand(0.75, 1.55)
    });
  }
  shardInst.userData.hadActive = true;
  if (!silent) sfx.glassBreak(pt);
  flashAt(pt, 0xd8f3ff, 0.45, 0.08);
  if (!deferRebuild) rebuildRay();
  return true;
}

function clearShards() {
  shards.length = 0;
  for (let i = 0; i < SHARD_CAP; i++) shardInst.setMatrixAt(i, _zeroM);
  shardInst.instanceMatrix.needsUpdate = true;
  shardInst.userData.hadActive = false;
}

const DEBRIS_CAP = 48;
const debris = [];
const debrisGeo = new THREE.BoxGeometry(0.11, 0.08, 0.09);
const debrisMat = new THREE.MeshStandardMaterial({ color: 0x7b7369, roughness: 0.9, metalness: 0.05 });
const debrisInst = new THREE.InstancedMesh(debrisGeo, debrisMat, DEBRIS_CAP);
debrisInst.frustumCulled = false;
for (let i = 0; i < DEBRIS_CAP; i++) debrisInst.setMatrixAt(i, _zeroM);
debrisInst.instanceMatrix.needsUpdate = true;
scene.add(debrisInst);

function spawnDebris(pt, count = 8) {
  for (let i = 0; i < count; i++) {
    if (debris.length >= DEBRIS_CAP) debris.shift();
    debris.push({
      pos: pt.clone().add(new THREE.Vector3(rand(-0.35, 0.35), rand(-0.2, 0.35), rand(-0.25, 0.25))),
      rot: new THREE.Vector3(rand(0, 3.14), rand(0, 3.14), rand(0, 3.14)),
      v: new THREE.Vector3(rand(-2.8, 2.8), rand(0.8, 4.2), rand(-2.8, 2.8)),
      spin: new THREE.Vector3(rand(-10, 10), rand(-10, 10), rand(-10, 10)),
      age: 0,
      life: rand(0.65, 1.15),
      scale: rand(0.6, 1.45)
    });
  }
  debrisInst.userData.hadActive = true;
}

function clearDebris() {
  debris.length = 0;
  for (let i = 0; i < DEBRIS_CAP; i++) debrisInst.setMatrixAt(i, _zeroM);
  debrisInst.instanceMatrix.needsUpdate = true;
  debrisInst.userData.hadActive = false;
}

const DECAL_CAP = 64;
let decalIdx = 0;
const decalCanvas = document.createElement('canvas');
decalCanvas.width = 64;
decalCanvas.height = 64;
(() => {
  const g = decalCanvas.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 3, 32, 32, 28);
  grad.addColorStop(0.0, 'rgba(20, 18, 16, 0.96)');
  grad.addColorStop(0.28, 'rgba(72, 66, 60, 0.86)');
  grad.addColorStop(0.55, 'rgba(235, 228, 214, 0.55)');
  grad.addColorStop(1.0, 'rgba(235, 228, 214, 0.0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
})();
const decalTex = new THREE.CanvasTexture(decalCanvas);
decalTex.colorSpace = THREE.SRGBColorSpace;
const decalGeo = new THREE.PlaneGeometry(0.24, 0.24);
const decalMat = new THREE.MeshBasicMaterial({
  map: decalTex,
  transparent: true,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -3,
  polygonOffsetUnits: -6
});
const decalInst = new THREE.InstancedMesh(decalGeo, decalMat, DECAL_CAP);
decalInst.frustumCulled = false;
const DECAL_SURFACE_COLORS = {
  concrete: new THREE.Color(0x9a948c),
  wood: new THREE.Color(0x8c5b36),
  metal: new THREE.Color(0x748ca8),
  glass: new THREE.Color(0xdbeafe)
};
for (let i = 0; i < DECAL_CAP; i++) {
  decalInst.setMatrixAt(i, _zeroM);
  decalInst.setColorAt(i, DECAL_SURFACE_COLORS.concrete);
}
decalInst.instanceMatrix.needsUpdate = true;
if (decalInst.instanceColor) decalInst.instanceColor.needsUpdate = true;
scene.add(decalInst);

const _decalNorm = new THREE.Vector3();
const _decalNormalMat = new THREE.Matrix3();
const _decalSpinQ = new THREE.Quaternion();
const _zAxis = new THREE.Vector3(0, 0, 1);

function spawnImpactDecal(point, normal, distM = 10, surface = 'concrete') {
  if (!point) return;
  _decalNorm.copy(normal || _zAxis);
  if (_decalNorm.lengthSq() < 0.001) _decalNorm.set(0, 0, 1);
  _decalNorm.normalize();
  _fxQ.setFromUnitVectors(_zAxis, _decalNorm);
  _decalSpinQ.setFromAxisAngle(_zAxis, Math.random() * Math.PI * 2);
  _fxQ.multiply(_decalSpinQ);
  const sc = THREE.MathUtils.clamp(0.85 + distM * 0.018, 0.85, 2.35);
  _fxS.set(sc, sc, 1);
  V3.copy(point).addScaledVector(_decalNorm, 0.025);
  _fxM.compose(V3, _fxQ, _fxS);
  decalInst.setMatrixAt(decalIdx, _fxM);
  decalInst.setColorAt(decalIdx, DECAL_SURFACE_COLORS[surface] || DECAL_SURFACE_COLORS.concrete);
  decalIdx = (decalIdx + 1) % DECAL_CAP;
  decalInst.instanceMatrix.needsUpdate = true;
  if (decalInst.instanceColor) decalInst.instanceColor.needsUpdate = true;
}

function clearDecals() {
  decalIdx = 0;
  for (let i = 0; i < DECAL_CAP; i++) decalInst.setMatrixAt(i, _zeroM);
  decalInst.instanceMatrix.needsUpdate = true;
}

function ejectShell(originPos, rightDir) {
  if (shells.length >= SHELL_CAP) shells.shift();
  const v = rightDir.clone().multiplyScalar(rand(1.3, 2.2));
  v.y += rand(1.1, 1.8);
  shells.push({
    pos: originPos.clone(),
    rot: new THREE.Vector3(0, 0, 0),
    v,
    spin: new THREE.Vector3(rand(-18, 18), rand(-18, 18), rand(-18, 18)),
    age: 0
  });
}

function spawnSparks(point, count = 8) {
  for (let i = 0; i < count; i++) {
    if (sparks.length >= SPARK_CAP) sparks.shift();
    const v = new THREE.Vector3(rand(-3.8, 3.8), rand(0.8, 4.4), rand(-3.8, 3.8));
    sparks.push({ pos: point.clone(), v, age: 0, life: rand(0.18, 0.34) });
  }
}

function allocSprite(additive) {
  const pool = additive ? spriteAddPool : spriteNormPool;
  let s = pool.pop();
  if (!s) {
    const mat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffffff,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
      fog: !additive,
      transparent: true
    });
    s = new THREE.Sprite(mat);
  }
  s.visible = true;
  return s;
}

function flashAt(pos, color, size, life) {
  const s = allocSprite(true);
  s.material.map = glowTex;
  s.material.color.set(color);
  s.material.opacity = 1;
  s.position.copy(pos);
  s.scale.set(size, size, 1);
  scene.add(s);
  fxSprites.push({ s, life, t: 0, size, grow: 0, add: true, poolable: true });
}
function puffAt(pos, size = 0.65, color = 0x9e988e, life = 0.65, grow = 2.1) {
  const s = allocSprite(false);
  s.material.map = glowTex;
  s.material.color.set(color);
  s.material.opacity = 1;
  s.position.copy(pos);
  s.scale.set(size, size, 1);
  scene.add(s);
  fxSprites.push({ s, life, t: 0, size, grow, add: false, poolable: true });
}
function shockRingAt(pos, radius) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: ringTex,
      color: 0xffb366,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      transparent: true
    })
  );
  s.position.copy(pos);
  s.scale.set(1.2, 1.2, 1);
  scene.add(s);
  fxSprites.push({ s, life: 0.42, t: 0, size: 1.2, grow: radius * 1.55, add: true, poolable: false });
}
function addStreak(a, b, color = 0xffe2a0, life = 0.09) {
  const geo = new THREE.BufferGeometry().setFromPoints([a.clone(), b.clone()]);
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, fog: false });
  const ln = new THREE.Line(geo, mat);
  ln.frustumCulled = false;
  scene.add(ln);
  transientLines.push({ ln, t: 0, life });
}

const rocketBodyGeo = new THREE.CylinderGeometry(0.055, 0.045, 0.46, 10);
const rocketNoseGeo = new THREE.ConeGeometry(0.068, 0.22, 10);
const rocketMat = new THREE.MeshStandardMaterial({ color: 0x4b593e, roughness: 0.6 });

function spawnRocket(origin, dir, startVis, guided = false) {
  const grp = new THREE.Group();
  const body = new THREE.Mesh(rocketBodyGeo, rocketMat);
  body.rotation.x = Math.PI / 2;
  const nose = new THREE.Mesh(rocketNoseGeo, rocketMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 0.32;
  const flame = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: guided ? 0xffbb44 : 0xff9d3b,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    })
  );
  flame.scale.set(1.1, 1.1, 1);
  flame.position.z = -0.32;
  grp.add(body, nose, flame);
  const pos = (startVis || origin).clone();
  grp.position.copy(pos);
  grp.lookAt(pos.clone().add(dir));
  scene.add(grp);
  const speed = guided ? 56 : 92;
  rockets.push({ grp, pos: origin.clone(), vel: dir.clone().multiplyScalar(speed), speed, guided: !!guided, smokeAcc: 0, age: 0 });
}

function explodeAt(point, opts = {}) {
  const {
    radius = W.blastRadius || 10.5,
    selfRadius = 4.0,
    isGrenade = false
  } = opts;

  if (isGrenade) {
    sfx.grenadeExplosion(point);
    haptic(0.75, 110);
    flashAt(point, 0xffffff, 4.2, 0.11);
    flashAt(point, 0xff8a30, 7.2, 0.26);
    shockRingAt(point, radius);
    for (let i = 0; i < 6; i++) {
      const off = new THREE.Vector3(rand(-1.6, 1.6), rand(-0.6, 2.0), rand(-1.4, 1.4));
      puffAt(point.clone().add(off), rand(1.0, 1.8), i < 2 ? 0xff943d : 0x4b4743, rand(0.55, 1.05), 1.9);
    }
  } else {
    sfx.explosion(point);
    haptic(1.0, 180);
    flashAt(point, 0xffffff, 7.5, 0.14);
    flashAt(point, 0xff7722, 13.5, 0.36);
    shockRingAt(point, radius);
    for (let i = 0; i < 9; i++) {
      const off = new THREE.Vector3(rand(-2.8, 2.8), rand(-1.8, 3.2), rand(-2.2, 2.2));
      puffAt(point.clone().add(off), rand(1.6, 2.8), i < 3 ? 0xff8a3d : 0x45423e, rand(0.75, 1.35), 2.4);
    }
  }

  const eye = eyePos(new THREE.Vector3());
  const selfDist = eye.distanceTo(point);
  const lethalRadius = isGrenade ? 2.35 : 3.2;
  const outerRadius = isGrenade ? 4.6 : 5.6;
  if (selfDist <= outerRadius) {
    const pSrc = point.clone();
    pSrc.y += 0.18;
    const pDst = eye.clone();
    pDst.y -= 0.25;
    const toEye = pDst.sub(pSrc);
    const dLos = toEye.length();
    let blockedByCover = false;
    if (dLos > 0.15) {
      coverRay.set(pSrc, toEye.divideScalar(dLos));
      coverRay.far = dLos - 0.08;
      const losHits = coverRay.intersectObjects(world.state.occluders, false);
      blockedByCover = losHits.some((h) => !h.object.userData?.breakableGlass);
    }
    if (!blockedByCover && selfDist <= lethalRadius) {
      lives = 0;
      roundDamageTaken++;
      streak = 0;
      hurtT = 0.95;
      sfx.hurt();
      hapticDual(1, 0.95, 320);
      updateHUD();
      fail(isGrenade ? '¡Te mató tu propia granada al rebotar!' : '¡Te mató tu propia explosión!');
      return;
    }
    if (!blockedByCover) {
      playerHit(isGrenade ? '¡Tu propia granada te hirió!' : '¡Explosión propia demasiado cerca!');
      if (state !== 'playing') return;
    } else if (selfDist <= 1.75) {
      playerHit('¡La explosión sacudió tu cobertura!');
      if (state !== 'playing') return;
    }
  }

  const glassRad = radius * 1.15;
  let glassBroken = 0;
  const tryBreakBlastGlass = (gp) => {
    if (!gp || gp.userData?.broken) return;
    gp.getWorldPosition(V2);
    if (V2.distanceTo(point) <= glassRad) {
      const outDir = V2.clone().sub(point).normalize();
      if (shatterGlass(gp, V2, outDir, { silent: glassBroken >= 2, deferRebuild: true })) {
        glassBroken++;
      }
    }
  };
  for (const gp of world.state.glassPanes || []) tryBreakBlastGlass(gp);
  for (const gp of world.state.cityGlassPanes || []) tryBreakBlastGlass(gp);
  for (const tg of targets) tryBreakBlastGlass(tg.glassPane);
  if (glassBroken > 0) rebuildRay();

  let coverDestroyedInBlast = false;
  for (const dc of world.state.destructibleCovers || []) {
    if (!dc || dc.destroyed || !dc.mesh) continue;
    dc.mesh.getWorldPosition(V2);
    if (V2.distanceTo(point) <= radius * 0.9) {
      const res = world.damageCover(dc, isGrenade ? 48 : 85);
      spawnDebris(V2, res.destroyed ? 18 : 8);
      if (res.destroyed) coverDestroyedInBlast = true;
    }
  }
  if (coverDestroyedInBlast) rebuildRay();

  let enemiesHit = 0, civsHit = 0, aceWasHit = false;
  for (const t of targets.slice()) {
    const isPostedCover = t.state === 'cover' && t.stanceMode === 'posted_hidden';
    if (!(t.state === 'in' || t.state === 'idle' || t.state === 'aim' || t.state === 'burst' || t.state === 'reload' || isPostedCover)) continue;
    const tp = targetPos(t);
    if (tp.distanceTo(point) <= radius) {
      if (t.type === 'ace') {
        aceWasHit = true;
        damageAce(t, !isGrenade);
        continue;
      }
      t.state = 'dead';
      t.t = 0;
      if (t.glint) t.glint.visible = false;
      if (t.type === 'enemy') enemiesHit++;
      else if (t.type === 'civ') civsHit++;
    }
  }

  if (civsHit > 0) {
    lives -= civsHit;
    civMistakes += civsHit;
    score = Math.max(0, score - 220 * civsHit);
    sfx.civ();
    toast(civsHit > 1 ? `💥 ¡Onda expansiva hirió a ${civsHit} civiles!` : '💥 ¡Onda expansiva alcanzó a un civil! −1 vida', 'bad');
    if (lives <= 0) {
      kills += enemiesHit;
      updateHUD();
      fail(isGrenade ? 'La explosión de la granada alcanzó civiles' : 'La explosión de la bazooka alcanzó civiles');
      return;
    }
  }

  if (enemiesHit > 0 || aceWasHit) roundHits++;
  if (enemiesHit > 0) {
    kills += enemiesHit;
    const perKill = isGrenade ? 120 : 115;
    const pts = enemiesHit * perKill + (enemiesHit >= 2 ? (enemiesHit - 1) * 75 : 0);
    score += pts;
    sfx.hit(enemiesHit >= 2);
    if (civsHit === 0 && !aceWasHit) {
      toast(
        isGrenade
          ? (enemiesHit >= 2 ? `💣 ¡Multibaja con granada ×${enemiesHit}! +${pts}` : `💣 ¡Granada certera! +${pts}`)
          : (enemiesHit >= 2 ? `💥 ¡Multibaja ×${enemiesHit}! +${pts}` : `💥 Impacto explosivo · +${pts}`)
      );
    }
    checkVictory();
  }
  updateHUD();
}

function updateFx(dt) {
  for (let i = fxSprites.length - 1; i >= 0; i--) {
    const f = fxSprites[i];
    f.t += dt;
    const k = f.t / f.life;
    f.s.material.opacity = Math.max(0, 1 - k);
    if (f.grow > 0) {
      const z = f.size + f.grow * k;
      f.s.scale.set(z, z, 1);
    }
    if (k >= 1) {
      scene.remove(f.s);
      if (f.poolable) {
        f.s.visible = false;
        const pool = f.add ? spriteAddPool : spriteNormPool;
        if (pool.length < 24) pool.push(f.s);
        else f.s.material.dispose();
      } else {
        f.s.material.dispose();
      }
      fxSprites.splice(i, 1);
    }
  }

  for (let i = transientLines.length - 1; i >= 0; i--) {
    const tr = transientLines[i];
    tr.t += dt;
    const k = tr.t / tr.life;
    tr.ln.material.opacity = Math.max(0, 1 - k);
    if (k >= 1) {
      scene.remove(tr.ln);
      tr.ln.geometry.dispose();
      tr.ln.material.dispose();
      transientLines.splice(i, 1);
    }
  }

  if (shells.length > 0 || shellInst.userData.hadActive) {
    for (let i = shells.length - 1; i >= 0; i--) {
      const sh = shells[i];
      sh.age += dt;
      sh.v.y -= 9.8 * dt;
      sh.pos.addScaledVector(sh.v, dt);
      sh.rot.x += sh.spin.x * dt;
      sh.rot.y += sh.spin.y * dt;
      if (sh.pos.y < dolly.position.y + 0.03) {
        sh.pos.y = dolly.position.y + 0.03;
        sh.v.y *= -0.35;
        sh.v.x *= 0.6;
        sh.v.z *= 0.6;
        if (!sh.clinked) {
          sh.clinked = true;
          xrKit?.audio?.playUi?.('click', sh.pos);
        }
      }
      if (sh.age > 2.4) shells.splice(i, 1);
    }
    for (let i = 0; i < SHELL_CAP; i++) {
      if (i < shells.length) {
        const sh = shells[i];
        _fxE.set(sh.rot.x, sh.rot.y, 0);
        _fxQ.setFromEuler(_fxE);
        _fxS.set(1, 1, 1);
        _fxM.compose(sh.pos, _fxQ, _fxS);
        shellInst.setMatrixAt(i, _fxM);
      } else {
        shellInst.setMatrixAt(i, _zeroM);
      }
    }
    shellInst.instanceMatrix.needsUpdate = true;
    shellInst.userData.hadActive = shells.length > 0;
  }

  if (sparks.length > 0 || sparkInst.userData.hadActive) {
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.age += dt;
      sp.v.y -= 11.5 * dt;
      sp.pos.addScaledVector(sp.v, dt);
      if (sp.age >= sp.life) sparks.splice(i, 1);
    }
    for (let i = 0; i < SPARK_CAP; i++) {
      if (i < sparks.length) {
        const sp = sparks[i];
        const k = Math.max(0.05, 1 - sp.age / sp.life);
        _fxQ.setFromUnitVectors(V3.set(0, 0, 1), V2.copy(sp.v).normalize());
        _fxS.set(k, k, k * 1.4);
        _fxM.compose(sp.pos, _fxQ, _fxS);
        sparkInst.setMatrixAt(i, _fxM);
      } else {
        sparkInst.setMatrixAt(i, _zeroM);
      }
    }
    sparkInst.instanceMatrix.needsUpdate = true;
    sparkInst.userData.hadActive = sparks.length > 0;
  }

  for (let i = playerBullets.length - 1; i >= 0; i--) {
    const b = playerBullets[i];
    b.age += dt;
    if (b.age >= b.maxAge) {
      playerBullets.splice(i, 1);
      continue;
    }
    const subSteps = Math.max(1, Math.min(8, Math.ceil((b.vel.length() * dt) / 42)));
    const subDt = dt / subSteps;
    let alive = true;
    const visStart = b.pos.clone();

    for (let s = 0; s < subSteps && alive; s++) {
      b.vel.y -= 9.81 * subDt;
      b.vel.x += currentWindMps * 1.45 * b.windMul * subDt;
      const spdNow = b.vel.length();
      if (spdNow < 40) { alive = false; break; }
      const stepDist = spdNow * subDt;
      const stepDir = b.vel.clone().divideScalar(spdNow);
      ray.set(b.pos, stepDir);
      ray.far = stepDist + 0.08;
      const hits = ray.intersectObjects(rayList, false);
      let consumed = false;

      for (const h of hits) {
        if (h.object.userData?.breakableGlass) {
          shatterGlass(h.object, h.point, stepDir);
          b.vel.multiplyScalar(0.94);
          continue;
        }
        if (b.isMosinAp && h.object.userData?.isWindowFrame) {
          spawnSparks(h.point, 6);
          continue;
        }
        const t = h.object.userData.t;
        if (t) {
          if (b.hitSet.has(t)) continue;
          b.hitSet.add(t);
          t.lastHitDir = stepDir.clone();
          onHitTarget(t, !!h.object.userData.head, Math.round(b.traveled + h.distance), h.point, b.dmgMul);
          if (b.pierceLeft > 0) {
            b.pierceLeft--;
            b.dmgMul *= 0.85;
            continue;
          }
          b.pos.copy(h.point);
          alive = false;
          consumed = true;
          break;
        }

        if (h.face?.normal) {
          _decalNormalMat.getNormalMatrix(h.object.matrixWorld);
          _decalNorm.copy(h.face.normal).applyMatrix3(_decalNormalMat).normalize();
        } else {
          _decalNorm.copy(stepDir).negate();
        }
        const surface = classifyHitSurface(h.object);
        const decalSurf = surface === 'masonry' || surface === 'sandbag' ? 'concrete' : surface;
        spawnImpactDecal(h.point, _decalNorm, Math.round(b.traveled + h.distance), decalSurf);
        xrKit?.audio?.playImpact?.(surface === 'masonry' ? 'concrete' : surface, h.point, 0.78);
        puffAt(h.point, 0.48, surface === 'wood' ? 0xb48a5c : 0xa39d92, 0.5, 1.5);
        flashAt(h.point, 0xffd28a, 0.25, 0.05);
        spawnSparks(h.point, surface === 'metal' ? 12 : 6);

        const dc = h.object.userData?.destructibleCover;
        if (dc && !dc.destroyed) {
          const res = world.damageCover(dc, b.isLmg ? 10 : 18);
          if (res.coverMat === 'metal') spawnSparks(h.point, 12);
          else spawnDebris(h.point, res.stageChanged ? 10 : 4);
          if (res.stageChanged) {
            if (res.canCollapse) {
              if (res.stage >= 2 || res.destroyed) sfx.wallCrumble(h.point);
              if (res.destroyed) toast('💥 ¡Cobertura destrozada!');
            } else if (res.stage === 1) {
              toast(res.coverMat === 'metal' ? '⚡ Rebote en chapa metálica' : '🧱 Impacto en muro sólido (estructura intacta)');
            }
          }
          if (res.destroyed) rebuildRay();
        }

        if (h.object.userData?.isWindowFrame) {
          for (const tg of targets) {
            if (tg.glassPane && !tg.glassPane.userData?.broken && tg.glassPane.getWorldPosition(V2).distanceTo(h.point) < 1.35) {
              shatterGlass(tg.glassPane, h.point, stepDir);
            }
          }
        } else {
          for (const gp of world.state.glassPanes || []) {
            if (gp && !gp.userData?.broken && gp.getWorldPosition(V2).distanceTo(h.point) < 1.35) shatterGlass(gp, h.point, stepDir);
          }
          for (const gp of world.state.cityGlassPanes || []) {
            if (gp && !gp.userData?.broken && gp.getWorldPosition(V2).distanceTo(h.point) < 1.35) shatterGlass(gp, h.point, stepDir);
          }
        }

        if (b.isLmg) {
          let suppressedAny = false;
          for (const tg of targets) {
            if (tg.type === 'enemy' && (tg.state === 'aim' || tg.state === 'burst')) {
              if (targetPos(tg).distanceTo(h.point) < 3.2) {
                tg.t = Math.max(0, tg.t - 0.85);
                suppressedAny = true;
              }
            }
          }
          if (suppressedAny && time - lastSuppressToastT > 2.8) {
            lastSuppressToastT = time;
            toast('🔥 Fuego de supresión frenó al tirador');
          }
        }

        if ((surface === 'wood' || dc?.penetrable) && b.woodPenLeft > 0 && spdNow > 360) {
          b.woodPenLeft--;
          b.dmgMul *= 0.68;
          b.vel.multiplyScalar(0.72);
          spawnDebris(h.point, 6);
          b.pos.copy(h.point).addScaledVector(stepDir, 0.28);
          b.traveled += h.distance + 0.28;
          consumed = true;
          break;
        }
        if ((surface === 'metal' || dc?.ricochet) && b.ricochetLeft > 0 && Math.abs(stepDir.dot(_decalNorm)) < 0.38) {
          b.ricochetLeft--;
          b.dmgMul *= 0.55;
          b.vel.reflect(_decalNorm).multiplyScalar(0.58);
          sfx.whiz();
          spawnSparks(h.point, 12);
          b.pos.copy(h.point).addScaledVector(_decalNorm, 0.08);
          b.traveled += h.distance;
          consumed = true;
          break;
        }

        b.pos.copy(h.point);
        alive = false;
        consumed = true;
        break;
      }

      if (!consumed) {
        b.pos.addScaledVector(stepDir, stepDist);
        b.traveled += stepDist;
      }
      if (b.traveled > 1100) { alive = false; break; }
    }

    if (visStart.distanceToSquared(b.pos) > 0.04 && (b.traveled > 1.2 || b.age < 0.09)) {
      addStreak(visStart, b.pos, b.traceCol, b.isMosinAp ? 0.12 : 0.085);
    }
    if (!alive) playerBullets.splice(i, 1);
  }

  for (let i = rockets.length - 1; i >= 0; i--) {
    const rk = rockets[i];
    rk.age += dt;
    if (rk.guided && state === 'playing') {
      const aimOrig = renderer.xr.isPresenting ? scopeCam.getWorldPosition(V1) : camera.getWorldPosition(V1);
      const aimDir = renderer.xr.isPresenting ? scopeCam.getWorldDirection(V2) : camera.getWorldDirection(V2);
      coverRay.set(aimOrig, aimDir);
      coverRay.far = 360;
      const aimHits = coverRay.intersectObjects(rayList, false);
      let guidePt = null;
      for (const ah of aimHits) {
        if (ah.object.userData?.breakableGlass) continue;
        guidePt = ah.point;
        break;
      }
      if (!guidePt) guidePt = aimOrig.clone().addScaledVector(aimDir, 160);
      const toGuide = guidePt.clone().sub(rk.pos);
      const distG = toGuide.length();
      if (distG > 0.6) {
        toGuide.divideScalar(distG);
        const curDir = rk.vel.clone().normalize();
        if (curDir.dot(toGuide) > 0.2) {
          curDir.lerp(toGuide, Math.min(1, dt * 4.2)).normalize();
          rk.vel.copy(curDir).multiplyScalar(rk.speed || 56);
        }
      }
    } else {
      rk.vel.y -= 1.6 * dt;
    }
    const step = rk.vel.clone().multiplyScalar(dt);
    const dist = step.length();
    const dir = step.clone().normalize();
    ray.set(rk.pos, dir);
    ray.far = dist + 0.25;
    const hits = ray.intersectObjects(rayList, false);
    let solidHit = null;
    for (const h of hits) {
      if (h.object.userData?.breakableGlass) {
        shatterGlass(h.object, h.point, dir);
        puffAt(h.point.clone(), 0.65, 0xd8f3ff, 0.45, 1.8);
        continue;
      }
      solidHit = h;
      break;
    }
    if (solidHit || rk.age > 4.6) {
      const hitPt = solidHit ? solidHit.point.clone() : rk.pos.clone().add(step);
      scene.remove(rk.grp);
      rockets.splice(i, 1);
      if (state === 'playing') explodeAt(hitPt);
      continue;
    }
    rk.pos.add(step);
    rk.grp.position.copy(rk.pos);
    rk.grp.lookAt(rk.pos.clone().add(rk.vel));
    rk.smokeAcc += dt;
    if (rk.smokeAcc >= 0.025) {
      rk.smokeAcc = 0;
      puffAt(rk.pos.clone(), 0.42, rk.guided ? 0xd9cbb4 : 0xb8b2a6, 0.45, 1.4);
    }
  }

  for (let i = grenades.length - 1; i >= 0; i--) {
    const gr = grenades[i];
    gr.age += dt;
    gr.fuse -= dt;
    const blinkHz = gr.fuse < 0.8 ? 16 : 6;
    gr.led.visible = Math.sin(gr.age * blinkHz * Math.PI * 2) > 0;
    if (!gr.warnedSelf && gr.fuse < 1.6 && eyePos(V1).distanceTo(gr.pos) < 4.2) {
      gr.warnedSelf = true;
      toast('⚠️ ¡GRANADA MUY CERCA! ¡Alejate!', 'bad');
    }

    if (!gr.resting) {
      const subSteps = Math.max(dt > 0.02 ? 2 : 1, Math.min(6, Math.ceil((gr.vel.length() * dt) / 0.18)));
      const subDt = dt / subSteps;
      for (let s = 0; s < subSteps; s++) {
        gr.vel.y -= 9.81 * subDt;
        gr.vel.multiplyScalar(1 - 0.12 * subDt);
        const step = gr.vel.clone().multiplyScalar(subDt);
        const dist = step.length();
        if (dist > 1e-4) {
          const dir = step.clone().divideScalar(dist);
          ray.set(gr.pos, dir);
          ray.far = dist + 0.065;
          const hits = ray.intersectObjects(rayList, false);
          let bounced = false;
          for (const h of hits) {
            if (h.face?.normal) {
              _decalNormalMat.getNormalMatrix(h.object.matrixWorld);
              _decalNorm.copy(h.face.normal).applyMatrix3(_decalNormalMat).normalize();
            } else {
              _decalNorm.copy(dir).negate();
            }
            if (_decalNorm.dot(dir) > 0) _decalNorm.negate();
            const impactSpd = Math.abs(gr.vel.dot(_decalNorm));
            if (h.object.userData?.breakableGlass && impactSpd >= GRENADE_GLASS_BREAK_SPEED) {
              shatterGlass(h.object, h.point, dir);
              gr.vel.multiplyScalar(0.84);
              continue;
            }
            gr.pos.copy(h.point).addScaledVector(_decalNorm, 0.065);
            const vn = gr.vel.dot(_decalNorm);
            const isWall = Math.abs(_decalNorm.y) < 0.5;
            const restitution = isWall ? 0.52 : 0.38;
            if (vn < 0) {
              gr.vel.addScaledVector(_decalNorm, -vn * (1 + restitution));
              const vnNew = gr.vel.dot(_decalNorm);
              const vt = gr.vel.clone().addScaledVector(_decalNorm, -vnNew);
              gr.vel.copy(_decalNorm).multiplyScalar(vnNew).addScaledVector(vt, isWall ? 0.78 : 0.70);
            }
            gr.bounces++;
            if (impactSpd > 0.9) sfx.grenadeBounce(gr.pos, impactSpd);
            gr.spin.set(rand(-10, 10), rand(-10, 10), rand(-10, 10));
            if (gr.vel.length() < 0.45 && _decalNorm.y > 0.6) {
              gr.vel.set(0, 0, 0);
              gr.resting = true;
            }
            bounced = true;
            break;
          }
          if (!bounced) gr.pos.add(step);
        }
        // Piso del escenario o suelo urbano
        const floorH = Math.max(world.state.groundY + 0.07, findFloorY(gr.pos.x, gr.pos.z, gr.pos.y) + 0.06);
        const insideBalcony = gr.pos.x >= world.state.currentMap.bounds.minX && gr.pos.x <= world.state.currentMap.bounds.maxX
          && gr.pos.z >= world.state.currentMap.bounds.minZ && gr.pos.z <= world.state.currentMap.bounds.maxZ;
        const minY = insideBalcony ? floorH : world.state.groundY + 0.07;
        if (gr.pos.y < minY) {
          gr.pos.y = minY;
          if (gr.vel.y < -0.9) sfx.grenadeBounce(gr.pos, -gr.vel.y);
          gr.vel.y = Math.abs(gr.vel.y) * 0.38;
          gr.vel.x *= 0.70;
          gr.vel.z *= 0.70;
          if (gr.vel.length() < 0.45) {
            gr.vel.set(0, 0, 0);
            gr.resting = true;
          }
        }
      }
      gr.grp.position.copy(gr.pos);
      gr.grp.rotation.x += gr.spin.x * dt;
      gr.grp.rotation.y += gr.spin.y * dt;
      gr.grp.rotation.z += gr.spin.z * dt;
    }

    if (gr.fuse <= 0 || gr.age > 5.0) {
      const detPt = gr.pos.clone();
      scene.remove(gr.grp);
      grenades.splice(i, 1);
      if (state === 'playing') explodeAt(detPt, { radius: 5.5, isGrenade: true });
    }
  }

  if (shards.length > 0 || shardInst.userData.hadActive) {
    for (let i = shards.length - 1; i >= 0; i--) {
      const sh = shards[i];
      sh.age += dt;
      sh.v.y -= 9.8 * dt;
      sh.pos.addScaledVector(sh.v, dt);
      sh.rot.x += sh.spin.x * dt;
      sh.rot.y += sh.spin.y * dt;
      sh.rot.z += sh.spin.z * dt;
      if (sh.age >= sh.life) shards.splice(i, 1);
    }
    for (let i = 0; i < SHARD_CAP; i++) {
      if (i < shards.length) {
        const sh = shards[i];
        const fade = sh.age > sh.life * 0.65 ? Math.max(0.05, (sh.life - sh.age) / (sh.life * 0.35)) : 1;
        _fxE.set(sh.rot.x, sh.rot.y, sh.rot.z);
        _fxQ.setFromEuler(_fxE);
        _fxS.setScalar(sh.scale * fade);
        _fxM.compose(sh.pos, _fxQ, _fxS);
        shardInst.setMatrixAt(i, _fxM);
      } else {
        shardInst.setMatrixAt(i, _zeroM);
      }
    }
    shardInst.instanceMatrix.needsUpdate = true;
    shardInst.userData.hadActive = shards.length > 0;
  }

  if (debris.length > 0 || debrisInst.userData.hadActive) {
    for (let i = debris.length - 1; i >= 0; i--) {
      const db = debris[i];
      db.age += dt;
      db.v.y -= 10.5 * dt;
      db.pos.addScaledVector(db.v, dt);
      db.rot.x += db.spin.x * dt;
      db.rot.y += db.spin.y * dt;
      db.rot.z += db.spin.z * dt;
      if (db.age >= db.life) debris.splice(i, 1);
    }
    for (let i = 0; i < DEBRIS_CAP; i++) {
      if (i < debris.length) {
        const db = debris[i];
        const fade = db.age > db.life * 0.7 ? Math.max(0.05, (db.life - db.age) / (db.life * 0.3)) : 1;
        _fxE.set(db.rot.x, db.rot.y, db.rot.z);
        _fxQ.setFromEuler(_fxE);
        _fxS.setScalar(db.scale * fade);
        _fxM.compose(db.pos, _fxQ, _fxS);
        debrisInst.setMatrixAt(i, _fxM);
      } else {
        debrisInst.setMatrixAt(i, _zeroM);
      }
    }
    debrisInst.instanceMatrix.needsUpdate = true;
    debrisInst.userData.hadActive = debris.length > 0;
  }

  if (enemyTracers.length > 0 || tracerInst.userData.hadActive) {
    const liveGlass = (world.state.glassPanes || []).filter((p) => !p.userData?.broken);
    for (const t of targets) {
      if (t.glassPane && !t.glassPane.userData?.broken) liveGlass.push(t.glassPane);
    }
    for (let i = enemyTracers.length - 1; i >= 0; i--) {
      const tr = enemyTracers[i];
      const step = tr.speed * dt;
      const prevPos = tr.pos.clone();
      const nextDist = Math.min(tr.totalDist, tr.traveled + step);
      const segLen = nextDist - tr.traveled;
      tr.pos.copy(tr.muzzleOrigin).addScaledVector(tr.dir, nextDist);
      tr.traveled = nextDist;
      if (tr.glow) tr.glow.position.copy(tr.pos);
      tr.smokeAcc += dt;
      if (tr.smokeAcc >= 0.06) {
        tr.smokeAcc = 0;
        puffAt(tr.pos.clone(), 0.36, 0xd0c9bc, 0.42, 1.3);
      }

      if (!tr.isDecoy && !tr.whizzed && state === 'playing') {
        const curEye = eyePos(V1);
        const segVec = V2.copy(tr.pos).sub(prevPos);
        const segLenSq = segVec.lengthSq();
        if (segLenSq > 1e-4) {
          const tProj = THREE.MathUtils.clamp(V3.copy(curEye).sub(prevPos).dot(segVec) / segLenSq, 0, 1);
          const closestPt = prevPos.clone().addScaledVector(segVec, tProj);
          if (closestPt.distanceTo(curEye) < 1.65) {
            tr.whizzed = true;
            sfx.whiz();
            xrKit?.audio?.playWhoosh?.(closestPt, 1.35);
            triggerDirectionalThreat(tr.muzzleOrigin, false);
            suppressionT = Math.min(1.0, suppressionT + 0.45);
            if (renderer.xr.isPresenting) haptic(0.3, 28);
          }
        }
      }

      if (!tr.isDecoy && liveGlass.length > 0 && segLen > 0.02) {
        coverRay.set(prevPos, tr.dir);
        coverRay.far = segLen;
        const gHits = coverRay.intersectObjects(liveGlass, false);
        for (const gh of gHits) shatterGlass(gh.object, gh.point, tr.dir);
      }

      const blockers = mode === 'mr' ? (world.state.mrOccluders || []) : world.state.occluders;
      if (!tr.isDecoy && blockers.length > 0 && segLen > 0.02) {
        coverRay.set(prevPos, tr.dir);
        coverRay.far = segLen;
        const hits = coverRay.intersectObjects(blockers, false);
        if (hits.length > 0) {
          const hit0 = hits[0];
          const imp = hit0.point.clone();
          if (hit0.face?.normal) {
            _decalNormalMat.getNormalMatrix(hit0.object.matrixWorld);
            _decalNorm.copy(hit0.face.normal).applyMatrix3(_decalNormalMat);
          } else {
            _decalNorm.copy(tr.dir).negate();
          }
          spawnImpactDecal(imp, _decalNorm, Math.max(2, imp.distanceTo(eyePos(V1))));
          spawnSparks(imp, 10);
          flashAt(imp, 0xffd27a, 0.85, 0.16);
          puffAt(imp, 0.75, 0xb5ada0, 0.75, 2.0);
          sfx.whiz();
          const distToPlayer = imp.distanceTo(eyePos(V1));
          const dc = hit0.object.userData?.destructibleCover;
          if (dc && !dc.destroyed) {
            const campMul = distToPlayer < 4.2 ? 1.0 + Math.min(1.8, playerCampTime * 0.25) : 1.0;
            const dmg = 14 * campMul;
            const res = world.damageCover(dc, dmg);
            spawnDebris(imp, res.stageChanged ? 16 : 6);
            if (res.coverMat === 'metal') {
              spawnSparks(imp, 14);
              xrKit?.audio?.playImpact?.('metal', imp, 0.92);
            } else {
              xrKit?.audio?.playImpact?.(res.coverMat === 'wood' ? 'wood' : 'concrete', imp, 0.88);
            }
            if (res.stageChanged) {
              if (!res.canCollapse) {
                if (distToPlayer < 4.5 && res.stage === 1) {
                  toast(res.coverMat === 'metal' ? '⚡ Rebote en chapa metálica' : '🧱 Impacto en muro sólido (estructura intacta)');
                }
              } else {
                if (res.stage >= 2 || res.destroyed) sfx.wallCrumble(imp);
                if (res.stage === 1) {
                  toast('🪵 ¡Tu cobertura se está astillando! Cambiá de lugar', 'bad');
                } else if (res.stage === 2) {
                  toast('⚠️ ¡Cobertura débil por ceder!', 'bad');
                } else if (res.destroyed) {
                  puffAt(imp, 2.2, 0x7d766e, 1.2, 2.6);
                  rebuildRay();
                  toast('💥 ¡Cobertura destrozada! Quedaste expuesto', 'bad');
                }
              }
            }
          } else if (distToPlayer < 4.2) {
            toast('🛡️ ¡Cobertura bloqueó el disparo!');
          }
          if (tr.glow) {
            scene.remove(tr.glow);
            tr.glow.visible = false;
            if (spriteAddPool.length < 24) spriteAddPool.push(tr.glow);
          }
          enemyTracers.splice(i, 1);
          continue;
        }
      }

      if (tr.traveled >= tr.totalDist - 0.05) {
        if (tr.glow) {
          scene.remove(tr.glow);
          tr.glow.visible = false;
          if (spriteAddPool.length < 24) spriteAddPool.push(tr.glow);
        }
        enemyTracers.splice(i, 1);
        if (!tr.isDecoy && state === 'playing') {
          const curEye = eyePos(V1);
          const headH = getLocalHeadHeight();
          const curChest = curEye.clone();
          curChest.y -= Math.min(0.28, Math.max(0.05, headH * 0.22));
          const covered = blockers.length > 0
            && isPointBlockedFrom(tr.muzzleOrigin, curEye, blockers)
            && isPointBlockedFrom(tr.muzzleOrigin, curChest, blockers);
          const dodged = curEye.distanceTo(tr.aimTarget) > 0.62;
          if (covered || dodged) {
            sfx.whiz();
            kick = Math.max(kick, 0.004);
            toast(covered ? '🛡️ ¡Te cubriste a tiempo!' : '💨 ¡Esquivaste el disparo!');
          } else if (Math.random() < tr.chance) {
            playerHit(null, tr.muzzleOrigin);
          } else {
            sfx.whiz();
            triggerDirectionalThreat(tr.muzzleOrigin, false);
            suppressionT = Math.min(1.0, suppressionT + 0.35);
            kick = Math.max(kick, 0.005);
            toast('¡Pasó rozando! Buscá cobertura');
          }
        }
      }
    }

    for (let i = 0; i < TRACER_CAP; i++) {
      if (i < enemyTracers.length) {
        const tr = enemyTracers[i];
        _fxQ.setFromUnitVectors(V3.set(0, 0, 1), tr.dir);
        _fxS.set(1, 1, 1);
        _fxM.compose(tr.pos, _fxQ, _fxS);
        tracerInst.setMatrixAt(i, _fxM);
      } else {
        tracerInst.setMatrixAt(i, _zeroM);
      }
    }
    tracerInst.instanceMatrix.needsUpdate = true;
    tracerInst.userData.hadActive = enemyTracers.length > 0;
  }

  if (hurtT > 0) hurtT = Math.max(0, hurtT - dt);
  if (suppressionT > 0) suppressionT = Math.max(0, suppressionT - dt * 1.4);
  if (threatAlpha > 0) threatAlpha = Math.max(0, threatAlpha - dt * 0.85);
  const ho = Math.min(0.85, (hurtT / 0.6) * 0.78 + suppressionT * 0.22);
  $('hurt').style.opacity = ho.toFixed(3);
  hurtSphere.material.opacity = ho * 0.62;
  hurtSphere.visible = ho > 0.01;
  if (vrThreatMesh.visible = (renderer.xr.isPresenting && threatAlpha > 0.02 && !!activeThreatPos)) {
    const eye = eyePos(V1);
    const dx = activeThreatPos.x - eye.x;
    const dz = activeThreatPos.z - eye.z;
    const threatAz = Math.atan2(dx, -dz);
    camera.getWorldDirection(V2);
    const camAz = Math.atan2(V2.x, -V2.z);
    vrThreatMesh.rotation.z = -(threatAz - camAz);
    vrThreatMesh.material.opacity = Math.min(0.95, threatAlpha);
  }
}

/* ---------------- Locomoción + Colisiones + Escalada + Señuelo + Pulso ---------------- */
let velY = 0, climbAnim = null;
const handGrab = [null, null];
const prevCtrlLocal = [new THREE.Vector3(), new THREE.Vector3()];
let hasPrevCtrl = [false, false], twoHandCooldown = 0;

function getLocalHeadHeight() {
  if (renderer.xr.isPresenting && lastXrFrame && lastRefSpace) {
    getXrLocalHeadPose(_tmpHeadPos, null);
    return Math.max(0.22, _tmpHeadPos.y);
  }
  return Math.max(0.22, camera.position.y);
}
function getPlayerWorldXZ() {
  const ho = getHeadOffsetXZ();
  return { x: dolly.position.x + ho.x, z: dolly.position.z + ho.z };
}

const _sharedFloorRay = new THREE.Raycaster();
const _sharedFloorOrigin = new THREE.Vector3();
const _sharedDownDir = new THREE.Vector3(0, -1, 0);

function findFloorY(wx, wz, footY) {
  if (mode === 'mr') return 0;
  let best = activeSharedMap ? (activeSharedMap.floorY ?? 0) : 0;
  if (activeSharedMap?.colliderMeshes?.length) {
    _sharedFloorOrigin.set(wx, footY + 0.9, wz);
    _sharedFloorRay.set(_sharedFloorOrigin, _sharedDownDir);
    _sharedFloorRay.far = 5.0;
    const hits = _sharedFloorRay.intersectObjects(activeSharedMap.colliderMeshes, false);
    if (hits.length && hits[0].point.y <= footY + 0.5) {
      best = Math.max(best, hits[0].point.y);
    }
    return best;
  }
  for (const s of world.state.walkSurfaces) {
    if (wx >= s.minX && wx <= s.maxX && wz >= s.minZ && wz <= s.maxZ) {
      if (s.topY <= footY + 0.5 && s.topY > best) best = s.topY;
    }
  }
  return best;
}

function findNearestClimbable(wx, wz, footY) {
  if (mode === 'mr') return null;
  let best = null, bestScore = Infinity;
  for (const c of world.state.climbables) {
    const cx = Math.max(c.minX, Math.min(c.maxX, wx));
    const cz = Math.max(c.minZ, Math.min(c.maxZ, wz));
    const hd = Math.hypot(wx - cx, wz - cz);
    if (hd > 0.58) continue;
    if (c.topY > footY + 0.32 && footY >= c.baseY - 0.35) {
      const sc = hd + Math.abs(c.baseY - footY) * 0.25;
      if (sc < bestScore) {
        bestScore = sc;
        best = { c, dir: 'up' };
      }
    } else if (c.kind === 'ladder' && Math.abs(footY - c.topY) < 0.35) {
      if (hd < bestScore) {
        bestScore = hd;
        best = { c, dir: 'down' };
      }
    }
  }
  return best;
}

function startClimbArc(tx, ty, tz, label) {
  const cur = getPlayerWorldXZ();
  climbAnim = { t: 0, dur: 0.38, sx: cur.x, sy: dolly.position.y, sz: cur.z, tx, ty, tz };
  velY = 0;
  handGrab[0] = handGrab[1] = null;
  sfx.climb();
  haptic(0.75, 65);
  if (label) toast(`⬆ ${label}`);
}

function tryButtonClimb() {
  if (mode === 'mr' || state !== 'playing' || climbAnim) return false;
  const p = getPlayerWorldXZ();
  const hit = findNearestClimbable(p.x, p.z, dolly.position.y);
  if (!hit) return false;
  if (hit.dir === 'up') startClimbArc(hit.c.landX, hit.c.topY, hit.c.landZ, `Subiste: ${hit.c.label}`);
  else {
    const bx = (hit.c.minX + hit.c.maxX) * 0.5;
    const bz = (hit.c.minZ + hit.c.maxZ) * 0.5;
    startClimbArc(bx, hit.c.baseY, bz, 'Bajaste por la escalera');
  }
  return true;
}

function useDecoy() {
  if (state !== 'playing' || mode === 'mr') return false;
  const pd = world.state.playerDecoy;
  if (!pd) return false;
  if (decoyActiveT > 0) {
    toast('🪖 El casco señuelo ya está arriba');
    return false;
  }
  if (decoyCdT > 0) {
    toast(`🪖 Señuelo recargando (${Math.ceil(decoyCdT)}s)`);
    return false;
  }
  pd.raised = true;
  decoyActiveT = 4.2;
  decoyCdT = 12.0;
  sfx.step();
  haptic(0.55, 45);
  toast('🪖 ¡Casco señuelo arriba! Observá quién dispara');
  return true;
}

function resolveHeadWallCollision() {
  if (mode === 'mr' || climbAnim) return;
  const b = world.state.currentMap?.bounds;
  if (!b) return;
  const R = 0.38;
  const ho = getHeadOffsetXZ();
  let nx = Math.max(b.minX + R, Math.min(b.maxX - R, dolly.position.x + ho.x));
  let nz = Math.max(b.minZ + R, Math.min(b.maxZ - R, dolly.position.z + ho.z));
  const footY = dolly.position.y, headY = footY + getLocalHeadHeight();

  for (let pass = 0; pass < 2; pass++) {
    for (const box of world.state.solidBoxes) {
      const torsoOverlap = box.maxY > footY + 0.42 && box.minY < headY + 0.14;
      const headOverlap = box.maxY > headY - 0.18 && box.minY < headY + 0.16;
      if (!torsoOverlap && !headOverlap) continue;
      const cx = Math.max(box.minX, Math.min(box.maxX, nx));
      const cz = Math.max(box.minZ, Math.min(box.maxZ, nz));
      const ox = nx - cx, oz = nz - cz, d2 = ox * ox + oz * oz;
      if (d2 < R * R) {
        if (d2 > 1e-6) {
          const d = Math.sqrt(d2);
          nx += (ox / d) * (R - d);
          nz += (oz / d) * (R - d);
        } else {
          const dl = Math.abs(nx - box.minX), dr = Math.abs(box.maxX - nx);
          const df = Math.abs(nz - box.minZ), db = Math.abs(box.maxZ - nz);
          const m = Math.min(dl, dr, df, db);
          if (m === dl) nx = box.minX - R;
          else if (m === dr) nx = box.maxX + R;
          else if (m === df) nz = box.minZ - R;
          else nz = box.maxZ + R;
        }
      }
    }
    nx = Math.max(b.minX + R, Math.min(b.maxX - R, nx));
    nz = Math.max(b.minZ + R, Math.min(b.maxZ - R, nz));
  }
  dolly.position.x = nx - ho.x;
  dolly.position.z = nz - ho.z;
}

function movePlayerXZ(dx, dz) {
  if (mode === 'mr' || climbAnim) return;
  dolly.position.x += dx;
  dolly.position.z += dz;
  resolveHeadWallCollision();
}

function updateVerticalPhysics(dt) {
  if (mode === 'mr') return;
  twoHandCooldown = Math.max(0, twoHandCooldown - dt);

  if (climbAnim) {
    climbAnim.t += dt;
    const k = Math.min(1, climbAnim.t / climbAnim.dur);
    const e = 1 - Math.pow(1 - k, 3);
    const wx = climbAnim.sx + (climbAnim.tx - climbAnim.sx) * e;
    const wz = climbAnim.sz + (climbAnim.tz - climbAnim.sz) * e;
    const arc = Math.sin(k * Math.PI) * 0.22;
    const ho = getHeadOffsetXZ();
    dolly.position.x = wx - ho.x;
    dolly.position.z = wz - ho.z;
    dolly.position.y = climbAnim.sy + (climbAnim.ty - climbAnim.sy) * e + arc;
    if (k >= 1) {
      dolly.position.y = climbAnim.ty;
      climbAnim = null;
    }
    return;
  }
  if (handGrab[0] || handGrab[1]) return;

  const p = getPlayerWorldXZ();
  const floorY = findFloorY(p.x, p.z, dolly.position.y);
  if (floorY > dolly.position.y + 0.01) {
    dolly.position.y += Math.min(floorY - dolly.position.y, 6.5 * dt);
    velY = 0;
  } else if (dolly.position.y > floorY + 0.01) {
    velY -= 13.5 * dt;
    dolly.position.y += velY * dt;
    if (dolly.position.y <= floorY) {
      dolly.position.y = floorY;
      if (velY < -2.8) sfx.step();
      velY = 0;
    }
  } else {
    dolly.position.y = floorY;
    velY = 0;
  }
}

/* ---------------- Controles XR (Quest 3) ---------------- */
const ctrls = [0, 1].map((i) => {
  const c = renderer.xr.getController(i);
  vrTurnRig.add(c);
  c.addEventListener('connected', (e) => {
    if (e.data && e.data.hand) return;
    c.userData.src = e.data;
    c.userData.hand = e.data.handedness;
    if (!rifle.parent || rifle.parent === scene || e.data.handedness === 'right') attachRifle(c);
    placePanel();
  });
  c.addEventListener('disconnected', () => {
    c.userData.src = null;
    if (rifle.parent === c) {
      c.remove(rifle);
      rifle.visible = false;
    }
    if (vrHeldGrenade && vrHeldGrenade.ctrl === c) {
      vrHeldGrenade = null;
      heldGrenadeMesh.visible = false;
      if (heldGrenadeMesh.parent !== scene) scene.add(heldGrenadeMesh);
      hideGrenadePreview();
    }
    placePanel();
  });
  c.addEventListener('selectstart', () => onTriggerDown(c));
  c.addEventListener('selectend', () => {
    if (rifle.parent === c) triggerHeldVR = false;
    if (vrHeldGrenade && vrHeldGrenade.ctrl === c) {
      const held = vrHeldGrenade;
      vrHeldGrenade = null;
      const pos = heldGrenadeMesh.getWorldPosition(new THREE.Vector3());
      heldGrenadeMesh.visible = false;
      if (heldGrenadeObj.pinRing) heldGrenadeObj.pinRing.visible = true;
      heldGrenadeObj.led.material.color.setHex(0x6ec6ff);
      if (heldGrenadeMesh.parent !== scene) scene.add(heldGrenadeMesh);
      hideGrenadePreview();
      if (!held.pinPulled) {
        sfx.step();
        haptic(0.15, 15, c);
        toast('💣 Seguro puesto · Granada guardada (pulsá GRIP antes de soltar)');
        updateAmmoCorner(true);
        return;
      }
      const eye = eyePos(new THREE.Vector3());
      const toHand = pos.clone().sub(eye);
      const handDist = toHand.length();
      if (handDist > 0.08) {
        coverRay.set(eye, toHand.divideScalar(handDist));
        coverRay.far = handDist;
        const wallHit = coverRay.intersectObjects(rayList, false).find((h) => !h.object.userData?.breakableGlass);
        if (wallHit) {
          const nrm = wallHit.face?.normal
            ? wallHit.face.normal.clone().applyMatrix3(new THREE.Matrix3().getNormalMatrix(wallHit.object.matrixWorld)).normalize()
            : eye.clone().sub(wallHit.point).normalize();
          if (nrm.dot(pos.clone().sub(eye)) > 0) nrm.negate();
          pos.copy(wallHit.point).addScaledVector(nrm, 0.07);
        }
      }
      const throwVel = computeVrGrenadeVelocity(c, held.idx);
      throwGrenade(pos, throwVel);
      haptic(0.55, 45, c);
    }
  });
  c.addEventListener('squeezestart', () => {
    if (state === 'playing' && vrHeldGrenade) {
      pullVrGrenadePin(c);
      return;
    }
    if (mode !== 'mr') return;
    const wPos = c.getWorldPosition(new THREE.Vector3());
    const stepN = questMR.recordManualCorner(wPos, lastXrFrame, lastRefSpace);
    const st = questMR.getStats();
    world.setMrPassThroughMode(true, st.stencilActive);
    toast(stepN === 1
      ? '🪟 Esquina 1 de ventana marcada · presioná Grip en la esquina opuesta'
      : '🪟 Portal de ventana real fijado (XRAnchor)');
    sfx.cock(null);
    haptic(0.45, 30, c);
  });
  return c;
});

function attachRifle(c) {
  c.add(rifle);
  rifle.visible = true;
  placePanel();
}
function placePanel() {
  const host = ctrls.find((c) => c !== rifle.parent && c.userData.src);
  if (host) {
    host.add(panel);
    panel.position.set(0, 0.065, 0.03);
    panel.rotation.set(-1.05, 0, 0);
    panel.scale.setScalar(0.62);
  } else if (rifle.parent) {
    rifle.parent.add(panel);
    panel.position.set(-0.11, 0.05, 0.05);
    panel.rotation.set(-0.7, 0.35, 0);
    panel.scale.setScalar(0.5);
  } else {
    vrTurnRig.add(panel);
    panel.position.set(0, 1.05, -0.85);
    panel.rotation.set(-0.45, 0, 0);
    panel.scale.setScalar(1);
  }
}

function computeVrGrenadeVelocity(ctrl, idx) {
  const vHand = getCtrlVelocity(idx);
  if (vHand.length() >= 0.45) {
    const v = vHand.clone().multiplyScalar(2.6);
    if (v.length() < 2.2) v.setLength(2.2);
    if (v.length() > 34) v.setLength(34);
    return v;
  }
  const d = ctrl.getWorldDirection(new THREE.Vector3()).negate();
  d.y += 0.24;
  d.normalize();
  return d.multiplyScalar(15.5);
}

function pullVrGrenadePin(pullCtrl = null) {
  if (!vrHeldGrenade || vrHeldGrenade.pinPulled) return false;
  vrHeldGrenade.pinPulled = true;
  vrHeldGrenade.armedAt = performance.now();
  if (heldGrenadeObj.pinRing) heldGrenadeObj.pinRing.visible = false;
  heldGrenadeObj.led.material.color.setHex(0xff2b20);
  sfx.grenadePin();
  haptic(0.65, 45, vrHeldGrenade.ctrl);
  if (pullCtrl && pullCtrl !== vrHeldGrenade.ctrl) haptic(0.4, 28, pullCtrl);
  toast('🔥 ¡Seguro afuera! Soltá GATILLO para lanzar');
  updateAmmoCorner(true);
  return true;
}

function onTriggerDown(c) {
  if (xrKit?.menu?.isOpen) return;
  initAudio();
  if (state === 'scan') {
    const o = eyePos(new THREE.Vector3());
    const dir = rifle.parent === c ? scopeCam.getWorldDirection(new THREE.Vector3()) : c.getWorldDirection(new THREE.Vector3()).negate();
    const from = rifle.parent === c ? scopeCam.getWorldPosition(new THREE.Vector3()) : c.getWorldPosition(new THREE.Vector3());
    addManualSpot(o, from.addScaledVector(dir, SPOT_D).sub(o).normalize());
    sfx.hit(false);
    haptic(0.5, 40);
    return;
  }
  if (vrHelpBtn.visible && (vrHelpHover || getVrHelpHitPoint(c))) {
    triggerHeldVR = false;
    sfx.cock(null);
    haptic(0.35, 30, c);
    if (state === 'playing') openHelpVR();
    else if (state === 'help' || state === 'paused') resumeFromOverlayVR();
    return;
  }
  if (state !== 'playing') {
    if (vrHoverBtnId) {
      sfx.cock(null);
      haptic(0.25, 22, c);
      invokeVrButton(vrHoverBtnId);
    } else if (vrAction) {
      sfx.cock(null);
      vrAction();
    }
    return;
  }
  if (rifle.parent !== c) {
    const nearRifle = rifle.visible && rifle.parent && c.getWorldPosition(V1).distanceTo(rifle.getWorldPosition(V2)) < 0.34;
    if (nearRifle) {
      attachRifle(c);
      triggerHeldVR = false;
      return;
    }
    if (grenadeCount <= 0) {
      sfx.empty();
      toast('💣 Sin granadas · Revisá la mesa del Armero', 'bad');
      return;
    }
    const idx = ctrls.indexOf(c);
    vrHeldGrenade = { ctrl: c, idx: idx >= 0 ? idx : 0, pinPulled: false, armedAt: 0 };
    c.add(heldGrenadeMesh);
    heldGrenadeMesh.position.set(0, -0.01, -0.05);
    heldGrenadeMesh.visible = true;
    if (heldGrenadeObj.pinRing) heldGrenadeObj.pinRing.visible = true;
    heldGrenadeObj.led.material.color.setHex(0x6ec6ff);
    heldGrenadeObj.led.visible = true;
    sfx.step();
    haptic(0.22, 18, c);
    toast('💣 Granada en mano · Pulsá GRIP para sacar el seguro y soltá GATILLO para lanzar');
    updateAmmoCorner(true);
    return;
  }
  triggerHeldVR = true;
  fireFromVR();
}

function getCtrlVelocity(idx) {
  const hs = ctrlWorldHist[idx];
  if (!hs || hs.length < 2) return new THREE.Vector3();
  const lastH = hs[hs.length - 1];
  let firstH = hs[0];
  for (let k = hs.length - 2; k >= 0; k--) {
    if (lastH.t - hs[k].t >= 0.06) {
      firstH = hs[k];
      break;
    }
  }
  const dt = lastH.t - firstH.t;
  if (dt <= 0.002) return new THREE.Vector3();
  return new THREE.Vector3().subVectors(lastH.p, firstH.p).divideScalar(dt);
}

function fireFromVR() {
  if (!rifle.parent || !rifle.visible) return;
  shoot(scopeCam.getWorldPosition(V1).clone(), scopeCam.getWorldDirection(V2).clone(), muzzle.getWorldPosition(V3).clone());
}

function haptic(v, ms, ctrl = null) {
  try {
    const tc = ctrl || rifle.parent;
    const a = tc && tc.userData.src && tc.userData.src.gamepad && tc.userData.src.gamepad.hapticActuators;
    if (a && a[0] && a[0].pulse) {
      const p = a[0].pulse(v, ms);
      if (p && p.catch) p.catch(() => {});
    }
  } catch {}
}

function hapticDual(primaryAmp, supportAmp, ms) {
  haptic(primaryAmp, ms, rifle.parent);
  if (vrTwoHandBrace) {
    const other = ctrls.find((c) => c !== rifle.parent && c.userData.src);
    if (other) haptic(supportAmp, ms, other);
  }
}

const aLatch = {}, bLatch = {}, gripLatch = {}, stickBtnLatch = {};
const gripDownAt = [0, 0], gripUsedOther = [false, false];
const vrSmoothQ = new THREE.Quaternion();
let vrTwoHandBrace = false;
let snapTurnLatch = false;
const _ikRear = new THREE.Vector3();
const _ikFront = new THREE.Vector3();
const _ikDir = new THREE.Vector3();
const _ikFwd = new THREE.Vector3();
const _ikUp = new THREE.Vector3();
const _ikMat = new THREE.Matrix4();
const _ikTargetQ = new THREE.Quaternion();
const _ikParentInvQ = new THREE.Quaternion();
const _ikRecoilQ = new THREE.Quaternion();
const _ikRecoilEuler = new THREE.Euler(0, 0, 0, 'YXZ');

const handRifleAnchor = new THREE.Group();
scene.add(handRifleAnchor);
let handHeldGrenade = null;
const handHudPokeLatch = { left: false, right: false };
const _handTmpLocal = new THREE.Vector3();

function updateHandTrackingVR(dt, xrHands, menuOpen) {
  if (!xrHands) return;
  const usingHands = xrHands.isUsingHands();
  if (!usingHands) {
    if (rifle.parent === handRifleAnchor) {
      const fallbackCtrl = ctrls.find((c) => c.userData.src && c.userData.hand === 'right') || ctrls.find((c) => c.userData.src);
      if (fallbackCtrl) attachRifle(fallbackCtrl);
      else {
        handRifleAnchor.remove(rifle);
        rifle.visible = false;
      }
    }
    if (handHeldGrenade) {
      handHeldGrenade = null;
      heldGrenadeMesh.visible = false;
      if (heldGrenadeMesh.parent !== scene) scene.add(heldGrenadeMesh);
    }
    return;
  }

  if (menuOpen) {
    triggerHeldVR = false;
    return;
  }

  // 1. Direct index-finger poke & pinch-ray on vrHelpBtn and alertMesh (VR_BTNS)
  for (const side of ['left', 'right']) {
    const h = xrHands[side];
    if (!h?.active) {
      handHudPokeLatch[side] = false;
      continue;
    }

    // Check vrHelpBtn poke / pinch
    if (vrHelpBtn.visible) {
      _handTmpLocal.copy(h.indexTipPos);
      vrHelpBtn.worldToLocal(_handTmpLocal);
      const inHelp = Math.abs(_handTmpLocal.x) <= 0.1 && Math.abs(_handTmpLocal.y) <= 0.04;
      if (inHelp && _handTmpLocal.z > -0.04 && _handTmpLocal.z < 0.14) {
        xrHands.setPokeProximity(side, 1 - Math.max(0, _handTmpLocal.z) / 0.14);
      }
      if (inHelp && _handTmpLocal.z > -0.025 && _handTmpLocal.z < 0.025) {
        if (!handHudPokeLatch[side]) {
          handHudPokeLatch[side] = true;
          xrKit?.audio?.playUi?.('poke', h.indexTipPos);
          if (state === 'playing') openHelpVR();
          else if (state === 'help' || state === 'paused') resumeFromOverlayVR();
        }
        continue;
      }
      const helpHit = testRayHitsHelp(h.aimOrigin, h.aimDir);
      if (helpHit) {
        xrHands.setRayHit(side, h.aimOrigin.distanceTo(helpHit), helpHit);
        if (h.pinchJustStarted) {
          xrKit?.audio?.playUi?.('click', helpHit);
          if (state === 'playing') openHelpVR();
          else if (state === 'help' || state === 'paused') resumeFromOverlayVR();
          continue;
        }
      }
    }

    // Check alertMesh (VR_BTNS) poke / pinch-ray
    if (alertMesh.visible) {
      _handTmpLocal.copy(h.indexTipPos);
      alertMesh.worldToLocal(_handTmpLocal);
      const u = _handTmpLocal.x / 1.02 + 0.5;
      const v = _handTmpLocal.y / 0.72 + 0.5;
      if (u >= 0 && u <= 1 && v >= 0 && v <= 1 && _handTmpLocal.z > -0.04 && _handTmpLocal.z < 0.14) {
        xrHands.setPokeProximity(side, 1 - Math.max(0, _handTmpLocal.z) / 0.14);
        if (_handTmpLocal.z < 0.028) {
          const cx = u * 1024;
          const cy = (1 - v) * 720;
          const btn = VR_BTNS.find((b) => cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h);
          if (btn && !handHudPokeLatch[side]) {
            handHudPokeLatch[side] = true;
            xrKit?.audio?.playUi?.('poke', h.indexTipPos);
            invokeVrButton(btn.id);
          }
          continue;
        }
      }
      uiRay.set(h.aimOrigin, h.aimDir);
      uiRay.far = 4.0;
      const hits = uiRay.intersectObject(alertMesh, false);
      if (hits.length && hits[0].uv) {
        xrHands.setRayHit(side, hits[0].distance, hits[0].point);
        const cx = hits[0].uv.x * 1024;
        const cy = (1 - hits[0].uv.y) * 720;
        const btn = VR_BTNS.find((b) => cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h);
        if (btn && vrHoverBtnId !== btn.id) {
          vrHoverBtnId = btn.id;
          drawAlertVR();
        }
        if (h.pinchJustStarted) {
          xrKit?.audio?.playUi?.('click', hits[0].point);
          if (btn) invokeVrButton(btn.id);
          else if (vrAction) vrAction();
        }
        continue;
      }
    }

    handHudPokeLatch[side] = false;
  }

  if (state !== 'playing') {
    triggerHeldVR = false;
    return;
  }

  // 2. Mount rifle onto dominant tracked hand & support true 2-point IK when both hands hold the rifle!
  const domSide = xrHands.right.active ? 'right' : xrHands.left.active ? 'left' : null;
  const offSide = domSide === 'right' && xrHands.left.active ? 'left' : domSide === 'left' && xrHands.right.active ? 'right' : null;
  const domHand = domSide ? xrHands[domSide] : null;
  const offHand = offSide ? xrHands[offSide] : null;

  if (domHand) {
    if (rifle.parent !== handRifleAnchor) {
      handRifleAnchor.add(rifle);
      rifle.visible = true;
    }
    handRifleAnchor.position.copy(domHand.palmPos);
    handRifleAnchor.quaternion.copy(domHand.wristQuat);
    handRifleAnchor.updateMatrixWorld(true);

    if (offHand && isTwoHandedWeapon(W) && !handHeldGrenade && !vrHeldGrenade && !handGrab[0] && !handGrab[1]) {
      const dist = domHand.palmPos.distanceTo(offHand.palmPos);
      if (dist >= 0.15 && dist <= 0.62) {
        applyTwoPointRifleIK(domHand.palmPos, offHand.palmPos, domHand.wristQuat, dt);
      } else {
        vrTwoHandBrace = false;
        rifle.quaternion.identity();
      }
    } else {
      vrTwoHandBrace = false;
      rifle.quaternion.identity();
    }

    // Firing with dominant pinch or finger-gun gesture
    if (domHand.pinchJustStarted || domHand.fingerGunFire) {
      initAudio();
      fireFromVR();
    }
    triggerHeldVR = Boolean(domHand.pinching && !domHand.gripping);
  }

  // 3. Off-hand / Armory / Reload / Grenades via bare hands
  for (const side of ['left', 'right']) {
    const h = xrHands[side];
    if (!h?.active) continue;

    if (h.gripJustStarted) {
      const slot = getNearestArmorySlot();
      if (slot && h.palmPos.distanceTo(slot.worldPos) < 0.55) {
        swapWithArmorySlot(slot.slotIdx);
        xrKit?.audio?.playUi?.('confirm', h.palmPos);
        continue;
      }
      if (side === offSide && rifle.visible && h.palmPos.distanceTo(rifle.getWorldPosition(V2)) < 0.30) {
        reload();
        xrKit?.audio?.playUi?.('click', h.palmPos);
        continue;
      }
    }
  }

  // Off-hand middle-pinch holds & throws armed grenade with real hand velocity
  if (offHand) {
    if (offHand.middlePinch && !handHeldGrenade && grenadeCount > 0) {
      handHeldGrenade = { side: offSide };
      scene.add(heldGrenadeMesh);
      heldGrenadeMesh.visible = true;
      if (heldGrenadeObj.pinRing) heldGrenadeObj.pinRing.visible = false;
      heldGrenadeObj.led.material.color.setHex(0xff2b20);
      sfx.grenadePin();
      toast('🔥 ¡Granada armada! Soltá para lanzar');
    } else if (handHeldGrenade && handHeldGrenade.side === offSide) {
      if (offHand.middlePinch) {
        heldGrenadeMesh.position.copy(offHand.palmPos);
        heldGrenadeMesh.quaternion.copy(offHand.palmQuat);
        const vThrow = offHand.getThrowVelocity().multiplyScalar(1.8);
        if (vThrow.length() < 3) {
          vThrow.copy(offHand.aimDir).multiplyScalar(14);
          vThrow.y += 2.5;
        }
        updateGrenadePreview(offHand.palmPos, vThrow, true);
      } else {
        heldGrenadeMesh.visible = false;
        hideGrenadePreview();
        const vThrow = offHand.getThrowVelocity().multiplyScalar(2.1);
        if (vThrow.length() < 3) {
          vThrow.copy(offHand.aimDir).multiplyScalar(15);
          vThrow.y += 2.8;
        }
        throwGrenade(offHand.palmPos.clone(), vThrow.clampLength(2.2, 34));
        handHeldGrenade = null;
      }
    }
  } else if (handHeldGrenade) {
    heldGrenadeMesh.visible = false;
    hideGrenadePreview();
    handHeldGrenade = null;
  }
}

const isTwoHandedWeapon = (w) => Boolean(w && !w.oneHanded);

function applyTwoPointRifleIK(rearPos, frontPos, upSourceQuat, dt) {
  if (!rifle.parent) return false;
  _ikDir.subVectors(frontPos, rearPos);
  const dist = _ikDir.length();
  if (dist < 0.08) return false;
  _ikDir.divideScalar(dist);
  _ikFwd.set(0, 0, -1).applyQuaternion(upSourceQuat).normalize();
  const fwdDot = _ikFwd.dot(_ikDir);
  if (fwdDot < (vrTwoHandBrace ? 0.28 : 0.42)) {
    vrTwoHandBrace = false;
    rifle.quaternion.identity();
    return false;
  }
  _ikUp.set(0, 1, 0).applyQuaternion(upSourceQuat).normalize();
  // lookAt places -Z from eye toward target
  _ikMat.lookAt(rearPos, frontPos, _ikUp);
  _ikTargetQ.setFromRotationMatrix(_ikMat);
  if (!vrTwoHandBrace) {
    vrSmoothQ.copy(_ikTargetQ);
    vrTwoHandBrace = true;
  } else {
    const eyeD = lens.getWorldPosition(V3).distanceTo(eyePos(V1));
    const cheekWeld = eyeD < 0.24;
    vrSmoothQ.slerp(_ikTargetQ, Math.min(1, dt * (cheekWeld ? 16 : 22)));
  }
  rifle.parent.getWorldQuaternion(_ikParentInvQ).invert();
  rifle.quaternion.copy(_ikParentInvQ).multiply(vrSmoothQ);
  return true;
}

function pollGamepads(dt) {
  const s = renderer.xr.getSession();
  if (!s) return;
  if (sharedMapApi?.updateSharedMapCalibrationVR(s, dt, { camera })) {
    return;
  }
  if (xrKit?.menu?.isOpen) return;
  let calibMoved = false, moveX = 0, moveY = 0, lookX = 0, lookY = 0, rightStickRotating = false;
  const nextA = { left: false, right: false, none: false };
  const nextB = { left: false, right: false, none: false };
  const nextStick = { left: false, right: false, none: false };
  const nextGrip = { left: false, right: false, none: false };

  for (const src of s.inputSources) {
    if (src.hand) continue;
    const gp = src.gamepad;
    if (!gp) continue;
    const h = src.handedness || 'none';
    const x = gp.axes.length >= 4 ? gp.axes[2] : gp.axes[0] || 0;
    const y = gp.axes.length >= 4 ? gp.axes[3] : gp.axes[1] || 0;
    const gripHeld = !!(gp.buttons[1] && gp.buttons[1].pressed);

    if (mode === 'vr' && state === 'playing') {
      if (h === 'right') {
        if (gripHeld) {
          if (Math.abs(y) > 0.22) {
            setScopeZoom(scopeZoomFactor - y * dt * 1.25);
            const rIdx = ctrls.findIndex((c) => c.userData.src === src);
            if (rIdx >= 0) gripUsedOther[rIdx] = true;
          }
        } else {
          if (Math.abs(x) > 0.10) lookX += x;
          if (Math.abs(y) > 0.10) lookY += y;
        }
      } else {
        moveX += x;
        moveY += y;
      }
    } else if (mode === 'mr' && state === 'scan' && h === 'left' && (Math.abs(x) > 0.2 || Math.abs(y) > 0.2)) {
      calib.yaw -= x * dt * 8;
      calib.pitch -= y * dt * 8;
      calibMoved = true;
    }

    if (gp.buttons[4] && gp.buttons[4].pressed) nextA[h] = true;
    if (gp.buttons[5] && gp.buttons[5].pressed) nextB[h] = true;
    if (gp.buttons[3] && gp.buttons[3].pressed) nextStick[h] = true;
    if (gripHeld) nextGrip[h] = true;
  }

  for (const h of ['left', 'right', 'none']) {
    if (nextA[h] && !aLatch[h]) onButton('a', h);
    if (nextB[h] && !bLatch[h]) onButton('b', h);
    if (nextStick[h] && !stickBtnLatch[h] && state === 'playing') {
      if (h === 'right' && nextGrip[h]) {
        const rIdx = ctrls.findIndex((c) => c.userData.hand === 'right');
        if (rIdx >= 0) gripUsedOther[rIdx] = true;
        setHudVisible(!hudVisible);
        toast(hudVisible ? '👁️ HUD táctico visible' : '👁️ HUD táctico oculto');
      } else if (h === 'left' && Math.hypot(moveX, moveY) > 0.25) {
        if (!breathExhausted) {
          vrSprintActive = !vrSprintActive;
          toast(vrSprintActive ? '🏃 Corriendo' : '🚶 Caminando');
        }
      } else if (!tryButtonClimb()) {
        useDecoy();
      }
    }
    aLatch[h] = nextA[h];
    bLatch[h] = nextB[h];
    stickBtnLatch[h] = nextStick[h];
  }

  const effLookY = Math.abs(lookX) > 0.45 && Math.abs(lookY) < 0.28 ? 0 : lookY;
  const sx = shapeLookAxis(lookX);
  const sy = shapeLookAxis(effLookY);
  const xrPrefs = xrKit?.getXRPrefs?.() || null;
  if (mode === 'vr' && state === 'playing' && (sx !== 0 || sy !== 0)) {
    rightStickRotating = true;
    const eyeClose = scopeRenderedActive && rifle.visible && lens.getWorldPosition(V3).distanceTo(eyePos(V1)) < 0.22;
    const fineScale = eyeClose && Math.hypot(lookX, effLookY) < 0.55 ? 0.68 : 1.0;
    const mul = vrTurnMul * fineScale;
    const prevOff = getHeadOffsetXZ(vrYaw);
    if (xrPrefs?.turnMode === 'snap') {
      if (Math.abs(lookX) > 0.62) {
        if (!snapTurnLatch) {
          const snapRad = ((lookX > 0 ? -1 : 1) * (xrPrefs.snapAngleDeg || 30) * Math.PI) / 180;
          vrYaw += snapRad;
          snapTurnLatch = true;
        }
      } else if (Math.abs(lookX) < 0.32) {
        snapTurnLatch = false;
      }
    } else {
      vrYaw -= sx * 2.7 * mul * dt;
      vrPitch = THREE.MathUtils.clamp(vrPitch - sy * 1.9 * mul * dt, -1.12, 1.12);
    }
    const nextOff = getHeadOffsetXZ(vrYaw);
    dolly.position.x += prevOff.x - nextOff.x;
    dolly.position.z += prevOff.z - nextOff.z;
    syncVrTurnRig();
    dolly.updateMatrixWorld(true);
  } else {
    snapTurnLatch = false;
  }

  let moveMag = 0;
  const rawMoveMag = Math.hypot(moveX, moveY);
  const moveDeadzone = 0.14;
  if (mode === 'vr' && state === 'playing' && rawMoveMag > moveDeadzone && !handGrab[0] && !handGrab[1]) {
    const u = Math.min(1, (rawMoveMag - moveDeadzone) / (1 - moveDeadzone));
    const mag = 0.5 * u + 0.5 * u * u;
    const nx = moveX / rawMoveMag;
    const ny = moveY / rawMoveMag;
    moveMag = mag;
    const headH = getLocalHeadHeight();
    const canSprint = vrSprintActive && headH >= 1.15 && !breathExhausted && !scopeRenderedActive;
    if (vrSprintActive && (mag < 0.18 || breathExhausted)) vrSprintActive = false;
    const baseSpd = (headH < 0.62 ? 1.85 : headH < 1.15 ? 2.55 : 3.25) * (W.moveMul || 1.0) * (xrPrefs?.moveSpeed || 1.0);
    const spdPerSec = baseSpd * (canSprint ? 1.62 : 1.0);
    playerMoveSpeed = spdPerSec * mag;
    const spd = spdPerSec * mag * dt;
    const fwd = camera.getWorldDirection(new THREE.Vector3());
    fwd.y = 0;
    if (fwd.lengthSq() < 0.001) fwd.set(0, 0, -1);
    else fwd.normalize();
    const rgt = new THREE.Vector3(-fwd.z, 0, fwd.x);
    movePlayerXZ((rgt.x * nx - fwd.x * ny) * spd, (rgt.z * nx - fwd.z * ny) * spd);
  } else if (mode === 'vr') {
    vrSprintActive = false;
    playerMoveSpeed = 0;
  }

  const locoMotion01 = Math.max(moveMag * (vrSprintActive ? 1.0 : 0.72), rightStickRotating ? 0.8 : 0);
  xrKit?.vignette?.update?.(dt, locoMotion01);

  const otherCtrl = ctrls.find((c) => c !== rifle.parent && c.userData.src);
  if (rifle.parent && rifle.parent !== handRifleAnchor && otherCtrl && isTwoHandedWeapon(W) && !vrHeldGrenade && !handHeldGrenade && !handGrab[0] && !handGrab[1]) {
    rifle.parent.getWorldPosition(_ikRear);
    otherCtrl.getWorldPosition(_ikFront);
    const braceDist = _ikRear.distanceTo(_ikFront);
    if (braceDist >= 0.12 && braceDist <= 0.56) {
      rifle.parent.getWorldQuaternion(Q1);
      applyTwoPointRifleIK(_ikRear, _ikFront, Q1, dt);
    } else {
      vrTwoHandBrace = false;
      rifle.quaternion.identity();
    }
  } else if (rifle.parent !== handRifleAnchor) {
    vrTwoHandBrace = false;
    rifle.quaternion.identity();
  }

  if (mode === 'vr' && state === 'playing' && !climbAnim) {
    const p = getPlayerWorldXZ();
    const nearClimb = findNearestClimbable(p.x, p.z, dolly.position.y);
    const localVelY = [0, 0];

    for (let i = 0; i < 2; i++) {
      const c = ctrls[i], gp = c.userData.src && c.userData.src.gamepad;
      const cw = c.getWorldPosition(new THREE.Vector3());
      const nowSec = performance.now() * 0.001;
      if (c.userData.src) {
        ctrlWorldHist[i].push({ p: cw.clone(), t: nowSec });
        while (ctrlWorldHist[i].length > 10) ctrlWorldHist[i].shift();
      } else {
        ctrlWorldHist[i].length = 0;
      }
      const cl = cw.clone().sub(dolly.position);
      if (hasPrevCtrl[i] && dt > 0.001) localVelY[i] = (cl.y - prevCtrlLocal[i].y) / dt;
      prevCtrlLocal[i].copy(cl);
      hasPrevCtrl[i] = !!c.userData.src;

      const grip = !!(gp && gp.buttons[1] && gp.buttons[1].pressed);
      const handClimb = findNearestClimbable(cw.x, cw.z, dolly.position.y) || nearClimb;

      if (grip && !gripLatch[i]) {
        gripDownAt[i] = performance.now();
        gripUsedOther[i] = false;
        if (vrHeldGrenade) {
          gripUsedOther[i] = true;
          pullVrGrenadePin(c);
        }
        if (!gripUsedOther[i] && isCampaignArmoryActive() && armorySlots.length) {
          let grabSlot = null;
          for (const sl of armorySlots) {
            if (!sl?.mesh) continue;
            sl.mesh.getWorldPosition(sl.worldPos);
            if (cw.distanceTo(sl.worldPos) < 0.55) {
              grabSlot = sl;
              break;
            }
          }
          if (grabSlot) {
            gripUsedOther[i] = true;
            swapWithArmorySlot(grabSlot.slotIdx);
          }
        }
        if (!gripUsedOther[i] && c !== rifle.parent && rifle.visible && !reloading && ammo < W.mag && cw.distanceTo(rifle.getWorldPosition(V3)) < 0.24 && !(handClimb && handClimb.dir === 'up')) {
          gripUsedOther[i] = true;
          haptic(0.45, 35, c);
          reload();
        }
      }

      if (grip && !gripLatch[i] && handClimb && handClimb.dir === 'up') {
        handGrab[i] = { anchorWorldY: cw.y, c: handClimb.c };
        gripUsedOther[i] = true;
        haptic(0.6, 35, c);
        sfx.step();
      } else if (!grip && gripLatch[i] && handGrab[i]) {
        const gc = handGrab[i].c;
        handGrab[i] = null;
        if (dolly.position.y >= gc.topY - 0.55) startClimbArc(gc.landX, gc.topY, gc.landZ, `Subiste: ${gc.label}`);
      } else if (!grip && gripLatch[i] && !gripUsedOther[i] && !handGrab[i] && !vrHeldGrenade && performance.now() - gripDownAt[i] < 300) {
        triggerWeaponSpecial();
      }
      gripLatch[i] = grip;
    }

    let liftSum = 0, liftN = 0, activeClimb = null;
    for (let i = 0; i < 2; i++) {
      if (handGrab[i]) {
        liftSum += handGrab[i].anchorWorldY - prevCtrlLocal[i].y;
        liftN++;
        activeClimb = handGrab[i].c;
      }
    }
    if (liftN > 0 && activeClimb) {
      const targetFootY = Math.max(activeClimb.baseY, Math.min(activeClimb.topY + 0.1, liftSum / liftN));
      dolly.position.y = targetFootY;
      if (targetFootY >= activeClimb.topY - 0.12) startClimbArc(activeClimb.landX, activeClimb.topY, activeClimb.landZ, `Subiste: ${activeClimb.label}`);
    }

    if (!climbAnim && !rightStickRotating && twoHandCooldown <= 0 && nearClimb && nearClimb.dir === 'up' && hasPrevCtrl[0] && hasPrevCtrl[1]) {
      const h0 = prevCtrlLocal[0].y, h1 = prevCtrlLocal[1].y;
      if (h0 > 0.35 && h0 < 1.65 && h1 > 0.35 && h1 < 1.65 && localVelY[0] < -0.62 && localVelY[1] < -0.62) {
        twoHandCooldown = 0.65;
        haptic(0.85, 70, ctrls[0]);
        haptic(0.85, 70, ctrls[1]);
        startClimbArc(nearClimb.c.landX, nearClimb.c.topY, nearClimb.c.landZ, `Impulso: ${nearClimb.c.label}`);
      }
    }
  }

  if (calibMoved) updateAllSpots();
}

function cycleWeapon() {
  if (state === 'playing' && isCampaignArmoryActive()) {
    const slot = getNearestArmorySlot();
    if (slot) {
      swapWithArmorySlot(slot.slotIdx);
    } else {
      sfx.empty();
      toast('📦 Acercate al Armero táctico (en el refugio) para cambiar de arma');
    }
    return;
  }
  const avail = WEAPONS.map((_, i) => i).filter(isWeaponUnlocked);
  if (avail.length <= 1) {
    toast('Superá niveles u Operaciones Especiales para desbloquear armas');
    return;
  }
  const curPos = avail.indexOf(weaponIdx);
  weaponIdx = avail[(curPos + 1) % avail.length];
  W = WEAPONS[weaponIdx];
  store.set('vr.weapon', W.id);
  reloading = false;
  ammo = W.mag;
  reserveAmmo = W.reserve ?? W.mag * 2;
  fireCd = 0.18;
  weaponState.carbineBurstLeft = 0;
  weaponState.m28Focus = false;
  weaponState.m40Focus = false;
  weaponState.perfectReloadBonus = false;
  applyWeaponVisuals();
  sfx.cock(null);
  toast(`${W.icon} ${W.name} · ${getWeaponSpecBadge(W)}`);
  updateHUD();
  updateAmmoCorner(true);
}

function cycleMapOrOp() {
  if (gameMode === 'ops') {
    opIdx = (opIdx + 1) % SPECIAL_OPS.length;
    store.set('vr.opIdx', opIdx);
    prepareCurrentContext();
    vrBadge = activeOp.era.toUpperCase();
    vrTitle = activeOp.name.toUpperCase();
    vrLines = [activeOp.sideLabel, activeOp.subtitle];
    toast(`${activeOp.icon} ${activeOp.name} (${activeOp.sideShort})`);
  } else {
    mapIdx = (mapIdx + 1) % MAPS.length;
    store.set('vr.map', MAPS[mapIdx].id);
    prepareCurrentContext();
    toast(`${MAPS[mapIdx].icon} ${MAPS[mapIdx].name}`);
  }
  drawPanel();
  drawAlertVR();
}

function openHelpVR() {
  if (overlayToggleCd > 0) return;
  overlayToggleCd = 0.25;
  state = 'help';
  triggerHeldVR = false;
  vrBadge = activeOp ? activeOp.name.toUpperCase() : `NV ${levelIdx + 1} · ${getMapDef(activeMapId).name.toUpperCase()}`;
  vrTitle = 'AYUDA Y CONTROLES';
  vrLines = [];
  vrUnlockMsg = '';
  vrPrompt = 'volver al juego';
  vrIsFail = false;
  vrAction = resumeFromOverlayVR;
  alertSnapNext = true;
  syncHudVisibility();
  drawVrHelpBtn();
  drawAlertVR();
}

function resumeFromOverlayVR() {
  if (overlayToggleCd > 0) return;
  overlayToggleCd = 0.25;
  state = 'playing';
  triggerHeldVR = false;
  alertMesh.visible = false;
  vrLaserLine.visible = false;
  vrLaserDot.visible = false;
  syncHudVisibility();
  drawVrHelpBtn();
}

function onButton(k, hand = 'right') {
  initAudio();
  if (hand === 'left' && k === 'b') {
    if (state === 'playing') {
      openHelpVR();
      return;
    }
    if (state === 'paused' || state === 'help') {
      resumeFromOverlayVR();
      return;
    }
    const s = renderer.xr.getSession();
    if (s) s.end().catch(() => {});
    return;
  }
  if (state === 'playing') {
    if (hand === 'left' && k === 'a') {
      if (!tryButtonClimb() && (reloading || ammo < W.mag)) reload();
      return;
    }
    if (hand === 'right' && k === 'b') {
      cycleWeapon();
      return;
    }
    if (reloading || ammo < W.mag) reload();
    return;
  }
  if (state === 'scan') {
    if (k === 'a') finishScan();
    else {
      clearSpots();
      toast('Ventanas borradas');
      drawPanel();
    }
    return;
  }
  if (state === 'done' || state === 'failed' || state === 'menu') {
    if (k === 'a') {
      cycleWeapon();
      drawAlertVR();
      return;
    }
    if (k === 'b') {
      if (mode === 'mr') startScan(false);
      else cycleMapOrOp();
    }
  }
}

/* ---------------- Audio WebAudio ---------------- */
let actx = null, master, musicGain, sfxGain, noiseBuf, musicOn = store.get('vr.music', true);
const opAudio = createOpSoundscapeManager();
function initAudio() {
  if (!actx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    actx = new AC();
    master = actx.createGain();
    master.gain.value = 0.85;
    master.connect(actx.destination);
    musicGain = actx.createGain();
    musicGain.gain.value = musicOn ? 0.3 : 0;
    musicGain.connect(master);
    sfxGain = actx.createGain();
    sfxGain.gain.value = 1;
    sfxGain.connect(master);
    noiseBuf = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    opAudio.attach(actx, master);
    opAudio.setSubtitleCallback((who, txt, durMs) => {
      if (state === 'playing') showRadioLine(who, txt, durMs);
    });
    music.start();
  }
  if (actx.state === 'suspended') {
    actx.resume()
      .then(() => {
        if (musicGain) musicGain.gain.setValueAtTime(musicOn ? 0.3 : 0, actx.currentTime);
        music.resync();
      })
      .catch(() => {});
  } else if (musicGain) {
    musicGain.gain.setValueAtTime(musicOn ? 0.3 : 0, actx.currentTime);
  }
}
window.addEventListener('pointerdown', () => initAudio(), { passive: true });

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function gn(dest) {
  const g = actx.createGain();
  g.gain.value = 0;
  g.connect(dest);
  return g;
}
function env(g, t, a, peak, d) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
function osc(type, f, t, dur, dest) {
  const o = actx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.connect(dest);
  o.start(t);
  o.stop(t + dur + 0.05);
  return o;
}
function noise(t, dur, dest) {
  const s = actx.createBufferSource();
  s.buffer = noiseBuf;
  s.connect(dest);
  s.start(t, Math.random() * 0.8, dur + 0.05);
  return s;
}
function filt(type, f, q, dest) {
  const b = actx.createBiquadFilter();
  b.type = type;
  b.frequency.value = f;
  if (q) b.Q.value = q;
  b.connect(dest);
  return b;
}

const STEP = 60 / 94 / 4;
const CHORDS = [[57, 60, 64], [57, 60, 64], [53, 57, 60], [52, 56, 59]];
const music = {
  timer: null, next: 0, step: 0, intensity: 0, theme: 'default',
  start() {
    if (this.timer) return;
    this.next = actx.currentTime + 0.1;
    this.timer = setInterval(() => this.tick(), 25);
  },
  resync() {
    if (!actx) return;
    this.next = actx.currentTime + 0.06;
  },
  tick() {
    if (!actx || actx.state !== 'running') return;
    if (actx.currentTime - this.next > 0.4) this.next = actx.currentTime + 0.05;
    let guard = 0;
    while (this.next < actx.currentTime + 0.12 && guard++ < 8) {
      this.play(this.step, this.next);
      this.next += STEP;
      this.step = (this.step + 1) % 64;
    }
  },
  play(s, t) {
    const chords = OP_MUSIC_CHORDS[this.theme] || CHORDS;
    const ch = chords[Math.floor(s / 16)], i = s % 16, I = this.intensity;
    if (i === 0) {
      const g = gn(filt('lowpass', 900, 0, musicGain)), d = STEP * 16;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.042, t + 0.8);
      g.gain.setValueAtTime(0.042, t + d - 0.6);
      g.gain.linearRampToValueAtTime(0.0001, t + d);
      for (const n of ch) {
        for (const det of [-8, 8]) {
          const o = osc('sawtooth', mtof(n), t, d, g);
          o.detune.value = det;
        }
      }
    }
    if (i === 0 || i === 8 || (I >= 3 && i === 11)) {
      const g = gn(musicGain);
      env(g, t, 0.003, I === 0 ? 0.42 : 0.86, 0.28);
      const o = osc('sine', 130, t, 0.32, g);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    }
    if (I >= 1 && (i === 4 || i === 12)) {
      const g = gn(musicGain);
      env(g, t, 0.002, 0.12, 0.07);
      noise(t, 0.1, filt('bandpass', 1800, 3, g));
    }
    if (i % 2 === 0) {
      const g = gn(musicGain);
      env(g, t, 0.001, I === 0 ? 0.03 : 0.055, 0.035);
      noise(t, 0.05, filt('highpass', 7000, 0, g));
    }
    if ([0, 3, 6, 8, 11, 14].includes(i)) {
      const d = STEP * 1.6, g = gn(musicGain);
      env(g, t, 0.01, 0.25, d);
      osc('sawtooth', mtof(ch[0] - 12 + (i === 11 ? 12 : 0)), t, d + 0.02, filt('lowpass', 380, 3, g));
    }
    if (I >= 2 && i % 4 === 2) {
      const g = gn(musicGain);
      env(g, t, 0.002, 0.065, 0.35);
      osc('triangle', mtof(ch[(i >> 2) % 3] + 12), t, 0.4, g);
    }
  }
};

function out(pos) {
  if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.y) || !Number.isFinite(pos.z)) return sfxGain;
  const p = actx.createPanner();
  p.panningModel = 'HRTF';
  p.distanceModel = 'inverse';
  p.refDistance = 15;
  p.rolloffFactor = 0.5;
  p.maxDistance = 2000;
  if (p.positionX) {
    p.positionX.value = pos.x;
    p.positionY.value = pos.y;
    p.positionZ.value = pos.z;
  } else p.setPosition(pos.x, pos.y, pos.z);
  p.connect(sfxGain);
  return p;
}

const sfx = {
  shot(w) {
    if (!actx) return;
    const t = actx.currentTime;
    if (w.silenced) {
      const bp = filt('bandpass', 1800, 2.2, sfxGain);
      bp.frequency.exponentialRampToValueAtTime(520, t + 0.12);
      const g1 = gn(bp);
      env(g1, t, 0.001, 0.55, 0.12);
      noise(t, 0.15, g1);
      const g2 = gn(sfxGain);
      env(g2, t, 0.001, 0.35, 0.08);
      osc('triangle', 165, t, 0.1, g2);
      return;
    }
    if (w.id === 'bazooka') {
      const bp = filt('bandpass', 650, 1.2, sfxGain);
      bp.frequency.exponentialRampToValueAtTime(220, t + 0.55);
      const g1 = gn(bp);
      env(g1, t, 0.01, 1.1, 0.58);
      noise(t, 0.62, g1);
      const g2 = gn(sfxGain);
      env(g2, t, 0.004, 0.85, 0.32);
      const o = osc('sawtooth', 140, t, 0.35, g2);
      o.frequency.exponentialRampToValueAtTime(48, t + 0.3);
      return;
    }
    const dur = w.id === 'lmg' ? 0.22 : w.id === 'carbine' ? 0.26 : 0.52;
    const fStart = w.id === 'lmg' ? 3800 : w.id === 'carbine' ? 4400 : 5200;
    const lp = filt('lowpass', fStart, 0, sfxGain);
    lp.frequency.exponentialRampToValueAtTime(320, t + dur * 0.75);
    const g1 = gn(lp);
    env(g1, t, 0.001, w.id === 'lmg' ? 0.72 : 1.0, dur);
    noise(t, dur + 0.04, g1);
    const g2 = gn(sfxGain);
    env(g2, t, 0.002, 0.82, dur * 0.7);
    const o = osc('sine', w.id === 'lmg' ? 115 : 92, t, dur * 0.75, g2);
    o.frequency.exponentialRampToValueAtTime(38, t + dur * 0.65);
  },
  clang(pos) {
    if (!actx) return;
    const t = actx.currentTime, o = out(pos);
    const g = gn(o);
    env(g, t, 0.001, 0.65, 0.38);
    osc('triangle', 1480, t, 0.35, g);
    osc('sine', 2310, t, 0.28, g);
  },
  thunder() {
    if (!actx) return;
    const t = actx.currentTime, lp = filt('lowpass', 240, 0.6, sfxGain);
    lp.frequency.exponentialRampToValueAtTime(55, t + 1.8);
    const g = gn(lp);
    env(g, t + 0.15, 0.08, 0.52, 1.7);
    noise(t + 0.15, 1.85, g);
  },
  heartbeat() {
    if (!actx) return;
    const t = actx.currentTime;
    [0, 0.18].forEach((dt, k) => {
      const g = gn(sfxGain);
      env(g, t + dt, 0.01, k ? 0.16 : 0.22, 0.14);
      osc('sine', k ? 52 : 62, t + dt, 0.15, g);
    });
  },
  explosion(pos) {
    if (!actx) return;
    const t = actx.currentTime, o = out(pos);
    const lp = filt('lowpass', 720, 0.8, o);
    lp.frequency.exponentialRampToValueAtTime(65, t + 1.35);
    const g1 = gn(lp);
    env(g1, t, 0.004, 1.5, 1.4);
    noise(t, 1.5, g1);
    const g2 = gn(o);
    env(g2, t, 0.003, 1.2, 0.75);
    const os = osc('sine', 88, t, 0.8, g2);
    os.frequency.exponentialRampToValueAtTime(24, t + 0.72);
  },
  distant(pos) {
    if (!actx) return;
    const t = actx.currentTime, o = out(pos);
    const g = gn(filt('lowpass', 950, 0, o));
    env(g, t, 0.002, 1, 0.68);
    noise(t, 0.72, g);
    const g2 = gn(o);
    env(g2, t, 0.002, 0.62, 0.3);
    osc('sine', 72, t, 0.35, g2);
  },
  cock(pos) {
    if (!actx) return;
    const t = actx.currentTime, o = out(pos);
    [0, 0.14].forEach((dt, k) => {
      const g = gn(filt('bandpass', k ? 2600 : 1900, 2, o));
      env(g, t + dt, 0.001, 0.75, 0.035);
      noise(t + dt, 0.06, g);
    });
  },
  hit(head) {
    if (!actx) return;
    const t = actx.currentTime;
    const g = gn(sfxGain);
    env(g, t, 0.002, 0.24, 0.14);
    osc('sine', 1320, t, 0.18, g);
    if (head) {
      const g2 = gn(sfxGain);
      env(g2, t + 0.07, 0.002, 0.24, 0.2);
      osc('sine', 1980, t + 0.07, 0.25, g2);
    }
  },
  civ() {
    if (!actx) return;
    const t = actx.currentTime, g = gn(filt('lowpass', 1200, 0, sfxGain));
    env(g, t, 0.01, 0.34, 0.5);
    const o = osc('sawtooth', 420, t, 0.55, g);
    o.frequency.exponentialRampToValueAtTime(140, t + 0.45);
  },
  hurt() {
    if (!actx) return;
    const t = actx.currentTime, g = gn(sfxGain);
    env(g, t, 0.005, 0.92, 0.42);
    osc('sine', 70, t, 0.45, g);
    const g2 = gn(filt('lowpass', 420, 0, sfxGain));
    env(g2, t, 0.002, 0.62, 0.3);
    noise(t, 0.35, g2);
  },
  whiz() {
    if (!actx) return;
    const t = actx.currentTime, bp = filt('bandpass', 3100, 4, sfxGain);
    bp.frequency.exponentialRampToValueAtTime(700, t + 0.24);
    const g = gn(bp);
    env(g, t, 0.015, 0.62, 0.24);
    noise(t, 0.28, g);
  },
  climb() {
    if (!actx) return;
    const t = actx.currentTime;
    [0, 0.12].forEach((dt, i) => {
      const g = gn(filt('bandpass', i ? 950 : 620, 1.8, sfxGain));
      env(g, t + dt, 0.004, 0.45, 0.1);
      noise(t + dt, 0.12, g);
    });
  },
  step() {
    if (!actx) return;
    const t = actx.currentTime, g = gn(filt('lowpass', 480, 1, sfxGain));
    env(g, t, 0.002, 0.35, 0.08);
    noise(t, 0.1, g);
  },
  reload() {
    if (!actx) return;
    const t = actx.currentTime;
    [[0.1, 1500, 0.5], [0.65, 2200, 0.5], [1.25, 1800, 0.8]].forEach(([dt, f, v]) => {
      const g = gn(filt('bandpass', f, 2, sfxGain));
      env(g, t + dt, 0.001, v, 0.04);
      noise(t + dt, 0.07, g);
    });
  },
  empty() {
    if (!actx) return;
    const t = actx.currentTime, g = gn(filt('bandpass', 2500, 2, sfxGain));
    env(g, t, 0.001, 0.3, 0.03);
    noise(t, 0.05, g);
  },
  win() {
    if (!actx) return;
    const t = actx.currentTime;
    [69, 72, 76, 81].forEach((m, i) => {
      const g = gn(sfxGain);
      env(g, t + i * 0.12, 0.005, 0.25, 0.4);
      osc('triangle', mtof(m), t + i * 0.12, 0.45, g);
    });
  },
  lose() {
    if (!actx) return;
    const t = actx.currentTime, g = gn(filt('lowpass', 900, 0, sfxGain));
    env(g, t, 0.01, 0.32, 0.9);
    const o = osc('sawtooth', 220, t, 1, g);
    o.frequency.exponentialRampToValueAtTime(90, t + 0.9);
  },
  glassBreak(pos) {
    if (!actx) return;
    const t = actx.currentTime, o = out(pos);
    const bp = filt('bandpass', 4200, 1.4, o);
    const gn1 = gn(bp);
    env(gn1, t, 0.001, 0.72, 0.22);
    noise(t, 0.24, gn1);
    [[0, 3200], [0.03, 4450], [0.07, 5600]].forEach(([dt, f]) => {
      const g = gn(o);
      env(g, t + dt, 0.001, 0.28, 0.08);
      osc('triangle', f, t + dt, 0.09, g);
    });
  },
  bulletTime() {
    if (!actx) return;
    const t = actx.currentTime;
    const g = gn(sfxGain);
    env(g, t, 0.01, 0.45, 0.55);
    const o = osc('sine', 140, t, 0.58, g);
    o.frequency.exponentialRampToValueAtTime(44, t + 0.55);
    const lp = filt('lowpass', 360, 0.8, sfxGain);
    const glp = gn(lp);
    env(glp, t, 0.01, 0.25, 0.35);
    noise(t, 0.38, glp);
  },
  spotterPing(pos) {
    if (!actx) return;
    const t = actx.currentTime, o = out(pos);
    [[0, 1680], [0.11, 2100]].forEach(([dt, f]) => {
      const g = gn(o);
      env(g, t + dt, 0.002, 0.42, 0.06);
      osc('sine', f, t + dt, 0.07, g);
    });
  },
  mgBurst(pos) {
    if (!actx) return;
    const t = actx.currentTime, o = out(pos);
    const g = gn(filt('lowpass', 1350, 0, o));
    env(g, t, 0.001, 0.85, 0.24);
    noise(t, 0.26, g);
    const g2 = gn(o);
    env(g2, t, 0.002, 0.52, 0.16);
    osc('sine', 98, t, 0.18, g2);
  },
  selectorClick() {
    if (!actx) return;
    const t = actx.currentTime;
    const g = gn(filt('bandpass', 2900, 3.0, sfxGain));
    env(g, t, 0.001, 0.45, 0.028);
    noise(t, 0.035, g);
    const g2 = gn(sfxGain);
    env(g2, t, 0.001, 0.22, 0.03);
    osc('triangle', 1240, t, 0.035, g2);
  },
  steamVent() {
    if (!actx) return;
    const t = actx.currentTime;
    const bp = filt('bandpass', 3200, 0.9, sfxGain);
    bp.frequency.exponentialRampToValueAtTime(1100, t + 0.42);
    const g = gn(bp);
    env(g, t, 0.01, 0.65, 0.42);
    noise(t, 0.45, g);
  },
  grenadePin() {
    if (!actx) return;
    const t = actx.currentTime;
    const g = gn(filt('bandpass', 3400, 3.2, sfxGain));
    env(g, t, 0.001, 0.48, 0.045);
    noise(t, 0.055, g);
    const g2 = gn(sfxGain);
    env(g2, t + 0.02, 0.001, 0.2, 0.04);
    osc('triangle', 1950, t + 0.02, 0.045, g2);
  },
  grenadeBounce(pos, speed = 4) {
    if (!actx) return;
    const vol = Math.max(0.12, Math.min(0.65, speed / 12));
    const t = actx.currentTime, o = out(pos);
    const g = gn(filt('bandpass', 1450, 2.2, o));
    env(g, t, 0.001, vol, 0.06);
    noise(t, 0.07, g);
    const g2 = gn(o);
    env(g2, t, 0.001, vol * 0.5, 0.05);
    osc('triangle', 520, t, 0.055, g2);
  },
  grenadeExplosion(pos) {
    if (!actx) return;
    const t = actx.currentTime, o = out(pos);
    const lp = filt('lowpass', 1100, 0.7, o);
    lp.frequency.exponentialRampToValueAtTime(110, t + 0.75);
    const g1 = gn(lp);
    env(g1, t, 0.003, 1.25, 0.8);
    noise(t, 0.85, g1);
    const g2 = gn(o);
    env(g2, t, 0.002, 0.95, 0.45);
    const os = osc('sine', 120, t, 0.48, g2);
    os.frequency.exponentialRampToValueAtTime(34, t + 0.44);
  },
  wallCrumble(pos) {
    if (!actx) return;
    const t = actx.currentTime, o = out(pos);
    const lp = filt('lowpass', 620, 0.8, o);
    lp.frequency.exponentialRampToValueAtTime(95, t + 0.55);
    const g = gn(lp);
    env(g, t, 0.004, 0.95, 0.58);
    noise(t, 0.6, g);
    const g2 = gn(o);
    env(g2, t, 0.002, 0.65, 0.25);
    osc('sine', 78, t, 0.28, g2);
  },
  armorHit(pos) {
    if (!actx) return;
    const t = actx.currentTime, o = out(pos);
    const g = gn(filt('bandpass', 1800, 1.5, o));
    env(g, t, 0.001, 0.5, 0.07);
    noise(t, 0.08, g);
    const g2 = gn(o);
    env(g2, t, 0.001, 0.28, 0.06);
    osc('triangle', 420, t, 0.065, g2);
  }
};
world.state.onThunder = () => {
  if (state === 'playing') sfx.thunder();
};

function updateListener() {
  if (!actx) return;
  const lis = actx.listener;
  camera.getWorldPosition(V1);
  camera.getWorldDirection(V2);
  camera.getWorldQuaternion(Q1);
  V3.set(0, 1, 0).applyQuaternion(Q1);
  if (lis.positionX) {
    lis.positionX.value = V1.x;
    lis.positionY.value = V1.y;
    lis.positionZ.value = V1.z;
    lis.forwardX.value = V2.x;
    lis.forwardY.value = V2.y;
    lis.forwardZ.value = V2.z;
    lis.upX.value = V3.x;
    lis.upY.value = V3.y;
    lis.upZ.value = V3.z;
  } else {
    lis.setPosition(V1.x, V1.y, V1.z);
    lis.setOrientation(V2.x, V2.y, V2.z, V3.x, V3.y, V3.z);
  }
}

function setMusic(on) {
  musicOn = on;
  store.set('vr.music', on);
  $('mute').textContent = 'MÚSICA: ' + (on ? 'SÍ' : 'NO');
  updateHelpActionLabels();
  if (musicGain && actx) musicGain.gain.setValueAtTime(on ? 0.3 : 0, actx.currentTime);
}

/* ---------------- Disparo, Daño al As y Línea de Visión 3D Real ---------------- */
function triggerWeaponSpecial() {
  if (state !== 'playing') return;
  initAudio();
  switch (W.id) {
    case 'sniper':
      weaponState.sniperLaser = !weaponState.sniperLaser;
      sfx.selectorClick();
      toast(weaponState.sniperLaser ? '🔴 Láser balístico ACTIVADO (-70% deriva)' : '⚫ Láser balístico APAGADO');
      break;
    case 'carbine': {
      const order = ['burst3', 'auto', 'semi'];
      weaponState.carbineMode = order[(order.indexOf(weaponState.carbineMode) + 1) % order.length];
      weaponState.carbineBurstLeft = 0;
      sfx.selectorClick();
      toast(
        weaponState.carbineMode === 'burst3'
          ? '⚡ Carabina: RÁFAGA ×3 + Láser verde'
          : weaponState.carbineMode === 'semi'
            ? '🎯 Carabina: SEMI precisión (+25% cabeza)'
            : '🔥 Carabina: AUTOMÁTICO continuo'
      );
      break;
    }
    case 'lmg':
      if (weaponState.lmgHeat > 0.22) {
        weaponState.lmgHeat = 0;
        weaponState.lmgOverheated = false;
        weaponState.lmgOverheatT = 0;
        sfx.steamVent();
        const vPos = renderer.xr.isPresenting ? muzzle.getWorldPosition(V2) : camera.getWorldPosition(V2).addScaledVector(camera.getWorldDirection(V3), 0.7);
        puffAt(vPos, 0.75, 0xd8eef5, 0.6, 1.5);
        toast('💨 Cañón ventilado · Temperatura 0%');
      } else {
        weaponState.lmgTurbo = !weaponState.lmgTurbo;
        sfx.selectorClick();
        toast(weaponState.lmgTurbo ? '🔥 Cadencia TURBO (900 RPM)' : '🔥 Cadencia ESTÁNDAR controlada');
      }
      break;
    case 'bazooka':
      weaponState.bazookaGuided = !weaponState.bazookaGuided;
      sfx.selectorClick();
      toast(weaponState.bazookaGuided ? '🟠 Bazooka: GUIADO LÁSER (SACLOS)' : '🚀 Bazooka: TIRO LIBRE veloz');
      break;
    case 'mosin':
      weaponState.mosinAp = !weaponState.mosinAp;
      sfx.selectorClick();
      toast(weaponState.mosinAp ? '✨ Mosin: Munición PERFORANTE AP (atraviesa y ×2 al As)' : '★ Mosin: Munición ESTÁNDAR');
      break;
    case 'm28':
      if (!weaponState.m28Focus && breathStamina < 0.8) {
        toast('😮‍💨 Sin aliento para Ojo Ártico');
        return;
      }
      weaponState.m28Focus = !weaponState.m28Focus;
      sfx.selectorClick();
      toast(weaponState.m28Focus ? '❄️ Ojo Ártico ACTIVADO (cámara lenta)' : '❄️ Ojo Ártico desactivado');
      break;
    case 'wa2000':
      weaponState.waThermal = !weaponState.waThermal;
      sfx.selectorClick();
      toast(weaponState.waThermal ? '🟢 Visor TÉRMICO esmeralda ON' : '🟢 Visor clásico + Láser táctico');
      break;
    case 'm40':
      if (!weaponState.m40Focus && breathStamina < 0.8) {
        toast('😮‍💨 Sin aliento para Pulso Pluma Blanca');
        return;
      }
      weaponState.m40Focus = !weaponState.m40Focus;
      sfx.selectorClick();
      toast(weaponState.m40Focus ? '🦅 Pulso Pluma Blanca ACTIVADO (foco estable)' : '🦅 Pulso Pluma Blanca desactivado');
      break;
    case 'svd':
      weaponState.svdRangefinder = !weaponState.svdRangefinder;
      sfx.selectorClick();
      toast(weaponState.svdRangefinder ? '🌴 Telémetro PSO-1 ON (-35% retroceso)' : '🌴 Telémetro PSO-1 OFF');
      break;
    case 'kar98k':
      weaponState.kar98Ap = !weaponState.kar98Ap;
      sfx.selectorClick();
      toast(weaponState.kar98Ap ? '✠ Kar98k: Munición SmK PERFORANTE (×2 al As)' : '✠ Kar98k: Munición estándar');
      break;
    case 'psg1':
      weaponState.psgLaser = !weaponState.psgLaser;
      sfx.selectorClick();
      toast(weaponState.psgLaser ? '🔴 Láser Carmesí ACTIVADO (-70% deriva)' : '⚫ Láser Carmesí APAGADO');
      break;
    case 'm76':
      weaponState.m76Zeroed = !weaponState.m76Zeroed;
      sfx.selectorClick();
      toast(weaponState.m76Zeroed ? '⛰️ Calibración ZRAK ON (-65% deriva viento)' : '⛰️ Calibración ZRAK OFF');
      break;
  }
  updateFlatScopeSvg(W);
  syncWeaponAttachments();
  drawRifleHud();
  updateHUD();
  updateAmmoCorner(true);
}

function shoot(origin, dir, muzzlePos, isBurstFollowup = false) {
  if (state !== 'playing') return;
  if (W.id === 'lmg' && weaponState.lmgOverheated) {
    if (fireCd <= 0) {
      sfx.empty();
      fireCd = 0.28;
      toast('🔥 ¡Cañón sobrecalentado! Pulsá [V] para ventilar', 'bad');
    }
    return;
  }
  if (reloading || ammo <= 0) {
    if (fireCd <= 0) {
      sfx.empty();
      fireCd = 0.25;
      if (!reloading && ammo <= 0) {
        ammoAlertT = 0.8;
        if (renderer.xr.isPresenting) haptic(0.28, 25);
        updateAmmoCorner(true);
        if (isManualReloadActive() && time - lastEmptyToastT > 1.8) {
          lastEmptyToastT = time;
          toast(renderer.xr.isPresenting ? '🔄 ¡Sin balas! Apretá [A] o acercá mano + Grip' : '🔄 ¡Sin balas! Pulsá [R] para recargar', 'bad');
        }
      }
    }
    return;
  }
  if (fireCd > 0) return;

  ammo--;
  roundShots++;

  const isLmg = W.id === 'lmg';
  const isCarbine = W.id === 'carbine';
  const isMosinAp = (W.id === 'mosin' && weaponState.mosinAp) || (W.id === 'kar98k' && weaponState.kar98Ap);

  let effInterval = W.fireInterval;
  if (isLmg && weaponState.lmgTurbo) effInterval = 0.068;
  else if (isCarbine && weaponState.carbineMode === 'burst3' && !isBurstFollowup) effInterval = 0.34;
  else if (isCarbine && weaponState.carbineMode === 'semi') effInterval = 0.14;
  else if (isMosinAp) effInterval = W.fireInterval + 0.18;
  fireCd = effInterval;

  if (isCarbine && weaponState.carbineMode === 'burst3' && !isBurstFollowup && ammo > 0) {
    weaponState.carbineBurstLeft = Math.min(2, ammo);
    weaponState.carbineBurstCd = 0.065;
  }

  if (isLmg) {
    weaponState.lmgHeat = Math.min(1.0, weaponState.lmgHeat + (weaponState.lmgTurbo ? 0.065 : 0.052));
    if (weaponState.lmgHeat >= 1.0) {
      weaponState.lmgOverheated = true;
      weaponState.lmgOverheatT = 1.85;
      sfx.steamVent();
      toast('🔥 ¡Cañón sobrecalentado! Pulsá [V] para ventilar', 'bad');
    }
  }

  sfx.shot(W);
  const gunProf = W.rocket ? 'bazooka'
    : (W.id === 'sniper' || W.id === 'svd' || W.id === 'psg1' || W.id === 'wa2000' || W.id === 'm24' || W.id === 'm40' || W.id === 'kar98k' || W.id === 'mosin' || W.id === 'm28' || W.id === 'm76') ? 'sniper'
    : W.id === 'shotgun' ? 'shotgun'
    : (W.id === 'pistol' || W.id === 'mp5') ? 'pistol'
    : 'rifle';
  xrKit?.audio?.playGunshot?.(gunProf, muzzlePos || origin);
  if (W.id === 'sniper' || W.id === 'm40' || W.id === 'kar98k') {
    const cockWid = W.id;
    setTimeout(() => {
      if (state === 'playing' && W.id === cockWid && !reloading) sfx.cock(null);
    }, 260);
  }
  const isBolt = W.id === 'sniper' || W.id === 'mosin' || W.id === 'm40' || W.id === 'kar98k';
  hapticDual(W.rocket ? 1.0 : isBolt ? 0.95 : 0.45, W.rocket ? 0.8 : 0.42, W.rocket ? 110 : 55);

  let recoilMul = 1.0;
  if (isLmg && weaponState.lmgBipod) recoilMul = 0.40;
  else if (isCarbine && weaponState.carbineMode === 'burst3') recoilMul = 0.58;
  else if (W.id === 'svd' && weaponState.svdRangefinder) recoilMul = 0.65;
  else if (isMosinAp) recoilMul = 1.25;
  if (vrTwoHandBrace) recoilMul *= 0.55;
  if (coverRested) recoilMul *= 0.55;
  recoil = (W.rocket ? 1.25 : W.id === 'lmg' ? 0.45 : 0.95) * recoilMul;
  kick = Math.min(0.05, kick + W.recoilKick * recoilMul * (fovNow / 72 + 0.18));

  const pKick = (W.pitchKick ?? 0.014) * recoilMul;
  const yKick = (W.yawKick ?? 0.004) * recoilMul;
  if (!renderer.xr.isPresenting) {
    pitch = Math.max(-1.25, Math.min(1.25, pitch + pKick));
    yaw += rand(-1, 1) * yKick;
  } else {
    vrRecoilPitch = Math.min(0.28, vrRecoilPitch + pKick * 1.45);
    vrRecoilYaw = Math.max(-0.16, Math.min(0.16, vrRecoilYaw + rand(-1, 1) * yKick * 1.35));
  }

  const shotDir = dir.clone();
  let baseSpread = W.spread || 0;
  if (isCarbine && weaponState.carbineMode === 'semi') baseSpread = 0.0002;
  else if (isCarbine && weaponState.carbineMode === 'burst3') baseSpread *= 0.55;
  else if (isLmg && weaponState.lmgBipod) baseSpread *= 0.40;
  const moveFactor = playerMoveSpeed * (isBolt ? 0.0042 : W.id === 'lmg' ? 0.0048 : 0.0018);
  const hipMul = scoped || scopeRenderedActive ? 0.45 : 1.15;
  const effSpread = (baseSpread + aimBloom * recoilMul) * hipMul + moveFactor;
  if (effSpread > 0) {
    shotDir.x += rand(-effSpread, effSpread);
    shotDir.y += rand(-effSpread, effSpread);
    shotDir.z += rand(-effSpread, effSpread);
    shotDir.normalize();
  }
  aimBloom = Math.min(W.maxBloom ?? 0.015, aimBloom + (W.bloomPerShot ?? 0.003) * recoilMul);
  const stabilized = (breathHeld && !breathExhausted) || vrTwoHandBrace || coverRested || (W.id === 'm28' && weaponState.m28Focus) || (W.id === 'm40' && weaponState.m40Focus);
  const sniperLaserAid = (W.id === 'sniper' && weaponState.sniperLaser) || (W.id === 'psg1' && weaponState.psgLaser);
  const windAidMul = W.id === 'm76' && weaponState.m76Zeroed ? 0.35 : (sniperLaserAid ? 0.30 : 1.0);

  if (W.rocket) {
    ray.set(origin, shotDir);
    ray.far = 0.55;
    for (const gh of ray.intersectObjects(rayList, false)) {
      if (gh.object.userData?.breakableGlass) shatterGlass(gh.object, gh.point, shotDir);
    }
    const visStart = muzzlePos || origin.clone().addScaledVector(shotDir, 0.7).add(new THREE.Vector3(0, -0.14, 0));
    const backblast = origin.clone().addScaledVector(shotDir, -0.45);
    flashAt(visStart, 0xffb35c, 0.65, 0.1);
    puffAt(visStart, 0.55, 0xc8c0b4, 0.5, 1.5);
    puffAt(backblast, 0.85, 0xa8a095, 0.45, 1.8);
    spawnRocket(origin.clone().addScaledVector(shotDir, 0.35), shotDir, visStart, weaponState.bazookaGuided);
    if (isLimitedAmmoActive()) weaponInventory.set(W.id, { mag: ammo, reserve: reserveAmmo });
    if (ammo <= 0) {
      if (isLimitedAmmoActive() && reserveAmmo <= 0) {
        ammoAlertT = 0.9;
        sfx.empty();
        toast('📦 ¡Sin cohetes de reserva! Cambiá de arma en el Armero', 'bad');
      } else if (!isManualReloadActive()) reload();
      else {
        ammoAlertT = 0.85;
        sfx.empty();
      }
    }
    syncWeaponAttachments();
    updateHUD();
    updateAmmoCorner(true);
    return;
  }

  let rgt, shellOrigin;
  if (renderer.xr.isPresenting && rifle.visible) {
    shellOrigin = rifle.localToWorld(new THREE.Vector3(0.038, 0.024, -0.06));
    rgt = new THREE.Vector3(1, 0, 0).applyQuaternion(rifle.getWorldQuaternion(Q1)).normalize();
  } else {
    rgt = new THREE.Vector3().crossVectors(shotDir, new THREE.Vector3(0, 1, 0)).normalize();
    shellOrigin = (muzzlePos ? origin.clone().addScaledVector(shotDir, 0.35) : origin.clone().addScaledVector(shotDir, 0.45).add(new THREE.Vector3(0, -0.1, 0))).addScaledVector(rgt, 0.12);
  }
  ejectShell(shellOrigin, rgt);

  const traceStart = muzzlePos || origin.clone().addScaledVector(shotDir, 0.6).add(new THREE.Vector3(0.08, -0.1, 0));
  const traceCol = isMosinAp ? 0xfff2a8 : W.silenced ? 0x9ef5d8 : 0xffe2a0;
  if (muzzlePos && !W.silenced) {
    flashAt(muzzlePos, 0xffc46b, 0.24, 0.05);
    puffAt(muzzlePos, 0.24, 0xd8d4cc, 0.30, 0.85);
  }
  const muzzleSpd = getWeaponMuzzleVel(W) * (isMosinAp ? 1.08 : 1.0);
  playerBullets.push({
    pos: origin.clone(),
    vel: shotDir.clone().multiplyScalar(muzzleSpd),
    age: 0,
    maxAge: 2.8,
    dmgMul: 1.0,
    pierceLeft: isMosinAp ? 1 : 0,
    woodPenLeft: W.id === 'pistol' || W.id === 'mp5' ? 0 : 1,
    ricochetLeft: 1,
    isLmg,
    isMosinAp,
    isSilenced: !!W.silenced,
    windMul: stabilized ? 0.35 : windAidMul,
    traceCol,
    hitSet: new Set(),
    traveled: 0
  });
  addStreak(traceStart, origin.clone().addScaledVector(shotDir, 4.5), traceCol, 0.04);

  if (isLimitedAmmoActive()) weaponInventory.set(W.id, { mag: ammo, reserve: reserveAmmo });
  if (ammo <= 0) {
    if (isLimitedAmmoActive() && reserveAmmo <= 0) {
      ammoAlertT = 0.9;
      sfx.empty();
      toast('📦 ¡Sin munición de reserva! Andá al Armero a cambiar de arma', 'bad');
    } else if (!isManualReloadActive()) reload();
    else {
      ammoAlertT = 0.85;
      sfx.empty();
    }
  }
  syncWeaponAttachments();
  updateHUD();
  updateAmmoCorner(true);
}

function reload() {
  if (reloading) {
    if (!activeReloadTried && reloadDur > 0) {
      activeReloadTried = true;
      const prog = 1 - reloadT / Math.max(0.01, reloadDur);
      if (prog >= 0.42 && prog <= 0.72) {
        reloading = false;
        reloadT = 0;
        if (isLimitedAmmoActive()) {
          const take = Math.min(W.mag - ammo, reserveAmmo);
          ammo += take;
          reserveAmmo -= take;
          weaponInventory.set(W.id, { mag: ammo, reserve: reserveAmmo });
        } else {
          ammo = W.mag;
        }
        weaponState.perfectReloadBonus = true;
        sfx.cock(null);
        sfx.hit(false);
        if (renderer.xr.isPresenting) haptic(0.75, 45);
        toast('⚡ ¡Recarga perfecta! +35 pts en el próximo impacto');
        syncWeaponAttachments();
        updateHUD();
        updateAmmoCorner(true);
      } else {
        sfx.empty();
      }
    }
    return;
  }
  if (ammo >= W.mag) return;
  if (isLimitedAmmoActive() && reserveAmmo <= 0) {
    sfx.empty();
    ammoAlertT = 0.85;
    updateAmmoCorner(true);
    toast('📦 ¡Sin munición de reserva! Andá al Armero para cambiar de arma', 'bad');
    return;
  }
  reloading = true;
  weaponState.carbineBurstLeft = 0;
  reloadDur = W.reloadTime;
  reloadT = reloadDur;
  activeReloadTried = false;
  sfx.reload();
  syncWeaponAttachments();
  updateHUD();
  updateAmmoCorner(true);
}

function updateBossUI() {
  if (!aceState || aceState.defeated) {
    $('bossBar').hidden = true;
    return;
  }
  $('bossBar').hidden = false;
  $('bossName').textContent = `${aceState.def.name} · (${aceState.hp}/${aceState.maxHp})`;
  $('bossFill').style.width = `${Math.max(0, (aceState.hp / aceState.maxHp) * 100)}%`;
}

function damageAce(t, head, distM = 0) {
  if (!aceState || aceState.defeated) return;
  const apBonus = (W.id === 'mosin' && weaponState.mosinAp) || (W.id === 'kar98k' && weaponState.kar98Ap);
  const dmg = head || apBonus ? 2 : 1;
  aceState.hp = Math.max(0, aceState.hp - dmg);
  sfx.hit(head);
  updateBossUI();

  if (aceState.hp > 0) {
    score += 180;
    const dStr = distM > 0 ? ` (${distM} m)` : '';
    toast(`🎯 ¡Impacto al As rival${dStr}! Cambia de ventana`);
    puffAt(targetPos(t), 1.4, 0xd4cfc6, 1.8, 2.2);
    t.state = 'out';
    t.t = 0;
    t.glint.visible = false;
    radioSay('aceHit');
  } else {
    aceState.defeated = true;
    slowMoT = 0.65;
    const pts = head ? 500 : 400;
    score += pts;
    t.state = 'dead';
    t.t = 0;
    t.glint.visible = false;
    toast(`🏆 ¡${aceState.def.name} ABATIDO!${distM > 0 ? ` · ${distM} m` : ''} +${pts}`);
    updateBossUI();
    checkVictory();
  }
}

function triggerBulletTime(duration = 0.72, reason = 'head') {
  if (reason !== 'last' && slowMoCd > 0) return;
  slowMoT = Math.max(slowMoT, duration);
  slowMoDur = Math.max(slowMoDur, duration);
  slowMoCd = 2.2;
  sfx.bulletTime();
  if (renderer.xr.isPresenting) {
    hapticDual(0.95, 0.85, 90);
    setTimeout(() => {
      if (renderer.xr.isPresenting) hapticDual(0.55, 0.45, 140);
    }, 120);
  }
}

function calcShotDamage(w, head, distM = 0) {
  let dmg = head ? (w.dmgHead ?? 160) : (w.dmgBody ?? 100);
  const eff = w.effRange ?? 140;
  if (distM > eff) {
    const falloff = Math.max(0.55, 1 - (distM - eff) / 140);
    dmg *= falloff;
  }
  if (head && w.id === 'carbine' && weaponState.carbineMode === 'semi') dmg *= 1.2;
  if ((w.id === 'mosin' && weaponState.mosinAp) || (w.id === 'kar98k' && weaponState.kar98Ap)) dmg *= 1.35;
  return dmg;
}

function onHitTarget(t, head, distM = 0, hitPt = null, dmgMul = 1.0) {
  const isPostedCover = t.state === 'cover' && t.stanceMode === 'posted_hidden';
  if (!(t.state === 'in' || t.state === 'idle' || t.state === 'aim' || t.state === 'burst' || t.state === 'reload' || isPostedCover)) return;
  if (t.type === 'decoy') {
    sfx.clang(hitPt || targetPos(t));
    flashAt(hitPt || targetPos(t), 0xffe09a, 0.9, 0.14);
    spawnSparks(hitPt || targetPos(t), 10);
    t.state = 'dead';
    t.t = 0;
    toast('🪖 ¡Era un casco señuelo enemigo!');
    radioSay('enemyDecoy');
    return;
  }
  if (t.type === 'ace') {
    roundHits++;
    streak++;
    damageAce(t, head, distM);
    updateHUD();
    return;
  }
  if (t.type === 'enemy') {
    roundHits++;
    const dmg = calcShotDamage(W, head, distM) * dmgMul;
    t.hp = Math.max(0, (t.hp ?? 100) - dmg);
    if (t.hp > 0) {
      t.flinchT = 0.35;
      t.t = Math.max(0, t.t - 0.55);
      const pt = hitPt || targetPos(t);
      spawnSparks(pt, 6);
      puffAt(pt, 0.5, 0xa89f96, 0.4, 1.3);
      sfx.armorHit(pt);
      toast(`💥 Impacto (${Math.ceil(t.hp)}% vida restante) · apuntá a la cabeza`);
      updateHUD();
      return;
    }
    kills++;
    streak++;
    const mult = streak >= 6 ? 2.5 : streak >= 4 ? 2.0 : streak >= 2 ? 1.5 : streak >= 1 ? 1.25 : 1.0;
    const basePts = head
      ? (W.id === 'carbine' && weaponState.carbineMode === 'semi' ? Math.round(W.headPts * 1.25) : W.headPts)
      : W.bodyPts;
    const roleBonus = (t.role === 'spotter' ? 60 : t.role === 'suppressor' ? 70 : 0) + (isPostedCover ? 35 : 0);
    const reloadBonus = weaponState.perfectReloadBonus ? 35 : 0;
    weaponState.perfectReloadBonus = false;
    const pts = Math.round((basePts + roleBonus) * mult) + reloadBonus;
    score += pts;
    if (t.role === 'spotter' && t.building) t.building.spotterBoostUntil = 0;
    if (head) triggerBulletTime(distM >= 45 ? 0.8 : 0.65, 'head');
    else if (distM >= 52) triggerBulletTime(0.68, 'long');
    const distTag = distM > 0 ? ` · ${distM} m` : '';
    const multTag = mult > 1 ? ` ×${mult}` : '';
    const rolePrefix = isPostedCover
      ? '👁️ ¡Apostado detectado! '
      : t.role === 'spotter'
        ? '🔭 ¡Observador abatido! '
        : t.role === 'suppressor'
          ? '🔥 ¡Ametrallador abatido! '
          : '';
    toast(head ? `${rolePrefix}🎯 Cabeza (${kills}/${L.kills})${distTag}${multTag} · +${pts}` : `${rolePrefix}Neutralizado (${kills}/${L.kills})${distTag}${multTag} · +${pts}`);
    sfx.hit(head);
    t.state = 'dead';
    t.t = 0;
    t.glint.visible = false;
    checkVictory();
  } else {
    lives--;
    civMistakes++;
    streak = 0;
    score = Math.max(0, score - 200);
    toast('⚠️ Civil herido · −1 vida', 'bad');
    sfx.civ();
    t.state = 'dead';
    t.t = 0;
    if (lives <= 0) {
      updateHUD();
      fail('Le diste a un civil');
      return;
    }
  }
  updateHUD();
}

function checkVictory() {
  if (kills >= L.kills) {
    if (aceState && !aceState.defeated) {
      if (!aceState.target) aceState.timer = 0.4;
      toast(`⚠️ ¡Objetivo principal pendiente: ${aceState.def.name}!`);
      return;
    }
    updateHUD();
    if (pendingVictoryT <= 0 && state === 'playing') {
      triggerBulletTime(0.88, 'last');
      pendingVictoryT = 0.82;
    }
  }
}

function isPointBlockedFrom(fromPos, targetPt, blockers) {
  const delta = targetPt.clone().sub(fromPos);
  const dist = delta.length();
  if (dist < 0.25) return null;
  coverRay.set(fromPos, delta.divideScalar(dist));
  coverRay.far = dist - 0.14;
  const hits = coverRay.intersectObjects(blockers, false);
  return hits.length && hits[0].distance < dist - 0.14 ? hits[0] : null;
}

function enemyFire(t, isSuppressive = false) {
  const winPos = targetPos(t);
  const pd = world.state.playerDecoy;
  const eye = eyePos(new THREE.Vector3());
  const headH = getLocalHeadHeight();
  const chest = eye.clone();
  chest.y -= Math.min(0.28, Math.max(0.05, headH * 0.22));
  const gunWorld = t.gun ? t.gun.getWorldPosition(new THREE.Vector3()) : winPos.clone().add(new THREE.Vector3(0, 0.2, 0));
  const toward = eye.clone().sub(gunWorld).normalize();
  const muzzleOrigin = gunWorld.clone().addScaledVector(toward, 0.75);

  flashAt(muzzleOrigin, 0xffe082, 3.8, 0.22);
  puffAt(muzzleOrigin, 1.85, 0xd8d2c6, 2.3, 2.5);
  if (isSuppressive) sfx.mgBurst(winPos);
  else sfx.distant(winPos);

  if (!isSuppressive && pd && pd.raised && decoyActiveT > 0 && mode !== 'mr') {
    const blockers = world.state.occluders;
    if (!isPointBlockedFrom(muzzleOrigin, pd.worldPos, blockers)) {
      spawnEnemyTracer(muzzleOrigin, pd.worldPos, 0, true);
      flashAt(pd.worldPos, 0xffe49c, 0.85, 0.14);
      sfx.clang(pd.worldPos);
      puffAt(muzzleOrigin, 2.1, 0xd8d3ca, 3.6, 2.6);
      pd.raised = false;
      decoyActiveT = 0;
      roundDecoyBaited++;
      toast('🪖 ¡Mordió el señuelo! ¡Mirá el humo en su ventana!');
      radioSay('decoyBait');
      return;
    }
  }

  const spread = isSuppressive ? 0.28 : 0.08;
  const aimTarget = eye.clone().add(new THREE.Vector3(rand(-spread, spread), rand(-0.08, 0.08), rand(-spread, spread)));
  const chance = isSuppressive ? L.hitChance * 0.42 : (t.type === 'ace' ? Math.min(0.92, L.hitChance + 0.16) : L.hitChance);
  spawnEnemyTracer(muzzleOrigin, aimTarget, chance, false);
}

function playerHit(customMsg, srcPos = null) {
  lives--;
  roundDamageTaken++;
  streak = 0;
  hurtT = 0.62;
  suppressionT = Math.min(1.0, suppressionT + 0.6);
  if (srcPos) triggerDirectionalThreat(srcPos, true);
  sfx.hurt();
  hapticDual(1, 0.65, 240);
  toast(customMsg || `💥 Te dieron · Vidas ${lives}/${maxLives}`, 'bad');
  updateHUD();
  if (lives <= 0) fail('Te alcanzaron demasiados disparos');
}

/* ---------------- Radio Cinematográfica & Arco de Amenaza ---------------- */
let radioTimer = null;
function showRadioLine(who, txt, durMs = 5200) {
  $('radioWho').textContent = `📻 ${who}`;
  $('radioTxt').textContent = txt;
  $('radio').classList.add('on');
  clearTimeout(radioTimer);
  radioTimer = setTimeout(() => {
    $('radio').classList.remove('on');
  }, Math.max(3200, durMs || 5200));
}
function radioSay(key) {
  if (!activeOp || !activeOp.radio || !activeOp.radio[key]) return;
  const [who, txt] = activeOp.radio[key];
  showRadioLine(who, txt, 5200);
}

function updateThreatArc() {
  const el = $('threat');
  if (!el) return;
  if (state !== 'playing' || renderer.xr.isPresenting) {
    el.style.setProperty('--tl', '0');
    el.style.setProperty('--tc', '0');
    el.style.setProperty('--tr', '0');
    return;
  }
  let tl = 0, tc = 0, tr = 0;
  const eye = eyePos(V1), fwd = camera.getWorldDirection(V2);
  fwd.y = 0;
  if (fwd.lengthSq() > 0.001) fwd.normalize();
  const rgt = new THREE.Vector3(-fwd.z, 0, fwd.x);
  for (const t of targets) {
    if (t.state !== 'aim') continue;
    const d = targetPos(t).sub(eye);
    d.y = 0;
    if (d.lengthSq() < 0.01) continue;
    d.normalize();
    const xDot = d.dot(rgt);
    const zDot = d.dot(fwd);
    const urgency = t.t > t.dur - 0.75 ? 0.92 + 0.08 * Math.sin(time * 24) : Math.min(0.85, t.t / Math.max(0.5, t.dur));
    if (xDot < -0.25) tl = Math.max(tl, urgency);
    else if (xDot > 0.25) tr = Math.max(tr, urgency);
    else if (zDot > 0) tc = Math.max(tc, urgency * 0.65);
  }
  el.style.setProperty('--tl', tl.toFixed(2));
  el.style.setProperty('--tc', tc.toFixed(2));
  el.style.setProperty('--tr', tr.toFixed(2));
}

/* ---------------- Cámara MR y Luminosidad ---------------- */
const SPOT_D = 45;
let calib = Object.assign({ fov: 72, yaw: 0, pitch: 0 }, store.get('vr.calib', {}));
let video = null, vidTex = null, spots = [];
const calibQ = () => new THREE.Quaternion().setFromEuler(new THREE.Euler(calib.pitch * D2R, calib.yaw * D2R, 0, 'YXZ'));
const camTan = () => {
  const tx = Math.tan((calib.fov / 2) * D2R), asp = video && video.videoHeight ? video.videoWidth / video.videoHeight : 4 / 3;
  return [tx, tx / asp];
};
function pixelDir(s, e) {
  const [tx, ty] = camTan();
  return new THREE.Vector3((2 * s - 1) * tx, -(2 * e - 1) * ty, -1).normalize();
}

function scoreBackCam(d, idx) {
  const label = ((d && d.label) || '').trim(), caps = typeof d.getCapabilities === 'function' ? d.getCapabilities() : null;
  const facing = Array.isArray(caps && caps.facingMode) ? caps.facingMode : [];
  if (facing.includes('user') || (!facing.includes('environment') && /\b(front|user|selfie|frontal|facetime)\b/i.test(label))) return -10000;
  let s = facing.includes('environment') || /\b(back|rear|environment|trasera|posterior)\b/i.test(label) ? 1000 : 0;
  if (/(ultra[\s-]*wide|gran\s*angular|super[\s-]*wide|0\.[56]x|\bwide\s*angle\b)/i.test(label)) s -= 600;
  if (/\b(macro|depth|profundidad|tof|ir|infrared|mono|monochrome|bokeh)\b/i.test(label)) s -= 700;
  if (/\b(tele|telephoto|periscope|3x|5x|10x)\b/i.test(label)) s -= 250;
  if (/\b(main|principal|triple|dual\s*wide|back\s*camera|rear\s*camera)\b/i.test(label)) s += 150;
  const m = label.match(/camera2\s+(\d+)/i);
  if (m) {
    const n = Number(m[1]);
    s += n === 0 ? 300 : -n * 25;
  }
  if (caps) {
    if (Array.isArray(caps.focusMode) && caps.focusMode.includes('continuous')) s += 80;
    const mp = (((caps.width && caps.width.max) || 0) * ((caps.height && caps.height.max) || 0)) / 1e6;
    if (mp > 0) s += Math.min(120, mp * 10);
  }
  return s - idx * 0.1;
}
async function openBestBackStream() {
  const ask = (c) => navigator.mediaDevices.getUserMedia({ audio: false, video: c });
  let stream = await ask({ facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } });
  if (!navigator.mediaDevices.enumerateDevices) return stream;
  const devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
  if (devs.length <= 1) return stream;
  const activeId = stream.getVideoTracks()[0]?.getSettings?.().deviceId;
  const activeIdx = devs.findIndex((d) => d.deviceId === activeId);
  const activeScore = activeIdx >= 0 ? scoreBackCam(devs[activeIdx], activeIdx) : -Infinity;
  let bestDev = null, bestScore = -Infinity;
  devs.forEach((d, i) => {
    if (!d.deviceId) return;
    const sc = scoreBackCam(d, i);
    if (sc > bestScore) {
      bestScore = sc;
      bestDev = d;
    }
  });
  if (bestDev && bestDev.deviceId !== activeId && bestScore > 0 && bestScore > activeScore + 10) {
    stream.getTracks().forEach((t) => t.stop());
    try {
      stream = await ask({ deviceId: { exact: bestDev.deviceId }, width: { ideal: 1920 }, height: { ideal: 1080 } });
    } catch {
      stream = await ask({ facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } });
    }
  }
  return stream;
}
async function startCamera() {
  initAudio();
  const note = $('mrNote');
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    note.textContent = 'Este navegador no deja usar la cámara.';
    return;
  }
  $('bCam').disabled = true;
  note.textContent = 'Prendiendo la cámara. En el Quest el permiso se llama «cámaras del visor».';
  try {
    const stream = await openBestBackStream();
    video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.className = 'camfeed';
    video.srcObject = stream;
    document.body.appendChild(video);
    await video.play();
    vidTex = new THREE.VideoTexture(video);
    vidTex.colorSpace = THREE.SRGBColorSpace;
    lensMat.uniforms.tVid.value = vidTex;
    note.textContent = `Cámara andando (${video.videoWidth} × ${video.videoHeight}). Ahora tocá «2. Entrar al balcón».`;
    $('bCam').textContent = 'Cámara prendida';
    $('bMR').disabled = false;
    const s0 = sampleVideoLight(video, stream.getVideoTracks?.()[0] || null, 'camera-live');
    if (s0) {
      saveSharedLight(s0);
      renderLightUI(s0);
    }
    startMenuCamLightLoop();
  } catch (e) {
    $('bCam').disabled = false;
    note.textContent = 'No se pudo usar la cámara: ' + ((e && (e.message || e.name)) || 'sin detalle') + '.';
  }
}

const fzC = document.createElement('canvas');
fzC.width = 16;
fzC.height = 12;
const fzX = fzC.getContext('2d', { willReadFrequently: true });
let fzPrev = null, fzLast = 0, fzCheck = 0;
function checkFreeze(now) {
  if (!video || video.readyState < 2 || now - fzCheck < 500) return;
  fzCheck = now;
  fzX.drawImage(video, 0, 0, 16, 12);
  const d = fzX.getImageData(0, 0, 16, 12).data;
  let u = 0;
  if (fzPrev) for (let i = 0; i < d.length; i += 4) u += Math.abs(d[i] - fzPrev[i]) + Math.abs(d[i + 1] - fzPrev[i + 1]);
  if (!fzPrev || u > 0) fzLast = now;
  fzPrev = d;
}
const camOK = () => !!video && video.readyState >= 2 && performance.now() - fzLast < 1500;

const LIGHT_SHARED_KEY = 'vr-hub.lastLightSample.v1';
const LIGHT_META = {
  pitch_dark: { icon: '🌑', label: 'Muy oscuro', tone: 'danger' },
  low_light: { icon: '🌆', label: 'Poca luz', tone: 'warn' },
  backlight: { icon: '🌤️', label: 'Contraluz fuerte', tone: 'warn' },
  overexposed: { icon: '☀️', label: 'Sol directo / Reflejo', tone: 'warn' },
  moderate: { icon: '💡', label: 'Luz moderada', tone: 'info' },
  optimal: { icon: '✨', label: 'Luz óptima', tone: 'good' }
};
const LIGHT_SRC = { 'camera-live': 'Cámara en vivo', camera: 'Medición cámara', xr: 'Sensor luz MR', sensor: 'Sensor de luz', shared: 'Medición reciente', clock: 'Estimación horaria' };
const lC = document.createElement('canvas');
lC.width = 64;
lC.height = 48;
const lX = lC.getContext('2d', { willReadFrequently: true });
let vrAvail = false, arAvail = false, lightReport = null, lightCtaId = null, menuLightInt = null, mrLightTip = '', mrLightCheck = 0, xrLightProbe = null;

function saveSharedLight(s) {
  if (!s || s.source === 'clock') return;
  try {
    sessionStorage.setItem(LIGHT_SHARED_KEY, JSON.stringify({ level: s.level, score: s.score, lux: s.lux, source: s.source, timestamp: s.timestamp || Date.now() }));
  } catch {}
}
function loadSharedLight() {
  try {
    const p = JSON.parse(sessionStorage.getItem(LIGHT_SHARED_KEY) || 'null');
    if (!p || !LIGHT_META[p.level] || Date.now() - (p.timestamp || 0) > 300000) return null;
    return { ...p, source: 'shared' };
  } catch {
    return null;
  }
}
function estimateClockLight() {
  const d = new Date(), h = d.getHours() + d.getMinutes() / 60;
  if (h >= 20.5 || h < 6.2) return { level: 'low_light', score: 22, source: 'clock', timestamp: Date.now() };
  if (h < 8 || h >= 18.2) return { level: 'moderate', score: 44, source: 'clock', timestamp: Date.now() };
  return { level: 'optimal', score: 68, source: 'clock', timestamp: Date.now() };
}
function sampleVideoLight(vid, track, source) {
  if (!vid || vid.readyState < 2 || !vid.videoWidth || !vid.videoHeight) return null;
  lX.drawImage(vid, 0, 0, 64, 48);
  const d = lX.getImageData(0, 0, 64, 48).data, N = 64 * 48, hist = new Uint32Array(64);
  let sumY = 0, sumSat = 0, dark = 0, bright = 0, clip = 0;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2], y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    sumY += y;
    hist[Math.min(63, y >> 2)]++;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx > 0) sumSat += (mx - mn) / mx;
    if (y < 34) dark++;
    if (y > 235) bright++;
    if (r > 248 && g > 248 && b > 248) clip++;
  }
  let acc = 0, p10 = 0, p50 = 0, p90 = 255, g10 = false, g50 = false;
  for (let b = 0; b < 64; b++) {
    acc += hist[b];
    const lv = b * 4 + 2;
    if (!g10 && acc >= N * 0.1) {
      p10 = lv;
      g10 = true;
    }
    if (!g50 && acc >= N * 0.5) {
      p50 = lv;
      g50 = true;
    }
    if (acc >= N * 0.9) {
      p90 = lv;
      break;
    }
  }
  let iso = null;
  try {
    const st = track?.getSettings?.();
    if (typeof st?.iso === 'number' && st.iso > 0) iso = st.iso;
  } catch {}
  const mean = sumY / N, contrast = Math.max(0, p90 - p10), darkR = dark / N, brightR = bright / N, clipR = clip / N, sat = sumSat / N;
  const eff = mean * (iso >= 1600 ? 0.78 : iso >= 800 ? 0.88 : 1);
  const scoreVal = Math.max(0, Math.min(100, Math.round((eff / 255) * 100)));
  let level = 'optimal';
  if (eff < 28 || (p50 < 24 && darkR > 0.7)) level = 'pitch_dark';
  else if (darkR > 0.25 && brightR > 0.16 && contrast > 150) level = 'backlight';
  else if (eff > 215 || brightR > 0.42 || clipR > 0.3) level = 'overexposed';
  else if (eff < 64 || (p50 < 56 && darkR > 0.46) || (eff < 78 && sat < 0.12 && contrast < 45)) level = 'low_light';
  else if (eff < 102 || contrast < 36) level = 'moderate';
  return { level, score: scoreVal, source, timestamp: Date.now() };
}
function sampleXRLight(est) {
  if (!est) return null;
  const sh = est.sphericalHarmonicsCoefficients, p = est.primaryLightIntensity;
  const amb = sh && sh.length >= 3 ? Math.max(0, 0.2126 * sh[0] + 0.7152 * sh[1] + 0.0722 * sh[2]) : 0;
  const pri = p ? Math.max(0, 0.2126 * (p.x || 0) + 0.7152 * (p.y || 0) + 0.0722 * (p.z || 0)) : 0;
  const v = amb + pri * 0.45;
  if (v <= 0.0001) return null;
  autoMrLightMul = THREE.MathUtils.clamp(0.75 + v * 0.55, 0.65, 1.45);
  if (v < 0.08) return { level: 'pitch_dark', score: Math.max(3, Math.round((v / 0.08) * 14)), source: 'xr', timestamp: Date.now() };
  if (v < 0.22) return { level: 'low_light', score: Math.round(15 + ((v - 0.08) / 0.14) * 18), source: 'xr', timestamp: Date.now() };
  if (v < 0.45) return { level: 'moderate', score: Math.round(35 + ((v - 0.22) / 0.23) * 20), source: 'xr', timestamp: Date.now() };
  if (v > 2.6) return { level: 'overexposed', score: 95, source: 'xr', timestamp: Date.now() };
  return { level: 'optimal', score: Math.min(86, Math.round(56 + ((v - 0.45) / 2.15) * 30)), source: 'xr', timestamp: Date.now() };
}
function getVentanaAdvice(r) {
  const m = LIGHT_META[r?.level] || LIGHT_META.moderate, isClock = r?.source === 'clock';
  const vrCta = vrAvail ? { id: 'vr', label: 'Jugar en VR (Escenario 3D)' } : { id: 'flat', label: 'Jugar en pantalla' };
  if (r.level === 'pitch_dark') return { m, head: 'Balcón muy oscuro: el escáner no detecta fachadas ni el tracking anda firme.', tip: 'Prendé una luz suave adentro y jugá en Operaciones Especiales o Escenarios 3D VR.', cta: vrCta, rec: 'vr', scan: 'Muy oscuro: marcá a mano o pasá a VR.' };
  if (r.level === 'low_light') return { m, head: isClock ? 'Es de noche: con poca luz el escáner real solo ve ventanas iluminadas.' : 'Poca luz afuera: cuesta ubicar edificios reales en MR.', tip: 'Recomendado ahora: jugá en los escenarios virtuales en VR (como Stalingrado o Noir).', cta: vrCta, rec: 'vr', scan: 'Poca luz: marcá ventanas a mano o pasá a VR.' };
  if (r.level === 'backlight') return { m, head: 'Contraluz fuerte desde la terraza/ventana.', tip: 'Acercate con cuidado para medir solo enfrente o jugá en VR.', cta: vrCta, rec: 'vr', scan: 'Contraluz fuerte: cambiá ángulo o probá VR.' };
  if (r.level === 'overexposed') return { m, head: 'Sol directo o reflejo intenso: cuidá los lentes del visor.', tip: 'Buscá sombra y nunca expongas los lentes del Quest al sol; jugá adentro en VR.', cta: vrCta, rec: 'vr', scan: 'Sol fuerte: buscá sombra o pasá a VR.' };
  if (r.level === 'moderate') return { m, head: isClock ? 'Luz de atardecer/amanecer: medí la luz para elegir entre MR o VR.' : 'Luz moderada: sirve para escanear edificios en MR o jugar en VR.', tip: 'Podés marcar ventanas extra con el gatillo o elegir Operaciones Especiales en VR.', cta: arAvail && video ? { id: 'mr', label: 'Entrar al balcón (MR)' } : null, rec: arAvail ? 'mr' : 'vr', scan: '' };
  return { m, head: isClock ? 'Horario diurno: tocá «Medir luz» para confirmar las condiciones.' : '¡Luz óptima! Ideal tanto para Balcón real (MR) como para VR.', tip: 'Prendé la cámara para jugar con tus edificios reales o entrá a los escenarios 3D.', cta: !isClock && arAvail ? (video ? { id: 'mr', label: 'Entrar al balcón (MR)' } : { id: 'cam', label: 'Prender cámara (MR)' }) : null, rec: !isClock && arAvail ? 'mr' : null, scan: '' };
}
function renderLightUI(r) {
  lightReport = r;
  const adv = getVentanaAdvice(r);
  $('lightBox').className = 'light-box tone-' + adv.m.tone;
  $('lightBadge').textContent = `${adv.m.icon} ${adv.m.label}`;
  $('lightSrc').textContent = r.lux != null ? `${LIGHT_SRC[r.source] || 'Luz'} · ${r.lux} lx` : LIGHT_SRC[r.source] || 'Luz';
  $('lightMeter').value = r.score;
  $('lightScore').textContent = r.score + '%';
  $('lightHead').textContent = adv.head;
  $('lightTip').textContent = adv.tip;
  lightCtaId = adv.cta ? adv.cta.id : null;
  const ctaBtn = $('bLightCta');
  if (adv.cta) {
    ctaBtn.hidden = false;
    ctaBtn.textContent = adv.cta.label;
  } else ctaBtn.hidden = true;
  $('bVR').classList.toggle('rec', adv.rec === 'vr' && vrAvail);
  $('bFlat').classList.toggle('rec', adv.rec === 'vr' && !vrAvail);
  $('bMR').classList.toggle('rec', adv.rec === 'mr' && arAvail && !$('bMR').disabled);
  $('bCam').classList.toggle('rec', adv.rec === 'mr' && arAvail && $('bMR').disabled);
}
function startMenuCamLightLoop() {
  clearInterval(menuLightInt);
  menuLightInt = setInterval(() => {
    if (state !== 'menu' || !video || video.readyState < 2) return;
    const s = sampleVideoLight(video, video.srcObject?.getVideoTracks?.()[0] || null, 'camera-live');
    if (s) {
      saveSharedLight(s);
      renderLightUI(s);
    }
  }, 1400);
}
async function measureLightQuick() {
  const btn = $('bLight');
  btn.disabled = true;
  btn.textContent = 'Midiendo…';
  try {
    if (video && video.readyState >= 2) {
      const s = sampleVideoLight(video, video.srcObject?.getVideoTracks?.()[0] || null, 'camera');
      if (s) {
        saveSharedLight(s);
        renderLightUI(s);
      }
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Sin acceso a cámara (requiere HTTPS).');
    const st = await openBestBackStream(), tr = st.getVideoTracks?.()[0] || null;
    const tv = document.createElement('video');
    tv.muted = true;
    tv.playsInline = true;
    tv.autoplay = true;
    tv.srcObject = st;
    try {
      await tv.play().catch(() => {});
      for (let i = 0; i < 30 && !tv.videoWidth; i++) await new Promise((r) => setTimeout(r, 60));
      await new Promise((r) => setTimeout(r, 380));
      const samples = [];
      for (let k = 0; k < 3; k++) {
        const s = sampleVideoLight(tv, tr, 'camera');
        if (s) samples.push(s);
        if (k < 2) await new Promise((r) => setTimeout(r, 170));
      }
      if (!samples.length) throw new Error('Sin imagen de cámara.');
      const last = samples[samples.length - 1];
      const final = { ...last, score: Math.round(samples.reduce((a, x) => a + x.score, 0) / samples.length), source: 'camera', timestamp: Date.now() };
      saveSharedLight(final);
      renderLightUI(final);
    } finally {
      tv.srcObject = null;
      st.getTracks().forEach((t) => t.stop());
    }
  } catch (e) {
    $('lightHead').textContent =
      e && e.name === 'NotAllowedError'
        ? 'Permiso de cámara denegado: habilitá «cámaras del visor» o jugá en VR.'
        : 'No se pudo medir la luz: ' + ((e && (e.message || e.name)) || 'sin detalle');
  } finally {
    btn.disabled = false;
    btn.textContent = '↻ Re-medir luz';
  }
}

function detectPixels(d, Wd, Hd) {
  const N = Wd * Hd, Y = new Float32Array(N), sky = new Uint8Array(N);
  let top = 0, topN = 0;
  for (let i = 0; i < N; i++) {
    const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], y = 0.299 * r + 0.587 * g + 0.114 * b;
    Y[i] = y;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0;
    sky[i] = (y > 105 && b >= r - 10 && b >= g - 30) || (y > 180 && sat < 0.2) ? 1 : 0;
    if (i < Wd * Math.floor(Hd * 0.2)) {
      top += y;
      topN++;
    }
  }
  const night = top / topN < 55, C = 8, outPts = [];
  if (!night) {
    const line = new Int16Array(Wd).fill(-1);
    for (let x = 0; x < Wd; x++) {
      if (!sky[x] || !sky[Wd + x]) continue;
      let lastSky = 0, gap = 0, y = 0;
      for (; y < Hd; y++) {
        if (sky[y * Wd + x]) {
          lastSky = y;
          gap = 0;
        } else if (++gap >= 3) break;
      }
      if (y < Hd) line[x] = lastSky + 1;
    }
    const band = Hd * 0.45;
    for (let cy = 0; cy < Hd / C; cy++) {
      for (let cx = 0; cx < Wd / C; cx++) {
        let n = 0, ex = 0, ey = 0, tot = 0;
        for (let py = cy * C; py < cy * C + C && py < Hd - 1; py++) {
          for (let px = cx * C; px < cx * C + C && px < Wd - 1; px++) {
            tot++;
            const s = line[px];
            if (s < 0) continue;
            const dy = py - s;
            if (dy < 2 || dy > band) continue;
            const i = py * Wd + px;
            if (sky[i]) continue;
            n++;
            ex += Math.abs(Y[i] - Y[i + 1]);
            ey += Math.abs(Y[i] - Y[i + Wd]);
          }
        }
        if (tot && n >= tot * 0.7 && (ex + ey) / n > 12 && ex / n > 4 && ey / n > 4 && Math.min(ex, ey) / Math.max(ex, ey) > 0.3) {
          outPts.push([(cx * C + C / 2) / Wd, (cy * C + C / 2) / Hd]);
        }
      }
    }
  } else {
    for (let cy = 0; cy < Hd / C; cy++) {
      for (let cx = 0; cx < Wd / C; cx++) {
        let mx = 0, mxi = 0, sum = 0, tot = 0;
        for (let py = cy * C; py < cy * C + C && py < Hd; py++) {
          for (let px = cx * C; px < cx * C + C && px < Wd; px++) {
            const i = py * Wd + px;
            tot++;
            sum += Y[i];
            if (Y[i] > mx) {
              mx = Y[i];
              mxi = i;
            }
          }
        }
        if (mx > 170 && sum / tot < 110) outPts.push([((mxi % Wd) + 0.5) / Wd, (Math.floor(mxi / Wd) + 0.5) / Hd]);
      }
    }
  }
  return { points: outPts, night };
}
window.__vr = {
  detectPixels,
  setMirrorMode: (m) => world.setMirrorMode(m),
  setExposureAndTemp: (e, t) => world.setExposureAndTemp(e, t),
  triggerOpAudio: (evName) => opAudio.triggerNow(evName),
  opAudioProfile: () => opAudio.getProfile(),
  getStats: () => ({
    ...perfStats,
    mirrorMode: world.state.mirrorMode,
    mirrorActiveMode: world.state.mirrorActiveMode,
    mr: questMR.getStats(),
    state,
    mode,
    mapId: activeMapId,
    splat: splatEnv.isActive()
  })
};

const dC = document.createElement('canvas');
dC.width = 160;
dC.height = 120;
const dX = dC.getContext('2d', { willReadFrequently: true });
const markerGeo = new THREE.BufferGeometry().setFromPoints([
  new THREE.Vector3(-1.2, -1.45, 0), new THREE.Vector3(1.2, -1.45, 0),
  new THREE.Vector3(1.2, 1.45, 0), new THREE.Vector3(-1.2, 1.45, 0)
]);
const markerMat = new THREE.LineBasicMaterial({ color: 0xd9b36a, fog: false });
const markerManualMat = new THREE.LineBasicMaterial({ color: 0xe2513d, fog: false });

function placeSpot(sp) {
  if (!sp.manual) sp.dir = sp.p.clone().applyQuaternion(calibQ()).applyQuaternion(sp.q);
  sp.pos = sp.origin.clone().addScaledVector(sp.dir, SPOT_D);
  sp.marker.position.copy(sp.pos);
  sp.marker.lookAt(sp.origin);
}
function farFromOthers(dir) {
  const lim = Math.cos(2.5 * D2R);
  return !spots.some((s) => s.dir.dot(dir) > lim);
}
function okElevation(dir) {
  const el = Math.asin(Math.max(-1, Math.min(1, dir.y))) / D2R;
  return el > -40 && el < 35;
}
function addSpot(sp) {
  sp.marker = new THREE.LineLoop(markerGeo, sp.manual ? markerManualMat : markerMat);
  mrGroup.add(sp.marker);
  spots.push(sp);
  placeSpot(sp);
}
function addManualSpot(origin, dir) {
  if (!farFromOthers(dir)) {
    toast('Ahí ya hay una ventana marcada');
    return;
  }
  addSpot({ manual: true, dir: dir.clone(), origin: origin.clone() });
  drawPanel();
}
function updateAllSpots() {
  spots.forEach(placeSpot);
  calibDirty = true;
}
function clearSpots() {
  for (const t of targets.slice()) removeTarget(t);
  for (const s of spots) mrGroup.remove(s.marker);
  spots = [];
}

let calibDirty = false, scanLast = 0, panelLast = 0, headPrev = null, headVel = 0;
function updateScan(dt, now) {
  camera.getWorldQuaternion(Q1);
  if (headPrev && dt > 0) {
    const ang = 2 * Math.acos(Math.min(1, Math.abs(Q1.dot(headPrev))));
    headVel += (ang / dt - headVel) * 0.2;
  }
  headPrev = (headPrev || new THREE.Quaternion()).copy(Q1);
  if (now - scanLast > 350 && headVel < 0.15 && camOK() && spots.length < 60) {
    scanLast = now;
    dX.drawImage(video, 0, 0, 160, 120);
    const { points } = detectPixels(dX.getImageData(0, 0, 160, 120).data, 160, 120);
    const origin = eyePos(new THREE.Vector3()), q = Q1.clone(), cq = calibQ();
    for (let i = points.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [points[i], points[j]] = [points[j], points[i]];
    }
    let added = 0;
    for (const [s, e] of points) {
      if (added >= 10 || spots.length >= 60) break;
      const p = pixelDir(s, e), dir = p.clone().applyQuaternion(cq).applyQuaternion(q);
      if (!okElevation(dir) || !farFromOthers(dir)) continue;
      addSpot({ manual: false, p, q, origin, dir });
      added++;
    }
  }
  if (now - panelLast > 400) {
    panelLast = now;
    drawPanel();
  }
  if (calibDirty && now - scanLast > 800) {
    calibDirty = false;
    store.set('vr.calib', calib);
  }
}

function startScan(clear) {
  state = 'scan';
  hideActive();
  alertMesh.visible = false;
  for (const t of targets.slice()) removeTarget(t);
  if (clear) clearSpots();
  spots.forEach((s) => {
    s.marker.visible = true;
  });
  music.intensity = 0;
  vrAction = null;
  headPrev = null;
  headVel = 1;
  syncHudVisibility();
  drawPanel();
  toast('Mirá los edificios y quedate quieto');
}
function finishScan() {
  if (spots.length < 6) {
    toast(`Faltan ${6 - spots.length} ventanas: gatillo para marcar`, 'bad');
    return;
  }
  store.set('vr.calib', calib);
  spots.forEach((s) => {
    s.marker.visible = false;
  });
  startPlay();
}
function updateLens() {
  const use = mode === 'mr' && vidTex && camOK();
  lensMat.uniforms.useVid.value = use ? 1 : 0;
  if (!use) return;
  scopeCam.updateWorldMatrix(true, false);
  camera.getWorldQuaternion(Q1);
  const qs = scopeCam.getWorldQuaternion(new THREE.Quaternion());
  const qm = Q1.clone().multiply(calibQ()).invert().multiply(qs);
  lensMat.uniforms.M.value.setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(qm));
  const [tx, ty] = camTan();
  lensMat.uniforms.tanCam.value.set(tx, ty);
}

/* ---------------- Flujo de Operaciones Especiales, Campaña y Avisos Centrados ---------------- */
let vrTitle = '', vrBadge = '', vrLines = [], vrUnlockMsg = '', vrPrompt = '', vrAction = null, vrIsFail = false;
let builtMapId = null, builtSeed = null, builtTime = null;

function prepareScene(mapId, skyKey, seedNum, faction) {
  activeMapId = mapId;
  activeFaction = faction || 'modern';
  const p = SKIES[skyKey] || SKIES.day;
  if (builtMapId !== mapId) {
    for (const t of targets.slice()) removeTarget(t);
    world.buildScenario(mapId);
    builtMapId = mapId;
    builtSeed = null;
  }
  world.applyPalette(p, skyKey);
  const seedKey = `${mapId}:${seedNum}:${skyKey}`;
  if (builtSeed !== seedKey || builtTime !== skyKey) {
    for (const t of targets.slice()) removeTarget(t);
    world.buildCity(seedNum, p);
    builtSeed = seedKey;
    builtTime = skyKey;
  }
  world.setSplatActive(splatEnv.isActive());
  const soundProfile = activeOp?.soundProfile || activeOp?.id || (mapId === 'mostar' || mapId === 'mostar_alt' ? 'mostar' : 'urban');
  opAudio.setProfile(soundProfile, world.state);
  music.theme = OP_MUSIC_CHORDS[soundProfile] ? soundProfile : (activeOp?.id || (mapId === 'mostar' || mapId === 'mostar_alt' ? 'mostar' : 'default'));
  rebuildRay();
}

function prepareCurrentContext() {
  if (gameMode === 'ops') {
    const op = getResolvedOp();
    activeOp = op;
    L = {
      name: op.name, time: op.sky, kills: op.kills, conc: op.conc,
      aimT: op.aimT, idleT: op.idleT, civEvery: op.civEvery,
      civMax: op.civMax, maxDist: op.maxDist, hitChance: op.hitChance
    };
    prepareScene(op.mapId, op.sky, 100 + opIdx * 10 + op.sideIdx, op.faction);
    const sigIdx = WEAPONS.findIndex((w) => w.id === op.weaponId);
    if (sigIdx >= 0) {
      weaponIdx = sigIdx;
      W = WEAPONS[sigIdx];
    }
  } else {
    activeOp = null;
    levelIdx = sel;
    L = LEVELS[levelIdx];
    prepareScene(MAPS[mapIdx].id, L.time, levelIdx + 1, 'modern');
    ensureValidWeapon();
  }
  applyWeaponVisuals();
  populateArmoryRack();
}

function resetPlayerToMapSpawn() {
  const sp = getMapDef(activeMapId).spawn;
  const initYaw = sp.yaw || 0;
  velY = 0;
  climbAnim = null;
  handGrab[0] = handGrab[1] = null;
  vrYaw = initYaw;
  vrPitch = 0;
  if (activeSharedMap?.spawnPoint) {
    dolly.position.set(
      activeSharedMap.spawnPoint[0] || 0,
      activeSharedMap.spawnPoint[1] || 0,
      activeSharedMap.spawnPoint[2] || 0
    );
    return;
  }
  if (renderer.xr.isPresenting) {
    dolly.rotation.y = 0;
    const ho = getHeadOffsetXZ(vrYaw);
    dolly.position.set(sp.x - ho.x, sp.y, sp.z - ho.z);
    syncVrTurnRig();
  } else {
    syncVrTurnRig();
    dolly.rotation.y = 0;
    dolly.position.set(sp.x, sp.y, sp.z);
    yaw = initYaw;
    pitch = -0.02;
    flatStance = 0;
    camera.position.set(0, 1.62, 0);
  }
}

function computeMissionWind() {
  if (mode === 'mr') return 0;
  if (gameMode === 'ops') {
    const id = activeOp?.id;
    if (id === 'finlandia') return -2.8;
    if (id === 'desierto') return 3.4;
    if (id === 'noir') return 2.1;
    if (id === 'mostar') return 1.8;
    if (id === 'vietnam') return 1.4;
    return -1.6;
  }
  if (levelIdx === 0) return 0;
  return (levelIdx % 2 === 0 ? 1 : -1) * (1.1 + levelIdx * 0.55);
}

function startPlay() {
  for (const rk of rockets.slice()) scene.remove(rk.grp);
  rockets.length = 0;
  playerBullets.length = 0;
  threatAlpha = 0;
  suppressionT = 0;
  coverRested = false;
  clearGrenades();
  clearEnemyTracers();
  clearShards();
  clearDebris();
  clearDecals();
  world.resetDestructibleCovers();
  playerCampTime = 0;
  aimBloom = 0;
  vrRecoilPitch = 0;
  vrRecoilYaw = 0;
  sprintHeld = false;
  vrSprintActive = false;
  shells.length = 0;
  sparks.length = 0;
  shellInst.userData.hadActive = true;
  sparkInst.userData.hadActive = true;

  if (mode === 'mr') {
    if (gameMode === 'ops') {
      const op = getResolvedOp();
      activeOp = op;
      activeFaction = op.faction;
      L = { name: op.name, time: op.sky, kills: op.kills, conc: op.conc, aimT: op.aimT, idleT: op.idleT, civEvery: op.civEvery, civMax: op.civMax, maxDist: op.maxDist, hitChance: op.hitChance };
      const sigIdx = WEAPONS.findIndex((w) => w.id === op.weaponId);
      if (sigIdx >= 0) {
        weaponIdx = sigIdx;
        W = WEAPONS[sigIdx];
      }
      opAudio.setProfile(op.soundProfile || op.id, world.state);
      music.theme = OP_MUSIC_CHORDS[op.soundProfile] ? op.soundProfile : op.id;
    } else {
      activeOp = null;
      activeFaction = 'modern';
      levelIdx = sel;
      L = LEVELS[sel];
      ensureValidWeapon();
    }
    for (const t of targets.slice()) removeTarget(t);
  } else {
    prepareCurrentContext();
    resetPlayerToMapSpawn();
  }

  kills = 0;
  maxLives = L.lives || 3;
  lives = maxLives;
  civMistakes = 0;
  streak = 0;
  currentRangeM = 0;
  currentWindMps = computeMissionWind();
  weaponInventory.clear();
  for (const wp of WEAPONS) {
    weaponInventory.set(wp.id, { mag: wp.mag, reserve: wp.reserve ?? wp.mag * 2 });
  }
  const initInv = weaponInventory.get(W.id) || { mag: W.mag, reserve: W.reserve ?? W.mag * 2 };
  ammo = initInv.mag;
  reserveAmmo = initInv.reserve;
  grenadeCount = 3;
  armoryGrenadeRefills = 1;
  reloading = false;
  reloadT = 0;
  activeReloadTried = false;
  ammoAlertT = 0;
  fireCd = 0;
  weaponState.carbineBurstLeft = 0;
  weaponState.carbineBurstCd = 0;
  weaponState.lmgHeat = 0;
  weaponState.lmgOverheated = false;
  weaponState.lmgOverheatT = 0;
  weaponState.lmgBipod = false;
  weaponState.m28Focus = false;
  weaponState.perfectReloadBonus = false;
  populateArmoryRack();
  slowMoT = 0;
  slowMoDur = 0;
  slowMoCd = 0;
  pendingVictoryT = 0;
  roundShots = 0;
  roundHits = 0;
  roundDamageTaken = 0;
  roundDecoyBaited = 0;
  roundTime = 0;
  lastSpotterToastT = -10;
  $('slowmo')?.classList.remove('on');
  decoyActiveT = 0;
  decoyCdT = 0;
  breathStamina = 3.5;
  breathExhausted = false;
  breathHeld = false;
  if (world.state.playerDecoy) world.state.playerDecoy.raised = false;
  enemyTimer = 0.85;
  civTimer = 2.4;
  decoyTimer = 5.0;
  triggerHeldVR = mouseFireHeld = keyFireHeld = touchFireHeld = false;
  applyWeaponVisuals();

  if (activeOp && activeOp.ace) {
    aceState = { def: activeOp.ace, hp: activeOp.ace.hp, maxHp: activeOp.ace.hp, target: null, timer: 4.5, defeated: false };
  } else {
    aceState = null;
  }
  updateBossUI();

  for (const gp of world.state.glassPanes || []) {
    if (gp) {
      gp.visible = !world.state.splatActive && !world.state.externalMapActive;
      gp.userData.broken = false;
    }
  }
  const glassInstSet = new Set();
  for (const gp of world.state.cityGlassPanes || []) {
    if (gp) {
      gp.visible = !world.state.splatActive && !world.state.externalMapActive;
      gp.userData.broken = false;
      if (gp.userData.glassInst && gp.userData.glassMatrix && gp.userData.glassInstId !== undefined) {
        gp.userData.glassInst.setMatrixAt(gp.userData.glassInstId, gp.userData.glassMatrix);
        glassInstSet.add(gp.userData.glassInst);
      }
    }
  }
  for (const gi of glassInstSet) {
    gi.instanceMatrix.needsUpdate = true;
  }
  if (mode !== 'mr') {
    const spawnedCount = spawnFixedEnemyRoster(L.kills);
    if (spawnedCount > 0 && spawnedCount !== L.kills) {
      L = { ...L, kills: spawnedCount };
    }
    rebuildRay();
  }

  if (gameMode === 'ops' || sel === 0) score = 0;
  levelStartScore = score;
  state = 'playing';
  vrAction = null;
  alertMesh.visible = false;
  initAudio();
  const soundProfile = activeOp?.soundProfile || activeOp?.id || (activeMapId === 'mostar' || activeMapId === 'mostar_alt' ? 'mostar' : 'urban');
  opAudio.setProfile(soundProfile, world.state);
  opAudio.setPlaying(true);
  music.theme = OP_MUSIC_CHORDS[soundProfile] ? soundProfile : (activeOp?.id || (activeMapId === 'mostar' || activeMapId === 'mostar_alt' ? 'mostar' : 'default'));
  music.intensity = gameMode === 'ops' ? 3 : Math.min(4, sel + 1);

  document.body.classList.add('in-play');
  $('menu').hidden = true;
  $('card').hidden = true;
  scoped = false;
  if ($('helpDialog')?.open) $('helpDialog').close();
  syncHudVisibility();
  drawVrHelpBtn();
  updateHUD();
  if (activeOp) {
    toast(`${activeOp.icon} ${activeOp.name} · ${L.kills} enemigos${aceState ? ' + As rival' : ''}`);
    radioSay('start');
  } else {
    toast(`🎯 ${L.kills} enemigos en posiciones fijas · Nivel ${levelIdx + 1}`);
  }
}

function endPlayUI() {
  opAudio.setPlaying(false);
  document.body.classList.remove('in-play');
  $('hud').hidden = true;
  if ($('topLeftBar')) $('topLeftBar').hidden = true;
  if ($('helpDialog')?.open) $('helpDialog').close();
  if ($('objHint')) $('objHint').hidden = true;
  vrInfoCard.visible = false;
  infoBadgeInst.visible = false;
  $('cross').hidden = true;
  if ($('ammoCorner')) $('ammoCorner').hidden = true;
  weaponLaserLine.visible = false;
  weaponLaserDot.visible = false;
  clearGrenades();
  $('scope').classList.remove('thermal-on');
  $('scope').hidden = true;
  $('touch').hidden = true;
  $('bossBar').hidden = true;
  $('radio').classList.remove('on');
  $('threat').style.setProperty('--tl', '0');
  $('threat').style.setProperty('--tc', '0');
  $('threat').style.setProperty('--tr', '0');
  scoped = false;
  breathHeld = false;
  triggerHeldVR = mouseFireHeld = keyFireHeld = touchFireHeld = false;
  if (document.pointerLockElement) document.exitPointerLock();
  syncHudVisibility();
}

function hideActive() {
  for (const t of targets) {
    if (t.state !== 'dead') {
      t.state = 'out';
      t.t = 0;
      if (t.glint) t.glint.visible = false;
    }
  }
  for (const rk of rockets.slice()) scene.remove(rk.grp);
  rockets.length = 0;
  playerBullets.length = 0;
  clearGrenades();
  clearEnemyTracers();
}

function evaluateRoundMedals() {
  const parTime = L.parTime || (26 + L.kills * 9 + (aceState ? 18 : 0));
  const list = [
    { id: 'no_damage', icon: '🛡️', name: 'Sin daño', hint: '0 heridas ni civiles', earned: roundDamageTaken === 0 && civMistakes === 0 },
    { id: 'perfect_acc', icon: '🎯', name: '100% precisión', hint: 'Sin errar disparos', earned: roundShots > 0 && roundHits >= roundShots },
    { id: 'decoy_master', icon: '🪖', name: 'Señuelo táctico', hint: 'Atraer fuego con casco', earned: roundDecoyBaited > 0 },
    { id: 'fast_round', icon: '⚡', name: 'Ronda rápida', hint: `< ${parTime}s (${Math.round(roundTime)}s)`, earned: roundTime <= parTime }
  ];
  const key = gameMode === 'ops' && activeOp ? (activeOp.medalsKey || `ops:${activeOp.id}`) : `camp:${levelIdx}`;
  const prev = Array.isArray(earnedMedals[key]) ? earnedMedals[key] : [];
  const merged = new Set(prev);
  for (const m of list) if (m.earned) merged.add(m.id);
  earnedMedals[key] = Array.from(merged);
  store.set('vr.medals', earnedMedals);
  return list;
}

function renderMedalsHtml(list) {
  return `<div class="medals-row">${list.map((m) => `<span class="medal-pill${m.earned ? '' : ' off'}" title="${m.hint}">${m.icon} ${m.name}</span>`).join('')}</div>`;
}

const MEDAL_ICONS = { no_damage: '🛡️', perfect_acc: '🎯', decoy_master: '🪖', fast_round: '⚡' };
function formatStoredMedals(key) {
  const arr = earnedMedals[key];
  if (!Array.isArray(arr) || !arr.length) return '';
  return arr.map((id) => MEDAL_ICONS[id] || '').join('');
}

function levelComplete() {
  state = 'done';
  pendingVictoryT = 0;
  slowMoT = 0;
  $('slowmo')?.classList.remove('on');
  hideActive();
  sfx.win();
  endPlayUI();
  if (score > best) {
    best = score;
    store.set('vr.best', best);
  }
  music.intensity = 1;

  const roundMedals = evaluateRoundMedals();
  const medalsHtml = renderMedalsHtml(roundMedals);
  const earnedIcons = roundMedals.filter((m) => m.earned).map((m) => `${m.icon} ${m.name}`).join(' · ');
  const vrMedalLine = earnedIcons ? `Medallas: ${earnedIcons}` : 'Sin medallas nuevas en esta ronda';

  if (gameMode === 'ops' && activeOp) {
    const stars = lives === 3 && civMistakes === 0 ? 3 : lives >= 2 ? 2 : 1;
    const sKey = activeOp.starsKey || activeOp.id;
    const prevStars = opsStars[sKey] || 0;
    if (stars > prevStars) {
      opsStars[sKey] = stars;
      store.set('vr.opsStars', opsStars);
    }
    const newlyUnlocked = WEAPONS.find((w) => w.unlockOp === activeOp.id && (!w.unlockSide || w.unlockSide === activeOp.sideId) && prevStars === 0);
    const unlockHtml = newlyUnlocked ? `<div class="unlock-banner">🎁 <b>¡Arma histórica desbloqueada para Campaña!</b> ${newlyUnlocked.icon} <b>${newlyUnlocked.name}</b></div>` : '';
    const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    const nextOp = SPECIAL_OPS[(opIdx + 1) % SPECIAL_OPS.length];
    const hasNext = opIdx < SPECIAL_OPS.length - 1;
    const baseOp = SPECIAL_OPS[opIdx];
    const otherSideIdx = activeOp.sideIdx === 0 ? 1 : 0;
    const otherSide = baseOp?.sides?.[otherSideIdx];
    radioSay('win');

    const cardBtns = [
      {
        label: hasNext ? `Siguiente: ${nextOp.name}` : 'Rejugar Operación',
        primary: true,
        fn: () => {
          if (hasNext) {
            opIdx++;
            store.set('vr.opIdx', opIdx);
          }
          startPlay();
        }
      }
    ];
    if (otherSide) {
      cardBtns.push({
        label: `⇄ Jugar bando: ${otherSide.shortLabel || otherSide.label}`,
        fn: () => {
          setOpSide(activeOp.id, otherSideIdx);
          startPlay();
        }
      });
    }
    cardBtns.push({ label: 'Menú principal', fn: showMenu });

    showCard(
      `<p class="eyebrow">Operación Especial Superada · ${activeOp.era} · ${activeOp.sideIcon} ${activeOp.sideLabel}</p>
       <h2 class="card-h">${activeOp.name}</h2>${unlockHtml}${medalsHtml}
       <div class="stats"><div><b>${starStr}</b><small>Calificación</small></div><div><b>${score}</b><small>Puntos</small></div><div><b>${lives}/${maxLives}</b><small>Vidas</small></div></div>
       <p class="lead dim">${activeOp.radio.win[1]}</p>`,
      cardBtns,
      'OPERACIÓN COMPLETADA',
      `${activeOp.name.toUpperCase()} (${activeOp.sideShort.toUpperCase()}) · ${starStr}`,
      [`Puntos ${score} · Vidas ${lives}/${maxLives}`, vrMedalLine, newlyUnlocked ? `DESBLOQUEADO: ${newlyUnlocked.name}` : (otherSide ? `Probá bando: ${otherSide.shortLabel}` : `Próxima: ${nextOp.name}`)],
      newlyUnlocked ? `ARMA DESBLOQUEADA: ${newlyUnlocked.name.toUpperCase()}` : '',
      hasNext ? 'siguiente operación' : 'rejugar',
      () => {
        if (hasNext) {
          opIdx++;
          store.set('vr.opIdx', opIdx);
        }
        startPlay();
      },
      false
    );
    return;
  }

  const prevUnlocked = unlocked;
  const last = levelIdx === LEVELS.length - 1;
  if (!last) {
    unlocked = Math.max(unlocked, levelIdx + 2);
    store.set('vr.unlocked', unlocked);
    sel = levelIdx + 1;
  }
  const newlyUnlocked = WEAPONS.find((w) => !w.unlockOp && w.unlockLv > prevUnlocked && w.unlockLv <= unlocked);
  const unlockHtml = newlyUnlocked ? `<div class="unlock-banner">🎁 <b>¡Nueva arma desbloqueada!</b> ${newlyUnlocked.icon} <b>${newlyUnlocked.name}</b> — ${newlyUnlocked.desc}</div>` : '';
  const unlockVR = newlyUnlocked ? `NUEVA ARMA: ${newlyUnlocked.name.toUpperCase()}` : '';
  if (newlyUnlocked) {
    weaponIdx = WEAPONS.indexOf(newlyUnlocked);
    W = newlyUnlocked;
    store.set('vr.weapon', W.id);
    applyWeaponVisuals();
  }

  if (last) {
    showCard(
      `<p class="eyebrow">Ciudad asegurada · ${MAPS[mapIdx].name}</p><h2 class="card-h">Terminaste la campaña</h2>${unlockHtml}${medalsHtml}
       <div class="stats"><div><b>${score}</b><small>Puntos</small></div><div><b>${best}</b><small>Récord</small></div><div><b>${lives}</b><small>Vidas</small></div></div>`,
      [{ label: 'Jugar de nuevo', primary: true, fn: () => { sel = 0; startPlay(); } }, { label: 'Menú y Operaciones', fn: showMenu }],
      'CIUDAD ASEGURADA',
      'CAMPAÑA COMPLETA',
      [`Puntos ${score} · Récord ${best}`, `Vidas restantes: ${lives}/${maxLives}`, vrMedalLine],
      unlockVR,
      'jugar de nuevo',
      () => {
        sel = 0;
        startPlay();
      },
      false
    );
  } else {
    const n = levelIdx + 2;
    showCard(
      `<p class="eyebrow">Nivel ${levelIdx + 1} superado · ${MAPS[mapIdx].name}</p><h2 class="card-h">${LEVELS[levelIdx].name}</h2>${unlockHtml}${medalsHtml}
       <div class="stats"><div><b>${score}</b><small>Puntos</small></div><div><b>${lives}</b><small>Vidas</small></div><div><b>${n}</b><small>Sigue</small></div></div>
       <p class="lead dim">Próximo: ${LEVELS[n - 1].name}. Podés seguir con ${W.icon} ${W.name} o volver al menú.</p>`,
      [{ label: 'Siguiente nivel', primary: true, fn: startPlay }, { label: 'Menú / Cambiar arma', fn: showMenu }],
      `NIVEL ${levelIdx + 1} SUPERADO`,
      LEVELS[levelIdx].name.toUpperCase(),
      [`Puntos ${score} · Vidas ${lives}/${maxLives}`, `Próximo: Nivel ${n} · ${LEVELS[n - 1].name}`, vrMedalLine],
      unlockVR,
      'siguiente nivel',
      startPlay,
      false
    );
  }
}

function fail(reason) {
  state = 'failed';
  hideActive();
  sfx.lose();
  endPlayUI();
  music.intensity = 0;
  const ctxName = activeOp ? activeOp.name : `Nivel ${levelIdx + 1} · ${MAPS[mapIdx].name}`;
  showCard(
    `<p class="eyebrow">Misión fallida · ${ctxName}</p><h2 class="card-h">${reason}</h2>
     <div class="stats"><div><b>${kills}/${L.kills}</b><small>Enemigos</small></div><div><b>${levelStartScore}</b><small>Puntos al reintentar</small></div><div><b>${best}</b><small>Récord</small></div></div>`,
    [{ label: 'Reintentar', primary: true, fn: retry }, { label: 'Menú', fn: showMenu }],
    'MISIÓN FALLIDA',
    ctxName.toUpperCase(),
    [reason, `Enemigos neutralizados: ${kills}/${L.kills}`],
    '',
    'reintentar',
    retry,
    true
  );
}
function retry() {
  score = levelStartScore;
  startPlay();
  score = levelStartScore;
  updateHUD();
}

function showCard(html, buttons, vt, vb, vl, vUnlock, vp, va, isFail) {
  $('cardBody').innerHTML = `<nav class="top-nav" aria-label="Navegación de resumen"><a class="back-hub" href="/">← Volver al índice</a></nav>` + html;
  const row = document.createElement('div');
  row.className = 'actions';
  let primaryBtn = null;
  buttons.forEach((b) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'btn' + (b.primary ? ' primary' : '');
    el.textContent = b.label;
    el.addEventListener('click', () => {
      initAudio();
      b.fn();
    });
    if (b.primary) primaryBtn = el;
    row.appendChild(el);
  });
  $('cardBody').appendChild(row);
  $('card').hidden = false;
  $('menu').hidden = true;
  if (primaryBtn && !renderer.xr.isPresenting) setTimeout(() => primaryBtn.focus(), 30);

  vrTitle = vt;
  vrBadge = vb;
  vrLines = vl;
  vrUnlockMsg = vUnlock || '';
  vrPrompt = vp;
  vrAction = va;
  vrIsFail = !!isFail;
  alertSnapNext = true;
  drawAlertVR();
  drawPanel();
}

function showMenu() {
  state = 'menu';
  endPlayUI();
  hideActive();
  music.intensity = 0;
  music.theme = 'default';
  $('card').hidden = true;
  $('menu').hidden = false;

  $('bModeOps').setAttribute('aria-pressed', String(gameMode === 'ops'));
  $('bModeCamp').setAttribute('aria-pressed', String(gameMode === 'camp'));
  $('opsPanel').hidden = gameMode !== 'ops';
  $('campPanel').hidden = gameMode !== 'camp';
  syncOpsArmoryUI();

  if (gameMode === 'ops') {
    const opsBox = $('ops');
    opsBox.innerHTML = '';
    SPECIAL_OPS.forEach((baseOp, i) => {
      const selSideIdx = getOpSideIdx(baseOp);
      const op = resolveSpecialOp(baseOp, selSideIdx);
      const st = opsStars[op.starsKey] || 0;
      const starBadge = st > 0 ? '★'.repeat(st) + '☆'.repeat(3 - st) : 'SIN JUGAR';
      const opMedals = formatStoredMedals(op.medalsKey);
      const sig = WEAPONS.find((w) => w.id === op.weaponId);

      const card = document.createElement('div');
      card.className = 'op-card';
      card.setAttribute('role', 'button');
      card.tabIndex = 0;
      card.setAttribute('aria-pressed', String(i === opIdx));
      card.innerHTML = `
        <div class="op-top"><span class="op-era">${op.icon} ${op.era} · ${op.sideIcon} ${op.sideShort}</span><span class="op-stars">${starBadge}</span></div>
        <div class="op-title">${op.name}</div>
        <div class="op-sub">${op.subtitle}</div>
        <div class="op-desc">${op.desc}</div>
        <div class="op-meta"><span class="tag">${sig ? `${sig.icon} ${sig.name}` : ''}</span>${op.ace ? `<span class="tag warn">Duelo: ${op.ace.name}</span>` : ''}${opMedals ? `<span class="tag">${opMedals}</span>` : ''}</div>`;

      if (Array.isArray(baseOp.sides) && baseOp.sides.length >= 2) {
        const sw = document.createElement('div');
        sw.className = 'side-switch';
        baseOp.sides.forEach((sDef, sIdx) => {
          const sKey = sIdx === 0 ? baseOp.id : `${baseOp.id}:${sDef.id}`;
          const sStars = opsStars[sKey] || 0;
          const sStr = sStars > 0 ? '★'.repeat(sStars) + '☆'.repeat(3 - sStars) : '☆☆☆';
          const sb = document.createElement('button');
          sb.type = 'button';
          sb.className = 'side-btn';
          sb.setAttribute('aria-pressed', String(sIdx === selSideIdx));
          sb.innerHTML = `<span>${sDef.icon || ''} ${sDef.shortLabel || sDef.label}</span><span class="side-stars">${sStr}</span>`;
          sb.addEventListener('click', (ev) => {
            ev.stopPropagation();
            opIdx = i;
            store.set('vr.opIdx', i);
            setOpSide(baseOp.id, sIdx);
            showMenu();
          });
          sw.appendChild(sb);
        });
        card.appendChild(sw);
      }

      const selectCard = () => {
        opIdx = i;
        store.set('vr.opIdx', i);
        showMenu();
      };
      card.addEventListener('click', selectCard);
      card.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          selectCard();
        }
      });
      opsBox.appendChild(card);
    });
  } else {
    const mapsBox = $('maps');
    mapsBox.innerHTML = '';
    MAPS.forEach((mp, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.setAttribute('aria-pressed', String(i === mapIdx));
      b.innerHTML = `<span class="chip-title">${mp.icon} ${mp.name}</span><small>${mp.short}</small>`;
      b.addEventListener('click', () => {
        mapIdx = i;
        store.set('vr.map', mp.id);
        showMenu();
      });
      mapsBox.appendChild(b);
    });

    const lvBox = $('levels');
    lvBox.innerHTML = '';
    LEVELS.forEach((lv, i) => {
      const canPlay = freeArsenal || i < unlocked;
      const med = formatStoredMedals(`camp:${i}`);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.disabled = !canPlay;
      b.setAttribute('aria-pressed', String(i === sel));
      b.innerHTML = `<b>${i + 1}</b><small>${lv.name}</small><span class="chip-medals">${med}</span>`;
      b.addEventListener('click', () => {
        sel = i;
        showMenu();
      });
      lvBox.appendChild(b);
    });

    $('bUnlockAll').textContent = freeArsenal ? '🔒 Volver a progresión normal' : '🔓 Probar todo el arsenal';
    const wpBox = $('weapons');
    wpBox.innerHTML = '';
    WEAPONS.forEach((wp, i) => {
      const avail = isWeaponUnlocked(i);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.disabled = !avail;
      b.setAttribute('aria-pressed', String(i === weaponIdx));
      let badge = '';
      if (!avail) {
        badge = wp.unlockOp ? `<span class="tag">Op. Especial</span>` : `<span class="tag">Nivel ${wp.unlockLv}</span>`;
      } else if (wp.warn) {
        badge = `<span class="tag warn">${wp.warn}</span>`;
      }
      b.innerHTML = `<span class="chip-title">${wp.icon} ${wp.name} ${badge}</span><small>${wp.desc}</small>`;
      b.addEventListener('click', () => {
        weaponIdx = i;
        W = wp;
        store.set('vr.weapon', wp.id);
        applyWeaponVisuals();
        showMenu();
      });
      wpBox.appendChild(b);
    });
  }

  $('best').textContent =
    best > 0
      ? `Récord: ${best} puntos · Superar Operaciones Especiales desbloquea sus armas históricas en Campaña.`
      : 'Probá «Duelo en Stalingrado (1942)» u otra Operación Especial, o pasá a Campaña Urbana.';

  prepareCurrentContext();
  syncManualReloadUI();
  vrBadge = gameMode === 'ops' ? `${activeOp.era.toUpperCase()} · ${activeOp.sideShort.toUpperCase()}` : 'CAMPAÑA URBANA';
  vrTitle = gameMode === 'ops' ? activeOp.name.toUpperCase() : 'VENTANA ROJA';
  vrLines = gameMode === 'ops' ? [activeOp.sideLabel, activeOp.subtitle] : [`Nivel ${sel + 1}: ${LEVELS[sel].name}`];
  vrUnlockMsg = '';
  vrPrompt = 'empezar';
  vrIsFail = false;
  vrAction = startPlay;
  alertSnapNext = true;
  drawAlertVR();
  drawPanel();
}

/* ---------------- HUD, Toast y Cartel VR ---------------- */
let toastTimer = null, toastMsg = '', toastBad = false;
function toast(msg, kind) {
  toastMsg = msg;
  toastBad = kind === 'bad';
  const el = $('toast');
  el.textContent = msg;
  el.className = 'on' + (toastBad ? ' bad' : '');
  drawToastVR();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.className = '';
    toastMsg = '';
    toastMesh.visible = false;
  }, 1950);
}
function drawToastVR() {
  const g = toastCanvas.getContext('2d');
  g.fillStyle = '#080b11';
  g.fillRect(0, 0, 720, 92);
  g.strokeStyle = toastBad ? 'rgba(226,81,61,0.85)' : 'rgba(217,179,106,0.65)';
  g.lineWidth = 3;
  g.strokeRect(2, 2, 716, 88);
  g.fillStyle = toastBad ? '#ff6f5c' : '#ece6d6';
  g.font = '600 28px "IBM Plex Mono", ui-monospace, monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(toastMsg.toUpperCase().slice(0, 42), 360, 48);
  toastTex.needsUpdate = true;
  toastMesh.visible = renderer.xr.isPresenting;
}

const hearts = () => '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, maxLives - lives));
function bulletsText() {
  if (reloading) return 'RECARGANDO…';
  if (isLimitedAmmoActive()) return `${ammo}+${reserveAmmo} · 💣${grenadeCount}`;
  if (W.mag <= 8) return `${'▮'.repeat(ammo) + '▯'.repeat(W.mag - ammo)} · 💣${grenadeCount}`;
  return `${ammo}/${W.mag} · 💣${grenadeCount}`;
}
function stanceLabel() {
  const y = dolly.position.y, h = getLocalHeadHeight();
  const sprinting = !scoped && !scopeRenderedActive && playerMoveSpeed > 4.1;
  const post = sprinting ? 'CORRIENDO' : h < 0.62 ? 'CUERPO A TIERRA' : h < 1.18 ? 'AGACHADO' : 'DE PIE';
  return y > 0.35 ? `${post} · ALTURA +${y.toFixed(1)}M` : post;
}

function updateHUD() {
  $('hLevel').textContent = activeOp
    ? `${activeOp.era.toUpperCase()} · ${activeOp.name.toUpperCase()}`
    : `${MAPS[mapIdx].name} · NIVEL ${levelIdx + 1} (${L.name})`;
  $('hObj').textContent = `ENEMIGOS ${kills}/${L.kills}`;
  $('hStance').textContent = stanceLabel();
  $('hScore').textContent = String(score).padStart(5, '0');
  $('hWeapon').textContent = `${W.icon} ${W.name}`;
  if ($('hTelemetry')) {
    const mult = streak >= 6 ? 2.5 : streak >= 4 ? 2.0 : streak >= 2 ? 1.5 : streak >= 1 ? 1.25 : 1.0;
    const dTxt = currentRangeM > 0 ? `${currentRangeM}m` : '---';
    const wTxt = Math.abs(currentWindMps) < 0.2 ? 'CALMA' : `${currentWindMps > 0 ? '+' : ''}${currentWindMps.toFixed(1)}m/s`;
    $('hTelemetry').textContent = `DIST ${dTxt} · VIENTO ${wTxt} · ZOOM ${scopeZoomFactor.toFixed(1)}x · RACHA ×${mult.toFixed(mult % 1 === 0 ? 1 : 2)}`;
  }
  $('hLives').textContent = hearts();
  $('hAmmo').textContent = bulletsText();
  if ($('hSpecBtn')) $('hSpecBtn').textContent = `⚙️ ${getWeaponSpecBadge(W)} (V)`;
  drawRifleHud();
  updateAmmoCorner(true);
  const db = $('hDecoyBtn');
  if (db) {
    db.textContent = decoyActiveT > 0 ? '🪖 SEÑUELO ACTIVO' : decoyCdT > 0 ? `🪖 Señuelo (${Math.ceil(decoyCdT)}s)` : '🪖 Señuelo (T)';
  }
  const bb = $('hBreathBtn');
  if (bb) {
    bb.textContent = breathHeld && !breathExhausted ? `🫁 Pulso ${Math.round((breathStamina / 3.5) * 100)}%` : '🫁 Pulso (Shift)';
  }
  drawPanel();
  updateEnemyCounterUI();
}

function drawPanel() {
  const aceHp = aceState && !aceState.defeated ? aceState.hp : -1;
  const key = `${state}|${gameMode}|${activeMapId}|${levelIdx}|${kills}/${L.kills}|${aceHp}|${lives}|${W.id}|${ammo}/${reserveAmmo}|${grenadeCount}|${reloading ? 1 : 0}|${stanceLabel()}|${score}|${spots.length}|${camOK() ? 1 : 0}|${mrLightTip}`;
  if (key === lastPanelKey) return;
  lastPanelKey = key;

  const g = panelCanvas.getContext('2d'), Wd = 768, Hd = 384;
  g.fillStyle = '#0a0e15';
  g.fillRect(0, 0, Wd, Hd);
  g.strokeStyle = 'rgba(217,179,106,0.75)';
  g.lineWidth = 4;
  g.strokeRect(2, 2, Wd - 4, Hd - 4);
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  const mono = '"IBM Plex Mono", ui-monospace, monospace', disp = '"Big Shoulders Stencil Display", Impact, sans-serif';

  if (state === 'playing') {
    g.fillStyle = '#d9b36a';
    g.font = `600 24px ${mono}`;
    g.fillText(activeOp ? `${activeOp.name.toUpperCase()} · ${activeOp.sideShort.toUpperCase()}` : `NV ${levelIdx + 1} · ${MAPS[mapIdx].name.toUpperCase()}`, 32, 50);
    g.fillStyle = '#5dd39e';
    g.font = `600 18px ${mono}`;
    g.textAlign = 'right';
    g.fillText(`RACHA ×${streak} · VIENTO ${currentWindMps.toFixed(1)}`, Wd - 28, 48);
    g.textAlign = 'left';

    g.fillStyle = '#ece6d6';
    g.font = `900 80px ${disp}`;
    g.fillText(`ENEMIGOS ${kills}/${L.kills}`, 32, 140);
    if (aceState && !aceState.defeated) {
      g.fillStyle = '#ff7b66';
      g.font = `600 22px ${mono}`;
      g.fillText(`AS RIVAL: ${aceState.def.name} (${aceState.hp}/${aceState.maxHp})`, 32, 178);
    }
    g.font = `600 32px ${mono}`;
    g.fillStyle = '#e2513d';
    g.fillText(hearts(), 32, 224);
    g.fillStyle = '#ece6d6';
    g.fillText(`${W.name.toUpperCase()}: ${bulletsText()}`, 210, 224);
    g.fillStyle = '#98a0ae';
    g.font = `600 22px ${mono}`;
    g.fillText(`${stanceLabel()} · PTS ${String(score).padStart(5, '0')}`, 32, 276);
    g.fillStyle = '#d9b36a';
    g.font = `600 19px ${mono}`;
    g.fillText('CLIC STICK: SEÑUELO · X/2 MANOS: SUBIR · A: REC · B: ARMA · Y: SALIR', 32, 338);
  } else if (state === 'scan') {
    g.fillStyle = '#d9b36a';
    g.font = `600 26px ${mono}`;
    g.fillText('ESCANEANDO EDIFICIOS REALES', 32, 56);
    g.fillStyle = '#ece6d6';
    g.font = `900 80px ${disp}`;
    g.fillText(`VENTANAS ${spots.length}`, 32, 148);
    g.font = `600 23px ${mono}`;
    g.fillStyle = camOK() ? (mrLightTip ? '#d9b36a' : '#98a0ae') : '#e2513d';
    g.fillText(!camOK() ? 'Cámara frenada: marcá a mano con gatillo.' : mrLightTip || 'Mirá los edificios quieto para detectar.', 32, 198);
    g.fillStyle = '#98a0ae';
    g.fillText('Gatillo: marcar · Stick izq.: alinear · B: borrar', 32, 244);
    g.fillStyle = '#e2513d';
    g.font = `600 28px ${mono}`;
    g.fillText(spots.length >= 6 ? 'BOTÓN A: EMPEZAR PARTIDA' : `FALTAN ${6 - spots.length} VENTANAS`, 32, 326);
  } else {
    g.fillStyle = '#d9b36a';
    g.font = `600 24px ${mono}`;
    g.fillText('MIRA AL FRENTE PARA VER EL AVISO', 32, 180);
    g.fillStyle = '#ece6d6';
    g.font = `600 24px ${mono}`;
    g.fillText('GATILLO: CONTINUAR · Y: SALIR', 32, 230);
  }
  panelTex.needsUpdate = true;
}

const VR_BTNS = [
  { id: 'play', label: '▶ JUGAR / SEG.', x: 64, y: 536, w: 212, h: 64 },
  { id: 'reload', label: '🔄 REC.', x: 292, y: 536, w: 212, h: 64 },
  { id: 'hud', label: '👁️ HUD', x: 520, y: 536, w: 212, h: 64 },
  { id: 'turn', label: '🔄 GIRO', x: 748, y: 536, w: 212, h: 64 },
  { id: 'weapon', label: '🔫 ARMA', x: 64, y: 614, w: 168, h: 64 },
  { id: 'map', label: '🗺 MAPA', x: 246, y: 614, w: 168, h: 64 },
  { id: 'side', label: '⇄ BANDO', x: 428, y: 614, w: 168, h: 64 },
  { id: 'perf', label: '📊 FPS', x: 610, y: 614, w: 168, h: 64 },
  { id: 'exit', label: '🚪 SALIR', x: 792, y: 614, w: 168, h: 64 }
];

function invokeVrButton(id) {
  if (id === 'play') {
    if (vrAction) vrAction();
  } else if (id === 'reload') {
    toggleManualReloadInGame();
  } else if (id === 'hud') {
    setHudVisible(!hudVisible);
    toast(hudVisible ? '👁️ HUD táctico visible' : '👁️ HUD táctico oculto');
  } else if (id === 'turn') {
    cycleVrTurnSpeed();
  } else if (id === 'perf') {
    setPerfVisible(!perfVisible);
    toast(perfVisible ? '📊 FPS técnico visible' : '📊 FPS técnico oculto');
  } else if (id === 'map') {
    if (mode === 'mr') startScan(false);
    else cycleMapOrOp();
  } else if (id === 'side') {
    toggleCurrentOpSide();
  } else if (id === 'weapon') {
    cycleWeapon();
    drawAlertVR();
  } else if (id === 'exit') {
    const s = renderer.xr.getSession();
    if (s) s.end().catch(() => {});
  }
}

function drawAlertVR() {
  const g = alertCanvas.getContext('2d'), Wd = 1024, Hd = 720;
  g.fillStyle = '#080c13';
  g.fillRect(0, 0, Wd, Hd);
  const accent = vrIsFail ? '#e2513d' : '#5dd39e';
  g.strokeStyle = accent;
  g.lineWidth = 6;
  g.strokeRect(4, 4, Wd - 8, Hd - 8);
  g.fillStyle = accent;
  g.fillRect(0, 0, Wd, 12);

  const mono = '"IBM Plex Mono", ui-monospace, monospace', disp = '"Big Shoulders Stencil Display", Impact, sans-serif';
  const isHelpView = state === 'help' || state === 'paused';

  if (isHelpView) {
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#d9b36a';
    g.font = `600 22px ${mono}`;
    g.fillText(vrBadge || getMapDef(activeMapId).name.toUpperCase(), 48, 56);
    g.textAlign = 'right';
    g.fillStyle = '#5dd39e';
    g.fillText(`ENEMIGOS ${kills}/${L.kills} · ${hearts()} · BALAS ${ammo}/${W.mag}`, Wd - 48, 56);

    g.textAlign = 'left';
    g.fillStyle = '#ece6d6';
    g.font = `900 58px ${disp}`;
    g.fillText('AYUDA TÁCTICA Y CONTROLES', 48, 122);

    // Columna izquierda: Qué hacer
    g.fillStyle = '#0f1622';
    g.fillRect(48, 146, 444, 326);
    g.strokeStyle = 'rgba(217,179,106,0.45)';
    g.lineWidth = 2;
    g.strokeRect(48, 146, 444, 326);
    g.fillStyle = '#d9b36a';
    g.font = `700 21px ${mono}`;
    g.fillText('🎯 QUÉ HACER (OBJETIVO)', 68, 182);
    const leftLines = [
      '• Buscá el DESTELLO ROJO en las',
      '  ventanas de los edificios.',
      '• NO dispares a CIVILES (silueta',
      '  clara sin brillo rojo; -1 vida).',
      '• Agacharse al descubierto NO te',
      '  salva: cubrite tras bloques reales.',
      '• Usá ESPEJOS TÁCTICOS y troneras',
      '  bajas para ver sin exponerte.'
    ];
    g.fillStyle = '#ece6d6';
    g.font = `500 19px ${mono}`;
    leftLines.forEach((ln, idx) => g.fillText(ln, 68, 220 + idx * 30));

    // Columna derecha: Qué apretar
    g.fillStyle = '#0f1622';
    g.fillRect(516, 146, 460, 326);
    g.strokeRect(516, 146, 460, 326);
    g.fillStyle = '#5dd39e';
    g.font = `700 21px ${mono}`;
    g.fillText('🎮 QUÉ APRETAR (QUEST 3)', 536, 182);
    const rightLines = [
      '• GATILLO: disparar · MANO LIBRE: [GAT] + [GRIP] granada.',
      '• STICK DER.: rotar vista · STICK IZQ.: mover.',
      '• GRIP DER + STICK ↑↓: zoom de mira.',
      '• TOQUE GRIP: modo especial del arma.',
      '• [X] o 2 GRIP: subir escaleras/cajas.',
      '• [A] o GRIP CERCA: recargar.',
      '• [B] o GRIP EN ARMERO: cambiar arma.',
      '• [Y] o disparar a ❓ AYUDA: esta guía.'
    ];
    g.fillStyle = '#ece6d6';
    g.font = `500 19px ${mono}`;
    rightLines.forEach((ln, idx) => g.fillText(ln, 536, 220 + idx * 30));

    g.textAlign = 'center';
    g.fillStyle = '#d9b36a';
    g.font = `600 21px ${mono}`;
    const mapInfo = mode === 'mr' ? 'BALCÓN REAL (MR)' : gameMode === 'ops' ? `OP: ${SPECIAL_OPS[opIdx].name.toUpperCase()} (${(activeOp || getResolvedOp()).sideShort.toUpperCase()})` : `MAPA: ${MAPS[mapIdx].name.toUpperCase()}`;
    g.fillText(`ARMA: ${W.name.toUpperCase()}  ·  ${mapInfo}  ·  HUD: ${hudVisible ? 'VISIBLE' : 'OCULTO'}`, Wd / 2, 508);
  } else {
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';

    g.fillStyle = '#d9b36a';
    g.font = `600 26px ${mono}`;
    g.fillText(vrBadge || getMapDef(activeMapId).name.toUpperCase(), Wd / 2, 68);
    g.fillStyle = vrIsFail ? '#ff6f5c' : '#ece6d6';
    g.font = `900 84px ${disp}`;
    g.fillText(vrTitle || 'VENTANA ROJA', Wd / 2, 166);

    g.fillStyle = '#ece6d6';
    g.font = `600 26px ${mono}`;
    (vrLines || []).forEach((ln, idx) => {
      g.fillText(ln, Wd / 2, 232 + idx * 42);
    });

    if (vrUnlockMsg) {
      g.fillStyle = 'rgba(93,211,158,0.16)';
      g.fillRect(92, 336, Wd - 184, 54);
      g.strokeStyle = '#5dd39e';
      g.lineWidth = 2;
      g.strokeRect(92, 336, Wd - 184, 54);
      g.fillStyle = '#9ef5cb';
      g.font = `600 24px ${mono}`;
      g.fillText(`🎁 ${vrUnlockMsg}`, Wd / 2, 371);
    }

    g.fillStyle = '#d9b36a';
    g.font = `600 22px ${mono}`;
    const mapInfo = mode === 'mr' ? 'BALCÓN REAL (MR)' : gameMode === 'ops' ? `OP: ${SPECIAL_OPS[opIdx].name.toUpperCase()} (${(activeOp || getResolvedOp()).sideShort.toUpperCase()})` : `MAPA: ${MAPS[mapIdx].name.toUpperCase()}`;
    g.fillText(`ARMA: ${W.name.toUpperCase()}  ·  ${mapInfo}  ·  ESP: ${world.state.mirrorMode.toUpperCase()}`, Wd / 2, 492);
  }

  g.textAlign = 'center';
  for (const btn of VR_BTNS) {
    const hover = vrHoverBtnId === btn.id;
    const isPrim = btn.id === 'play';
    g.fillStyle = hover ? '#d9b36a' : isPrim ? 'rgba(226, 81, 61, 0.92)' : '#121926';
    g.fillRect(btn.x, btn.y, btn.w, btn.h);
    g.strokeStyle = hover ? '#ffffff' : isPrim ? '#ff8b78' : 'rgba(217, 179, 106, 0.62)';
    g.lineWidth = hover ? 4 : 2;
    g.strokeRect(btn.x, btn.y, btn.w, btn.h);
    g.fillStyle = hover ? '#0b0f16' : '#ece6d6';
    g.font = `700 20px ${mono}`;
    const txt = btn.id === 'play'
      ? `▶ ${(vrPrompt || 'JUGAR').toUpperCase()}`
      : btn.id === 'reload'
        ? `🔄 REC: ${isManualReloadActive() ? 'MANUAL' : 'AUTO'}`
        : btn.id === 'hud'
          ? `👁️ HUD: ${hudVisible ? 'VISIBLE' : 'OCULTO'}`
        : btn.id === 'turn'
          ? `🔄 GIRO: ${vrTurnMul.toFixed(1)}×`
          : btn.id === 'perf'
            ? `📊 FPS: ${perfVisible ? 'ON' : 'OFF'}`
            : btn.id === 'weapon'
              ? `🔫 ${W.name.slice(0, 9).toUpperCase()}`
              : btn.id === 'side'
                ? (gameMode === 'ops' ? `⇄ ${(activeOp || getResolvedOp()).sideIcon || ''} BANDO` : '⇄ BANDO')
                : btn.label;
    g.fillText(txt, btn.x + btn.w / 2, btn.y + 40);
  }
  alertTex.needsUpdate = true;
}

function updateCenterAlertVR(dt) {
  const show = renderer.xr.isPresenting && (state === 'done' || state === 'failed' || state === 'menu' || state === 'paused' || state === 'help');
  alertMesh.visible = show;
  if (!show) {
    vrLaserLine.visible = false;
    vrLaserDot.visible = false;
    vrHoverBtnId = null;
    return;
  }
  panel.visible = false;
  const eye = eyePos(V1), fwd = camera.getWorldDirection(V2);
  fwd.y = Math.max(-0.45, Math.min(0.45, fwd.y));
  fwd.normalize();
  if (alertSnapNext) {
    alertDir.copy(fwd);
    alertSnapNext = false;
  } else {
    alertDir.lerp(fwd, 1 - Math.exp(-dt * 9.5)).normalize();
  }
  alertMesh.position.copy(eye).addScaledVector(alertDir, 1.32);
  alertMesh.lookAt(eye);
  alertMesh.updateMatrixWorld();

  const ptrCtrl = rifle.parent || ctrls.find((c) => c.userData.src) || ctrls[0];
  if (ptrCtrl) {
    const pOrigin = ptrCtrl.getWorldPosition(V2);
    const pDir = ptrCtrl.getWorldDirection(V3).negate();
    uiRay.set(pOrigin, pDir);
    uiRay.far = 4.0;
    const hits = uiRay.intersectObject(alertMesh, false);
    const posAttr = vrLaserGeo.attributes.position;
    let nextHover = null;
    if (hits.length && hits[0].uv) {
      const hitPt = hits[0].point;
      posAttr.setXYZ(0, pOrigin.x, pOrigin.y, pOrigin.z);
      posAttr.setXYZ(1, hitPt.x, hitPt.y, hitPt.z);
      vrLaserDot.position.copy(hitPt);
      vrLaserDot.visible = true;
      const cx = hits[0].uv.x * 1024;
      const cy = (1 - hits[0].uv.y) * 720;
      const found = VR_BTNS.find((b) => cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h);
      if (found) nextHover = found.id;
    } else {
      const endPt = pOrigin.clone().addScaledVector(pDir, 1.6);
      posAttr.setXYZ(0, pOrigin.x, pOrigin.y, pOrigin.z);
      posAttr.setXYZ(1, endPt.x, endPt.y, endPt.z);
      vrLaserDot.visible = false;
    }
    posAttr.needsUpdate = true;
    vrLaserLine.visible = true;
    if (nextHover !== vrHoverBtnId) {
      vrHoverBtnId = nextHover;
      if (vrHoverBtnId) haptic(0.14, 18, ptrCtrl);
      drawAlertVR();
    }
  }
}

function updateVrHelpHover() {
  const ptrCtrl = rifle.parent || ctrls.find((c) => c.userData.src) || ctrls[0];
  const hitPt = vrHelpBtn.visible && ptrCtrl ? getVrHelpHitPoint(ptrCtrl) : null;
  const nextHover = !!hitPt;
  if (nextHover !== vrHelpHover) {
    vrHelpHover = nextHover;
    drawVrHelpBtn();
    if (vrHelpHover && ptrCtrl) haptic(0.12, 14, ptrCtrl);
  } else {
    drawVrHelpBtn();
  }
  if (hitPt && ptrCtrl) {
    const pOrigin = ptrCtrl.getWorldPosition(V2);
    const posAttr = vrLaserGeo.attributes.position;
    posAttr.setXYZ(0, pOrigin.x, pOrigin.y, pOrigin.z);
    posAttr.setXYZ(1, hitPt.x, hitPt.y, hitPt.z);
    posAttr.needsUpdate = true;
    vrLaserDot.position.copy(hitPt);
    vrLaserDot.visible = true;
    vrLaserLine.visible = true;
    if (vrHoverBtnId !== null) {
      vrHoverBtnId = null;
      drawAlertVR();
    }
  } else if (state === 'playing') {
    vrLaserLine.visible = false;
    vrLaserDot.visible = false;
  }
}

if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { drawPanel(); drawAlertVR(); });

/* ---------------- Controles en Pantalla (PC y Táctil) ---------------- */
let yaw = 0, pitch = -0.03, scoped = false, fovNow = 72, kick = 0, down = null;
let flatStance = 0;
const flatKeys = { w: false, s: false, a: false, d: false };
const touchVec = { x: 0, y: 0, id: null };

function look(dx, dy, mult) {
  const s = 0.00165 * (fovNow / 72) * mult * vrTurnMul;
  yaw -= dx * s;
  pitch = Math.max(-1.25, Math.min(1.25, pitch - dy * s));
}
function fireFlat() {
  const o = camera.getWorldPosition(new THREE.Vector3());
  const d = camera.getWorldDirection(new THREE.Vector3());
  shoot(o, d, null);
}
const flatPlaying = () => state === 'playing' && mode === 'flat' && !renderer.xr.isPresenting;

canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  if (!flatPlaying()) return;
  initAudio();
  if (e.pointerType === 'mouse') {
    if (e.button === 1) {
      e.preventDefault();
      triggerWeaponSpecial();
      return;
    }
    if (e.button === 2) {
      scoped = true;
      return;
    }
    if (e.button !== 0) return;
    if (document.pointerLockElement === canvas) {
      mouseFireHeld = true;
      fireFlat();
      return;
    }
    try {
      const r = canvas.requestPointerLock();
      if (r && r.catch) r.catch(() => {});
    } catch {}
    down = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId, type: 'mouse' };
    return;
  }
  down = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId, type: e.pointerType };
});
window.addEventListener('pointermove', (e) => {
  if (!flatPlaying()) return;
  if (document.pointerLockElement === canvas) {
    look(e.movementX || 0, e.movementY || 0, 1);
    return;
  }
  if (down && e.pointerId === down.id) {
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    down.moved += Math.abs(dx) + Math.abs(dy);
    down.x = e.clientX;
    down.y = e.clientY;
    look(dx, dy, e.pointerType === 'mouse' ? 1 : 1.5);
  }
});
window.addEventListener('pointerup', (e) => {
  if (e.pointerType === 'mouse') {
    if (e.button === 2) scoped = false;
    if (e.button === 0) mouseFireHeld = false;
  }
  if (down && e.pointerId === down.id) {
    if (flatPlaying() && down.moved < 8) fireFlat();
    down = null;
  }
});

window.addEventListener('wheel', (e) => {
  if (!flatPlaying() || !scoped) return;
  setScopeZoom(scopeZoomFactor + (e.deltaY < 0 ? 0.2 : -0.2));
  updateHUD();
}, { passive: true });

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'm') {
    initAudio();
    setMusic(!musicOn);
    return;
  }
  if (k === 'p') {
    setPerfVisible(!perfVisible);
    return;
  }
  if (k === 'h' && (state === 'playing' || state === 'help')) {
    setHudVisible(!hudVisible);
    toast(hudVisible ? '👁️ HUD visible (H para ocultar)' : '👁️ HUD oculto (H para mostrar)');
    return;
  }
  if ((e.key === 'F1' || k === '?') && (state === 'playing' || state === 'help') && mode === 'flat') {
    e.preventDefault();
    if (state === 'playing') openFlatHelp();
    else if ($('helpDialog')?.open) $('helpDialog').close();
    return;
  }
  if (!flatPlaying()) return;
  if (k === 'e') scoped = !scoped;
  else if (k === 'shift') {
    breathHeld = true;
    sprintHeld = true;
  }
  else if (k === 't') useDecoy();
  else if (k === 'w' || k === 'arrowup') flatKeys.w = true;
  else if (k === 's' || k === 'arrowdown') flatKeys.s = true;
  else if (k === 'a' || k === 'arrowleft') flatKeys.a = true;
  else if (k === 'd' || k === 'arrowright') flatKeys.d = true;
  else if (k === 'c') {
    flatStance = flatStance === 1 ? 0 : 1;
    updateHUD();
  } else if (k === 'z') {
    flatStance = flatStance === 2 ? 0 : 2;
    updateHUD();
  } else if (k === 'f') {
    if (!tryButtonClimb() && isCampaignArmoryActive()) {
      const slot = getNearestArmorySlot();
      if (slot) swapWithArmorySlot(slot.slotIdx);
    }
  } else if (k === 'g') {
    if (!e.repeat && !grenadeCharging) {
      if (grenadeCount <= 0) {
        sfx.empty();
        toast('💣 Sin granadas disponibles', 'bad');
      } else {
        grenadeCharging = true;
        grenadeChargeT = 0;
        sfx.grenadePin();
      }
    }
  } else if (k === 'v') triggerWeaponSpecial();
  else if (k === 'q') cycleWeapon();
  else if (k >= '1' && k <= '7') {
    const idx = Number(k) - 1;
    if (idx < WEAPONS.length && isWeaponUnlocked(idx)) {
      if (isCampaignArmoryActive()) {
        const sl = armorySlots.find((s) => s.weaponIdx === idx);
        if (sl && getNearestArmorySlot()) {
          swapWithArmorySlot(sl.slotIdx);
        } else {
          toast('📦 Acercate al Armero táctico (en el refugio) para cambiar por esa arma');
        }
        return;
      }
      weaponIdx = idx;
      W = WEAPONS[idx];
      store.set('vr.weapon', W.id);
      reloading = false;
      ammo = W.mag;
      reserveAmmo = W.reserve ?? W.mag * 2;
      weaponState.carbineBurstLeft = 0;
      weaponState.m28Focus = false;
      weaponState.perfectReloadBonus = false;
      applyWeaponVisuals();
      updateHUD();
      toast(`${W.icon} ${W.name} · ${getWeaponSpecBadge(W)}`);
    } else if (idx < WEAPONS.length) {
      const wp = WEAPONS[idx];
      toast(wp.unlockOp ? 'Desbloqueala superando su Operación Especial' : `Se desbloquea en Nivel ${wp.unlockLv}`);
    }
  } else if (k === 'r') {
    if (reloading || ammo < W.mag) reload();
  } else if (k === ' ') {
    e.preventDefault();
    initAudio();
    if (!keyFireHeld) {
      keyFireHeld = true;
      fireFlat();
    }
  }
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'shift') {
    breathHeld = false;
    sprintHeld = false;
  }
  if (k === 'w' || k === 'arrowup') flatKeys.w = false;
  if (k === 's' || k === 'arrowdown') flatKeys.s = false;
  if (k === 'a' || k === 'arrowleft') flatKeys.a = false;
  if (k === 'd' || k === 'arrowright') flatKeys.d = false;
  if (k === 'g' && grenadeCharging) releaseFlatGrenade();
  if (k === ' ') keyFireHeld = false;
});

function computeFlatGrenadeLaunch(outOrig, outVel) {
  const spd = 3.6 + (Math.min(1.1, grenadeChargeT) / 1.1) * 26.4;
  const fwd = camera.getWorldDirection(V2);
  const rgt = new THREE.Vector3().crossVectors(fwd, _upAxis).normalize();
  const launchDir = fwd.clone();
  launchDir.y += 0.24;
  launchDir.normalize();
  outOrig.copy(camera.getWorldPosition(V1)).addScaledVector(rgt, 0.16).addScaledVector(_upAxis, -0.12).addScaledVector(launchDir, 0.35);
  outVel.copy(launchDir).multiplyScalar(spd);
}

function releaseFlatGrenade() {
  if (!grenadeCharging) return;
  grenadeCharging = false;
  hideGrenadePreview();
  if (state === 'playing' && grenadeCount > 0) {
    const o = new THREE.Vector3(), v = new THREE.Vector3();
    computeFlatGrenadeLaunch(o, v);
    throwGrenade(o, v);
  }
}

const tPad = $('tPad'), tKnob = $('tKnob');
tPad.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  touchVec.id = e.pointerId;
  tPad.setPointerCapture?.(e.pointerId);
  updateTouchPad(e);
});
tPad.addEventListener('pointermove', (e) => {
  if (e.pointerId === touchVec.id) updateTouchPad(e);
});
const endTouchPad = (e) => {
  if (e.pointerId === touchVec.id) {
    touchVec.id = null;
    touchVec.x = 0;
    touchVec.y = 0;
    tKnob.style.transform = 'translate(0px,0px)';
  }
};
tPad.addEventListener('pointerup', endTouchPad);
tPad.addEventListener('pointercancel', endTouchPad);
function updateTouchPad(e) {
  const rect = tPad.getBoundingClientRect(), cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2, maxR = rect.width * 0.36;
  let dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy);
  if (d > maxR) {
    dx = (dx / d) * maxR;
    dy = (dy / d) * maxR;
  }
  touchVec.x = dx / maxR;
  touchVec.y = dy / maxR;
  tKnob.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`;
}

$('tCrouch').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  flatStance = (flatStance + 1) % 3;
  $('tCrouch').textContent = flatStance === 0 ? 'DE PIE' : flatStance === 1 ? 'AGACH.' : 'TIERRA';
  updateHUD();
});
if ($('tSprint')) {
  $('tSprint').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    sprintHeld = !sprintHeld;
    $('tSprint').textContent = sprintHeld ? 'CORRIENDO' : 'CORRER';
  });
}
$('tDecoy').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  initAudio();
  useDecoy();
});
$('tClimb').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  if (!tryButtonClimb()) toast('Acercate a una escalera o bloque para subir');
});
$('tWeapon').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  initAudio();
  cycleWeapon();
});
if ($('tSpec')) {
  $('tSpec').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    triggerWeaponSpecial();
  });
}
if ($('tGren')) {
  $('tGren').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    initAudio();
    if (grenadeCount <= 0) {
      sfx.empty();
      toast('💣 Sin granadas disponibles', 'bad');
      return;
    }
    grenadeCharging = true;
    grenadeChargeT = 0.25;
    sfx.grenadePin();
  });
  $('tGren').addEventListener('pointerup', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (grenadeCharging) releaseFlatGrenade();
  });
  $('tGren').addEventListener('pointercancel', () => {
    grenadeCharging = false;
    hideGrenadePreview();
  });
}
if ($('tReload')) {
  $('tReload').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    initAudio();
    if (reloading || ammo < W.mag) reload();
  });
}
$('tScope').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  initAudio();
  scoped = !scoped;
});
$('tFire').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  initAudio();
  touchFireHeld = true;
  fireFlat();
});
window.addEventListener('pointerup', () => {
  touchFireHeld = false;
});

function openFlatHelp() {
  if (mode !== 'flat' || (state !== 'playing' && state !== 'help')) return;
  const dlg = $('helpDialog');
  if (!dlg) return;
  if (document.pointerLockElement) document.exitPointerLock();
  mouseFireHeld = keyFireHeld = touchFireHeld = scoped = breathHeld = false;
  state = 'help';
  const st = $('helpMissionStatus');
  if (st) st.textContent = `Enemigos ${kills}/${L.kills} · ${hearts()} · Balas ${ammo}/${W.mag} · ${W.name}`;
  updateHelpActionLabels();
  if (!dlg.open) {
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
  }
}

const helpDialog = $('helpDialog');
if (helpDialog) {
  helpDialog.addEventListener('close', () => {
    helpDialog.returnValue = '';
    if (state === 'help' && mode === 'flat') {
      state = 'playing';
      syncHudVisibility();
    }
  });
  // Fallback for browsers without closedBy support (per modern-web-guidance light-dismiss-a-dialog)
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outsideHelp = (e) => {
      const r = helpDialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutsideHelp = false;
    helpDialog.addEventListener('pointerdown', (e) => {
      pressedOutsideHelp = outsideHelp(e);
    });
    helpDialog.addEventListener('pointerup', (e) => {
      if (pressedOutsideHelp && outsideHelp(e)) helpDialog.close();
    });
  }
}

if ($('helpFab')) {
  $('helpFab').addEventListener('pointerdown', (e) => e.stopPropagation());
  $('helpFab').addEventListener('click', (e) => {
    e.stopPropagation();
    initAudio();
    if (state === 'help' && helpDialog?.open) helpDialog.close();
    else openFlatHelp();
  });
}
if ($('hHideHudBtn')) {
  $('hHideHudBtn').addEventListener('click', () => {
    setHudVisible(false);
    toast('👁️ HUD oculto (H o ❓ AYUDA para mostrar)');
  });
}
if ($('helpToggleHudBtn')) {
  $('helpToggleHudBtn').addEventListener('click', () => {
    setHudVisible(!hudVisible);
    toast(hudVisible ? '👁️ HUD visible' : '👁️ HUD oculto');
  });
}
if ($('helpToggleReloadBtn')) {
  $('helpToggleReloadBtn').addEventListener('click', () => {
    toggleManualReloadInGame();
  });
}
if ($('manualReloadSel')) {
  $('manualReloadSel').value = manualReloadPref;
  $('manualReloadSel').addEventListener('change', (e) => {
    setManualReloadPref(e.target.value);
  });
}
if ($('opsArmoryCheck')) {
  $('opsArmoryCheck').checked = opsArmoryEnabled;
  $('opsArmoryCheck').addEventListener('change', (e) => {
    setOpsArmoryEnabled(e.target.checked);
  });
}
if ($('helpToggleOpsArmoryBtn')) {
  $('helpToggleOpsArmoryBtn').addEventListener('click', () => {
    setOpsArmoryEnabled(!opsArmoryEnabled);
    toast(opsArmoryEnabled ? '📦 Armero y munición acotada en Op. Esp.: ACTIVADO' : '📦 Armero en Op. Esp.: DESACTIVADO');
  });
}
if ($('ammoCorner')) {
  $('ammoCorner').addEventListener('pointerdown', (e) => e.stopPropagation());
  $('ammoCorner').addEventListener('click', (e) => {
    e.stopPropagation();
    initAudio();
    if (state === 'playing' && (reloading || ammo < W.mag)) reload();
  });
}
if ($('helpTogglePerfBtn')) {
  $('helpTogglePerfBtn').addEventListener('click', () => {
    setPerfVisible(!perfVisible);
  });
}
if ($('helpToggleHintsBtn')) {
  $('helpToggleHintsBtn').addEventListener('click', () => {
    setHintsEnabled(!hintsEnabled);
    toast(hintsEnabled ? '💡 Mini ayudas «i» activadas' : '💡 Mini ayudas «i» ocultas');
  });
}
if ($('helpTurnBtn')) {
  $('helpTurnBtn').addEventListener('click', cycleVrTurnSpeed);
}
if ($('helpCycleWeaponBtn')) {
  $('helpCycleWeaponBtn').addEventListener('click', () => {
    initAudio();
    cycleWeapon();
    const st = $('helpMissionStatus');
    if (st) st.textContent = `Enemigos ${kills}/${L.kills} · ${hearts()} · Balas ${ammo}/${W.mag} · ${W.name}`;
  });
}
if ($('helpToggleMusicBtn')) {
  $('helpToggleMusicBtn').addEventListener('click', () => {
    initAudio();
    setMusic(!musicOn);
  });
}
if ($('helpExitMenuBtn')) {
  $('helpExitMenuBtn').addEventListener('click', () => {
    if (helpDialog?.open) helpDialog.close();
    showMenu();
  });
}

$('bModeOps').addEventListener('click', () => {
  gameMode = 'ops';
  store.set('vr.gameMode', gameMode);
  showMenu();
});
$('bModeCamp').addEventListener('click', () => {
  gameMode = 'camp';
  store.set('vr.gameMode', gameMode);
  showMenu();
});
$('hMenuBtn').addEventListener('click', showMenu);
$('hDecoyBtn').addEventListener('click', () => {
  initAudio();
  useDecoy();
});
$('hBreathBtn').addEventListener('click', () => {
  initAudio();
  breathHeld = !breathHeld;
  updateHUD();
});
$('hWeapBtn').addEventListener('click', () => {
  initAudio();
  cycleWeapon();
});
if ($('hSpecBtn')) {
  $('hSpecBtn').addEventListener('click', () => {
    triggerWeaponSpecial();
  });
}
if ($('hGrenBtn')) {
  $('hGrenBtn').addEventListener('click', () => {
    initAudio();
    if (grenadeCount <= 0) {
      sfx.empty();
      toast('💣 Sin granadas disponibles', 'bad');
      return;
    }
    grenadeCharging = true;
    grenadeChargeT = 0.32;
    sfx.grenadePin();
    releaseFlatGrenade();
  });
}
$('hClimbBtn').addEventListener('click', () => {
  initAudio();
  tryButtonClimb();
});
if ($('hPerfBtn')) {
  $('hPerfBtn').addEventListener('click', () => {
    setPerfVisible(!perfVisible);
  });
}
$('mute').addEventListener('click', () => {
  initAudio();
  setMusic(!musicOn);
});
$('bUnlockAll').addEventListener('click', () => {
  initAudio();
  freeArsenal = !freeArsenal;
  store.set('vr.freeArsenal', freeArsenal);
  ensureValidWeapon();
  showMenu();
  toast(freeArsenal ? '🔓 Todo el arsenal y niveles habilitados' : '🔒 Modo progresión activado');
});
$('bFlat').addEventListener('click', () => {
  initAudio();
  mode = 'flat';
  startPlay();
});
$('bVR').addEventListener('click', enterVR);
$('bCam').addEventListener('click', startCamera);
$('bMR').addEventListener('click', enterMR);
$('bLight').addEventListener('click', measureLightQuick);
$('bLightCta').addEventListener('click', () => {
  if (lightCtaId === 'vr') enterVR();
  else if (lightCtaId === 'flat') {
    initAudio();
    mode = 'flat';
    startPlay();
  } else if (lightCtaId === 'mr') enterMR();
  else if (lightCtaId === 'cam') startCamera();
});

if ($('mirrorModeSel')) {
  $('mirrorModeSel').addEventListener('change', (e) => {
    world.setMirrorMode(e.target.value);
    toast(`Espejos: ${e.target.value.toUpperCase()}`);
  });
}
if ($('expSlider') || $('tempSlider')) {
  const applyLightSliders = () => {
    baseExpSlider = parseFloat($('expSlider')?.value || '1.0');
    baseTempSlider = parseFloat($('tempSlider')?.value || '0.0');
    if ($('expVal')) $('expVal').textContent = baseExpSlider.toFixed(2);
    if ($('tempVal')) $('tempVal').textContent = baseTempSlider.toFixed(1);
    world.setExposureAndTemp(baseExpSlider * (mode === 'mr' ? autoMrLightMul : 1.0), baseTempSlider);
  };
  if ($('expSlider')) $('expSlider').addEventListener('input', applyLightSliders);
  if ($('tempSlider')) $('tempSlider').addEventListener('input', applyLightSliders);
}
if ($('vrTurnSlider')) {
  syncVrTurnUI();
  $('vrTurnSlider').addEventListener('input', (e) => {
    vrTurnMul = parseFloat(e.target.value || '1.0');
    store.set('vr.turnMul', vrTurnMul);
    syncVrTurnUI();
  });
}
if ($('mrPortalCheck')) {
  $('mrPortalCheck').addEventListener('change', (e) => {
    questMR.setPortalEnabled(e.target.checked);
    if (mode === 'mr') world.setMrPassThroughMode(true, questMR.getStats().stencilActive);
  });
}
if ($('mrWireCheck')) {
  $('mrWireCheck').addEventListener('change', (e) => {
    questMR.setDebugWireframe(e.target.checked);
  });
}
if ($('mrDepthCheck')) {
  $('mrDepthCheck').addEventListener('change', (e) => {
    questMR.setDepthEnabled(e.target.checked);
  });
}
if ($('vrTechHudCheck')) {
  $('vrTechHudCheck').addEventListener('change', (e) => {
    setPerfVisible(e.target.checked);
  });
}
if ($('hintsCheck')) {
  $('hintsCheck').checked = !!hintsEnabled;
  $('hintsCheck').addEventListener('change', (e) => {
    setHintsEnabled(e.target.checked);
  });
}

// Gaussian Splatting UI bindings
if ($('bSplatFile') && $('splatInput')) {
  $('bSplatFile').addEventListener('click', () => $('splatInput').click());
  $('splatInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    $('splatStatus').textContent = `Cargando escaneo ${file.name}…`;
    try {
      const info = await splatEnv.loadFromFile(file);
      world.setSplatActive(true);
      $('bSplatClear').hidden = false;
      $('splatCtrls').hidden = false;
      $('splatStatus').textContent = `Escaneo activo: ${info.name} (física invisible activada)`;
    } catch (err) {
      $('splatStatus').textContent = 'No se pudo cargar el escaneo: ' + (err?.message || 'formato inválido');
    }
  });
}
if ($('bSplatClear')) {
  $('bSplatClear').addEventListener('click', () => {
    splatEnv.clear();
    world.setSplatActive(false);
    $('bSplatClear').hidden = true;
    $('splatCtrls').hidden = true;
    $('splatStatus').textContent = '';
    if ($('splatInput')) $('splatInput').value = '';
  });
}
['splatY', 'splatScale', 'splatYaw'].forEach((id) => {
  const el = $(id);
  if (!el) return;
  el.addEventListener('input', () => {
    splatEnv.setTransform({
      y: Number($('splatY')?.value || 0),
      scale: Number($('splatScale')?.value || 1),
      yawDeg: Number($('splatYaw')?.value || 0)
    });
  });
});

setMusic(musicOn);

function updateFlatCam(dt) {
  const holding = (breathHeld && !breathExhausted && scoped) || (W.id === 'm28' && weaponState.m28Focus) || (W.id === 'm40' && weaponState.m40Focus);
  const arcticZoom = W.id === 'm28' && weaponState.m28Focus ? 1.35 : W.id === 'm40' && weaponState.m40Focus ? 1.22 : 1.0;

  let mx = (flatKeys.d ? 1 : 0) - (flatKeys.a ? 1 : 0) + touchVec.x;
  let my = (flatKeys.s ? 1 : 0) - (flatKeys.w ? 1 : 0) + touchVec.y;
  const mag = Math.hypot(mx, my);
  if (mag > 1) {
    mx /= mag;
    my /= mag;
  }
  const canSprint = state === 'playing' && sprintHeld && !scoped && mag > 0.05 && !breathExhausted;
  if (canSprint && flatStance > 0) flatStance = 0;

  const baseTargetFov = scoped
    ? (W.scopeFovFlat * (holding ? 0.85 : 1)) / (scopeZoomFactor * arcticZoom)
    : (canSprint ? 77 : 72);
  fovNow += (baseTargetFov - fovNow) * Math.min(1, dt * 12);
  if (Math.abs(camera.fov - fovNow) > 0.01) {
    camera.fov = fovNow;
    camera.updateProjectionMatrix();
  }
  kick = Math.max(0, kick - dt * 0.09);

  if (state === 'playing') {
    if (mag > 0.05) {
      const baseSpd = (flatStance === 2 ? 1.85 : flatStance === 1 ? 2.55 : 3.35) * (W.moveMul || 1.0);
      const spdPerSec = baseSpd * (canSprint ? 1.62 : 1.0);
      playerMoveSpeed = spdPerSec * Math.min(1, mag);
      const spd = spdPerSec * dt;
      const sy = Math.sin(yaw), cy = Math.cos(yaw);
      movePlayerXZ((cy * mx + sy * my) * spd, (-sy * mx + cy * my) * spd);
    } else {
      playerMoveSpeed = 0;
    }

    const targetY = flatStance === 2 ? 0.34 : flatStance === 1 ? 0.96 : 1.62;
    camera.position.y += (targetY - camera.position.y) * Math.min(1, dt * 11);
    updateVerticalPhysics(dt);
    resolveHeadWallCollision();

    const p = getPlayerWorldXZ();
    const nearC = findNearestClimbable(p.x, p.z, dolly.position.y);
    $('hClimbBtn').hidden = !nearC;
    if (nearC) $('hClimbBtn').textContent = nearC.dir === 'up' ? `⬆ Subir ${nearC.c.label} (F)` : '⬇ Bajar escalera (F)';
    $('hStance').textContent = stanceLabel();

    const swayAmp = scoped ? (holding ? 0.00018 : (W.swayBase ?? 0.0014)) * (coverRested ? 0.55 : 1.0) : 0;
    camera.rotation.set(pitch + Math.sin(time * 1.35) * swayAmp + kick, yaw + Math.sin(time * 0.9) * swayAmp * 1.3, 0);
    const showScope = scoped && fovNow < 34;
    $('scope').hidden = !showScope;
    $('scope').classList.toggle('thermal-on', showScope && W.id === 'wa2000' && weaponState.waThermal);
    $('cross').hidden = showScope;
    if ($('topLeftBar')) $('topLeftBar').hidden = scoped;
  } else if (state === 'menu') {
    dolly.position.set(1.05, 0, -1.55);
    camera.position.set(0, 1.48, 0);
    camera.rotation.set(-0.02 + Math.sin(time * 0.07) * 0.025, Math.sin(time * 0.06) * 0.42, 0);
  } else {
    $('scope').classList.remove('thermal-on');
    $('scope').hidden = true;
    $('cross').hidden = true;
  }
}

/* ---------------- Sesiones WebXR (VR y MR) ---------------- */
async function supports(kind) {
  try {
    return !!(navigator.xr && (await Promise.race([navigator.xr.isSessionSupported(kind), new Promise((r) => setTimeout(() => r(false), 3000))])));
  } catch {
    return false;
  }
}
async function checkVR() {
  const vr = await supports('immersive-vr'), ar = await supports('immersive-ar');
  vrAvail = vr;
  arAvail = ar;
  $('vrNote').textContent = vr ? 'Visor detectado: Operaciones Especiales y Campaña listas en VR.' : 'Para el visor, abrí este juego en Meta Quest 3. Acá podés jugar en pantalla.';
  if (ar) {
    if ($('bMR')) $('bMR').disabled = false;
    if ($('foldMR')) $('foldMR').open = true;
    $('mrNote').textContent = 'Realidad Mixta Quest 3 lista (mesh/plane-detection + portal ventana real). Cámara opcional.';
  } else {
    $('mrNote').textContent = 'Este navegador no tiene realidad mixta. El balcón real funciona en Meta Quest 3.';
  }
  renderLightUI(lightReport || loadSharedLight() || estimateClockLight());
}

async function negotiateQuestFrameRate(session) {
  xrTargetHz = 72;
  if (typeof renderer.xr.setFramebufferScaleFactor === 'function') renderer.xr.setFramebufferScaleFactor(1.0);
  if (typeof renderer.xr.setFoveation === 'function') renderer.xr.setFoveation(1.0);
  try {
    const rates = session.supportedFrameRates ? Array.from(session.supportedFrameRates) : [];
    if (typeof session.updateTargetFrameRate === 'function' && rates.length > 0) {
      const preferred = rates.includes(90) ? 90 : (rates.includes(72) ? 72 : Math.max(...rates));
      await session.updateTargetFrameRate(preferred);
      xrTargetHz = preferred;
    } else if (typeof session.frameRate === 'number' && session.frameRate > 0) {
      xrTargetHz = Math.round(session.frameRate);
    }
  } catch {}
}

async function enterMR() {
  initAudio();
  if (!navigator.xr) {
    $('mrNote').textContent = 'Este navegador no tiene WebXR. Abrilo en Meta Quest 3.';
    return;
  }
  const wantDepth = !!$('mrDepthCheck')?.checked;
  const optBase = ['local-floor', 'bounded-floor', 'hand-tracking', 'layers', 'plane-detection', 'mesh-detection', 'anchors', 'light-estimation'];
  const sessionInit = wantDepth
    ? {
        optionalFeatures: [...optBase, 'depth-sensing'],
        depthSensing: { usagePreference: ['cpu-optimized', 'gpu-optimized'], dataFormatPreference: ['luminance-alpha', 'float32'] }
      }
    : { optionalFeatures: optBase };

  let session;
  try {
    session = await navigator.xr.requestSession('immersive-ar', sessionInit);
  } catch (errFirst) {
    if (wantDepth) {
      session = await navigator.xr.requestSession('immersive-ar', { optionalFeatures: optBase });
    } else {
      $('mrNote').textContent = 'No se pudo abrir la realidad mixta (' + (errFirst?.message || 'sin detalle') + ').';
      return;
    }
  }

  try {
    xrLightProbe = null;
    mrLightTip = '';
    if (typeof session.requestLightProbe === 'function') {
      session.requestLightProbe().then((p) => { xrLightProbe = p; }).catch(() => {});
    }
    await renderer.xr.setSession(session);
    await negotiateQuestFrameRate(session);
    await xrKit?.onSessionStart?.(session, true);
    initAudio();
    session.addEventListener('end', onXREnd);
    mode = 'mr';
    renderer.shadowMap.enabled = true;
    vrHudSnapNext = true;
    dolly.position.set(0, 0, 0);
    dolly.rotation.y = 0;
    vrYaw = 0;
    vrPitch = 0;
    syncVrTurnRig();

    questMR.setPortalEnabled($('mrPortalCheck') ? $('mrPortalCheck').checked : true);
    questMR.setDebugWireframe($('mrWireCheck') ? $('mrWireCheck').checked : false);
    questMR.setDepthEnabled(wantDepth);
    questMR.startSession(session);

    // Hide interior room geometry in MR (0 room draw calls); exterior shows inside window portal if detected
    world.setMrPassThroughMode(true, questMR.getStats().stencilActive);
    applyWeaponVisuals();
    applyDepthOcclusionToTree(rifle);
    applyDepthOcclusionToTree(targetsGroup);
    rebuildRay();
    placePanel();
    syncHudVisibility();
    $('menu').hidden = true;
    $('card').hidden = true;
    startScan(spots.length === 0);
  } catch (e) {
    $('mrNote').textContent = 'No se pudo abrir la realidad mixta (' + (e && e.message ? e.message : 'sin detalle') + ').';
  }
}

async function enterVR() {
  initAudio();
  if (!navigator.xr) {
    $('vrNote').textContent = 'Este navegador no tiene WebXR. Abrilo desde el navegador del Quest 3.';
    return;
  }
  try {
    const session = await navigator.xr.requestSession('immersive-vr', {
      optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking', 'layers']
    });
    await renderer.xr.setSession(session);
    await negotiateQuestFrameRate(session);
    await xrKit?.onSessionStart?.(session, false);
    initAudio();
    session.addEventListener('end', onXREnd);
    mode = 'vr';
    vrHudSnapNext = true;
    vrYaw = 0;
    vrPitch = 0;
    syncVrTurnRig();
    renderer.shadowMap.enabled = true;
    camera.fov = 72;
    fovNow = 72;
    camera.updateProjectionMatrix();
    world.setWorldVisible(true);
    applyWeaponVisuals();
    placePanel();
    startPlay();
  } catch (e) {
    $('vrNote').textContent = 'No se pudo abrir VR acá (' + (e && e.message ? e.message : 'sin detalle') + '). Abrí el juego en el Quest con HTTPS.';
  }
}

function onXREnd() {
  const wasMR = mode === 'mr';
  xrKit?.onSessionEnd?.();
  xrLightProbe = null;
  mrLightTip = '';
  lastXrFrame = null;
  lastRefSpace = null;
  triggerHeldVR = false;
  vrTwoHandBrace = false;
  vrHudSnapNext = true;
  handHeldGrenade = null;
  rifle.quaternion.identity();
  handGrab[0] = handGrab[1] = null;
  hasPrevCtrl = [false, false];
  for (const t of targets.slice()) removeTarget(t);
  if (wasMR) {
    spots.forEach((s) => { s.marker.visible = false; });
    questMR.endSession();
    world.setMrPassThroughMode(false);
  }
  mode = 'flat';
  xrTargetHz = 72;
  autoMrLightMul = 1.0;
  vrLaserLine.visible = false;
  vrLaserDot.visible = false;
  renderer.shadowMap.enabled = true;
  panel.visible = false;
  vrTechHud.visible = false;
  vrHelpBtn.visible = false;
  vrAmmoCorner.visible = false;
  weaponLaserLine.visible = false;
  weaponLaserDot.visible = false;
  clearGrenades();
  toastMesh.visible = false;
  alertMesh.visible = false;
  vrInfoCard.visible = false;
  infoBadgeInst.visible = false;
  if ($('objHint')) $('objHint').hidden = true;
  dolly.position.set(0, 0, 0);
  dolly.rotation.y = 0;
  vrYaw = 0;
  vrPitch = 0;
  lastHeadLocalYaw = 0;
  syncVrTurnRig();
  camera.position.set(0, 1.62, 0);
  camera.quaternion.identity();
  camera.rotation.order = 'YXZ';
  if (rifle.parent) rifle.parent.remove(rifle);
  rifle.visible = false;
  placePanel();
  world.setWorldVisible(true);
  showMenu();
}

/* ---------------- Bucle Principal ---------------- */
let last = performance.now(), hudTick = 0;
renderer.setAnimationLoop((now, xrFrame) => {
  const tFrameStart = performance.now();
  renderer.info.reset();
  const rawDt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  const rawMs = rawDt * 1000;
  if (rawMs > 0 && rawMs < 120) cadenceEmaMs = cadenceEmaMs * 0.9 + rawMs * 0.1;
  if (slowMoT > 0) slowMoT = Math.max(0, slowMoT - rawDt);
  if (slowMoCd > 0) slowMoCd = Math.max(0, slowMoCd - rawDt);
  if (overlayToggleCd > 0) overlayToggleCd = Math.max(0, overlayToggleCd - rawDt);
  const kOut = slowMoT > 0 && slowMoT < 0.22 ? 1 - slowMoT / 0.22 : 0;
  const arcticSlow = state === 'playing' && W.id === 'm28' && weaponState.m28Focus ? 0.55 : 1.0;
  const slowMoScale = Math.min(arcticSlow, slowMoT > 0 ? 0.26 + 0.74 * kOut : 1.0);
  const dt = rawDt * slowMoScale;
  $('slowmo')?.classList.toggle('on', (slowMoT > 0 || arcticSlow < 1) && !renderer.xr.isPresenting);
  time += dt;

  if (state === 'playing') {
    roundTime += rawDt;
    aimBloom = Math.max(0, aimBloom - rawDt * 0.042);
    const pCur = getPlayerWorldXZ();
    if (Math.hypot(pCur.x - playerCampPos.x, pCur.z - playerCampPos.z) > 1.5) {
      playerCampPos.set(pCur.x, dolly.position.y, pCur.z);
      playerCampTime = 0;
    } else {
      playerCampTime += rawDt;
    }
    if (playerMoveSpeed > 4.1) {
      stepSfxT -= rawDt;
      if (stepSfxT <= 0) {
        stepSfxT = 0.34;
        sfx.step();
      }
    } else {
      stepSfxT = 0.05;
    }
    if (ammoAlertT > 0) ammoAlertT = Math.max(0, ammoAlertT - rawDt);
    if (pendingVictoryT > 0) {
      pendingVictoryT = Math.max(0, pendingVictoryT - rawDt);
      if (pendingVictoryT <= 0) {
        levelComplete();
        return;
      }
    }
    fireCd = Math.max(0, fireCd - dt);
    if (reloading) {
      reloadT -= dt;
      if (reloadT <= 0) {
        reloading = false;
        if (isLimitedAmmoActive()) {
          const take = Math.min(W.mag - ammo, reserveAmmo);
          ammo += take;
          reserveAmmo -= take;
          weaponInventory.set(W.id, { mag: ammo, reserve: reserveAmmo });
        } else {
          ammo = W.mag;
        }
        activeReloadTried = false;
        syncWeaponAttachments();
        updateHUD();
      }
    }
    if (W.id === 'carbine' && weaponState.carbineBurstLeft > 0 && !reloading && ammo > 0) {
      weaponState.carbineBurstCd -= dt;
      if (weaponState.carbineBurstCd <= 0) {
        weaponState.carbineBurstLeft--;
        weaponState.carbineBurstCd = 0.065;
        fireCd = 0;
        if (renderer.xr.isPresenting) {
          shoot(scopeCam.getWorldPosition(V1).clone(), scopeCam.getWorldDirection(V2).clone(), muzzle.getWorldPosition(V3).clone(), true);
        } else {
          shoot(camera.getWorldPosition(V1).clone(), camera.getWorldDirection(V2).clone(), null, true);
        }
      }
    }
    if (W.id === 'lmg') {
      const headH = getLocalHeadHeight();
      const pxz = getPlayerWorldXZ();
      weaponState.lmgBipod = headH < 1.18 || pxz.z < -1.0;
      if (weaponState.lmgOverheated) {
        weaponState.lmgOverheatT -= rawDt;
        weaponState.lmgHeat = Math.max(0, weaponState.lmgOverheatT / 1.85);
        if (weaponState.lmgOverheatT <= 0) {
          weaponState.lmgOverheated = false;
          weaponState.lmgHeat = 0;
          toast('🔥 Cañón enfriado · Listo para disparar');
        }
      } else if (weaponState.lmgHeat > 0) {
        weaponState.lmgHeat = Math.max(0, weaponState.lmgHeat - rawDt * 0.24);
      }
      syncWeaponAttachments();
    } else {
      weaponState.lmgBipod = false;
    }

    const canAutoFire = W.auto && !(W.id === 'carbine' && weaponState.carbineMode !== 'auto');
    if (canAutoFire && fireCd <= 0 && !reloading && ammo > 0) {
      if (renderer.xr.isPresenting && triggerHeldVR) fireFromVR();
      else if (!renderer.xr.isPresenting && (mouseFireHeld || keyFireHeld || touchFireHeld)) fireFlat();
    }

    if (decoyActiveT > 0) {
      decoyActiveT = Math.max(0, decoyActiveT - dt);
      if (decoyActiveT <= 0 && world.state.playerDecoy) world.state.playerDecoy.raised = false;
    }
    if (decoyCdT > 0) decoyCdT = Math.max(0, decoyCdT - dt);

    const sprintingNow = playerMoveSpeed > 4.1;
    const drainingBreath = (breathHeld && !breathExhausted && (scoped || scopeRenderedActive || !sprintingNow))
      || (W.id === 'm28' && weaponState.m28Focus)
      || (W.id === 'm40' && weaponState.m40Focus)
      || sprintingNow;
    if (drainingBreath) {
      const drainRate = W.id === 'm28' && weaponState.m28Focus ? 0.85 : W.id === 'm40' && weaponState.m40Focus ? 0.65 : sprintingNow ? 0.55 : 1.0;
      breathStamina = Math.max(0, breathStamina - rawDt * drainRate);
      if (!sprintingNow) {
        heartPulseT -= rawDt;
        if (heartPulseT <= 0) {
          heartPulseT = 0.95;
          sfx.heartbeat();
          if (renderer.xr.isPresenting) hapticDual(0.22, 0.16, 45);
        }
      }
      if (breathStamina <= 0) {
        breathExhausted = true;
        breathHeld = false;
        vrSprintActive = false;
        if (weaponState.m28Focus) {
          weaponState.m28Focus = false;
          toast('❄️ Ojo Ártico agotado · recuperando aliento');
        } else if (weaponState.m40Focus) {
          weaponState.m40Focus = false;
          toast('🦅 Pulso Pluma Blanca agotado · recuperando aliento');
        } else {
          toast('😮‍💨 Sin aire… recuperando pulso');
        }
      }
    } else {
      breathStamina = Math.min(3.5, breathStamina + rawDt * 0.95);
      if (breathExhausted && breathStamina >= 1.2) breathExhausted = false;
    }

    // Telémetro láser cada 3 frames para compensación balística + display en mira/HUD
    rangefinderTick++;
    if (rangefinderTick % 3 === 0) {
      const rOrig = renderer.xr.isPresenting ? scopeCam.getWorldPosition(V1) : camera.getWorldPosition(V1);
      const rDir = renderer.xr.isPresenting ? scopeCam.getWorldDirection(V2) : camera.getWorldDirection(V2);
      coverRay.set(rOrig, rDir);
      coverRay.far = 480;
      const rHits = coverRay.intersectObjects(rayList, false);
      const nextR = rHits.length ? Math.round(rHits[0].distance) : 0;
      if (nextR !== currentRangeM) {
        currentRangeM = nextR;
        drawRifleHud();
        if (!renderer.xr.isPresenting && scoped) updateHUD();
      }
    }

    enemyTimer -= dt;
    civTimer -= dt;
    decoyTimer -= dt;
    const alive = countActive('enemy'), civs = countActive('civ');
    if (mode === 'mr' && enemyTimer <= 0 && alive < L.conc && kills + alive < L.kills) {
      enemyTimer = spawn('enemy') ? rand(1.1, 2.8) : 0.45;
    }
    if (civTimer <= 0 && civs < L.civMax) {
      civTimer = spawn('civ') ? L.civEvery * rand(0.6, 1.35) : 0.5;
    }
    if (aceState && !aceState.defeated) {
      if (!aceState.target) {
        aceState.timer -= dt;
        if (aceState.timer <= 0) {
          const spawned = spawn('ace');
          if (spawned) radioSay('aceSpawn');
          else aceState.timer = 0.8;
        }
      }
      if (aceState.def.decoys > 0 && decoyTimer <= 0) {
        if (countActive('decoy') < aceState.def.decoys) spawn('decoy');
        decoyTimer = rand(7.0, 12.0);
      }
    }

    hudTick += rawDt;
    if (hudTick >= 0.45 && (decoyCdT > 0 || breathHeld)) {
      hudTick = 0;
      updateHUD();
    }
  }

  world.updateWorld(dt);
  opAudio.update(rawDt);
  if (state === 'playing') updateTargets(dt);
  updateFx(dt);
  updateThreatArc();

  if (renderer.xr.isPresenting) {
    lastXrFrame = xrFrame || null;
    lastRefSpace = renderer.xr.getReferenceSpace?.() || null;
    const xrState = xrKit?.update?.(lastXrFrame, lastRefSpace, rawDt, ctrls);
    pollGamepads(rawDt);
    updateHandTrackingVR(rawDt, xrKit?.hands, Boolean(xrState?.menuState?.open));
    if (mode === 'vr' && state === 'playing') updateVerticalPhysics(rawDt);
    syncVrTurnRig();
    if (mode === 'vr' && state === 'playing') {
      resolveHeadWallCollision();
      syncVrTurnRig();
    }
    dolly.updateMatrixWorld(true);
    updateLazyHudRig(rawDt);

    if (mode === 'mr') {
      questMR.update(xrFrame, lastRefSpace, workTimeEmaMs, rawMs);
      const mrStats = questMR.getStats();
      world.setMrPassThroughMode(true, mrStats.stencilActive);

      const pn = performance.now();
      checkFreeze(pn);
      if (pn - mrLightCheck > 1500) {
        mrLightCheck = pn;
        let lr = null;
        if (camOK()) lr = sampleVideoLight(video, video.srcObject?.getVideoTracks?.()[0] || null, 'camera-live');
        else if (xrLightProbe && xrFrame?.getLightEstimate) {
          try { lr = sampleXRLight(xrFrame.getLightEstimate(xrLightProbe)); } catch {}
        }
        if (lr) {
          saveSharedLight(lr);
          renderLightUI(lr);
          mrLightTip = getVentanaAdvice(lr).scan || '';
          if (lr.source === 'xr') {
            world.setExposureAndTemp(baseExpSlider * autoMrLightMul, baseTempSlider);
          }
        }
      }
      if (state === 'scan') updateScan(rawDt, pn);
      updateLens();
    }

    recoil = Math.max(0, recoil - rawDt * 8.5);
    const recDecay = Math.exp(-rawDt * 7.5);
    vrRecoilPitch *= recDecay;
    vrRecoilYaw *= recDecay;
    const vrHolding = (breathHeld && !breathExhausted) || (W.id === 'm28' && weaponState.m28Focus) || (W.id === 'm40' && weaponState.m40Focus);
    const vrSwayAmp = state === 'playing' ? (W.swayBase ?? 0.0016) * 2.2 * (vrHolding ? 0.14 : 1.0) * (vrTwoHandBrace ? 0.55 : 1.0) * (coverRested ? 0.52 : 1.0) : 0;
    const swayP = Math.sin(time * 1.35) * vrSwayAmp;
    const swayY = Math.sin(time * 0.92) * vrSwayAmp * 1.25;
    rifle.position.z = recoil * 0.048;
    if (vrTwoHandBrace) {
      _ikRecoilQ.setFromEuler(_ikRecoilEuler.set(recoil * 0.11 + vrRecoilPitch + swayP, vrRecoilYaw + swayY, 0, 'YXZ'));
      rifle.quaternion.multiply(_ikRecoilQ);
    } else {
      rifle.rotation.x = recoil * 0.11 + vrRecoilPitch + swayP;
      rifle.rotation.y = vrRecoilYaw + swayY;
    }
    updateCenterAlertVR(rawDt);
    updateCoverRestState();

    vrTechHud.visible = vrTechHudEnabled;
    vrHelpBtn.visible = (state === 'help' || state === 'paused') || (state === 'playing' && !scopeRenderedActive);
    updateVrHelpHover();
    updateObjectHints();
    setHudOverlaysHidden(true);
    const prevAutoShadow = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    const eye = eyePos(V1);
    const spPos = rifle.visible ? scopeCam.getWorldPosition(V2) : eye;
    const mirrorViewer = rifle.visible && spPos.distanceTo(eye) < 0.42 ? spPos : eye;
    const activeCam = renderer.xr.getCamera() || camera;
    renderScope(eye);
    if (!scopeRenderedActive) world.renderMirrors(mirrorViewer, mode, activeCam);
    renderer.shadowMap.autoUpdate = prevAutoShadow;
    setHudOverlaysHidden(false);
  } else {
    vrTechHud.visible = false;
    vrHelpBtn.visible = false;
    updateFlatCam(rawDt);
    updateObjectHints();
    if (state === 'playing') {
      setHudOverlaysHidden(true);
      const prevAutoShadow = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      world.renderMirrors(eyePos(V1), mode, camera);
      renderer.shadowMap.autoUpdate = prevAutoShadow;
      setHudOverlaysHidden(false);
    }
  }

  updateListener();
  updateWeaponLaser();
  if (state === 'playing') {
    if (vrHeldGrenade && renderer.xr.isPresenting) {
      const c = vrHeldGrenade.ctrl;
      const pos = heldGrenadeMesh.getWorldPosition(V1);
      const prevVel = computeVrGrenadeVelocity(c, vrHeldGrenade.idx);
      if (vrHeldGrenade.pinPulled) {
        heldGrenadeObj.led.visible = Math.sin(time * 24) > 0;
      } else {
        heldGrenadeObj.led.visible = true;
      }
      updateGrenadePreview(pos, prevVel, vrHeldGrenade.pinPulled);
    } else if (grenadeCharging && !renderer.xr.isPresenting) {
      grenadeChargeT = Math.min(1.1, grenadeChargeT + rawDt);
      const o = V1, v = new THREE.Vector3();
      computeFlatGrenadeLaunch(o, v);
      updateGrenadePreview(o, v, true);
    } else {
      hideGrenadePreview();
    }
    updateAmmoCorner(false);
  }
  const flatThermal = !renderer.xr.isPresenting && state === 'playing' && scoped && fovNow < 34 && W.id === 'wa2000' && weaponState.waThermal;
  if (flatThermal) setThermalTargetsHighlight(true);
  try {
    renderer.render(scene, camera);
  } finally {
    if (flatThermal) setThermalTargetsHighlight(false);
  }

  const workMs = Math.max(0.1, performance.now() - tFrameStart);
  if (workMs < 120) workTimeEmaMs = workTimeEmaMs * 0.9 + workMs * 0.1;

  // Live render stats (FPS, real CPU/WebGL work ms, Draw Calls, Triangles, RT passes & MR)
  perfFrames++;
  const pNow = performance.now();
  if (pNow - perfLastT >= 500) {
    perfStats.fps = Math.round((perfFrames * 1000) / Math.max(1, pNow - perfLastT));
    perfStats.ms = workTimeEmaMs;
    perfStats.cadenceMs = cadenceEmaMs;
    perfStats.targetHz = xrTargetHz;
    perfStats.calls = renderer.info.render.calls;
    perfStats.tris = renderer.info.render.triangles;
    perfStats.scopeActive = scopeRenderedActive;
    perfFrames = 0;
    perfLastT = pNow;
    world.updateMirrorPerf(perfStats.fps, perfStats.cadenceMs, renderer.xr.isPresenting, xrTargetHz);

    const mrSt = questMR.getStats();
    if ($('perfBadge')) {
      const triK = (perfStats.tris / 1000).toFixed(0);
      const extra = mrSt.active
        ? ` · MR P:${mrSt.planes} M:${mrSt.meshes} D:${mrSt.depthEnabled ? `+${mrSt.depthDeltaMs.toFixed(1)}ms` : 'OFF'}`
        : ` · Esp:${world.state.mirrorActiveMode} · Mira:${scopeRenderedActive ? 'ON' : 'IDLE'}`;
      $('perfBadge').textContent = `${perfStats.fps} FPS (${perfStats.ms.toFixed(1)}ms) · ${perfStats.calls} DC · ${triK}K TRI${extra}`;
      $('perfBadge').style.color = perfStats.calls <= 200 ? 'var(--ok)' : 'var(--signal)';
    }
    if (renderer.xr.isPresenting) {
      if (vrTechHud.visible) drawVrTechHud();
    }
  }
});

window.addEventListener('resize', () => {
  if (renderer.xr.isPresenting) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

showMenu();
renderLightUI(loadSharedLight() || estimateClockLight());
if ('AmbientLightSensor' in window) {
  try {
    const s = new window.AmbientLightSensor({ frequency: 0.5 });
    s.addEventListener('reading', () => {
      const lx = s.illuminance;
      if (typeof lx !== 'number' || !isFinite(lx) || lx < 0) return;
      const lv = lx < 15 ? 'pitch_dark' : lx < 65 ? 'low_light' : lx < 220 ? 'moderate' : lx > 25000 ? 'overexposed' : 'optimal';
      const sc = lx < 15 ? 10 : lx < 65 ? 25 : lx < 220 ? 45 : lx > 25000 ? 96 : 72;
      const r = { level: lv, score: sc, lux: Math.round(lx), source: 'sensor', timestamp: Date.now() };
      saveSharedLight(r);
      if (!lightReport || (lightReport.source !== 'camera' && lightReport.source !== 'camera-live')) renderLightUI(r);
    });
    s.addEventListener('error', () => {});
    s.start();
  } catch {}
}
checkVR();

async function initSharedMapSupport() {
  try {
    sharedMapApi = await import(/* @vite-ignore */ '/shared/map-loader.js');
    sharedMapApi.mountSharedMapHud({
      onClear: () => {
        activeSharedMap = null;
        world.setExternalMapActive(false);
        rebuildRay();
      }
    });
    const selectedId = sharedMapApi.getSelectedMapFromUrlOrStorage();
    if (!selectedId) return;
    activeSharedMap = await sharedMapApi.loadSharedMap(scene, selectedId, {
      renderer,
      camera,
      THREE,
      onActivate: () => {
        world.setExternalMapActive(true);
        rebuildRay();
      },
      onRestore: () => {
        activeSharedMap = null;
        world.setExternalMapActive(false);
        rebuildRay();
      },
      onCalibrate: () => {
        rebuildRay();
      }
    });
  } catch (err) {
    console.warn('[shared-map] Sin mapa compartido:', err?.message || err);
  }

  try {
    const permMod = await import(/* @vite-ignore */ '/shared/xr-permissions.js');
    permMod.mountPermissionsButton({
      gameId: 'ventana-roja',
      gameTitle: 'Ventana Roja',
      anchorSelector: '#menu a.back-hub'
    });
  } catch (err) {
    console.warn('[xr-permissions] Sin panel de permisos:', err?.message || err);
  }

  try {
    const kitMod = await import(/* @vite-ignore */ '/shared/xr-kit.js');
    xrKit = kitMod.createSharedXRExperience(THREE, {
      renderer,
      scene,
      camera,
      playerRig: dolly,
      gameId: 'ventana-roja',
      gameTitle: 'Ventana Roja',
      environment: 'street',
      handTheme: 'tactical',
      directionalLight: world?.lights?.sun || null,
      hemisphereLight: world?.lights?.hemi || null,
      floorY: 0,
      enableLocomotion: false,
      mapLoader: sharedMapApi,
      onboardingSteps: [
        {
          id: 'fire',
          title: 'Dispará con la mira',
          body: 'Apuntá desde la ventana y apretá gatillo o pellizco para disparar.',
          check: (c) => c.anyTriggerPressed || c.anyPinch
        },
        {
          id: 'cover',
          title: 'Cobertura física',
          body: 'Agachate o cubrite detrás de los pilares para bloquear disparos enemigos.',
          check: (c) => c.headMovedDown
        },
        {
          id: 'tactics',
          title: 'Espejos tácticos y Menú',
          body: 'Espiá con los espejos tácticos · Botón Y izq. o palma izq. abre Menú y Armas.'
        }
      ],
      extraMenuActions: [
        { id: 'weapon', label: '🔫 Cambiar Arma', closeAfter: false, onClick: () => invokeVrButton('weapon') },
        { id: 'map', label: '🏙️ Cambiar Mapa / Op', closeAfter: false, onClick: () => invokeVrButton('map') },
        { id: 'side', label: '🏳️ Cambiar Bando', closeAfter: false, onClick: () => invokeVrButton('side') },
        { id: 'reload', label: '🔄 Recarga Manual', closeAfter: false, onClick: () => invokeVrButton('reload') },
        { id: 'hud', label: '👁️ HUD On / Off', closeAfter: false, onClick: () => invokeVrButton('hud') }
      ],
      onRestart: () => invokeVrButton('play'),
      onMapChange: async (nextMapId) => {
        if (!sharedMapApi) return;
        if (!nextMapId) {
          sharedMapApi.unloadSharedMap(scene);
          activeSharedMap = null;
          world.setExternalMapActive(false);
          rebuildRay();
        } else {
          activeSharedMap = await sharedMapApi.loadSharedMap(scene, nextMapId, {
            renderer,
            camera,
            THREE,
            onActivate: () => {
              world.setExternalMapActive(true);
              rebuildRay();
            },
            onRestore: () => {
              activeSharedMap = null;
              world.setExternalMapActive(false);
              rebuildRay();
            },
            onCalibrate: () => rebuildRay()
          });
        }
      }
    });
    const curSess = renderer.xr.getSession?.();
    if (curSess) {
      await xrKit.onSessionStart(curSess, mode === 'mr');
    }
  } catch (err) {
    console.warn('[ventana-roja] Sin XR Kit compartido:', err?.message || err);
  }
}
initSharedMapSupport();
