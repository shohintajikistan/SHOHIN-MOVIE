# SHOHIN NAVAL WAR — SHOHIN ENGINE

Native C++20 engine foundation for the naval game. The previous browser ocean prototype is preserved on the `main` branch; this development branch starts the native architecture without deleting it.

## Current milestone
- Modular C++20 core and CMake build.
- Camera orbit, touch-input data, basic ship motion and ocean state modules.
- Memory-budget helper and lightweight tests.
- Optional Google Filament adapter switch; the Filament SDK still needs to be pinned and integrated.
- Android NDK entry point scaffold; not yet a launchable APK.

## Build core
```sh
cmake -S . -B build -DSHOHIN_WITH_FILAMENT=OFF
cmake --build build
ctest --test-dir build --output-on-failure
```

See [docs/ENGINE_README.md](docs/ENGINE_README.md) for the roadmap and device optimization plan.
