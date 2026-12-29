#pragma once
#include "ships/shared/ShipMesh.hpp"
#include <vector>
namespace shohin {
struct ShipTransform { Vec3 position{}; float headingDegrees{0.0F}; float scale{1.0F}; };
struct ShipInstance { ShipClass type{}; ShipMesh mesh; ShipTransform transform; bool active{true}; };
class ShipScene {
public:
 void createStarterFleet();
 void update(float deltaSeconds);
 [[nodiscard]] const std::vector<ShipInstance>& ships() const noexcept { return ships_; }
 [[nodiscard]] std::size_t activeShipCount() const noexcept;
private:
 std::vector<ShipInstance> ships_;
};
}
