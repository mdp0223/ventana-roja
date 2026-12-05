import fs from 'node:fs';
import path from 'node:path';
import {
  compressGlbDocument,
  compressGlbFile,
  createGltfIO,
  encodeImageToKtx2
} from './compress-models.mjs';

const ROOT = path.resolve('.');
const RAW = path.join(ROOT, '.raw-assets');
const PUBLIC = path.join(ROOT, 'public');
const HDR_DIR = path.join(PUBLIC, 'hdr');
const TEX_DIR = path.join(PUBLIC, 'textures', 'pbr');
const MODELS_DIR = path.join(PUBLIC, 'models');
const GARAGE_TEX = path.resolve(ROOT, '..', '_archivo', 'garage-vr', 'modelos', 'tex');

const FORCE = process.argv.includes('--force');

async function fetchWithRetry(url, tries = 3) {
  let lastErr = null;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 800 * (i + 1)));
    }
  }
  throw lastErr;
}

async function fetchJson(url) {
  const buf = await fetchWithRetry(url);
  return JSON.parse(buf.toString('utf8'));
}

async function downloadCached(url, destPath) {
  if (!FORCE && fs.existsSync(destPath) && fs.statSync(destPath).size > 0) {
    return fs.readFileSync(destPath);
  }
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  const buf = await fetchWithRetry(url);
  fs.writeFileSync(destPath, buf);
  return buf;
}

async function fetchHdris() {
  fs.mkdirSync(HDR_DIR, { recursive: true });
  const map = {
    day: 'hotel_rooftop_balcony',
    dusk: 'industrial_sunset_02',
    night: 'cobblestone_street_night',
    winter: 'horn-koppe_snow',
    desert: 'kloofendal_43d_clear'
  };
  for (const [key, phId] of Object.entries(map)) {
    const out = path.join(HDR_DIR, `${key}.hdr`);
    if (!FORCE && fs.existsSync(out) && fs.statSync(out).size > 0) {
      console.log(`[HDR] ${key}.hdr (cached)`);
      continue;
    }
    const files = await fetchJson(`https://api.polyhaven.com/files/${phId}`);
    const url = files?.hdri?.['1k']?.hdr?.url;
    if (!url) throw new Error(`Missing 1k HDR url for ${phId}`);
    const buf = await downloadCached(url, path.join(RAW, 'hdr', `${phId}_1k.hdr`));
    fs.writeFileSync(out, buf);
    console.log(`[HDR] ${key}.hdr <- ${phId} (${(buf.byteLength / 1024).toFixed(0)} KB)`);
  }
}

function copyGaragePbrTextures() {
  fs.mkdirSync(TEX_DIR, { recursive: true });
  const sets = ['concreto', 'revoque', 'metal_pintado', 'metal_crudo', 'madera', 'oxido', 'plastico', 'fundido'];
  for (const s of sets) {
    for (const suf of ['color', 'normal', 'orm']) {
      const src = path.join(GARAGE_TEX, `${s}_${suf}.ktx2`);
      const dst = path.join(TEX_DIR, `${s}_${suf}.ktx2`);
      if (fs.existsSync(src) && (FORCE || !fs.existsSync(dst))) {
        fs.copyFileSync(src, dst);
      }
    }
  }
  console.log(`[TEX] Copied ${sets.length} KTX2 PBR sets from garage-vr`);
}

function pickBestTextureUrl(channelObj) {
  const k1 = channelObj?.['1k'];
  if (!k1) return null;
  return k1.jpg?.url || k1.png?.url || null;
}

