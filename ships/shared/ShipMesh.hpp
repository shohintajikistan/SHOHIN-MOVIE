#pragma once
#include <cstdint>
#include <string>
#include <vector>

namespace shohin {
struct Vec3 { float x{}, y{}, z{}; };
enum class ShipMaterial : std::uint8_t { Hull, Deck, Structure, DarkMetal, Glass, FlightDeck };
struct ShipMesh {
    std::string name;
    std::vector<Vec3> vertices;
    std::vector<std::uint32_t> indices;
    std::vector<ShipMaterial> triangleMaterials;
    [[nodiscard]] bool isValid() const noexcept {
        return !vertices.empty() && !indices.empty() && indices.size()%3==0 &&
               triangleMaterials.size()==indices.size()/3;
    }
};
enum class ShipClass { Battleship, Destroyer, AircraftCarrier, Submarine };
ShipMesh buildShip(ShipClass type);
}
