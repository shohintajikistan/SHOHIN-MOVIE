#include "engine/core/Engine.hpp"
#include <cmath>
namespace shohin {
void Engine::initialize(){ initialized_=true; frameCount_=0; }
void Engine::update(float dt){ if(initialized_ && std::isfinite(dt) && dt>=0.0F) ++frameCount_; }
void Engine::shutdown(){ initialized_=false; }
}