async function fetchPolyHavenTextures() {
  fs.mkdirSync(TEX_DIR, { recursive: true });
  const sets = {
    brick_pbr: 'broken_brick_wall',
    asphalt_pbr: 'asphalt_02',
    snow_asphalt_pbr: 'asphalt_snow',
    sand_pbr: 'aerial_sand',
    corrugated_pbr: 'box_profile_metal_sheet'
  };
  for (const [outName, phId] of Object.entries(sets)) {
    const outColor = path.join(TEX_DIR, `${outName}_color.ktx2`);
    const outNorm = path.join(TEX_DIR, `${outName}_normal.ktx2`);
    const outOrm = path.join(TEX_DIR, `${outName}_orm.ktx2`);
    if (!FORCE && fs.existsSync(outColor) && fs.existsSync(outNorm) && fs.existsSync(outOrm)) {
      console.log(`[TEX] ${outName} (cached)`);
      continue;
    }
    const files = await fetchJson(`https://api.polyhaven.com/files/${phId}`);
    const diffUrl = pickBestTextureUrl(files.Diffuse || files.col_1);
    const normUrl = pickBestTextureUrl(files.nor_gl);
    const armUrl = pickBestTextureUrl(files.arm);
    if (!diffUrl || !normUrl || !armUrl) {
      throw new Error(`Incomplete PBR channels for ${phId}`);
    }
    const rawDir = path.join(RAW, 'textures', phId);
    const [bDiff, bNorm, bArm] = await Promise.all([
      downloadCached(diffUrl, path.join(rawDir, 'diff.img')),
      downloadCached(normUrl, path.join(rawDir, 'nor_gl.img')),
      downloadCached(armUrl, path.join(rawDir, 'arm.img'))
    ]);
    const [kColor, kNorm, kOrm] = await Promise.all([
      encodeImageToKtx2(bDiff, 'color', 512),
      encodeImageToKtx2(bNorm, 'normal', 512),
      encodeImageToKtx2(bArm, 'orm', 512)
    ]);
    fs.writeFileSync(outColor, kColor);
    fs.writeFileSync(outNorm, kNorm);
    fs.writeFileSync(outOrm, kOrm);
    console.log(`[TEX] ${outName} <- ${phId} (color ${(kColor.byteLength / 1024).toFixed(0)}K, norm ${(kNorm.byteLength / 1024).toFixed(0)}K, orm ${(kOrm.byteLength / 1024).toFixed(0)}K)`);
  }
}

async function downloadPolyHavenGltf(phId) {
  const dir = path.join(RAW, 'models', phId);
  const gltfPath = path.join(dir, `${phId}_1k.gltf`);
  const files = await fetchJson(`https://api.polyhaven.com/files/${phId}`);
  const gltfEntry = files?.gltf?.['1k']?.gltf;
  if (!gltfEntry?.url) throw new Error(`Missing 1k gltf for ${phId}`);
  await downloadCached(gltfEntry.url, gltfPath);
  const includes = gltfEntry.include || {};
  await Promise.all(
    Object.entries(includes).map(([rel, info]) =>
      downloadCached(info.url, path.join(dir, rel))
    )
  );
  return gltfPath;
}

