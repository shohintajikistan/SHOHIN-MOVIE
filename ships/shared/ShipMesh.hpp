#pragma once
#include <cstdint>
#include <string>
#include <vector>
namespace shohin {
struct Vec2 { float x{}, y{}; };
struct Vec3 { float x{}, y{}, z{}; };
enum class ShipMaterial : std::uint8_t { Hull, Deck, Structure, DarkMetal, Glass, FlightDeck, Marking, Rail, Sensor };
struct ShipMesh {
 std::string name;
 std::vector<Vec3> vertices;
 std::vector<Vec3> normals;
 std::vector<Vec2> texcoords;
 std::vector<std::uint32_t> indices;
 std::vector<ShipMaterial> triangleMaterials;
 [[nodiscard]] bool isValid() const noexcept {
  if(vertices.empty()||indices.empty()||indices.size()%3!=0||triangleMaterials.size()!=indices.size()/3) return false;
  if(normals.size()!=vertices.size()||texcoords.size()!=vertices.size()) return false;
  for(const auto i:indices) if(i>=vertices.size()) return false;
  return true;
 }
};
enum class ShipClass { Battleship, Destroyer, AircraftCarrier, Submarine };
ShipMesh buildShip(ShipClass type);
}
