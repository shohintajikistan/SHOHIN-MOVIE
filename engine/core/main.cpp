#include "engine/core/Engine.hpp"
#include <iostream>
int main() {
    shohin::Engine engine;
    engine.initialize();
    engine.update(1.0F / 60.0F);
    std::cout << "SHOHIN ENGINE core initialized; frame=" << engine.frameCount() << '\n';
    engine.shutdown();
    return 0;
}
