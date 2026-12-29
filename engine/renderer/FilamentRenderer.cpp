#include "engine/renderer/Renderer.hpp"
#ifdef SHOHIN_WITH_FILAMENT
#include <filament/Engine.h>
namespace shohin {
// Adapter placeholder: create/destroy Engine, SwapChain, Renderer, Scene and View
// in the Android surface-lifecycle milestone after SDK versions are pinned.
class FilamentRenderer final : public Renderer {
public:
 bool initialize(void*) override { return false; }
 void renderFrame() override {}
 void shutdown() override {}
};
}
#endif
