#pragma once
namespace shohin {
struct OrbitCamera { float yawDegrees{0.0F}, pitchDegrees{18.0F}, distance{18.0F}; void rotate(float deltaYaw,float deltaPitch); };
}
