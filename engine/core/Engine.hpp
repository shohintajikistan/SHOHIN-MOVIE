#pragma once
#include "gameplay/scene/ShipScene.hpp"
#include <cstdint>
namespace shohin {
class Engine {
public:
 void initialize();
 void update(float deltaSeconds);
 void shutdown();
 [[nodiscard]] bool isInitialized() const noexcept { return initialized_; }
 [[nodiscard]] std::uint64_t frameCount() const noexcept { return frameCount_; }
 [[nodiscard]] const ShipScene& shipScene() const noexcept { return shipScene_; }
private:
 bool initialized_{false};
 std::uint64_t frameCount_{0};
 ShipScene shipScene_;
};
}
