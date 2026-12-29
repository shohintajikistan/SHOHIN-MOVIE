#include "engine/core/Engine.hpp"
#include "engine/memory/MemoryBudget.hpp"
#include "gameplay/camera/OrbitCamera.hpp"
#include "world/ocean/OceanState.hpp"
#include <cassert>
int main(){
 shohin::Engine e; e.initialize(); e.update(1.0F/60.0F); assert(e.isInitialized()&&e.frameCount()==1); e.shutdown();
 shohin::MemoryBudget b{1024,256}; assert(b.availableBytes()==768&&b.canAllocate(768));
 shohin::OrbitCamera c; c.rotate(30,100); assert(c.yawDegrees==30&&c.pitchDegrees==80);
 shohin::OceanState o; o.advance(.5F); assert(o.timeSeconds==.5F);
}
