#pragma once
#include <cstddef>
namespace shohin {
struct MemoryBudget {
 std::size_t totalBytes{0}, usedBytes{0};
 [[nodiscard]] std::size_t availableBytes() const noexcept { return usedBytes>=totalBytes?0:totalBytes-usedBytes; }
 [[nodiscard]] bool canAllocate(std::size_t n) const noexcept { return n<=availableBytes(); }
};
}