async function buildWeaponVariants() {
  const outDir = path.join(MODELS_DIR, 'weapons');
  fs.mkdirSync(outDir, { recursive: true });
  const gltfPath = await downloadPolyHavenGltf('bolt_action_rifle_7_62');
  const io = await createGltfIO();

  const variants = [
    {
      id: 'mosin',
      maxTex: 1024,
      removeNodes: [],
      tint: [1.0, 0.92, 0.84, 1],
      roughMul: 0.95,
      metalAdd: 0
    },
    {
      id: 'sniper',
      maxTex: 1024,
      removeNodes: ['bolt_action_rifle_7_62_wrap'],
      tint: [0.36, 0.39, 0.43, 1],
      roughMul: 0.72,
      metalAdd: 0.25
    },
    {
      id: 'm28',
      maxTex: 1024,
      removeNodes: ['bolt_action_rifle_7_62_scope', 'bolt_action_rifle_7_62_wrap'],
      tint: [1.08, 0.95, 0.78, 1],
      roughMul: 1.0,
      metalAdd: 0
    },
    {
      id: 'carbine',
      maxTex: 512,
      removeNodes: ['bolt_action_rifle_7_62_scope', 'bolt_action_rifle_7_62_wrap'],
      tint: [0.28, 0.3, 0.34, 1],
      roughMul: 0.78,
      metalAdd: 0.22,
      scale: [0.78, 0.96, 1.05]
    },
    {
      id: 'lmg',
      maxTex: 512,
      removeNodes: ['bolt_action_rifle_7_62_wrap'],
      tint: [0.46, 0.52, 0.42, 1],
      roughMul: 0.82,
      metalAdd: 0.3,
      scale: [0.95, 1.15, 1.24]
    },
    {
      id: 'wa2000',
      maxTex: 1024,
      removeNodes: ['bolt_action_rifle_7_62_wrap'],
      tint: [0.22, 0.24, 0.27, 1],
      roughMul: 0.6,
      metalAdd: 0.35,
      scale: [0.88, 1.04, 1.02]
    }
  ];

  for (const v of variants) {
    const outPath = path.join(outDir, `${v.id}.glb`);
    if (!FORCE && fs.existsSync(outPath) && fs.statSync(outPath).size > 0) {
      console.log(`[WPN] ${v.id}.glb (cached)`);
      continue;
    }
    const doc = await io.read(gltfPath);
    for (const node of doc.getRoot().listNodes()) {
      if (v.removeNodes.includes(node.getName())) {
        node.dispose();
      } else if (v.scale) {
        const s = node.getScale();
        node.setScale([s[0] * v.scale[0], s[1] * v.scale[1], s[2] * v.scale[2]]);
      }
    }
    for (const mat of doc.getRoot().listMaterials()) {
      const f = mat.getBaseColorFactor();
      mat.setBaseColorFactor([
        Math.min(1, f[0] * v.tint[0]),
        Math.min(1, f[1] * v.tint[1]),
        Math.min(1, f[2] * v.tint[2]),
        f[3]
      ]);
      mat.setRoughnessFactor(Math.max(0.15, Math.min(1, mat.getRoughnessFactor() * v.roughMul)));
      mat.setMetallicFactor(Math.min(1, mat.getMetallicFactor() + v.metalAdd));
    }
    await compressGlbDocument(doc, { maxTexSize: v.maxTex });
    const glb = await io.writeBinary(doc);
    fs.writeFileSync(outPath, glb);
    console.log(`[WPN] ${v.id}.glb -> ${(glb.byteLength / 1024).toFixed(1)} KB`);
  }

  // Bazooka RPG: build from real Poly Haven propane_tank + barrel_stove stovepipe/metal PBR
  const bazOut = path.join(outDir, 'bazooka.glb');
  if (FORCE || !fs.existsSync(bazOut)) {
    const stovePath = await downloadPolyHavenGltf('barrel_stove');
    const doc = await io.read(stovePath);
    // Keep all meshes or tube-like meshes if present, else re-tint as olive launcher tube
    const rootNodes = doc.getRoot().listNodes();
    const pipeNodes = rootNodes.filter((n) => /pipe|chimney|tube|flue/i.test(n.getName()));
    if (pipeNodes.length > 0) {
      for (const n of rootNodes) {
        if (!pipeNodes.includes(n)) n.dispose();
      }
    }
    for (const mat of doc.getRoot().listMaterials()) {
      mat.setBaseColorFactor([0.36, 0.44, 0.28, 1]);
      mat.setRoughnessFactor(0.62);
      mat.setMetallicFactor(0.45);
    }
    await compressGlbDocument(doc, { maxTexSize: 512 });
    const glb = await io.writeBinary(doc);
    fs.writeFileSync(bazOut, glb);
    console.log(`[WPN] bazooka.glb -> ${(glb.byteLength / 1024).toFixed(1)} KB`);
  } else {
    console.log('[WPN] bazooka.glb (cached)');
  }
}

async function fetchProps() {
  const outDir = path.join(MODELS_DIR, 'props');
  fs.mkdirSync(outDir, { recursive: true });
  const props = {
    military_crate: 'wooden_military_crate',
    ammo_box: 'ammo_box',
    wooden_crate: 'wooden_crate_01',
    concrete_barrier: 'concrete_road_barrier',
    barrel: 'Barrel_01',
    barrel_stove: 'barrel_stove',
    sandbag: 'cement_bag',
    ladder: 'ladder_sectioned_01',
    pine_tree: 'fir_tree_01',
    utility_box: 'utility_box_01',
    propane_tank: 'propane_tank'
  };

  for (const [slot, phId] of Object.entries(props)) {
    const outPath = path.join(outDir, `${slot}.glb`);
    if (!FORCE && fs.existsSync(outPath) && fs.statSync(outPath).size > 0) {
      console.log(`[PROP] ${slot}.glb (cached)`);
      continue;
    }
    const gltfPath = await downloadPolyHavenGltf(phId);
    const bytes = await compressGlbFile(gltfPath, outPath, { maxTexSize: 512 });
    console.log(`[PROP] ${slot}.glb <- ${phId} (${(bytes / 1024).toFixed(1)} KB)`);
  }
}

