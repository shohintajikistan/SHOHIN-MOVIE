#include "world/ocean/OceanState.hpp"
#include <cmath>
void shohin::OceanState::advance(float dt){ if(std::isfinite(dt)&&dt>0.0F) timeSeconds+=dt; }
