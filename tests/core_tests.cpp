#include "engine/core/Engine.hpp"
#include "engine/memory/MemoryBudget.hpp"
#include "gameplay/camera/OrbitCamera.hpp"
#include "ships/shared/ShipMesh.hpp"
#include "world/ocean/OceanState.hpp"
#include <cassert>
int main(){
 shohin::Engine e; e.initialize(); e.update(1.0F/60.0F); assert(e.isInitialized()&&e.frameCount()==1); e.shutdown();
 shohin::MemoryBudget b{1024,256}; assert(b.availableBytes()==768&&b.canAllocate(768));
 shohin::OrbitCamera c; c.rotate(30,100); assert(c.yawDegrees==30&&c.pitchDegrees==80);
 shohin::OceanState o; o.advance(.5F); assert(o.timeSeconds==.5F);
 const auto battleship=shohin::buildShip(shohin::ShipClass::Battleship);
 const auto destroyer=shohin::buildShip(shohin::ShipClass::Destroyer);
 const auto carrier=shohin::buildShip(shohin::ShipClass::AircraftCarrier);
 const auto submarine=shohin::buildShip(shohin::ShipClass::Submarine);
 assert(battleship.isValid()&&destroyer.isValid()&&carrier.isValid()&&submarine.isValid());
 assert(battleship.normals.size()==battleship.vertices.size());
 assert(carrier.texcoords.size()==carrier.vertices.size());
 shohin::Engine fleetEngine; fleetEngine.initialize();
 assert(fleetEngine.shipScene().activeShipCount()==4);
 for(const auto& ship:fleetEngine.shipScene().ships()) assert(ship.mesh.isValid());
 fleetEngine.update(1.0F/60.0F); fleetEngine.shutdown();
 assert(battleship.vertices.size()>carrier.vertices.size()/2);
 assert(carrier.name.find("Carrier")!=std::string::npos);
 assert(submarine.name.find("Submarine")!=std::string::npos);
}
