const vertexSource = `
attribute vec3 position;
attribute vec3 normal;
attribute vec3 color;
uniform mat4 mvp;
uniform mat4 model;
varying vec3 vNormal;
varying vec3 vColor;
varying vec3 vWorld;
void main() {
  vec4 world = model * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormal = normalize(mat3(model) * normal);
  vColor = color;
  gl_Position = mvp * vec4(position, 1.0);
}`;

const fragmentSource = `
precision mediump float;
varying vec3 vNormal;
varying vec3 vColor;
varying vec3 vWorld;
void main() {
  vec3 n = normalize(vNormal);
  vec3 light = normalize(vec3(-0.42, 0.82, 0.36));
  float diffuse = max(dot(n, light), 0.0);
  float rim = pow(1.0 - max(dot(n, normalize(vec3(0.0, 0.4, 1.0))), 0.0), 2.0);
  float shade = 0.48 + diffuse * 0.62 + rim * 0.08;
  float fog = smoothstep(34.0, 78.0, length(vWorld.xz));
  vec3 color = vColor * shade;
  color = mix(color, vec3(0.27, 0.48, 0.55), fog * 0.62);
  gl_FragColor = vec4(color, 1.0);
}`;

function shader(gl,type,source) {
  const s=gl.createShader(type);
  if(!s) throw new Error("Не удалось создать шейдер древнего корабля");
  gl.shaderSource(s,source); gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) {
    const message=gl.getShaderInfoLog(s)||"Ошибка шейдера";
    gl.deleteShader(s); throw new Error(message);
  }
  return s;
}
function programFor(gl) {
  const vs=shader(gl,gl.VERTEX_SHADER,vertexSource), fs=shader(gl,gl.FRAGMENT_SHADER,fragmentSource);
  const p=gl.createProgram();
  if(!p) throw new Error("Не удалось создать программу корабля");
  gl.attachShader(p,vs); gl.attachShader(p,fs); gl.linkProgram(p);
  gl.deleteShader(vs); gl.deleteShader(fs);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)) {
    const message=gl.getProgramInfoLog(p)||"Ошибка связывания";
    gl.deleteProgram(p); throw new Error(message);
  }
  return p;
}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=v=>{const n=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/n,v[1]/n,v[2]/n];};

function buildMesh(build) {
  const data=[];
  const tri=(a,b,c,color)=>{
    const n=norm(cross(sub(b,a),sub(c,a)));
    for(const p of [a,b,c]) data.push(p[0],p[1],p[2],n[0],n[1],n[2],color[0],color[1],color[2]);
  };
  const quad=(a,b,c,d,color)=>{tri(a,b,c,color);tri(a,c,d,color);};
  const box=(x,y,z,sx,sy,sz,color)=>{
    const x0=x-sx/2,x1=x+sx/2,y0=y-sy/2,y1=y+sy/2,z0=z-sz/2,z1=z+sz/2;
    const a=[x0,y0,z0],b=[x1,y0,z0],c=[x1,y0,z1],d=[x0,y0,z1];
    const e=[x0,y1,z0],f=[x1,y1,z0],g=[x1,y1,z1],h=[x0,y1,z1];
    quad(a,d,c,b,color);quad(e,f,g,h,color);quad(a,b,f,e,color);
    quad(b,c,g,f,color);quad(c,d,h,g,color);quad(d,a,e,h,color);
  };
  const beam=(a,b,w,color)=>{
    const axis=norm(sub(b,a)), ref=Math.abs(axis[1])>.92?[0,0,1]:[0,1,0];
    const side=norm(cross(axis,ref)), up=norm(cross(side,axis));
    const p=(t,s,u)=>[a[0]+(b[0]-a[0])*t+side[0]*s+up[0]*u,a[1]+(b[1]-a[1])*t+side[1]*s+up[1]*u,a[2]+(b[2]-a[2])*t+side[2]*s+up[2]*u];
    const v=[p(0,-w,-w),p(0,w,-w),p(0,w,w),p(0,-w,w),p(1,-w,-w),p(1,w,-w),p(1,w,w),p(1,-w,w)];
    quad(v[0],v[1],v[5],v[4],color);quad(v[1],v[2],v[6],v[5],color);
    quad(v[2],v[3],v[7],v[6],color);quad(v[3],v[0],v[4],v[7],color);
    quad(v[4],v[5],v[6],v[7],color);quad(v[3],v[2],v[1],v[0],color);
  };
  const cylinder=(x,y,z,r,h,color,segments=10)=>{
    for(let i=0;i<segments;i++){
      const a=i*2*Math.PI/segments,b=(i+1)*2*Math.PI/segments;
      const p=[x+Math.cos(a)*r,y,z+Math.sin(a)*r],q=[x+Math.cos(b)*r,y,z+Math.sin(b)*r];
      const s=[p[0],y+h,p[2]],t=[q[0],y+h,q[2]];
      quad(p,q,t,s,color);tri([x,y+h,z],s,t,color);tri([x,y,z],q,p,color);
    }
  };
  build({tri,quad,box,beam,cylinder});
  return new Float32Array(data);
}

