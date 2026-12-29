#include "gameplay/physics/ShipMotion.hpp"
#include <algorithm>
#include <cmath>
void shohin::ShipMotion::step(float throttle,float steering,float dt){
 if(!std::isfinite(dt)||dt<=0.0F) return;
 throttle=std::clamp(throttle,-1.0F,1.0F); steering=std::clamp(steering,-1.0F,1.0F);
 forwardSpeed=std::clamp(forwardSpeed+throttle*2.0F*dt,-3.0F,12.0F);
 headingDegrees+=steering*std::clamp(std::abs(forwardSpeed)*1.5F,0.0F,8.0F)*dt;
}
