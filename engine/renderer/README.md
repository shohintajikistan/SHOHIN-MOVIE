# SHOHIN NAVAL WAR — Filament world rendering

## Implemented in the native renderer
- Uploads procedural ShipScene vertex data to Filament VertexBuffers.
- Splits triangles by ShipMaterial and creates a separate Filament renderable
  for hull, deck, structure, dark metal, glass, flight deck, markings, rails
  and sensors.
- Applies each ShipInstance transform through TransformManager.
- Builds a 72 x 72 ocean grid with dynamic vertex updates, wave displacement
  and analytical surface normals.
- Uses one lit PBR material package with per-instance base color, metallic
  and roughness values.

## Material package
Compile the source using the `matc` executable from the pinned Filament v1.82.0 SDK
version used by the app:

```sh
matc -a opengl -p mobile -o shohin_surface.filamat assets/materials/shohin_surface.mat
```

Pass the resulting package bytes to
`FilamentRenderer::loadMaterialPackage(data, size)`, then call
`setWorld(&engine.shipScene(), &oceanState)`. The byte array only needs to
remain valid until loadMaterialPackage returns.

The Android native bridge exposes a matching native material-loading entry
point. The Android app must copy the compiled .filamat from its packaged
assets and pass its bytes to that entry point before expecting ship/ocean
geometry to appear.

## Important integration boundary
The current repository still has no complete Android Activity / SurfaceView
application shell and no generated APK. The renderer now has the geometry,
material-instance, transform and animated-ocean path, but an Android app must
supply a valid ANativeWindow and the compiled material package. The CI core
job does not compile Filament-enabled sources; run a build against the pinned
Filament SDK before calling the native renderer device-verified.

## Compile and pass the material
`matc -a opengl -p mobile -o shohin_surface.filamat assets/materials/shohin_surface.mat`

If `matc` is on PATH, configure/build the optional CMake target
`shohin_materials`. Pass the compiled bytes to
`FilamentRenderer::loadMaterialPackage` (or the Android bridge function)
after renderer initialization. This source file is not itself a runtime
material; Filament requires the compiled .filamat package.

The `SHOHIN Filament Material` GitHub Actions workflow downloads the pinned
v1.82.0 Linux tools, compiles the mobile OpenGL package, and publishes it as
the `shohin-filament-material-v1.82.0` workflow artifact. Use the matching
v1.82.0 Android native SDK for the app build.
