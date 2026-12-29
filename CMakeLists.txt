cmake_minimum_required(VERSION 3.22)
project(SHOHIN_ENGINE VERSION 0.1.0 LANGUAGES CXX)

option(SHOHIN_WITH_FILAMENT "Build the Google Filament renderer adapter" OFF)
option(SHOHIN_BUILD_TESTS "Build lightweight engine tests" ON)

find_program(SHOHIN_MATC_EXECUTABLE matc)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_library(shohin_core
    engine/core/Engine.cpp
    engine/memory/MemoryBudget.cpp
    gameplay/camera/OrbitCamera.cpp
    gameplay/controls/TouchInput.cpp
    gameplay/physics/ShipMotion.cpp
    gameplay/scene/ShipScene.cpp
    ships/shared/ShipFactory.cpp
    world/ocean/OceanState.cpp
)
target_include_directories(shohin_core PUBLIC ${CMAKE_CURRENT_SOURCE_DIR})
target_compile_features(shohin_core PUBLIC cxx_std_20)

if(SHOHIN_WITH_FILAMENT)
    find_package(filament CONFIG REQUIRED)
    target_sources(shohin_core PRIVATE engine/renderer/FilamentRenderer.cpp)
    target_compile_definitions(shohin_core PUBLIC SHOHIN_WITH_FILAMENT=1)
    target_link_libraries(shohin_core PUBLIC filament)
endif()

add_executable(shohin_naval_war engine/core/main.cpp)
target_link_libraries(shohin_naval_war PRIVATE shohin_core)

if(ANDROID)
    add_library(shohin_android SHARED engine/platform/android/NativeEntry.cpp)
    target_link_libraries(shohin_android PRIVATE shohin_core android log)
endif()

if(SHOHIN_BUILD_TESTS)
    enable_testing()
    add_executable(shohin_core_tests tests/core_tests.cpp)
    target_link_libraries(shohin_core_tests PRIVATE shohin_core)
    add_test(NAME shohin_core_tests COMMAND shohin_core_tests)
endif()

if(SHOHIN_MATC_EXECUTABLE)
    set(SHOHIN_MATERIAL_OUTPUT ${CMAKE_CURRENT_BINARY_DIR}/assets/shohin_surface.filamat)
    add_custom_command(
        OUTPUT ${SHOHIN_MATERIAL_OUTPUT}
        COMMAND ${CMAKE_COMMAND} -E make_directory ${CMAKE_CURRENT_BINARY_DIR}/assets
        COMMAND ${SHOHIN_MATC_EXECUTABLE} -a opengl -p mobile
                -o ${SHOHIN_MATERIAL_OUTPUT}
                ${CMAKE_CURRENT_SOURCE_DIR}/assets/materials/shohin_surface.mat
        DEPENDS ${CMAKE_CURRENT_SOURCE_DIR}/assets/materials/shohin_surface.mat
        VERBATIM
    )
    add_custom_target(shohin_materials DEPENDS ${SHOHIN_MATERIAL_OUTPUT})
endif()
