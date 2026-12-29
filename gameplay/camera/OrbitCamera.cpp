#include "gameplay/camera/OrbitCamera.hpp"
#include <algorithm>
#include <cmath>
void shohin::OrbitCamera::rotate(float dy,float dp){
 if(std::isfinite(dy)) yawDegrees+=dy;
 if(std::isfinite(dp)) pitchDegrees=std::clamp(pitchDegrees+dp,-80.0F,80.0F);
 if(yawDegrees>360.0F||yawDegrees< -360.0F) yawDegrees=std::remainder(yawDegrees,360.0F);
}
