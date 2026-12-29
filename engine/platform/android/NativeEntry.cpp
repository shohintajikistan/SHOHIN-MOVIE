#if defined(__ANDROID__)
#include <jni.h>
#include <android/native_window.h>

#if defined(SHOHIN_WITH_FILAMENT)
#include "engine/renderer/FilamentRenderer.hpp"
#include <memory>

namespace {
std::unique_ptr<shohin::FilamentRenderer> gRenderer;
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
    gWindow = window;
    return true;
}

extern "C" void shohin_naval_renderer_frame() {
    if (gRenderer) gRenderer->renderFrame();
}

extern "C" void shohin_naval_renderer_resize(std::uint32_t width, std::uint32_t height) {
    if (gRenderer) gRenderer->resize(width, height);
}

extern "C" void shohin_naval_renderer_stop() {
    if (gRenderer) {
        gRenderer->shutdown();
        gRenderer.reset();
    }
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
