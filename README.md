# SHOHIN NAVAL WAR — SHOHIN ENGINE

Native C++20 engine foundation for the naval game. The previous browser ocean prototype is preserved on the main branch; this development branch starts the native architecture without deleting it.

## Current milestone
- Modular C++20 core and CMake build.
- Camera orbit, touch-input data, basic ship motion and ocean state modules.
- Procedural starter meshes for battleship, destroyer, aircraft carrier and submarine, registered in ShipScene.
- Native Filament renderer lifecycle: Engine, SwapChain, Renderer, Scene, View, Camera, starter skybox and sun light.
- Android NDK entry point scaffold; not yet a launchable APK.
- Ship meshes are not yet uploaded to Filament; see engine/renderer/README.md.

## Build core
```sh
cmake -S . -B build -DSHOHIN_WITH_FILAMENT=OFF
cmake --build build
ctest --test-dir build --output-on-failure
```

For a native render build, provide a Filament C++ SDK package and configure with
-DSHOHIN_WITH_FILAMENT=ON. See engine/renderer/README.md.
