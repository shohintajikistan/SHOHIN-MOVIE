# SHOHIN ENGINE — Filament renderer

The optional native renderer owns the real Filament Engine, native-window
SwapChain, Renderer, Scene, View, Camera, starter skybox and directional sun.

## Native-window lifecycle
1. Create a FilamentRenderer on the render thread.
2. Call initialize(ANativeWindow*) after Android supplies a valid surface.
3. Call resize(width, height) when the surface size changes.
4. Call renderFrame() from the frame loop.
5. Call shutdown() before releasing the native window.

The caller owns the ANativeWindow reference and must keep it alive until
shutdown() completes.

## Build
Configure with -DSHOHIN_WITH_FILAMENT=ON and provide a Filament C++ SDK
package that exports the filament CMake target. Use matching versions of
runtime libraries and the matc material compiler.

## Still pending
This milestone connects the actual Filament frame lifecycle and starter
environment. Procedural ShipScene meshes are not uploaded to Filament yet;
the next step is VertexBuffer / IndexBuffer creation, material instances,
RenderableManager registration and transforms. Ocean geometry, PBR materials,
Android Activity / Surface wiring, and the separate WASM renderer target are
also pending.
