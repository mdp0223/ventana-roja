import * as THREE from 'three';

export function createSplatEnvironment(scene, renderer) {
  let sparkModPromise = null;
  let sparkRenderer = null;
  let activeSplat = null;
  let activeName = '';
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  const transformState = { y: 0, scale: 1, yawDeg: 0 };

  async function ensureSpark() {
    if (!sparkModPromise) {
      sparkModPromise = import('@sparkjsdev/spark');
    }
    const mod = await sparkModPromise;
    if (!sparkRenderer) {
      sparkRenderer = new mod.SparkRenderer({ renderer });
      scene.add(sparkRenderer);
    }
    return mod;
  }

  function applyTransform() {
    if (!activeSplat) return;
    group.position.set(0, transformState.y, 0);
    group.rotation.set(0, (transformState.yawDeg * Math.PI) / 180, 0);
    group.scale.setScalar(transformState.scale);
  }

  function clear() {
    if (activeSplat) {
      group.remove(activeSplat);
      if (typeof activeSplat.dispose === 'function') activeSplat.dispose();
      activeSplat = null;
    }
    activeName = '';
    group.visible = false;
  }

  async function loadFromFile(file) {
    if (!file) return null;
    const mod = await ensureSpark();
    const bytes = new Uint8Array(await file.arrayBuffer());
    clear();
    const mesh = new mod.SplatMesh({
      fileBytes: bytes,
      fileName: file.name
    });
    if (mesh.initialized) await mesh.initialized;
    activeSplat = mesh;
    activeName = file.name;
    group.add(mesh);
    group.visible = true;
    applyTransform();
    return { name: activeName };
  }

  async function loadFromUrl(url, fileName = '') {
    if (!url) return null;
    const mod = await ensureSpark();
    clear();
    const mesh = new mod.SplatMesh({
      url,
      fileName: fileName || url
    });
    if (mesh.initialized) await mesh.initialized;
    activeSplat = mesh;
    activeName = fileName || url;
    group.add(mesh);
    group.visible = true;
    applyTransform();
    return { name: activeName };
  }

  function setTransform(partial = {}) {
    if (typeof partial.y === 'number') transformState.y = partial.y;
    if (typeof partial.scale === 'number') transformState.scale = Math.max(0.1, partial.scale);
    if (typeof partial.yawDeg === 'number') transformState.yawDeg = partial.yawDeg;
    applyTransform();
  }

  function isActive() {
    return !!activeSplat && group.visible;
  }

  function getStatus() {
    return {
      active: isActive(),
      name: activeName,
      ...transformState
    };
  }

  return {
    loadFromFile,
    loadFromUrl,
    setTransform,
    clear,
    isActive,
    getStatus,
    group
  };
}
