#include "ships/shared/ShipMesh.hpp"
#include <array>
#include <cstddef>

namespace shohin {
namespace {
void face(ShipMesh& m, Vec3 a, Vec3 b, Vec3 c, ShipMaterial mat) {
    const auto base=static_cast<std::uint32_t>(m.vertices.size());
    m.vertices.insert(m.vertices.end(),{a,b,c});
    m.indices.insert(m.indices.end(),{base,base+1,base+2});
    m.triangleMaterials.push_back(mat);
}
void quad(ShipMesh& m, Vec3 a, Vec3 b, Vec3 c, Vec3 d, ShipMaterial mat) {
    face(m,a,b,c,mat); face(m,a,c,d,mat);
}
void box(ShipMesh& m,float x,float y,float z,float sx,float sy,float sz,ShipMaterial mat) {
    const float x0=x-sx*.5F,x1=x+sx*.5F,y0=y,y1=y+sy,z0=z-sz*.5F,z1=z+sz*.5F;
    Vec3 a{x0,y0,z0},b{x1,y0,z0},c{x1,y0,z1},d{x0,y0,z1};
    Vec3 e{x0,y1,z0},f{x1,y1,z0},g{x1,y1,z1},h{x0,y1,z1};
    quad(m,a,d,c,b,mat); quad(m,e,f,g,h,mat);
    quad(m,a,b,f,e,mat); quad(m,b,c,g,f,mat);
    quad(m,c,d,h,g,mat); quad(m,d,a,e,h,mat);
}
void hull(ShipMesh& m,float length,float width,float height,ShipMaterial mat) {
    const float bow=-length*.5F, stern=length*.5F;
    Vec3 keelBow{bow,0,0}, keelStern{stern,0,0};
    Vec3 deckBow{bow+length*.18F,height,0};
    Vec3 deckStern{stern-length*.08F,height,0};
    Vec3 portBow{bow+length*.20F,height,-width*.5F};
    Vec3 starBow{bow+length*.20F,height,width*.5F};
    Vec3 portStern{stern-length*.10F,height,-width*.5F};
    Vec3 starStern{stern-length*.10F,height,width*.5F};
    face(m,keelBow,portBow,deckBow,mat); face(m,keelBow,deckBow,starBow,mat);
    face(m,keelStern,deckStern,portStern,mat); face(m,keelStern,starStern,deckStern,mat);
    quad(m,keelBow,keelStern,portStern,portBow,mat);
    quad(m,keelStern,keelBow,starBow,starStern,mat);
    quad(m,portBow,portStern,deckStern,deckBow,mat);
    quad(m,starStern,starBow,deckBow,deckStern,mat);
    quad(m,deckBow,deckStern,starStern,starBow,mat);
}
}
ShipMesh buildShip(ShipClass type) {
    ShipMesh m;
    float length=0,width=0,height=1;
    switch(type) {
      case ShipClass::Battleship: m.name="SHOHIN Battleship"; length=18;width=5.2F;height=1.5F;break;
      case ShipClass::Destroyer: m.name="SHOHIN Destroyer"; length=14;width=3.4F;height=1.2F;break;
      case ShipClass::AircraftCarrier: m.name="SHOHIN Aircraft Carrier"; length=24;width=7.2F;height=1.8F;break;
      case ShipClass::Submarine: m.name="SHOHIN Submarine"; length=15;width=2.2F;height=.8F;break;
    }
    hull(m,length,width,height,ShipMaterial::Hull);
    if(type==ShipClass::Submarine) {
        box(m,0,height*.8F,0,length*.48F,.55F,width*.72F,ShipMaterial::Hull);
        box(m,-1.0F,height+0.35F,0,1.7F,.7F,.9F,ShipMaterial::Structure);
        box(m,-1.0F,height+0.85F,0,.12F,.45F,.12F,ShipMaterial::DarkMetal);
        return m;
    }
    if(type==ShipClass::AircraftCarrier) {
        box(m,0,height,0,length*.88F,.38F,width*.92F,ShipMaterial::FlightDeck);
        box(m,2.8F,height+.38F,-width*.30F,3.0F,1.25F,width*.30F,ShipMaterial::Structure);
        box(m,2.8F,height+1.72F,-width*.30F,1.4F,.18F,width*.22F,ShipMaterial::Glass);
        box(m,-5.0F,height+.55F,0,8.0F,.08F,.08F,ShipMaterial::DarkMetal);
        return m;
    }
    box(m,0,height,0,length*.78F,.25F,width*.78F,ShipMaterial::Deck);
    box(m,.5F,height+.25F,0,length*.22F,1.15F,width*.42F,ShipMaterial::Structure);
    box(m,.5F,height+1.48F,0,length*.12F,.25F,width*.30F,ShipMaterial::Glass);
    box(m,.4F,height+2.05F,0,.12F,.9F,.12F,ShipMaterial::DarkMetal);
    if(type==ShipClass::Battleship) {
        for(float z : {-width*.30F,width*.30F}) {
            box(m,-5.2F,height+.35F,z,2.0F,.75F,1.25F,ShipMaterial::DarkMetal);
            box(m,5.2F,height+.35F,z,2.0F,.75F,1.25F,ShipMaterial::DarkMetal);
        }
        box(m,0,height+2.35F,0,1.8F,.35F,1.8F,ShipMaterial::DarkMetal);
    } else {
        box(m,-3.8F,height+.45F,0,1.6F,.8F,1.6F,ShipMaterial::DarkMetal);
        box(m,4.5F,height+.45F,0,1.3F,.7F,1.3F,ShipMaterial::DarkMetal);
    }
    return m;
}
}
