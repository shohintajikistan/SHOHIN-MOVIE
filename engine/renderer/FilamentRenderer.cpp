#include "engine/renderer/FilamentRenderer.hpp"
#ifdef SHOHIN_WITH_FILAMENT
#include <filament/Camera.h>
#include <filament/Engine.h>
#include <filament/LightManager.h>
#include <filament/Renderer.h>
#include <filament/Scene.h>
#include <filament/Skybox.h>
#include <filament/SwapChain.h>
#include <filament/View.h>
#include <utils/EntityManager.h>
namespace shohin {
FilamentRenderer::~FilamentRenderer() { shutdown(); }
bool FilamentRenderer::initialize(void* nativeWindow) {
    if (engine_ || !nativeWindow) return false;
    engine_ = filament::Engine::create();
    if (!engine_) return false;
    swapChain_ = engine_->createSwapChain(nativeWindow);
    renderer_ = engine_->createRenderer();
    scene_ = engine_->createScene();
    view_ = engine_->createView();
    if (!swapChain_ || !renderer_ || !scene_ || !view_) { shutdown(); return false; }
    cameraEntity_ = utils::EntityManager::get().create();
    camera_ = engine_->createCamera(cameraEntity_);
    if (!camera_) { shutdown(); return false; }
    camera_->setProjection(45.0, static_cast<double>(width_) / height_, 0.1, 1500.0,
                           filament::Camera::Fov::VERTICAL);
    camera_->lookAt({0.0, 18.0, 34.0}, {0.0, 0.0, 0.0}, {0.0, 1.0, 0.0});
    skybox_ = filament::Skybox::Builder().color({0.035f, 0.19f, 0.31f, 1.0f}).build(*engine_);
    if (!skybox_) { shutdown(); return false; }
    sunEntity_ = utils::EntityManager::get().create();
    const auto lightResult = filament::LightManager::Builder(filament::LightManager::Type::SUN)
        .color({1.0f, 0.91f, 0.78f}).intensity(110000.0f)
        .direction({-0.35f, -1.0f, -0.22f}).castShadows(true).build(*engine_, sunEntity_);
    if (lightResult != filament::LightManager::Success) {
        utils::EntityManager::get().destroy(sunEntity_);
        sunEntity_.clear();
        shutdown();
        return false;
    }
    scene_->addEntity(sunEntity_);
    scene_->setSkybox(skybox_);
    view_->setScene(scene_);
    view_->setCamera(camera_);
    view_->setViewport({0, 0, width_, height_});
    return true;
}
void FilamentRenderer::renderFrame() {
    if (!renderer_ || !swapChain_ || !view_) return;
    if (renderer_->beginFrame(swapChain_)) { renderer_->render(view_); renderer_->endFrame(); }
}
void FilamentRenderer::resize(std::uint32_t width, std::uint32_t height) {
    if (!width || !height) return;
    width_ = width; height_ = height;
    if (camera_) camera_->setProjection(45.0, static_cast<double>(width_) / height_, 0.1, 1500.0,
                                        filament::Camera::Fov::VERTICAL);
    if (view_) view_->setViewport({0, 0, width_, height_});
}
void FilamentRenderer::shutdown() {
    if (!engine_) return;
    if (scene_ && sunEntity_) scene_->remove(sunEntity_);
    if (view_) engine_->destroy(view_);
    if (scene_) engine_->destroy(scene_);
    if (skybox_) engine_->destroy(skybox_);
    if (renderer_) engine_->destroy(renderer_);
    if (swapChain_) engine_->destroy(swapChain_);
    if (cameraEntity_) { engine_->destroyCameraComponent(cameraEntity_); utils::EntityManager::get().destroy(cameraEntity_); }
    if (sunEntity_) { engine_->getLightManager().destroy(sunEntity_); utils::EntityManager::get().destroy(sunEntity_); }
    filament::Engine::destroy(&engine_);
    renderer_ = nullptr; swapChain_ = nullptr; scene_ = nullptr; view_ = nullptr;
    camera_ = nullptr; skybox_ = nullptr; cameraEntity_ = {}; sunEntity_ = {};
}
}
#endif
