import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRTextureBasisu } from '@gltf-transform/extensions';
import { dedup, prune, reorder, quantize, meshopt, weld, simplify } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import { encodeToKTX2 } from 'ktx2-encoder';
import sharp from 'sharp';

const BLOCK_MIN = 4;

function snapPow4(n) {
  return Math.max(BLOCK_MIN, Math.round(n / 4) * 4);
}

/**
 * Resize an image buffer to <= maxSize while aligning dimensions to multiples of 4 for Basis/KTX2.
 */
async function resizeToPng(buf, maxSize) {
  const img = sharp(buf);
  const meta = await img.metadata();
  const w = meta.width || 512;
  const h = meta.height || 512;
  const scale = Math.min(1, maxSize / Math.max(w, h));
  const tw = snapPow4(Math.round(w * scale));
  const th = snapPow4(Math.round(h * scale));
  if (tw === w && th === h && meta.format === 'png') {
    return buf;
  }
  return img.resize(tw, th, { fit: 'fill' }).png().toBuffer();
}

const rawDecoder = async (buf) => {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height };
};

export async function encodeImageToKtx2(buf, kind = 'color', maxSize = 512) {
  const prepared = await resizeToPng(buf, maxSize);
  const common = { imageDecoder: rawDecoder, isKTX2File: true };
  const presets = {
    color: {
      isUASTC: false,
      qualityLevel: 230,
      compressionLevel: 2,
      isPerceptual: true,
      isSetKTX2SRGBTransferFunc: true,
      generateMipmap: true
    },
    orm: {
      isUASTC: true,
      isPerceptual: false,
      isSetKTX2SRGBTransferFunc: false,
      generateMipmap: true,
      needSupercompression: true,
      enableRDO: true,
      rdoQualityLevel: 2.0,
      uastcLDRQualityLevel: 1
    },
    normal: {
      isUASTC: true,
      isNormalMap: true,
      isPerceptual: false,
      isSetKTX2SRGBTransferFunc: false,
      generateMipmap: true,
      needSupercompression: true,
      enableRDO: true,
      rdoQualityLevel: 1.5,
      uastcLDRQualityLevel: 2
    }
  };
  const opts = presets[kind] || presets.color;
  return encodeToKTX2(new Uint8Array(prepared), { ...common, ...opts });
}

function classifyTextureSlot(doc, tex) {
  const edges = doc.getGraph().listParentEdges(tex);
  let isNormal = false;
  let isColor = false;
  let isLinearData = false;
  for (const edge of edges) {
    const name = edge.getName();
    if (name === 'normalTexture') isNormal = true;
    else if (name === 'baseColorTexture' || name === 'emissiveTexture') isColor = true;
    else if (name === 'metallicRoughnessTexture' || name === 'occlusionTexture') isLinearData = true;
  }
  if (isNormal) return 'normal';
  if (isColor) return 'color';
  if (isLinearData) return 'orm';
  return 'color';
}

export async function createGltfIO() {
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
  return new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      'meshopt.encoder': MeshoptEncoder,
      'meshopt.decoder': MeshoptDecoder
    });
}

function countTriangles(doc) {
  let tris = 0;
  for (const m of doc.getRoot().listMeshes()) {
    for (const p of m.listPrimitives()) {
      const idx = p.getIndices();
      const pos = p.getAttribute('POSITION');
      tris += (idx ? idx.getCount() : pos ? pos.getCount() : 0) / 3;
    }
  }
  return Math.round(tris);
}

export async function compressGlbDocument(doc, options = {}) {
  const { maxTexSize = 512, preserveSkin = false, maxTris = 8000 } = options;
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);

  const hasSkins = preserveSkin || doc.getRoot().listSkins().length > 0;

  if (hasSkins) {
    await doc.transform(dedup());
  } else {
    const tris = countTriangles(doc);
    if (maxTris > 0 && tris > maxTris) {
      const ratio = Math.max(0.001, Math.min(1, maxTris / tris));
      await doc.transform(
        weld({ tolerance: 0.008 }),
        simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.08 })
      );
    }
    await doc.transform(
      dedup(),
      prune({ keepLeaves: true, keepAttributes: true, keepExtras: true }),
      reorder({ encoder: MeshoptEncoder, target: 'size' }),
      quantize({
        quantizationVolume: 'mesh',
        quantizePosition: 14,
        quantizeNormal: 10,
        quantizeTexcoord: 12,
        cleanup: false
      }),
      meshopt({ encoder: MeshoptEncoder, level: 'medium' })
    );
  }

  const textures = doc.getRoot().listTextures();
  if (textures.length > 0) {
    doc.createExtension(KHRTextureBasisu).setRequired(true);
    for (const tex of textures) {
      const img = tex.getImage();
      if (!img || tex.getMimeType() === 'image/ktx2') continue;
      const slot = classifyTextureSlot(doc, tex);
      const ktx2 = await encodeImageToKtx2(Buffer.from(img), slot, maxTexSize);
      tex.setImage(ktx2);
      tex.setMimeType('image/ktx2');
      const uri = tex.getURI();
      if (uri) tex.setURI(uri.replace(/\.(png|jpe?g|webp)$/i, '.ktx2'));
    }
  }

  return doc;
}

export async function compressGlbFile(inPath, outPath, options = {}) {
  const io = await createGltfIO();
  const doc = await io.read(inPath);
  await compressGlbDocument(doc, options);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const glb = await io.writeBinary(doc);
  fs.writeFileSync(outPath, glb);
  return glb.byteLength;
}

async function runCli() {
  const args = process.argv.slice(2);
  let inDir = path.resolve('raw-models');
  let outDir = path.resolve('public/models');
  let maxTexSize = 512;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--in' && args[i + 1]) inDir = path.resolve(args[++i]);
    else if (args[i] === '--out' && args[i + 1]) outDir = path.resolve(args[++i]);
    else if (args[i] === '--max-tex' && args[i + 1]) maxTexSize = Number(args[++i]) || 512;
  }

  if (!fs.existsSync(inDir)) {
    fs.mkdirSync(inDir, { recursive: true });
    console.log(`Carpeta creada: ${inDir}`);
    console.log('Colocá archivos .glb/.gltf en raw-models/ (ej. raw-models/props/caja.glb) y volvé a correr npm run compress-models.');
    return;
  }

  const files = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(glb|gltf)$/i.test(entry.name)) files.push(full);
    }
  };
  walk(inDir);

  if (!files.length) {
    console.log(`No se encontraron modelos .glb/.gltf en ${inDir}.`);
    return;
  }

  for (const file of files) {
    const rel = path.relative(inDir, file).replace(/\.gltf$/i, '.glb');
    const out = path.join(outDir, rel);
    const texCap = /weapon/i.test(rel) ? Math.max(maxTexSize, 1024) : maxTexSize;
    const triCap = /weapon/i.test(rel) ? 18000 : /pine_tree/i.test(rel) ? 2200 : 5000;
    const bytes = await compressGlbFile(file, out, { maxTexSize: texCap, maxTris: triCap });
    console.log(`[OK] ${rel} -> ${(bytes / 1024).toFixed(1)} KB (KTX2 + Meshopt)`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
