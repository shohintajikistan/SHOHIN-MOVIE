#pragma once
#include "engine/renderer/Renderer.hpp"
#include "gameplay/scene/ShipScene.hpp"
#include "world/ocean/OceanState.hpp"
#include <cstdint>
#include <cstddef>
#include <vector>
#ifdef SHOHIN_WITH_FILAMENT
#include <utils/Entity.h>
namespace filament {
class Engine; class Renderer; class SwapChain; class Scene; class View; class Camera;
class Skybox; class Material; class MaterialInstance; class VertexBuffer; class IndexBuffer;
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

    // The package is compiled from assets/materials/shohin_surface.mat with matc.
    // The caller may release its bytes after this function returns.
    bool loadMaterialPackage(const void* bytes, std::size_t size);
    void setWorld(const ShipScene* ships, const OceanState* ocean = nullptr);

private:
    struct ShipDraw { utils::Entity entity{}; std::size_t shipIndex{}; };
    bool createWorldGeometry();
    bool createShipGeometry(const ShipInstance& ship, std::size_t shipIndex);
    bool createOceanGeometry();
    void updateWorld();
    void updateOceanVertices(float timeSeconds);
    void destroyWorldGeometry();

    filament::Engine* engine_{nullptr};
    filament::Renderer* renderer_{nullptr};
    filament::SwapChain* swapChain_{nullptr};
    filament::Scene* scene_{nullptr};
    filament::View* view_{nullptr};
    filament::Camera* camera_{nullptr};
    filament::Skybox* skybox_{nullptr};
    filament::Material* surfaceMaterial_{nullptr};
    std::vector<filament::MaterialInstance*> shipMaterials_;
    filament::MaterialInstance* oceanMaterial_{nullptr};
    std::vector<filament::VertexBuffer*> vertexBuffers_;
    std::vector<filament::IndexBuffer*> indexBuffers_;
    std::vector<utils::Entity> worldEntities_;
    std::vector<ShipDraw> shipDraws_;
    filament::VertexBuffer* oceanVertexBuffer_{nullptr};
    filament::IndexBuffer* oceanIndexBuffer_{nullptr};
    std::vector<float> oceanVertexData_;
    std::vector<std::uint32_t> oceanIndices_;
    const ShipScene* shipScene_{nullptr};
    const OceanState* oceanState_{nullptr};
    utils::Entity cameraEntity_{};
    utils::Entity sunEntity_{};
    std::uint32_t width_{1280}, height_{720};
    float fallbackOceanTime_{0.0F};
};
}
#endif
