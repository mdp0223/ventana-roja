import * as THREE from 'three';

function isWindowSemantic(label) {
  return typeof label === 'string' && /(window|ventana)/i.test(label);
}

function disposeMeshGeometry(obj) {
  if (!obj) return;
  obj.traverse((o) => {
    if (o.geometry) {
      o.geometry.dispose();
    }
  });
}

function buildPlaneGeometryFromPolygon(polygon) {
  if (!polygon || polygon.length < 3) return null;
  const shape = new THREE.Shape();
  for (let i = 0; i < polygon.length; i++) {
    const pt = polygon[i];
    // WebXR plane polygons sit on local X-Z; -Z maps back to +Z after rotateX(-PI/2)
    if (i === 0) shape.moveTo(pt.x, -pt.z);
    else shape.lineTo(pt.x, -pt.z);
  }
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  geo.computeBoundingSphere();
  return geo;
}

function buildGeometryFromXRMesh(xrMesh) {
  const verts = xrMesh.vertices;
  const indices = xrMesh.indices;
  if (!verts || verts.length < 9) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
  if (indices && indices.length >= 3) {
    const idxCopy = indices instanceof Uint32Array ? new Uint32Array(indices) : new Uint16Array(indices);
    geo.setIndex(new THREE.BufferAttribute(idxCopy, 1));
  }
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

export function createQuestMRManager(scene, world, targetGroup = null) {
  const mrGroup = new THREE.Group();
  mrGroup.name = 'QuestMR_SpatialGroup';
  mrGroup.visible = false;
  scene.add(mrGroup);

  const occMat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: true,
    side: THREE.DoubleSide
  });

  const wireOccMat = new THREE.MeshBasicMaterial({
    color: 0x35e6a8,
    wireframe: true,
    transparent: true,
    opacity: 0.42,
    depthWrite: false
  });

  const wireWinMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    wireframe: true,
    transparent: true,
    opacity: 0.72,
    depthWrite: false
  });

  const portalStencilMat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    stencilWrite: true,
    stencilWriteMask: 0xff,
    stencilRef: 1,
    stencilFunc: THREE.AlwaysStencilFunc,
    stencilFail: THREE.KeepStencilOp,
    stencilZFail: THREE.KeepStencilOp,
    stencilZPass: THREE.ReplaceStencilOp
  });

  const planeCache = new Map();
  const meshCache = new Map();
  const savedStencilProps = new Map();

  let session = null;
  let debugWireframe = false;
  let portalEnabled = true;
  let stencilActive = false;

  // Depth-sensing optional toggle (OFF by default vs mesh-detection)
  let depthEnabled = false;
  let depthSupported = false;
  let depthAutoPaused = false;
  let depthDeltaMs = 0;
  let baselineWorkMs = null;
  let workMsEma = 0;
  let cadenceMsEma = 0;
  let warmupFrames = 0;

  // Manual 2-corner window anchor fallback
  const manualCorners = [];
  let manualAnchor = null;
  let manualPortalGroup = null;
  let manualPortalOcc = null;
  let manualPortalWire = null;
  let anchorRequestPending = false;

  const mrOccluders = [];

  function syncOccluderList() {
    mrOccluders.length = 0;
    for (const entry of meshCache.values()) {
      if (entry.occMesh && !entry.isWindow) mrOccluders.push(entry.occMesh);
    }
    for (const entry of planeCache.values()) {
      if (entry.occMesh && !entry.isWindow) mrOccluders.push(entry.occMesh);
    }
    world.state.mrOccluders = mrOccluders;
  }

  function applyPoseMatrix(obj, pose) {
    if (!pose) return;
    obj.matrixAutoUpdate = false;
    obj.matrix.fromArray(pose.transform.matrix);
    obj.matrixWorldNeedsUpdate = true;
  }

  function updateEntryVisibility(entry) {
    const winPortal = entry.isWindow && portalEnabled;
    if (entry.occMesh) entry.occMesh.visible = !winPortal;
    if (entry.portalMesh) entry.portalMesh.visible = winPortal;
    if (entry.wireMesh) entry.wireMesh.visible = debugWireframe;
  }

  function applyMaterialStencilMask(mat, active) {
    if (!mat) return;
    if (active) {
      if (!savedStencilProps.has(mat)) {
        savedStencilProps.set(mat, {
          stencilWrite: mat.stencilWrite,
          stencilWriteMask: mat.stencilWriteMask,
          stencilRef: mat.stencilRef,
          stencilFunc: mat.stencilFunc,
          stencilFail: mat.stencilFail,
          stencilZFail: mat.stencilZFail,
          stencilZPass: mat.stencilZPass
        });
      }
      mat.stencilWrite = true;
      mat.stencilWriteMask = 0x00;
      mat.stencilRef = 1;
      mat.stencilFunc = THREE.EqualStencilFunc;
      mat.stencilFail = THREE.KeepStencilOp;
      mat.stencilZFail = THREE.KeepStencilOp;
      mat.stencilZPass = THREE.KeepStencilOp;
    } else if (savedStencilProps.has(mat)) {
      Object.assign(mat, savedStencilProps.get(mat));
      savedStencilProps.delete(mat);
    }
  }

  function syncStencilMasking() {
    let portalCount = 0;
    if (portalEnabled && session) {
      for (const e of planeCache.values()) if (e.isWindow) portalCount++;
      for (const e of meshCache.values()) if (e.isWindow) portalCount++;
      if (manualPortalGroup) portalCount++;
    }
    const shouldStencil = Boolean(session && portalEnabled && portalCount > 0);
    if (shouldStencil === stencilActive && !shouldStencil) return portalCount;
    stencilActive = shouldStencil;

    if (!stencilActive) {
      for (const mt of Array.from(savedStencilProps.keys())) {
        applyMaterialStencilMask(mt, false);
      }
      return portalCount;
    }

    if (world.state.cityMeshes) {
      for (const root of world.state.cityMeshes) {
        const mats = Array.isArray(root.material) ? root.material : [root.material];
        mats.forEach((mt) => applyMaterialStencilMask(mt, true));
      }
    }
    if (targetGroup) {
      targetGroup.traverse((o) => {
        if (o.isMesh && o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((mt) => applyMaterialStencilMask(mt, true));
        }
      });
    }
    return portalCount;
  }

  function clearManualPortalMeshOnly() {
    if (manualPortalGroup) {
      if (manualPortalOcc?.geometry) manualPortalOcc.geometry.dispose();
      mrGroup.remove(manualPortalGroup);
      manualPortalGroup = null;
      manualPortalOcc = null;
      manualPortalWire = null;
    }
  }

  function buildManualPortalFromCorners(c1, c2) {
    clearManualPortalMeshOnly();
    const dx = c2.x - c1.x;
    const dz = c2.z - c1.z;
    const horizW = Math.max(0.75, Math.hypot(dx, dz));
    const h = Math.max(0.75, Math.abs(c2.y - c1.y));
    const cx = (c1.x + c2.x) * 0.5;
    const cy = (c1.y + c2.y) * 0.5;
    const cz = (c1.z + c2.z) * 0.5;
    const yaw = Math.atan2(dx, dz) - Math.PI / 2;

    manualPortalGroup = new THREE.Group();
    manualPortalGroup.position.set(cx, cy, cz);
    manualPortalGroup.rotation.y = yaw;

    const geo = new THREE.PlaneGeometry(horizW, h);
    manualPortalOcc = new THREE.Mesh(geo, portalStencilMat);
    manualPortalOcc.renderOrder = -2;
    manualPortalWire = new THREE.Mesh(geo, wireWinMat);
    manualPortalWire.visible = debugWireframe;
    manualPortalGroup.add(manualPortalOcc, manualPortalWire);
    mrGroup.add(manualPortalGroup);
    syncStencilMasking();
  }

  function clearManualWindow() {
    manualCorners.length = 0;
    if (manualAnchor?.delete) {
      try { manualAnchor.delete(); } catch {}
    }
    manualAnchor = null;
    clearManualPortalMeshOnly();
    syncStencilMasking();
  }

  function recordManualCorner(worldPos, xrFrame = null, refSpace = null) {
    if (!worldPos) return manualCorners.length;
    if (manualCorners.length >= 2) {
      clearManualWindow();
    }
    manualCorners.push(worldPos.clone());
    if (manualCorners.length === 2) {
      const [c1, c2] = manualCorners;
      buildManualPortalFromCorners(c1, c2);
      if (xrFrame?.createAnchor && refSpace && !anchorRequestPending) {
        anchorRequestPending = true;
        const cx = (c1.x + c2.x) * 0.5;
        const cy = (c1.y + c2.y) * 0.5;
        const cz = (c1.z + c2.z) * 0.5;
        const dx = c2.x - c1.x;
        const dz = c2.z - c1.z;
        const yaw = Math.atan2(dx, dz) - Math.PI / 2;
        const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
        const pose = new window.XRRigidTransform(
          { x: cx, y: cy, z: cz, w: 1 },
          { x: q.x, y: q.y, z: q.z, w: q.w }
        );
        xrFrame.createAnchor(pose, refSpace).then((anchor) => {
          anchorRequestPending = false;
          if (manualPortalGroup) {
            manualAnchor = anchor;
          } else if (anchor?.delete) {
            try { anchor.delete(); } catch {}
          }
        }).catch(() => {
          anchorRequestPending = false;
        });
      }
    }
    return manualCorners.length;
  }

  function processXRSet(detectedSet, cache, kind, xrFrame, refSpace) {
    if (!detectedSet) return false;
    let changed = false;

    for (const key of Array.from(cache.keys())) {
      if (!detectedSet.has(key)) {
        const entry = cache.get(key);
        mrGroup.remove(entry.group);
        disposeMeshGeometry(entry.group);
        cache.delete(key);
        changed = true;
      }
    }

    for (const xrObj of detectedSet) {
      const space = kind === 'plane' ? xrObj.planeSpace : xrObj.meshSpace;
      const pose = space ? xrFrame.getPose(space, refSpace) : null;
      let entry = cache.get(xrObj);

      if (!entry || entry.lastChangedTime !== xrObj.lastChangedTime) {
        const geo = kind === 'plane'
          ? buildPlaneGeometryFromPolygon(xrObj.polygon)
          : buildGeometryFromXRMesh(xrObj);
        if (!geo) continue;

        if (!entry) {
          const group = new THREE.Group();
          const isWin = isWindowSemantic(xrObj.semanticLabel);
          const occMesh = new THREE.Mesh(geo, occMat);
          occMesh.renderOrder = -1;
          const portalMesh = isWin ? new THREE.Mesh(geo, portalStencilMat) : null;
          if (portalMesh) portalMesh.renderOrder = -2;
          const wireMesh = new THREE.Mesh(geo, isWin ? wireWinMat : wireOccMat);
          wireMesh.renderOrder = 2;
          group.add(occMesh, wireMesh);
          if (portalMesh) group.add(portalMesh);
          mrGroup.add(group);
          entry = {
            group,
            occMesh,
            portalMesh,
            wireMesh,
            isWindow: isWin,
            semanticLabel: xrObj.semanticLabel || '',
            lastChangedTime: xrObj.lastChangedTime
          };
          cache.set(xrObj, entry);
        } else {
          const oldGeo = entry.occMesh.geometry;
          entry.occMesh.geometry = geo;
          entry.wireMesh.geometry = geo;
          if (entry.portalMesh) entry.portalMesh.geometry = geo;
          if (oldGeo && oldGeo !== geo) oldGeo.dispose();
          entry.lastChangedTime = xrObj.lastChangedTime;
        }
        updateEntryVisibility(entry);
        changed = true;
      }

      if (pose) applyPoseMatrix(entry.group, pose);
    }

    return changed;
  }

  function update(xrFrame, refSpace, workMs = 0, cadenceMs = 0) {
    if (!session || !xrFrame || !refSpace) return;

    warmupFrames++;
    if (workMs > 0 && workMs < 100) {
      workMsEma = workMsEma > 0 ? workMsEma * 0.9 + workMs * 0.1 : workMs;
    }
    if (cadenceMs > 0 && cadenceMs < 120) {
      cadenceMsEma = cadenceMsEma > 0 ? cadenceMsEma * 0.9 + cadenceMs * 0.1 : cadenceMs;
    }

    let dirty = false;
    if (processXRSet(xrFrame.detectedPlanes, planeCache, 'plane', xrFrame, refSpace)) dirty = true;
    if (processXRSet(xrFrame.detectedMeshes, meshCache, 'mesh', xrFrame, refSpace)) dirty = true;

    if (manualAnchor && manualPortalGroup) {
      const aPose = xrFrame.getPose(manualAnchor.anchorSpace, refSpace);
      if (aPose) applyPoseMatrix(manualPortalGroup, aPose);
    }

    if (dirty) {
      syncOccluderList();
      syncStencilMasking();
    }

    if (depthEnabled && depthSupported && typeof xrFrame.getDepthInformation === 'function') {
      const t0 = performance.now();
      const vPose = xrFrame.getViewerPose(refSpace);
      if (vPose && vPose.views.length > 0) {
        try {
          const depthInfo = xrFrame.getDepthInformation(vPose.views[0]);
          if (depthInfo) void depthInfo.width;
        } catch {}
      }
      const cpuSampleMs = performance.now() - t0;
      const base = baselineWorkMs ?? workMsEma;
      depthDeltaMs = Math.max(cpuSampleMs, workMsEma - base);
      // Compare actual frame work time (>11ms) or missed 72Hz XR cadence (>14.8ms)
      if (warmupFrames >= 20 && (workMsEma > 11.0 || cadenceMsEma > 14.8)) {
        depthEnabled = false;
        depthAutoPaused = true;
      }
    } else if (!depthEnabled && workMsEma > 0) {
      baselineWorkMs = workMsEma;
    }
  }

  function startSession(xrSession) {
    session = xrSession || null;
    mrGroup.visible = !!session;
    depthAutoPaused = false;
    baselineWorkMs = null;
    workMsEma = 0;
    cadenceMsEma = 0;
    warmupFrames = 0;
    depthSupported = Boolean(session && ('depthUsage' in session || 'depthDataFormat' in session) && session.depthUsage);
    if (!depthSupported) depthEnabled = false;
    syncStencilMasking();
  }

  function endSession() {
    session = null;
    mrGroup.visible = false;
    for (const e of planeCache.values()) {
      mrGroup.remove(e.group);
      disposeMeshGeometry(e.group);
    }
    planeCache.clear();
    for (const e of meshCache.values()) {
      mrGroup.remove(e.group);
      disposeMeshGeometry(e.group);
    }
    meshCache.clear();
    clearManualWindow();
    syncOccluderList();
    stencilActive = false;
    for (const mt of Array.from(savedStencilProps.keys())) {
      applyMaterialStencilMask(mt, false);
    }
    depthEnabled = false;
    depthSupported = false;
    depthDeltaMs = 0;
    baselineWorkMs = null;
    workMsEma = 0;
    cadenceMsEma = 0;
    warmupFrames = 0;
  }

  function setDebugWireframe(v) {
    debugWireframe = !!v;
    for (const e of planeCache.values()) updateEntryVisibility(e);
    for (const e of meshCache.values()) updateEntryVisibility(e);
    if (manualPortalWire) manualPortalWire.visible = debugWireframe;
  }

  function setPortalEnabled(v) {
    portalEnabled = !!v;
    for (const e of planeCache.values()) updateEntryVisibility(e);
    for (const e of meshCache.values()) updateEntryVisibility(e);
    if (manualPortalGroup) manualPortalGroup.visible = portalEnabled;
    syncOccluderList();
    syncStencilMasking();
  }

  function setDepthEnabled(v) {
    depthAutoPaused = false;
    depthEnabled = !!v;
    if (!depthEnabled) depthDeltaMs = 0;
    return depthEnabled;
  }

  function getStats() {
    let portals = manualPortalGroup ? 1 : 0;
    for (const e of planeCache.values()) if (e.isWindow) portals++;
    for (const e of meshCache.values()) if (e.isWindow) portals++;
    return {
      active: !!session,
      planes: planeCache.size,
      meshes: meshCache.size,
      portals,
      hasSpaceData: planeCache.size + meshCache.size > 0,
      portalEnabled,
      stencilActive,
      debugWireframe,
      depthSupported,
      depthEnabled,
      depthAutoPaused,
      depthDeltaMs,
      manualStep: manualCorners.length
    };
  }

  return {
    mrGroup,
    startSession,
    endSession,
    update,
    recordManualCorner,
    clearManualWindow,
    setDebugWireframe,
    setPortalEnabled,
    setDepthEnabled,
    syncStencilMasking,
    getStats
  };
}
