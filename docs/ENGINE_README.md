# SHOHIN NAVAL WAR — SHOHIN ENGINE
C++20 modular foundation targeting Android first. The existing GitHub Pages prototype remains untouched on main.

## Build the dependency-free core
```sh
cmake -S . -B build -DSHOHIN_WITH_FILAMENT=OFF
cmake --build build
ctest --test-dir build --output-on-failure
```

Google Filament is an optional adapter until its SDK/package is pinned. This milestone is a native code foundation, not yet a playable 3D game or APK.

Performance plan for Helio G99: LOD, frustum culling, GPU instancing, ASTC with fallback, lazy asset streaming, object pools, adaptive resolution and profiling-led occlusion culling.