const wood=[.34,.17,.075],woodLight=[.52,.29,.12],woodDark=[.19,.095,.045];
const deck=[.56,.36,.18],gold=[.82,.62,.25],sail=[.83,.75,.55],sailShade=[.68,.27,.12],rope=[.25,.17,.10];

function triremeMesh() {
  return buildMesh(({tri,quad,box,beam,cylinder})=>{
    // Long, raised wooden hull with pointed bow and stern.
    const bow=-8.2,stern=7.1;
    const keel=[-7.8,.18,0], bowTop=[-8.0,1.12,0], sternTop=[6.8,1.05,0];
    const port=[[-6.9,1.02,-1.15],[-5.4,1.05,-1.48],[4.8,1.02,-1.35],[6.6,1.0,-.72]];
    const star=[[-6.9,1.02,1.15],[-5.4,1.05,1.48],[4.8,1.02,1.35],[6.6,1.0,.72]];
    for(let i=0;i<3;i++){
      tri(keel,port[i],port[i+1],i%2?wood:woodDark);
      tri(keel,star[i+1],star[i],i%2?wood:woodDark);
      quad(port[i],port[i+1],star[i+1],star[i],woodLight);
    }
    tri(keel,bowTop,port[0],wood);tri(keel,star[0],bowTop,wood);
    tri(keel,port[3],sternTop,woodDark);tri(keel,sternTop,star[3],woodDark);
    // Plank bands along both sides.
    for(let row=0;row<4;row++){
      const y=.36+row*.16, z=1.02-row*.045;
      beam([-6.9,y,-z],[6.1,y,-z],.055,row%2?woodLight:wood);
      beam([-6.9,y,z],[6.1,y,z],.055,row%2?woodLight:wood);
    }
    // Deck, gunwale and central walking platform.
    box(-.1,1.08,0,12.8,.16,1.95,deck);
    beam([-6.8,1.2,-1.25],[6.4,1.2,-.8],.09,woodLight);
    beam([-6.8,1.2,1.25],[6.4,1.2,.8],.09,woodLight);
    for(let i=0;i<13;i++){
      const x=-5.8+i*.92;
      box(x,1.30,0,.12,.20,1.72,i%2?woodLight:wood);
    }
    // Bronze ram at the bow.
    beam([-7.9,.58,0],[-9.35,.38,0],.22,gold);
    const ramTip=[-9.48,.34,0];
    tri([-9.1,.58,-.18],ramTip,[-9.1,.58,.18],gold);
    // Raised stern ornament and steering oar.
    beam([6.2,1.05,0],[7.2,2.5,0],.12,woodLight);
    beam([6.9,2.35,0],[7.65,2.55,0],.10,gold);
    beam([6.3,.9,1.1],[7.8,.45,1.9],.12,woodDark);
    // Three banks of long oars, fourteen per side, low polygon count.
    for(let i=0;i<14;i++){
      const x=-6.1+i*.88;
      for(let side of [-1,1]){
        for(let level=0;level<3;level++){
          const y=.58+level*.23, z=side*(1.12+level*.22);
          const end=[x+(level-1)*.12,y-.25,side*(3.25+level*.42)];
          beam([x,y,z],end,.045,level===2?woodLight:wood);
          beam([end[0]-.20,end[1]-.035,end[2]],[end[0]+.20,end[1]-.035,end[2]],.07,woodLight);
        }
      }
    }
    // Mast, cross-yard, rigging and a warm ochre square sail.
    cylinder(-.6,1.16,0,.15,7.7,woodDark,9);
    beam([-3.0,8.1,0],[2.0,8.1,0],.085,woodLight);
    const A=[-2.65,7.9,.035],B=[1.65,7.9,.035],C=[1.65,3.15,.035],D=[-2.65,3.15,.035];
    quad(A,B,C,D,sail);
    quad([A[0],A[1],-.035],[D[0],D[1],-.035],[C[0],C[1],-.035],[B[0],B[1],-.035],sail);
    // Red vertical cloth bands, visible on both sides.
    for(let i=0;i<4;i++){
      const x=-2.05+i*.95;
      quad([x,7.75,.045],[x+.20,7.75,.045],[x+.20,3.28,.045],[x,3.28,.045],sailShade);
      quad([x,7.75,-.045],[x,3.28,-.045],[x+.20,3.28,-.045],[x+.20,7.75,-.045],sailShade);
    }
    beam([-3.0,8.1,0],[-.6,1.35,0],.025,rope);
    beam([2.0,8.1,0],[-.6,1.35,0],.025,rope);
    beam([-2.65,3.15,0],[-.6,1.35,0],.025,rope);
    // Small shield line along the gunwales.
    for(let i=0;i<11;i++){
      const x=-5.6+i*1.0;
      for(const side of [-1,1]){
        cylinder(x,1.26,side*.92,.20,.34,i%3===0?gold:woodDark,8);
      }
    }
  });
}

