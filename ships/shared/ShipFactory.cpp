#include "ships/shared/ShipMesh.hpp"
#include <array>
#include <cmath>
#include <cstdint>
namespace shohin {
namespace {
constexpr float PI=3.14159265358979323846F;
Vec3 sub(Vec3 a,Vec3 b){return {a.x-b.x,a.y-b.y,a.z-b.z};}
Vec3 cross(Vec3 a,Vec3 b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
Vec3 unit(Vec3 v){const float n=std::sqrt(v.x*v.x+v.y*v.y+v.z*v.z);return n>1e-6F?Vec3{v.x/n,v.y/n,v.z/n}:Vec3{0,1,0};}
void face(ShipMesh& m,Vec3 a,Vec3 b,Vec3 c,ShipMaterial mat){
 const auto base=static_cast<std::uint32_t>(m.vertices.size()); const Vec3 n=unit(cross(sub(b,a),sub(c,a)));
 m.vertices.insert(m.vertices.end(),{a,b,c}); m.normals.insert(m.normals.end(),{n,n,n});
 m.texcoords.insert(m.texcoords.end(),{{0,0},{1,0},{1,1}});
 m.indices.insert(m.indices.end(),{base,base+1,base+2}); m.triangleMaterials.push_back(mat);
}
void quad(ShipMesh& m,Vec3 a,Vec3 b,Vec3 c,Vec3 d,ShipMaterial mat){face(m,a,b,c,mat);face(m,a,c,d,mat);}
void box(ShipMesh& m,float x,float y,float z,float sx,float sy,float sz,ShipMaterial mat){
 const float x0=x-sx*.5F,x1=x+sx*.5F,y0=y,y1=y+sy,z0=z-sz*.5F,z1=z+sz*.5F;
 Vec3 a{x0,y0,z0},b{x1,y0,z0},c{x1,y0,z1},d{x0,y0,z1},e{x0,y1,z0},f{x1,y1,z0},g{x1,y1,z1},h{x0,y1,z1};
 quad(m,a,d,c,b,mat);quad(m,e,f,g,h,mat);quad(m,a,b,f,e,mat);quad(m,b,c,g,f,mat);quad(m,c,d,h,g,mat);quad(m,d,a,e,h,mat);
}
void cylinderY(ShipMesh& m,float x,float y,float z,float radius,float height,ShipMaterial mat,int segments=10){
 for(int i=0;i<segments;++i){const float a=2*PI*i/segments,b=2*PI*(i+1)/segments;
 Vec3 p{x+std::cos(a)*radius,y,z+std::sin(a)*radius},q{x+std::cos(b)*radius,y,z+std::sin(b)*radius};
 Vec3 r{q.x,y+height,q.z},s{p.x,y+height,p.z};quad(m,p,q,r,s,mat);
 face(m,{x,y+height,z},s,r,mat);face(m,{x,y,z},q,p,mat);}
}
void barrel(ShipMesh& m,float x,float y,float z,float length,float radius,ShipMaterial mat,int segments=8){
 for(int i=0;i<segments;++i){const float a=2*PI*i/segments,b=2*PI*(i+1)/segments;
 Vec3 p{x,y+std::cos(a)*radius,z+std::sin(a)*radius},q{x,y+std::cos(b)*radius,z+std::sin(b)*radius};
 Vec3 r{x-length,y+std::cos(b)*radius,z+std::sin(b)*radius},s{x-length,y+std::cos(a)*radius,z+std::sin(a)*radius};quad(m,p,q,r,s,mat);}
}
void mast(ShipMesh& m,float x,float y,float z,float h){
 box(m,x,y,z,.12F,h,.12F,ShipMaterial::Sensor);
 box(m,x,y+h*.72F,z,.85F,.08F,.08F,ShipMaterial::Sensor);
 box(m,x,y+h*.48F,z,.55F,.06F,.06F,ShipMaterial::Sensor);
 cylinderY(m,x,y+h,z,.13F,.22F,ShipMaterial::Sensor,8);
}
void railings(ShipMesh& m,float x0,float x1,float y,float z,float step){
 for(float x=x0;x<=x1+.001F;x+=step) box(m,x,y,z,.045F,.42F,.045F,ShipMaterial::Rail);
 box(m,(x0+x1)*.5F,y+.38F,z,x1-x0,.045F,.045F,ShipMaterial::Rail);
}
void hull(ShipMesh& m,float length,float width,float height){
 const float bow=-length*.5F,stern=length*.5F;
 Vec3 kb{bow,0,0},ks{stern,0,0},db{bow+length*.18F,height,0},ds{stern-length*.08F,height,0};
 Vec3 pb{bow+length*.20F,height,-width*.5F},sb{bow+length*.20F,height,width*.5F},ps{stern-length*.10F,height,-width*.5F},ss{stern-length*.10F,height,width*.5F};
 face(m,kb,pb,db,ShipMaterial::Hull);face(m,kb,db,sb,ShipMaterial::Hull);face(m,ks,ds,ps,ShipMaterial::Hull);face(m,ks,ss,ds,ShipMaterial::Hull);
 quad(m,kb,ks,ps,pb,ShipMaterial::Hull);quad(m,ks,kb,sb,ss,ShipMaterial::Hull);quad(m,pb,ps,ds,db,ShipMaterial::Hull);quad(m,ss,sb,db,ds,ShipMaterial::Hull);quad(m,db,ds,ss,sb,ShipMaterial::Deck);
 // Narrow boot stripe along both sides of the waterline.
 quad(m,{bow+.8F,.22F,-width*.47F},{stern-.7F,.22F,-width*.47F},{stern-.7F,.34F,-width*.47F},{bow+.8F,.34F,-width*.47F},ShipMaterial::Marking);
 quad(m,{stern-.7F,.22F,width*.47F},{bow+.8F,.22F,width*.47F},{bow+.8F,.34F,width*.47F},{stern-.7F,.34F,width*.47F},ShipMaterial::Marking);
}
void gunTurret(ShipMesh& m,float x,float y,float z,float scale){
 cylinderY(m,x,y,z,.62F*scale,.38F*scale,ShipMaterial::DarkMetal,12);
 box(m,x,y+.38F*scale,z,.95F*scale,.35F*scale,.82F*scale,ShipMaterial::DarkMetal);
 barrel(m,x+.25F*scale,y+.58F*scale,z,.0F+1.65F*scale,.12F*scale,ShipMaterial::DarkMetal);
 barrel(m,x+.25F*scale,y+.58F*scale,z+.24F*scale,1.65F*scale,.12F*scale,ShipMaterial::DarkMetal);
}
}
ShipMesh buildShip(ShipClass type){
 ShipMesh m;float length=0,width=0,height=1;
 switch(type){
 case ShipClass::Battleship:m.name="SHOHIN Battleship";length=18;width=5.2F;height=1.5F;break;
 case ShipClass::Destroyer:m.name="SHOHIN Destroyer";length=14;width=3.4F;height=1.2F;break;
 case ShipClass::AircraftCarrier:m.name="SHOHIN Aircraft Carrier";length=24;width=7.2F;height=1.8F;break;
 case ShipClass::Submarine:m.name="SHOHIN Submarine";length=15;width=2.2F;height=.8F;break;
 }
 hull(m,length,width,height);
 if(type==ShipClass::Submarine){
  // Rounded pressure hull, conning tower, periscopes, bow sonar and stern planes.
  cylinderY(m,0,.25F,0,width*.48F,.52F,ShipMaterial::Hull,16);
  box(m,-1.0F,height+.18F,0,2.0F,.68F,.92F,ShipMaterial::Structure);
  box(m,-1.0F,height+.78F,0,.12F,.58F,.12F,ShipMaterial::Sensor);
  box(m,-.45F,height+.72F,.25F,.10F,.48F,.10F,ShipMaterial::Sensor);
  box(m,6.2F,.32F,0,1.0F,.12F,2.4F,ShipMaterial::DarkMetal);
  return m;
 }
 if(type==ShipClass::AircraftCarrier){
  box(m,0,height,0,length*.9F,.32F,width*.94F,ShipMaterial::FlightDeck);
  // Runway centerline and landing-zone bars.
  box(m,-.2F,height+.17F,0,length*.72F,.025F,.075F,ShipMaterial::Marking);
  for(int i=0;i<7;++i) box(m,7.0F+static_cast<float>(i)*.48F,height+.18F,0,.12F,.025F,3.6F,ShipMaterial::Marking);
  box(m,3.2F,height+.32F,-width*.31F,3.2F,1.25F,width*.28F,ShipMaterial::Structure);
  box(m,3.2F,height+1.62F,-width*.31F,1.65F,.20F,width*.22F,ShipMaterial::Glass);
  mast(m,3.2F,height+1.85F,-width*.31F,1.25F);
  for(float z:{-width*.42F,width*.42F}) railings(m,-10,10,height+.25F,z,1.5F);
  box(m,-7.5F,height+.22F,0,.45F,.035F,1.1F,ShipMaterial::Marking);
  return m;
 }
 box(m,0,height,0,length*.78F,.22F,width*.78F,ShipMaterial::Deck);
 box(m,.6F,height+.22F,0,length*.22F,1.05F,width*.40F,ShipMaterial::Structure);
 box(m,.6F,height+1.30F,0,length*.13F,.28F,width*.34F,ShipMaterial::Glass);
 for(int i=0;i<5;++i) box(m,.6F,height+.48F,(-2.0F+static_cast<float>(i))*.34F,.025F,.34F,.025F,ShipMaterial::DarkMetal);
 mast(m,.6F,height+1.58F,0,1.35F);
 for(float z:{-width*.34F,width*.34F}) railings(m,-length*.34F,length*.34F,height+.2F,z,1.4F);
 if(type==ShipClass::Battleship){
  gunTurret(m,-5.2F,height+.24F,-width*.28F,1.0F);gunTurret(m,-5.2F,height+.24F,width*.28F,1.0F);
  gunTurret(m,5.1F,height+.24F,0,.92F);
  box(m,-.5F,height+.42F,0,2.0F,.48F,1.9F,ShipMaterial::DarkMetal);
 }else{
  gunTurret(m,-4.4F,height+.22F,0,.68F);
  box(m,4.4F,height+.30F,0,1.35F,.72F,1.35F,ShipMaterial::DarkMetal);
  // Angled radar arrays and deck launch cells.
  box(m,2.8F,height+.86F,0,.12F,.95F,.12F,ShipMaterial::Sensor);
  for(int row=0;row<2;++row)for(int col=0;col<3;++col)
   box(m,1.5F+col*.42F,height+.27F,-.55F+row*.45F,.28F,.16F,.28F,ShipMaterial::DarkMetal);
 }
 return m;
}
}
