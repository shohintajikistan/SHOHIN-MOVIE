# SHOHIN NAVAL WAR — SHOHIN ENGINE
C++20 modular foundation targeting Android first. The existing GitHub Pages prototype remains untouched on main.

## Build the dependency-free core
```sh
cmake -S . -B build -DSHOHIN_WITH_FILAMENT=OFF
cmake --build build
ctest --test-dir build --output-on-failure
```

The ship module now builds procedural starter geometry for battleship, destroyer, aircraft carrier and submarine, including normals, UV coordinates, material groups, deck markings, turrets, barrels, rails and sensor masts. `Engine::initialize()` creates a four-ship `ShipScene`; the scene is exposed to the renderer layer and covered by core tests. These are procedural low-poly meshes, not authored photorealistic ship assets.\n\nGoogle Filament is an optional adapter until its SDK/package is pinned. The current `FilamentRenderer` remains a placeholder, so the new fleet is registered in the engine scene but is not yet drawn on screen. This milestone does not yet produce a playable 3D game or APK. This milestone is a native code foundation, not yet a playable 3D game or APK.

Performance plan for Helio G99: LOD, frustum culling, GPU instancing, ASTC with fallback, lazy asset streaming, object pools, adaptive resolution and profiling-led occlusion culling.
