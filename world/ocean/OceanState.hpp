#pragma once
namespace shohin {
struct OceanState { float timeSeconds{0.0F}; float waveAmplitude{0.8F}; float windSpeed{4.0F}; void advance(float deltaSeconds); };
}