function islandMesh(seed) {
  return buildMesh(({tri})=>{
    const count=9,ring=[];
    for(let i=0;i<count;i++){
      const a=i*2*Math.PI/count,r=3.2+Math.sin(i*12.3+seed)*.55;
      ring.push([Math.cos(a)*r,0,Math.sin(a)*r]);
    }
    const peak=[Math.sin(seed)*.7,3.8+(seed%3)*.55,Math.cos(seed)*.6],base=[0,-.15,0];
    const rock=[.23,.29,.30],shadow=[.12,.18,.20],sun=[.38,.40,.37];
    for(let i=0;i<count;i++){const j=(i+1)%count;tri(ring[i],ring[j],peak,i%3===0?sun:(i%2?rock:shadow));tri(base,ring[j],ring[i],shadow);}
  });
}
function perspective(fov,aspect,near,far) {
  const f=1/Math.tan(fov/2),nf=1/(near-far);
  return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0]);
}
function lookAt(eye,center,up) {
  const z=norm(sub(eye,center)),x=norm(cross(up,z)),y=cross(z,x);
  return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-x[0]*eye[0]-x[1]*eye[1]-x[2]*eye[2],-y[0]*eye[0]-y[1]*eye[1]-y[2]*eye[2],-z[0]*eye[0]-z[1]*eye[1]-z[2]*eye[2],1]);
}
function multiply(a,b) {
  const o=new Float32Array(16);
  for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];
  return o;
}
function modelMatrix(x,y,z,rotation=0,scale=1) {
  const c=Math.cos(rotation)*scale,s=Math.sin(rotation)*scale;
  return new Float32Array([c,0,-s,0,0,scale,0,0,s,0,c,0,x,y,z,1]);
}
export function createFleetRenderer(gl) {
  const program=programFor(gl);
  const locations={position:gl.getAttribLocation(program,"position"),normal:gl.getAttribLocation(program,"normal"),color:gl.getAttribLocation(program,"color"),mvp:gl.getUniformLocation(program,"mvp"),model:gl.getUniformLocation(program,"model")};
  const meshes=[
    {mesh:triremeMesh(),x:0,y:0,z:0,r:0,s:1.0},
    {mesh:islandMesh(2),x:-22,y:0,z:-26,s:1.3},
    {mesh:islandMesh(5),x:25,y:0,z:-30,s:1.7},
    {mesh:islandMesh(8),x:30,y:0,z:18,s:1.1}
  ];
  const all=meshes.map(o=>{
    const buffer=gl.createBuffer();
    if(!buffer)throw new Error("Не удалось создать буфер 3D-модели");
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,o.mesh,gl.STATIC_DRAW);
    return {...o,buffer,count:o.mesh.length/9};
  });
  return {
    draw(yaw,pitch,w,h) {
      const eye=[Math.sin(yaw)*37,13+pitch*18,Math.cos(yaw)*37],view=lookAt(eye,[0,1.8,0],[0,1,0]);
      const projection=perspective(.78,w/Math.max(1,h),.1,160);
      gl.enable(gl.DEPTH_TEST);gl.clearDepth(1);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);
      gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.useProgram(program);
      for(const o of all){
        const model=modelMatrix(o.x,o.y,o.z,o.r||0,o.s||1),mvp=multiply(projection,multiply(view,model));
        gl.uniformMatrix4fv(locations.mvp,false,mvp);gl.uniformMatrix4fv(locations.model,false,model);
        gl.bindBuffer(gl.ARRAY_BUFFER,o.buffer);const stride=36;
        gl.enableVertexAttribArray(locations.position);gl.vertexAttribPointer(locations.position,3,gl.FLOAT,false,stride,0);
        gl.enableVertexAttribArray(locations.normal);gl.vertexAttribPointer(locations.normal,3,gl.FLOAT,false,stride,12);
        gl.enableVertexAttribArray(locations.color);gl.vertexAttribPointer(locations.color,3,gl.FLOAT,false,stride,24);
        gl.drawArrays(gl.TRIANGLES,0,o.count);
      }
      gl.disable(gl.CULL_FACE);
    },
    destroy(){for(const o of all)gl.deleteBuffer(o.buffer);gl.deleteProgram(program);}
  };
}
