#include "gameplay/scene/ShipScene.hpp"
#include <cmath>
namespace shohin {
void ShipScene::createStarterFleet() {
 ships_.clear();
 const ShipClass types[]={ShipClass::Battleship,ShipClass::Destroyer,ShipClass::AircraftCarrier,ShipClass::Submarine};
 const Vec3 positions[]={{-16.0F,0.0F,0.0F},{12.0F,0.0F,-10.0F},{18.0F,0.0F,13.0F},{-7.0F,-0.8F,18.0F}};
 for(std::size_t i=0;i<4;++i) ships_.push_back({types[i],buildShip(types[i]),{positions[i],i==0?0.0F:(i==1?25.0F:(i==2?-18.0F:90.0F)),1.0F},true});
}
void ShipScene::update(float dt) {
 if(!std::isfinite(dt)||dt<=0.0F) return;
 for(auto& ship:ships_) if(ship.active) {
  ship.transform.headingDegrees=std::fmod(ship.transform.headingDegrees,360.0F);
 }
}
std::size_t ShipScene::activeShipCount() const noexcept {
 std::size_t count=0; for(const auto& ship:ships_) if(ship.active) ++count; return count;
}
}
