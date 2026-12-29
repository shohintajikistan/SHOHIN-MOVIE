#if defined(__ANDROID__)
#include <jni.h>
#include <android/native_window.h>
#include <cstddef>
#include <cstdint>

#if defined(SHOHIN_WITH_FILAMENT)
#include "engine/core/Engine.hpp"
#include "engine/renderer/FilamentRenderer.hpp"
#include "world/ocean/OceanState.hpp"
#include <memory>

namespace {
std::unique_ptr<shohin::FilamentRenderer> gRenderer;
shohin::Engine gGameEngine;
shohin::OceanState gOceanState;
ANativeWindow* gWindow = nullptr;
}

extern "C" bool shohin_naval_renderer_start(ANativeWindow* window) {
    if (!window || gRenderer) return false;
    ANativeWindow_acquire(window);
    gRenderer = std::make_unique<shohin::FilamentRenderer>();
    if (!gRenderer->initialize(window)) {
        gRenderer.reset();
        ANativeWindow_release(window);
        return false;
    }
    gGameEngine.initialize();
    gOceanState = {};
    gRenderer->setWorld(&gGameEngine.shipScene(), &gOceanState);
    gWindow = window;
    return true;
}

extern "C" bool shohin_naval_renderer_load_material(const void* bytes, std::size_t size) {
    return gRenderer && gRenderer->loadMaterialPackage(bytes, size);
}

extern "C" void shohin_naval_renderer_frame() {
    if (gRenderer) {
        gGameEngine.update(1.0F / 60.0F);
        gOceanState.advance(1.0F / 60.0F);
        gRenderer->renderFrame();
    }
}

extern "C" void shohin_naval_renderer_resize(std::uint32_t width, std::uint32_t height) {
    if (gRenderer) gRenderer->resize(width, height);
}

extern "C" void shohin_naval_renderer_stop() {
    if (gRenderer) {
        gRenderer->shutdown();
        gRenderer.reset();
    }
    gGameEngine.shutdown();
    if (gWindow) {
        ANativeWindow_release(gWindow);
        gWindow = nullptr;
    }
}
#endif

extern "C" JNIEXPORT jint JNICALL JNI_OnLoad(JavaVM*, void*) {
    return JNI_VERSION_1_6;
}
#endif