async function fetchCharacters() {
  const outDir = path.join(MODELS_DIR, 'characters');
  fs.mkdirSync(outDir, { recursive: true });
  const chars = {
    enemy: 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/models/gltf/Soldier.glb',
    civilian: 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/models/gltf/Michelle.glb'
  };
  for (const [slot, url] of Object.entries(chars)) {
    const rawPath = path.join(RAW, 'characters', `${slot}.glb`);
    const outPath = path.join(outDir, `${slot}.glb`);
    if (!FORCE && fs.existsSync(outPath) && fs.statSync(outPath).size > 0) {
      console.log(`[CHAR] ${slot}.glb (cached)`);
      continue;
    }
    await downloadCached(url, rawPath);
    const bytes = await compressGlbFile(rawPath, outPath, { maxTexSize: 512, preserveSkin: true });
    console.log(`[CHAR] ${slot}.glb -> ${(bytes / 1024).toFixed(1)} KB (KTX2 skinned)`);
  }
}

function writeManifest() {
  const manifest = {
    version: 1,
    notes: 'Reemplazá cualquier .glb en public/models/ manteniendo la clave, o dejá tus modelos en raw-models/ y corré npm run compress-models.',
    weapons: {
      sniper: { url: './models/weapons/sniper.glb', length: 1.06, forwardAxis: '+x', upAxis: 'y', anchors: { grip: [0, 0, 0], muzzle: [0, 0.025, -0.78], scopeEye: [0, 0.082, -0.26] } },
      mosin: { url: './models/weapons/mosin.glb', length: 1.12, forwardAxis: '+x', upAxis: 'y', anchors: { grip: [0, 0, 0], muzzle: [0, 0.024, -0.84], scopeEye: [0, 0.078, -0.24] } },
      m28: { url: './models/weapons/m28.glb', length: 1.04, forwardAxis: '+x', upAxis: 'y', anchors: { grip: [0, 0, 0], muzzle: [0, 0.024, -0.77], scopeEye: [0, 0.076, -0.24] } },
      carbine: { url: './models/weapons/carbine.glb', length: 0.84, forwardAxis: '+x', upAxis: 'y', anchors: { grip: [0, 0, 0], muzzle: [0, 0.024, -0.58], scopeEye: [0, 0.076, -0.22] } },
      lmg: { url: './models/weapons/lmg.glb', length: 1.14, forwardAxis: '+x', upAxis: 'y', anchors: { grip: [0, 0, 0], muzzle: [0, 0.026, -0.86], scopeEye: [0, 0.084, -0.25] } },
      wa2000: { url: './models/weapons/wa2000.glb', length: 0.96, forwardAxis: '+x', upAxis: 'y', anchors: { grip: [0, 0, 0], muzzle: [0, 0.024, -0.70], scopeEye: [0, 0.082, -0.24] } },
      bazooka: { url: './models/weapons/bazooka.glb', length: 1.08, forwardAxis: 'y', upAxis: 'z', anchors: { grip: [0, 0, 0], muzzle: [0, 0.032, -0.80], scopeEye: [0, 0.084, -0.24] } }
    },
    props: {
      military_crate: { url: './models/props/military_crate.glb' },
      ammo_box: { url: './models/props/ammo_box.glb' },
      wooden_crate: { url: './models/props/wooden_crate.glb' },
      concrete_barrier: { url: './models/props/concrete_barrier.glb' },
      barrel: { url: './models/props/barrel.glb' },
      barrel_stove: { url: './models/props/barrel_stove.glb' },
      sandbag: { url: './models/props/sandbag.glb' },
      ladder: { url: './models/props/ladder.glb' },
      pine_tree: { url: './models/props/pine_tree.glb' },
      utility_box: { url: './models/props/utility_box.glb' },
      propane_tank: { url: './models/props/propane_tank.glb' }
    },
    characters: {
      enemy: { url: './models/characters/enemy.glb', height: 1.72, facingOffsetY: Math.PI, anchors: { headHitbox: [0, 1.50, 0.02], bodyHitbox: [0, 0.88, 0.02], grip: [0.16, 1.24, 0.22] } },
      civilian: { url: './models/characters/civilian.glb', height: 1.66, facingOffsetY: 0, anchors: { headHitbox: [0, 1.46, 0.02], bodyHitbox: [0, 0.85, 0.02], grip: [0.14, 1.18, 0.20] } }
    }
  };
  fs.mkdirSync(MODELS_DIR, { recursive: true });
  fs.writeFileSync(path.join(MODELS_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log('[MANIFEST] public/models/manifest.json written');
}

async function main() {
  console.log('--- Fetching & Compressing CC0 Assets for Ventana Roja ---');
  copyGaragePbrTextures();
  await fetchHdris();
  await fetchPolyHavenTextures();
  await buildWeaponVariants();
  await fetchProps();
  await fetchCharacters();
  writeManifest();
  console.log('--- Done! ---');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
