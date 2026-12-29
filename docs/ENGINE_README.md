# SHOHIN ENGINE — Native foundation

## Architecture
The engine is C++20. Filament is the rendering backend, not the game engine itself.
The core owns scene state, camera, touch input, ship motion, memory budgets and
resource lifetime. Android and WebAssembly are separate platform targets.

## Renderer milestone
The optional Filament adapter now creates and owns a native-window SwapChain,
Renderer, Scene, View, Camera, a starter blue skybox and directional sun light.
The caller must initialize it with a valid native window, call resize on surface
changes, call renderFrame from the render thread, and shut it down before releasing
the native window.

The renderer is not yet a complete game view: ship meshes are still CPU-side
procedural data and have not been uploaded as Filament VertexBuffer /
IndexBuffer resources. PBR materials, ocean rendering, Android Activity /
Surface wiring, and the separate WASM target remain future milestones.

## Build
The core CI deliberately builds without Filament so platform-independent game
logic can be tested without downloading the SDK:
`cmake -S . -B build -DSHOHIN_WITH_FILAMENT=OFF`
`cmake --build build`
`ctest --test-dir build --output-on-failure`

For the native adapter, install a matching Filament C++ SDK package and enable
SHOHIN_WITH_FILAMENT. Runtime libraries and matc must come from the same release.

## Android performance plan
Target the Helio G99 class of devices with measured budgets: frustum culling,
mesh LOD, instancing, compressed textures, lazy asset streaming, pooled transient
objects, adaptive render resolution and frame pacing. Do not enable expensive
screen-space effects until device profiling shows adequate headroom.

## Ship and ocean renderer
FilamentRenderer uploads the procedural ShipScene meshes to GPU buffers,
groups triangles by ShipMaterial, binds per-part lit material instances, and
applies ship transforms through TransformManager. A dynamic 72 x 72 grid
updates wave height and normals each frame. The surface material source is
`assets/materials/shohin_surface.mat`; if `matc` is on PATH, CMake exposes
the `shohin_materials` target to compile it for the Android OpenGL backend.
The Android native bridge accepts the compiled package through
`shohin_naval_renderer_load_material(bytes, size)`.
