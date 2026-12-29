#pragma once
namespace shohin {
class Renderer {
public:
 virtual ~Renderer()=default;
 virtual bool initialize(void* nativeWindow)=0;
 virtual void renderFrame()=0;
 virtual void shutdown()=0;
};
}
