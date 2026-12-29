#pragma once
namespace shohin { struct ShipMotion { float forwardSpeed{0.0F}; float headingDegrees{0.0F}; void step(float throttle,float steering,float deltaSeconds); }; }
