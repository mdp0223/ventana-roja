# CLAUDE.md — Ventana Roja (Francotirador táctico VR / MR)

Para la arquitectura gráfica completa, pipeline `.glb` KTX2/Meshopt y reglas de `stylized-art.js`, leé y respetá también `@AGENTS.md`.

## Stack y comandos
- Three.js + Vite (`ventana-roja/`).
- `npm run dev`: servidor Vite local.
- `npm run build`: **obligatorio** después de cualquier cambio en `src/` o `index.html` (el Hub local sirve `dist/`).
- `npm run compress-models`: optimiza modelos nuevos en `raw-models/` hacia `public/models/` (KTX2 + Meshopt).

## Contratos compartidos obligatorios (`/shared/`)
Importar en runtime con `import(/* @vite-ignore */ '/shared/...')` dentro de `try/catch`:
- **`/shared/xr-kit.js` (`createSharedXRExperience`):** manos articuladas, Menú Universal, confort, audio 3D, MR y guía FTUE (`onboardingSteps` en `src/main.js`).
- **`/shared/map-loader.js`:** integración con `/shared/maps/manifest.json` y `colliderMeshes` reales.
- **`/shared/xr-permissions.js`:** botón de chequeo/aprobación de permisos en la pantalla inicial.
- **IWER en PC (`?emulate=1`):** `index.html` incluye el bootstrap de `/shared/iwer-loader.js`. No eliminarlo ni duplicarlo.

## Reglas críticas de gameplay, física y estética (no romper)
- **Estética «Dibujito Detallado» + Stylized-PBR Pro:** arquitectura, cielos pintados y entornos en `src/stylized-art.js` (`MeshToonMaterial` + `gradientMap`); armas, ópticas y personajes `.glb` con `MeshStandardMaterial` + HDRI/IBL (`ACESFilmicToneMapping`, `SRGBColorSpace`).
- **Coberturas y balística por material:** respetar la física por material (penetración en madera, rebote en metal, cobertura sólida). **Las paredes sólidas NO deben desmoronarse completas**.
- **Armas a 2 manos y movimiento:** mantener el agarre a 2 manos en armas largas (con guardas en el cono IK/mira VR) y movimiento fluido en el stick analógico izquierdo (sin saltos angulares).
- **Presupuesto Meta Quest 3:** `< 120` draw calls objetivo (tope `200`), máximo `1` `DirectionalLight` (`1024×1024`), sin `EffectComposer`, `renderer.xr.setFoveation(1)`.

## Verificación y flujo Git
- Probá cambios en PC con `?emulate=1` (IWER Quest 3) y verificá `npm run build` antes de hacer push.
- Usá el MCP `metavr` (`.mcp.json`) para verificar APIs WebXR/Horizon OS o debuggear en visor real.
- Antes de editar: `git fetch origin && git pull --rebase`.
