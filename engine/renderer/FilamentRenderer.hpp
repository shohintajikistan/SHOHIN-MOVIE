#pragma once
#include "engine/renderer/Renderer.hpp"
#include <cstdint>
#include <utils/Entity.h>

#ifdef SHOHIN_WITH_FILAMENT
namespace filament {
class Engine;
class Renderer;
class SwapChain;
class Scene;
class View;
class Camera;
class Skybox;
}
namespace shohin {
class FilamentRenderer final : public Renderer {
public:
    FilamentRenderer() = default;
    ~FilamentRenderer() override;
    FilamentRenderer(const FilamentRenderer&) = delete;
    FilamentRenderer& operator=(const FilamentRenderer&) = delete;

    bool initialize(void* nativeWindow) override;
    void renderFrame() override;
    void shutdown() override;
    void resize(std::uint32_t width, std::uint32_t height);

private:
    filament::Engine* engine_{nullptr};
    filament::Renderer* renderer_{nullptr};
    filament::SwapChain* swapChain_{nullptr};
    filament::Scene* scene_{nullptr};
    filament::View* view_{nullptr};
    filament::Camera* camera_{nullptr};
    filament::Skybox* skybox_{nullptr};
    utils::Entity cameraEntity_{};
    utils::Entity sunEntity_{};
    std::uint32_t width_{1280};
    std::uint32_t height_{720};
};
}
#endif
