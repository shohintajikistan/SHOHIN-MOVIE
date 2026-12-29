#pragma once
#include <cstdint>
namespace shohin {
class Engine {
public:
 void initialize();
 void update(float deltaSeconds);
 void shutdown();
 [[nodiscard]] bool isInitialized() const noexcept { return initialized_; }
 [[nodiscard]] std::uint64_t frameCount() const noexcept { return frameCount_; }
private:
 bool initialized_{false};
 std::uint64_t frameCount_{0};
};
}
