# Ventana Roja — Reglas de Gráficos «Dibujito Detallado», Pipeline GLB/PBR y Meta Quest 3 (WebXR)

## Regla gráfica fija (obligatoria)
> **Dirección de arte oficial: estilo «Dibujito Detallado» (ilustrado / novela gráfica / cel-shaded limpio) documentado en [AGENTS.md](../AGENTS.md).**
> **No generes modelos complejos (armas, personajes o props tácticos detallados) con primitivas de Three.js: mantené GLTFLoader + KTX2Loader + DRACOLoader + Meshopt, ACESFilmicToneMapping y scene.environment con HDRI para esos assets, dejando los `.glb` en `public/models/` y cajas wireframe simples solo como placeholder temporal.**
> **La arquitectura, calles, cielos pintados, paisajes en capas, ventanas vivas y vehículos estilizados se generan mediante `src/stylized-art.js` (`MeshToonMaterial` + `gradientMap` de 4 tonos, texturas ilustradas con tinta, `mergeGeometries` e `InstancedMesh`).**

## Presupuesto de rendimiento en Meta Quest 3 (72–90 Hz / < 13.9 ms)
- **Draw calls**: mantener el total por ojo **debajo de 200** (objetivo `< 120`) combinando geometría estática (`mergeGeometries`) y usando `InstancedMesh` para props/árboles/tráfico/ventanas/cortinas repetidos.
- **Iluminación**: usar `HemisphereLight` + IBL con `PMREMGenerator` + `.hdr` liviano en `scene.environment` y **como máximo 1 `DirectionalLight` dinámica** con sombras (`1024x1024`). No agregar múltiples luces con sombras ni `EffectComposer` de pantalla completa.
- **Color y nitidez**: `renderer.outputColorSpace = THREE.SRGBColorSpace`, `renderer.toneMapping = THREE.ACESFilmicToneMapping` y `renderer.xr.setFoveation(1)`.
- **Compresión obligatoria**: todas las texturas PBR van en `.ktx2` (Basis Universal ETC1S para color/emissive, UASTC para normal/ORM) y las mallas comprimidas con Meshopt o Draco.

## Cómo reemplazar o agregar modelos `.glb` (Hot-Swap)
1. **Desde carpeta sin comprimir (`raw-models/`)**: dejá tus `.glb` nuevos en `raw-models/` (por ejemplo `raw-models/weapons/sniper.glb` o `raw-models/props/military_crate.glb`) y ejecutá:
   ```sh
   npm run compress-models
   ```
   Esto optimiza texturas a KTX2 y geometría a Meshopt en `public/models/`.
2. **Directo en `public/models/`**: si ya exportaste un `.glb` comprimido, reemplazá el archivo correspondiente en `public/models/` y revisá `public/models/manifest.json` para ajustar escala o rotación si hace falta.
3. Si borrás o dejás vacío un `.glb` de `public/models/`, el motor renderiza automáticamente una caja wireframe táctica como placeholder hasta que pongas el modelo definitivo.

## Escaneo real con 3D Gaussian Splatting y Biblioteca Compartida (`/shared/maps/`)
- El menú incluye carga local de archivos `.splat`, `.ply`, `.spz` o `.ksplat` usando `@sparkjsdev/spark` (carga diferida) como fondo fotorrealista mientras los colisionadores invisibles (`solidBoxes`, `walkSurfaces`, `climbables`, `coverOcc`) mantienen la física intacta.
- Además, Ventana Roja está conectado al cargador universal `/shared/map-loader.js` y la biblioteca compartida `/shared/maps/manifest.json` (ver [AGENTS.md](../AGENTS.md) en la raíz del workspace): cualquier escaneo sincronizado desde Quest 3 (`npm run sync-quest-scans`) o elegido en el Hub (`?map=<id>`) oculta la sala virtual y activa sus `colliderMeshes` reales para disparos, impactos y piso.

## Meta Quest Agentic Tools (`metavr` MCP)
Este proyecto incluye `.mcp.json` y `.vscode/mcp.json` configurados con `@meta-quest/metavr`:
```sh
npx -y @meta-quest/metavr mcp server
```
Usá las herramientas de `metavr` para consultar documentación de Horizon OS / WebXR, inspeccionar logs ADB, sacar capturas o medir rendimiento en el Quest 3 conectado.
