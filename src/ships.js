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
  float shade = 0.42 + diffuse * 0.68 + rim * 0.10;
  float fog = smoothstep(34.0, 78.0, length(vWorld.xz));
  vec3 color = vColor * shade;
  color = mix(color, vec3(0.27, 0.48, 0.55), fog * 0.62);
  gl_FragColor = vec4(color, 1.0);
}`;

function shader(gl, type, source) {
  const s = gl.createShader(type);
  if (!s) throw new Error("Не удалось создать шейдер кораблей");
  gl.shaderSource(s, source);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(s) || "Ошибка шейдера кораблей";
    gl.deleteShader(s);
    throw new Error(message);
  }
  return s;
}

function programFor(gl) {
  const vs = shader(gl, gl.VERTEX_SHADER, vertexSource);
  const fs = shader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const p = gl.createProgram();
  if (!p) throw new Error("Не удалось создать программу кораблей");
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(p) || "Ошибка связывания кораблей";
    gl.deleteProgram(p);
    throw new Error(message);
  }
  return p;
}

const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm = v => { const n=Math.hypot(v[0],v[1],v[2])||1; return [v[0]/n,v[1]/n,v[2]/n]; };

function buildMesh(build) {
  const data=[];
  const tri=(a,b,c,color)=>{
    const n=norm(cross(sub(b,a),sub(c,a)));
    for(const p of [a,b,c]) data.push(p[0],p[1],p[2],n[0],n[1],n[2],color[0],color[1],color[2]);
  };
  const quad=(a,b,c,d,color)=>{tri(a,b,c,color);tri(a,c,d,color);};
  const box=(x,y,z,sx,sy,sz,color)=>{
    const x0=x-sx/2,x1=x+sx/2,y0=y,y1=y+sy,z0=z-sz/2,z1=z+sz/2;
    const a=[x0,y0,z0],b=[x1,y0,z0],c=[x1,y0,z1],d=[x0,y0,z1];
    const e=[x0,y1,z0],f=[x1,y1,z0],g=[x1,y1,z1],h=[x0,y1,z1];
    quad(a,d,c,b,color);quad(e,f,g,h,color);quad(a,b,f,e,color);
    quad(b,c,g,f,color);quad(c,d,h,g,color);quad(d,a,e,h,color);
  };
  const cylinder=(x,y,z,r,h,color,segments=10)=>{
    for(let i=0;i<segments;i++){
      const a=i*2*Math.PI/segments,b=(i+1)*2*Math.PI/segments;
      const p=[x+Math.cos(a)*r,y,z+Math.sin(a)*r],q=[x+Math.cos(b)*r,y,z+Math.sin(b)*r];
      const s=[p[0],y+h,p[2]],t=[q[0],y+h,q[2]];
      quad(p,q,t,s,color);tri([x,y+h,z],s,t,color);tri([x,y,z],q,p,color);
    }
  };
  build({tri,quad,box,cylinder});
  return new Float32Array(data);
}

const hullColor=[0.105,0.16,0.19], deckColor=[0.34,0.39,0.40];
const steel=[0.42,0.47,0.49], dark=[0.07,0.09,0.10], glass=[0.12,0.34,0.40], gold=[0.78,0.61,0.31];

function shipMesh(type) {
  return buildMesh(({tri,quad,box,cylinder})=>{
    const dims={battleship:[17,5.0,1.35],destroyer:[13,3.4,1.1],carrier:[22,7.0,1.55],submarine:[14,2.4,.75]}[type];
    const [L,W,H]=dims, bow=-L/2, stern=L/2;
    const top=[ [bow, H,0], [bow+L*.20,H,-W/2], [stern-L*.08,H,-W/2],
      [stern-L*.08,H,W/2], [bow+L*.20,H,W/2] ];
    const keel=[bow+.9,-.25,0], rear=[stern-.7,-.25,0];
    tri(keel,top[0],top[1],hullColor);tri(keel,top[1],top[2],hullColor);
    tri(keel,top[2],rear,hullColor);tri(keel,rear,top[3],hullColor);
    tri(keel,top[3],top[4],hullColor);tri(keel,top[4],top[0],hullColor);
    quad(top[0],top[1],top[2],top[3],deckColor);
    tri(top[0],top[3],top[4],deckColor);
    quad([bow+1,.12,-W*.46],[stern-1,.12,-W*.46],[stern-1,.26,-W*.46],[bow+1,.26,-W*.46],gold);
    quad([stern-1,.12,W*.46],[bow+1,.12,W*.46],[bow+1,.26,W*.46],[stern-1,.26,W*.46],gold);
    if(type==="submarine"){
      cylinder(-.3,.12,0,W*.38,.48,steel,14);
      box(-1.0,H+.08,0,2.0,.65,.95,steel);
      box(-1.0,H+.72,0,.12,.72,.12,dark);
      box(5.7,.15,0,.9,.12,2.2,dark);
      return;
    }
    if(type==="carrier"){
      box(0,H,0,L*.91,.34,W*.96,steel);
      box(-.1,H+.18,0,L*.74,.025,.08,gold);
      for(let i=0;i<6;i++) box(6.6+i*.46,H+.20,0,.10,.025,3.2,gold);
      box(3.0,H+.32,-W*.31,3.1,1.35,W*.25,steel);
      box(3.0,H+1.72,-W*.31,1.55,.20,W*.20,glass);
      box(3.0,H+1.92,-W*.31,.12,1.0,.12,dark);
      return;
    }
    box(.4,H,0,L*.72,.20,W*.76,deckColor);
    box(.7,H+.2,0,L*.22,1.0,W*.42,steel);
    box(.7,H+1.27,0,L*.14,.22,W*.36,glass);
    box(.7,H+1.52,0,.12,1.25,.12,dark);
    box(.7,H+2.0,0,.85,.07,.07,dark);
    if(type==="battleship"){
      for(const x of [-5.0,4.6]) for(const z of [-W*.25,W*.25]){
        cylinder(x,H+.2,z,.58,.32,dark,10);
        box(x,H+.55,z,1.0,.28,.78,dark);
        box(x-1.15,H+.67,z,.12,.12,.12,dark);
        box(x-.65,H+.67,z,.12,.12,.12,dark);
      }
    } else {
      cylinder(-4.0,H+.2,0,.42,.30,dark,10);
      box(-3.7,H+.56,0,1.0,.22,.75,dark);
      box(3.9,H+.25,0,1.25,.65,1.2,dark);
      for(let i=0;i<3;i++) box(1.4+i*.38,H+.30,-.5,.22,.14,.22,dark);
    }
  });
}

function islandMesh(seed) {
  return buildMesh(({tri})=>{
    const count=9, ring=[];
    for(let i=0;i<count;i++){
      const a=i*2*Math.PI/count;
      const r=3.2+(Math.sin(i*12.3+seed)*.55);
      ring.push([Math.cos(a)*r,0,Math.sin(a)*r]);
    }
    const peak=[Math.sin(seed)*.7,3.8+(seed%3)*.55,Math.cos(seed)*.6];
    const base=[0,-.15,0];
    const rock=[.23,.29,.30], shadow=[.12,.18,.20], sun=[.38,.40,.37];
    for(let i=0;i<count;i++){
      const j=(i+1)%count;
      tri(ring[i],ring[j],peak,i%3===0?sun:(i%2?rock:shadow));
      tri(base,ring[j],ring[i],shadow);
    }
  });
}

function perspective(fov, aspect, near, far) {
  const f=1/Math.tan(fov/2), nf=1/(near-far);
  return new Float32Array([f/aspect,0,0,0, 0,f,0,0, 0,0,(far+near)*nf,-1, 0,0,2*far*near*nf,0]);
}
function lookAt(eye,center,up) {
  const z=norm(sub(eye,center)), x=norm(cross(up,z)), y=cross(z,x);
  return new Float32Array([
    x[0],y[0],z[0],0, x[1],y[1],z[1],0, x[2],y[2],z[2],0,
    -x[0]*eye[0]-x[1]*eye[1]-x[2]*eye[2],
    -y[0]*eye[0]-y[1]*eye[1]-y[2]*eye[2],
    -z[0]*eye[0]-z[1]*eye[1]-z[2]*eye[2],1
  ]);
}
function multiply(a,b) {
  const o=new Float32Array(16);
  for(let c=0;c<4;c++)for(let r=0;r<4;r++)
    o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];
  return o;
}
function modelMatrix(x,y,z,rotation=0,scale=1) {
  const c=Math.cos(rotation)*scale,s=Math.sin(rotation)*scale;
  return new Float32Array([c,0,-s,0, 0,scale,0,0, s,0,c,0, x,y,z,1]);
}

export function createFleetRenderer(gl) {
  const program=programFor(gl);
  const locations={
    position:gl.getAttribLocation(program,"position"),
    normal:gl.getAttribLocation(program,"normal"),
    color:gl.getAttribLocation(program,"color"),
    mvp:gl.getUniformLocation(program,"mvp"),
    model:gl.getUniformLocation(program,"model")
  };
  const objects=[
    {mesh:shipMesh("battleship"),x:-8,z:0,r:0,s:1},
    {mesh:shipMesh("destroyer"),x:8,z:-6,r:.3,s:.92},
    {mesh:shipMesh("carrier"),x:1,z:11,r:-.18,s:1},
    {mesh:shipMesh("submarine"),x:-3,z:-13,r:1.2,s:1}
  ];
  const islands=[
    {mesh:islandMesh(2),x:-22,z:-26,s:1.3},
    {mesh:islandMesh(5),x:25,z:-30,s:1.7},
    {mesh:islandMesh(8),x:30,z:18,s:1.1}
  ];
  const all=[...objects,...islands].map(o=>{
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,o.mesh,gl.STATIC_DRAW);
    return {...o,buffer,count:o.mesh.length/9};
  });
  return {
    draw(yaw,pitch,w,h) {
      const eye=[Math.sin(yaw)*37, 13+pitch*18, Math.cos(yaw)*37];
      const view=lookAt(eye,[0,0,0],[0,1,0]);
      const projection=perspective(0.78,w/Math.max(1,h),.1,160);
      gl.enable(gl.DEPTH_TEST);
      gl.clearDepth(1.0);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(true);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      gl.useProgram(program);
      for(const o of all){
        const model=modelMatrix(o.x,o.y||0,o.z,o.r||0,o.s||1);
        const mvp=multiply(projection,multiply(view,model));
        gl.uniformMatrix4fv(locations.mvp,false,mvp);
        gl.uniformMatrix4fv(locations.model,false,model);
        gl.bindBuffer(gl.ARRAY_BUFFER,o.buffer);
        const stride=9*4;
        gl.enableVertexAttribArray(locations.position);
        gl.vertexAttribPointer(locations.position,3,gl.FLOAT,false,stride,0);
        gl.enableVertexAttribArray(locations.normal);
        gl.vertexAttribPointer(locations.normal,3,gl.FLOAT,false,stride,3*4);
        gl.enableVertexAttribArray(locations.color);
        gl.vertexAttribPointer(locations.color,3,gl.FLOAT,false,stride,6*4);
        gl.drawArrays(gl.TRIANGLES,0,o.count);
      }
      gl.disable(gl.CULL_FACE);
    },
    destroy(){
      for(const o of all) gl.deleteBuffer(o.buffer);
      gl.deleteProgram(program);
    }
  };
}
