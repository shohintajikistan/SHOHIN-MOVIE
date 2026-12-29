#include "engine/renderer/FilamentRenderer.hpp"
#ifdef SHOHIN_WITH_FILAMENT
#include <filament/Camera.h>
#include <filament/Engine.h>
#include <filament/IndexBuffer.h>
#include <filament/LightManager.h>
#include <filament/Material.h>
#include <filament/MaterialInstance.h>
#include <filament/RenderableManager.h>
#include <filament/Renderer.h>
#include <filament/Scene.h>
#include <filament/Skybox.h>
#include <filament/SwapChain.h>
#include <filament/TransformManager.h>
#include <filament/VertexBuffer.h>
#include <filament/View.h>
#include <filament/Viewport.h>
#include <backend/BufferDescriptor.h>
#include <math/mat4.h>
#include <math/quat.h>
#include <math/vec3.h>
#include <math/vec4.h>
#include <utils/EntityManager.h>
#include <algorithm>
#include <array>
#include <cmath>
#include <cstring>
#include <new>

namespace shohin {
namespace {
constexpr std::size_t MATERIAL_COUNT = 9;
constexpr std::uint32_t OCEAN_SEGMENTS = 72;
constexpr float OCEAN_HALF_SIZE = 150.0F;
struct GpuVertex { float px,py,pz,tx,ty,tz,tw,u,v; };
filament::math::quatf tangentFrame(float nx, float ny, float nz) {
    using namespace filament::math;
    const float3 normal = normalize(float3{nx, ny, nz});
    return quatf::fromDirectedRotation(float3{0.0f, 0.0f, 1.0f}, normal);
}
void freeGpuBuffer(void* data, std::size_t, void*) {
    delete[] static_cast<std::uint8_t*>(data);
}
filament::backend::BufferDescriptor makeBuffer(const void* source, std::size_t size) {
    auto* copy = new std::uint8_t[size];
    std::memcpy(copy, source, size);
    return {copy, size, freeGpuBuffer};
}
filament::math::float4 materialColor(std::size_t i) {
    using filament::math::float4;
    static const float4 colors[MATERIAL_COUNT] = {
        float4{0.075f,0.12f,0.16f,1.0f},  // hull
        float4{0.30f,0.34f,0.36f,1.0f},   // deck
        float4{0.42f,0.46f,0.48f,1.0f},   // structure
        float4{0.055f,0.065f,0.075f,1.0f},// dark metal
        float4{0.12f,0.34f,0.43f,1.0f},   // glass
        float4{0.16f,0.19f,0.20f,1.0f},   // flight deck
        float4{0.88f,0.72f,0.36f,1.0f},  // markings
        float4{0.55f,0.59f,0.60f,1.0f},  // rails
        float4{0.24f,0.31f,0.35f,1.0f}   // sensors
    };
    return colors[i];
}
void setTransform(filament::Engine& engine, utils::Entity entity,
                  const ShipTransform& transform) {
    using namespace filament::math;
    auto& manager = engine.getTransformManager();
    const auto instance = manager.getInstance(entity);
    const float radians = transform.headingDegrees * 0.01745329251994329577F;
    const mat4f rotation{quatf::fromAxisAngle(float3{0.0f,1.0f,0.0f}, radians)};
    const mat4f matrix = mat4f::translation(float3{transform.position.x, transform.position.y, transform.position.z})
        * rotation * mat4f::scaling(float3{transform.scale,transform.scale,transform.scale});
    manager.setTransform(instance, matrix);
}
}

FilamentRenderer::~FilamentRenderer() { shutdown(); }

bool FilamentRenderer::initialize(void* nativeWindow) {
    if (engine_ || !nativeWindow) return false;
    engine_ = filament::Engine::create();
    if (!engine_) return false;
    swapChain_ = engine_->createSwapChain(nativeWindow);
    renderer_ = engine_->createRenderer();
    scene_ = engine_->createScene();
    view_ = engine_->createView();
    if (!swapChain_ || !renderer_ || !scene_ || !view_) { shutdown(); return false; }

    cameraEntity_ = utils::EntityManager::get().create();
    camera_ = engine_->createCamera(cameraEntity_);
    if (!camera_) { shutdown(); return false; }
    camera_->setProjection(48.0, static_cast<double>(width_) / height_, 0.1, 900.0,
                           filament::Camera::Fov::VERTICAL);
    camera_->lookAt({0.0, 24.0, 48.0}, {0.0, 0.0, 0.0}, {0.0, 1.0, 0.0});

    skybox_ = filament::Skybox::Builder().color({0.035f, 0.19f, 0.31f, 1.0f}).build(*engine_);
    if (!skybox_) { shutdown(); return false; }
    sunEntity_ = utils::EntityManager::get().create();
    const auto lightResult = filament::LightManager::Builder(filament::LightManager::Type::SUN)
        .color({1.0f, 0.91f, 0.78f}).intensity(105000.0f)
        .direction({-0.35f, -1.0f, -0.22f}).castShadows(true).build(*engine_, sunEntity_);
    if (lightResult != filament::LightManager::Builder::Success) {
        utils::EntityManager::get().destroy(sunEntity_);
        sunEntity_.clear();
        shutdown();
        return false;
    }
    scene_->addEntity(sunEntity_);
    scene_->setSkybox(skybox_);
    view_->setScene(scene_);
    view_->setCamera(camera_);
    view_->setViewport(filament::Viewport{0, 0, width_, height_});
    return true;
}

bool FilamentRenderer::loadMaterialPackage(const void* bytes, std::size_t size) {
    if (!engine_ || !bytes || size == 0 || surfaceMaterial_) return false;
    surfaceMaterial_ = filament::Material::Builder().package(bytes, size).build(*engine_);
    if (!surfaceMaterial_) return false;
    shipMaterials_.reserve(MATERIAL_COUNT);
    for (std::size_t i=0; i<MATERIAL_COUNT; ++i) {
        auto* instance = surfaceMaterial_->createInstance();
        if (!instance) return false;
        instance->setParameter("baseColor", materialColor(i));
        instance->setParameter("metallic", (i==0 || i==3) ? 0.72F : 0.28F);
        instance->setParameter("roughness", (i==4) ? 0.22F : 0.58F);
        shipMaterials_.push_back(instance);
    }
    oceanMaterial_ = surfaceMaterial_->createInstance("SHOHIN_Ocean");
    if (!oceanMaterial_) return false;
    oceanMaterial_->setParameter("baseColor", filament::math::float4{0.018f,0.19f,0.25f,1.0f});
    oceanMaterial_->setParameter("metallic", 0.32F);
    oceanMaterial_->setParameter("roughness", 0.20F);
    if (shipScene_) return createWorldGeometry();
    return true;
}

void FilamentRenderer::setWorld(const ShipScene* ships, const OceanState* ocean) {
    shipScene_ = ships;
    oceanState_ = ocean;
    if (engine_ && surfaceMaterial_) createWorldGeometry();
}

bool FilamentRenderer::createWorldGeometry() {
    if (!engine_ || !scene_ || !surfaceMaterial_ || !shipScene_ || shipMaterials_.size()!=MATERIAL_COUNT || !oceanMaterial_) return false;
    destroyWorldGeometry();
    bool ok = true;
    const auto& ships = shipScene_->ships();
    for (std::size_t i=0; i<ships.size(); ++i) {
        if (ships[i].active) ok = createShipGeometry(ships[i], i) && ok;
    }
    ok = createOceanGeometry() && ok;
    return ok;
}

bool FilamentRenderer::createShipGeometry(const ShipInstance& ship, std::size_t shipIndex) {
    const auto& mesh = ship.mesh;
    if (!mesh.isValid()) return false;
    std::vector<GpuVertex> vertices;
    vertices.reserve(mesh.vertices.size());
    for (std::size_t i=0; i<mesh.vertices.size(); ++i) {
        const auto& p=mesh.vertices[i]; const auto& n=mesh.normals[i]; const auto& uv=mesh.texcoords[i];
        const auto tangent = tangentFrame(n.x, n.y, n.z);
        vertices.push_back({p.x,p.y,p.z,tangent.x,tangent.y,tangent.z,tangent.w,uv.x,uv.y});
    }
    auto* vb = filament::VertexBuffer::Builder().vertexCount(static_cast<std::uint32_t>(vertices.size()))
        .bufferCount(1)
        .attribute(filament::VertexAttribute::POSITION,0,filament::VertexBuffer::AttributeType::FLOAT3,
                   offsetof(GpuVertex,px),sizeof(GpuVertex))
        .attribute(filament::VertexAttribute::TANGENTS,0,filament::VertexBuffer::AttributeType::FLOAT4,
                   offsetof(GpuVertex,tx),sizeof(GpuVertex))
        .attribute(filament::VertexAttribute::UV0,0,filament::VertexBuffer::AttributeType::FLOAT2,
                   offsetof(GpuVertex,u),sizeof(GpuVertex))
        .build(*engine_);
    if (!vb) return false;
    vb->setBufferAt(*engine_,0,makeBuffer(vertices.data(),vertices.size()*sizeof(GpuVertex)));
    vertexBuffers_.push_back(vb);

    std::array<std::vector<std::uint32_t>,MATERIAL_COUNT> groups;
    for (std::size_t tri=0; tri<mesh.triangleMaterials.size(); ++tri) {
        const auto material=static_cast<std::size_t>(mesh.triangleMaterials[tri]);
        if (material>=MATERIAL_COUNT) continue;
        groups[material].insert(groups[material].end(),mesh.indices.begin()+static_cast<std::ptrdiff_t>(tri*3),
                                mesh.indices.begin()+static_cast<std::ptrdiff_t>(tri*3+3));
    }
    bool builtAny=false;
    for (std::size_t material=0; material<MATERIAL_COUNT; ++material) {
        auto& indices=groups[material];
        if (indices.empty()) continue;
        auto* ib=filament::IndexBuffer::Builder().indexCount(static_cast<std::uint32_t>(indices.size()))
            .bufferType(filament::IndexBuffer::IndexType::UINT).build(*engine_);
        if (!ib) return false;
        ib->setBuffer(*engine_,makeBuffer(indices.data(),indices.size()*sizeof(std::uint32_t)));
        indexBuffers_.push_back(ib);

        const auto entity=utils::EntityManager::get().create();
        const auto result=filament::RenderableManager::Builder(1)
            .boundingBox({{0.0f,0.0f,0.0f},{13.0f,3.0f,5.0f}})
            .material(0,shipMaterials_[material])
            .geometry(0,filament::RenderableManager::PrimitiveType::TRIANGLES,vb,ib,0,indices.size())
            .castShadows(true).receiveShadows(true)
            .build(*engine_,entity);
        if (result!=filament::RenderableManager::Builder::Success) {
            utils::EntityManager::get().destroy(entity);
            return false;
        }
        engine_->getTransformManager().create(entity);
        setTransform(*engine_,entity,ship.transform);
        scene_->addEntity(entity);
        worldEntities_.push_back(entity);
        shipDraws_.push_back({entity,shipIndex});
        builtAny=true;
    }
    return builtAny;
}

bool FilamentRenderer::createOceanGeometry() {
    if (!engine_ || !scene_ || !oceanMaterial_) return false;
    constexpr std::uint32_t side=OCEAN_SEGMENTS+1;
    oceanVertexData_.resize(static_cast<std::size_t>(side)*side*8);
    oceanIndices_.clear();
    oceanIndices_.reserve(static_cast<std::size_t>(OCEAN_SEGMENTS)*OCEAN_SEGMENTS*6);
    for (std::uint32_t z=0; z<OCEAN_SEGMENTS; ++z) {
        for (std::uint32_t x=0; x<OCEAN_SEGMENTS; ++x) {
            const std::uint32_t a=z*side+x,b=a+1,c=a+side,d=c+1;
            oceanIndices_.insert(oceanIndices_.end(),{a,c,b,b,c,d});
        }
    }
    updateOceanVertices(oceanState_ ? oceanState_->timeSeconds : fallbackOceanTime_);
    std::vector<GpuVertex> vertices(side*side);
    for(std::size_t i=0;i<vertices.size();++i) {
        const auto k=i*8;
        const auto tangent = tangentFrame(oceanVertexData_[k+3], oceanVertexData_[k+4], oceanVertexData_[k+5]);
        vertices[i]={oceanVertexData_[k],oceanVertexData_[k+1],oceanVertexData_[k+2],
                     tangent.x,tangent.y,tangent.z,tangent.w,
                     oceanVertexData_[k+6],oceanVertexData_[k+7]};
    }
    oceanVertexBuffer_=filament::VertexBuffer::Builder().vertexCount(static_cast<std::uint32_t>(vertices.size()))
        .bufferCount(1)
        .attribute(filament::VertexAttribute::POSITION,0,filament::VertexBuffer::AttributeType::FLOAT3,
                   offsetof(GpuVertex,px),sizeof(GpuVertex))
        .attribute(filament::VertexAttribute::TANGENTS,0,filament::VertexBuffer::AttributeType::FLOAT4,
                   offsetof(GpuVertex,tx),sizeof(GpuVertex))
        .attribute(filament::VertexAttribute::UV0,0,filament::VertexBuffer::AttributeType::FLOAT2,
                   offsetof(GpuVertex,u),sizeof(GpuVertex))
        .build(*engine_);
    if(!oceanVertexBuffer_) return false;
    oceanVertexBuffer_->setBufferAt(*engine_,0,makeBuffer(vertices.data(),vertices.size()*sizeof(GpuVertex)));
    oceanIndexBuffer_=filament::IndexBuffer::Builder().indexCount(static_cast<std::uint32_t>(oceanIndices_.size()))
        .bufferType(filament::IndexBuffer::IndexType::UINT).build(*engine_);
    if(!oceanIndexBuffer_) return false;
    oceanIndexBuffer_->setBuffer(*engine_,makeBuffer(oceanIndices_.data(),oceanIndices_.size()*sizeof(std::uint32_t)));
    const auto entity=utils::EntityManager::get().create();
    const auto result=filament::RenderableManager::Builder(1)
        .geometryType(filament::RenderableManager::Builder::GeometryType::DYNAMIC)
        .boundingBox({{0.0f,-0.4f,0.0f},{OCEAN_HALF_SIZE,2.0f,OCEAN_HALF_SIZE}})
        .material(0,oceanMaterial_)
        .geometry(0,filament::RenderableManager::PrimitiveType::TRIANGLES,oceanVertexBuffer_,oceanIndexBuffer_,0,oceanIndices_.size())
        .castShadows(false).receiveShadows(true)
        .build(*engine_,entity);
    if(result!=filament::RenderableManager::Builder::Success) {
        utils::EntityManager::get().destroy(entity);
        return false;
    }
    engine_->getTransformManager().create(entity);
    scene_->addEntity(entity);
    worldEntities_.push_back(entity);
    return true;
}

void FilamentRenderer::updateOceanVertices(float time) {
    constexpr std::uint32_t side=OCEAN_SEGMENTS+1;
    for(std::uint32_t z=0;z<side;++z) for(std::uint32_t x=0;x<side;++x) {
        const float px=-OCEAN_HALF_SIZE+(2.0F*OCEAN_HALF_SIZE*x/OCEAN_SEGMENTS);
        const float pz=-OCEAN_HALF_SIZE+(2.0F*OCEAN_HALF_SIZE*z/OCEAN_SEGMENTS);
        const float ax=px*0.075F+time*1.05F, az=pz*0.092F-time*0.78F;
        const float wave=0.20F*std::sin(ax)+0.13F*std::cos(az)+0.055F*std::sin((px+pz)*0.035F-time*0.48F);
        const float dx=0.20F*0.075F*std::cos(ax)+0.055F*0.035F*std::cos((px+pz)*0.035F-time*0.48F);
        const float dz=-0.13F*0.092F*std::sin(az)+0.055F*0.035F*std::cos((px+pz)*0.035F-time*0.48F);
        const float inv=1.0F/std::sqrt(dx*dx+1.0F+dz*dz);
        const std::size_t k=(static_cast<std::size_t>(z)*side+x)*8;
        oceanVertexData_[k]=px; oceanVertexData_[k+1]=-0.02F+wave; oceanVertexData_[k+2]=pz;
        oceanVertexData_[k+3]=-dx*inv; oceanVertexData_[k+4]=inv; oceanVertexData_[k+5]=-dz*inv;
        oceanVertexData_[k+6]=static_cast<float>(x)/OCEAN_SEGMENTS*8.0F;
        oceanVertexData_[k+7]=static_cast<float>(z)/OCEAN_SEGMENTS*8.0F;
    }
}

void FilamentRenderer::updateWorld() {
    if(!engine_) return;
    if(shipScene_) {
        const auto& ships=shipScene_->ships();
        for(const auto& draw:shipDraws_) if(draw.shipIndex<ships.size() && draw.entity) {
            setTransform(*engine_,draw.entity,ships[draw.shipIndex].transform);
        }
    }
    if(oceanVertexBuffer_) {
        const float time=oceanState_ ? oceanState_->timeSeconds : (fallbackOceanTime_+=1.0F/60.0F);
        updateOceanVertices(time);
        const std::size_t count=oceanVertexData_.size()/8;
        std::vector<GpuVertex> vertices(count);
        for(std::size_t i=0;i<count;++i) {
            const auto k=i*8;
            const auto tangent = tangentFrame(oceanVertexData_[k+3], oceanVertexData_[k+4], oceanVertexData_[k+5]);
            vertices[i]={oceanVertexData_[k],oceanVertexData_[k+1],oceanVertexData_[k+2],
                         tangent.x,tangent.y,tangent.z,tangent.w,
                         oceanVertexData_[k+6],oceanVertexData_[k+7]};
        }
        oceanVertexBuffer_->setBufferAt(*engine_,0,makeBuffer(vertices.data(),vertices.size()*sizeof(GpuVertex)));
    }
}

void FilamentRenderer::destroyWorldGeometry() {
    if(!engine_) return;
    for(const auto entity:worldEntities_) {
        if(scene_) scene_->remove(entity);
        engine_->getRenderableManager().destroy(entity);
        engine_->getTransformManager().destroy(entity);
        utils::EntityManager::get().destroy(entity);
    }
    worldEntities_.clear(); shipDraws_.clear();
    for(auto* buffer:indexBuffers_) engine_->destroy(buffer);
    for(auto* buffer:vertexBuffers_) engine_->destroy(buffer);
    indexBuffers_.clear(); vertexBuffers_.clear();
    if(oceanIndexBuffer_) engine_->destroy(oceanIndexBuffer_);
    if(oceanVertexBuffer_) engine_->destroy(oceanVertexBuffer_);
    oceanIndexBuffer_=nullptr; oceanVertexBuffer_=nullptr;
}

void FilamentRenderer::renderFrame() {
    if (!renderer_ || !swapChain_ || !view_) return;
    updateWorld();
    if (renderer_->beginFrame(swapChain_)) {
        renderer_->render(view_);
        renderer_->endFrame();
    }
}

void FilamentRenderer::resize(std::uint32_t width, std::uint32_t height) {
    if (!width || !height) return;
    width_ = width; height_ = height;
    if (camera_) camera_->setProjection(48.0, static_cast<double>(width_) / height_, 0.1, 900.0,
                                        filament::Camera::Fov::VERTICAL);
    if (view_) view_->setViewport({0, 0, width_, height_});
}

void FilamentRenderer::shutdown() {
    if (!engine_) return;
    destroyWorldGeometry();
    if (scene_ && sunEntity_) scene_->remove(sunEntity_);
    if (view_) engine_->destroy(view_);
    if (scene_) engine_->destroy(scene_);
    if (skybox_) engine_->destroy(skybox_);
    if (renderer_) engine_->destroy(renderer_);
    if (swapChain_) engine_->destroy(swapChain_);
    for(auto* instance:shipMaterials_) engine_->destroy(instance);
    shipMaterials_.clear();
    if(oceanMaterial_) engine_->destroy(oceanMaterial_);
    if(surfaceMaterial_) engine_->destroy(surfaceMaterial_);
    if (cameraEntity_) { engine_->destroyCameraComponent(cameraEntity_); utils::EntityManager::get().destroy(cameraEntity_); }
    if (sunEntity_) { engine_->getLightManager().destroy(sunEntity_); utils::EntityManager::get().destroy(sunEntity_); }
    filament::Engine::destroy(&engine_);
    renderer_=nullptr; swapChain_=nullptr; scene_=nullptr; view_=nullptr; camera_=nullptr; skybox_=nullptr;
    surfaceMaterial_=nullptr; oceanMaterial_=nullptr; cameraEntity_={}; sunEntity_={};
    shipScene_=nullptr; oceanState_=nullptr;
}
}
#endif
