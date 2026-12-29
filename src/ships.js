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
  if(!s) throw new Error("Не удалось создать шейдер пиратского галеона");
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

function pirateGalleonMesh() {
  return buildMesh(({tri,quad,box,beam,cylinder})=>{
    const hullDark=[.105,.075,.065],hullMid=[.22,.12,.075],hullLight=[.34,.19,.105];
    const deck=[.38,.24,.14],black=[.035,.045,.052],blackLit=[.09,.10,.105];
    const red=[.32,.055,.045],gold=[.72,.48,.17],iron=[.18,.20,.21],rope=[.19,.14,.10];
    // Broad, deep ocean-going hull: tapered bow and raised stern.
    const keel=[-8.0,.18,0],bow=[-8.45,1.42,0],stern=[7.2,1.45,0];
    const port=[[-7.2,1.15,-1.05],[-5.6,1.28,-1.55],[-2.5,1.35,-1.78],[3.8,1.30,-1.62],[6.5,1.48,-1.12]];
    const star=port.map(p=>[p[0],p[1],-p[2]]);
    for(let i=0;i<port.length-1;i++){
      tri(keel,port[i],port[i+1],i%2?hullMid:hullDark);
      tri(keel,star[i+1],star[i],i%2?hullMid:hullDark);
      quad(port[i],port[i+1],star[i+1],star[i],i%2?hullLight:hullMid);
    }
    tri(keel,bow,port[0],hullMid);tri(keel,star[0],bow,hullMid);
    tri(keel,port[4],stern,hullDark);tri(keel,stern,star[4],hullDark);
    // Layered hull planks and decorative gold wale.
    for(let row=0;row<5;row++){
      const y=.42+row*.17,z=1.35-row*.035;
      beam([-7.1,y,-z],[6.6,y,-z],.065,row%2?hullLight:hullMid);
      beam([-7.1,y,z],[6.6,y,z],.065,row%2?hullLight:hullMid);
    }
    beam([-6.7,.88,-1.52],[6.3,1.08,-1.25],.045,gold);
    beam([-6.7,.88,1.52],[6.3,1.08,1.25],.045,gold);
    // Main deck with planks.
    box(-.2,1.38,0,13.4,.20,2.45,deck);
    for(let i=0;i<25;i++){
      const x=-6.45+i*.52;
      beam([x,1.50,-1.12],[x,1.50,1.12],.035,i%2?hullLight:hullMid);
    }
    // Raised stern castle, quarterdeck and captain's cabin.
    box(5.25,2.15,0,3.0,1.55,2.25,hullDark);
    box(5.05,3.05,0,3.25,.28,2.35,deck);
    box(5.65,3.65,0,2.15,1.0,1.85,hullMid);
    box(5.75,4.22,0,2.35,.16,2.0,deck);
    for(let side of [-1,1]){
      for(let i=0;i<3;i++){
        box(4.55+i*.65,3.45,side*1.0,.34,.28,.08,black);
        beam([4.45+i*.65,3.45,side*1.08],[4.85+i*.65,3.45,side*1.08],.035,gold);
      }
      // Stern gallery rails and carved supports.
      beam([3.9,3.35,side*1.22],[6.75,3.35,side*1.22],.07,gold);
      for(let i=0;i<6;i++)beam([4.0+i*.5,3.05,side*1.18],[4.0+i*.5,3.35,side*1.22],.045,hullLight);
    }
    // Bow forecastle and long bowsprit.
    box(-6.2,1.85,0,1.8,.75,1.7,hullMid);
    beam([-7.4,1.55,0],[-11.1,2.55,0],.13,hullLight);
    beam([-10.8,2.48,0],[-11.6,2.7,0],.08,gold);
    // Three tall masts with yards, full dark sails, red weathered panels.
    const masts=[{x:-3.9,h:7.9,w:3.7,b:3.3},{x:.25,h:10.0,w:4.5,b:4.4},{x:4.0,h:8.1,w:3.2,b:3.0}];
    for(let mi=0;mi<masts.length;mi++){
      const m=masts[mi],base=1.48;
      cylinder(m.x,base,0,.17,m.h-base,mi===1?hullDark:hullMid,10);
      beam([m.x-m.w*.58,m.h,0],[m.x+m.w*.58,m.h,0],.09,hullLight);
      const top=m.h-.28,bottom=m.h-m.b;
      const left=m.x-m.w*.48,right=m.x+m.w*.48;
      const front=[[left,top,.055],[right,top,.055],[right-.12,bottom,.055],[left+.12,bottom,.055]];
      quad(front[0],front[1],front[2],front[3],black);
      quad([left,top,-.055],[left+.12,bottom,-.055],[right-.12,bottom,-.055],[right,top,-.055],black);
      // Faded red vertical strips and ragged lower edge.
      for(let k=0;k<3;k++){
        const sx=left+.35+k*(m.w*.29);
        quad([sx,top,.07],[sx+.18,top,.07],[sx+.12,bottom+.18,.07],[sx-.02,bottom+.38,.07],mi===1?red:blackLit);
        quad([sx,top,-.07],[sx-.02,bottom+.38,-.07],[sx+.12,bottom+.18,-.07],[sx+.18,top,-.07],mi===1?red:blackLit);
      }
      for(let k=0;k<6;k++){
        const x=left+k*(m.w/5);
        beam([x,top,0],[x+(k%2?.10:-.08),bottom-.18-(k%3)*.12,0],.018,rope);
      }
      beam([m.x,top+.05,0],[m.x,base+.25,0],.025,rope);
      beam([left,top,0],[m.x,base+.35,0],.025,rope);
      beam([right,top,0],[m.x,base+.35,0],.025,rope);
      // Small crow's nest on each mast.
      cylinder(m.x,m.h+.12,0,.36,.22,hullDark,8);
      beam([m.x-.38,m.h+.1,0],[m.x+.38,m.h+.1,0],.045,gold);
    }
    // Fore-and-aft rigging, stays and ratlines.
    for(const x of [-3.9,.25,4.0]){
      beam([x,9.7,0],[-8.7,1.65,0],.025,rope);
      beam([x,9.7,0],[7.1,3.9,0],.025,rope);
    }
    beam([-3.9,7.5,0],[-11.0,2.5,0],.03,rope);
    // Rows of cannon ports and short iron cannon barrels on both sides.
    for(let i=0;i<7;i++){
      const x=-4.9+i*1.55;
      for(const side of [-1,1]){
        const z=side*1.49;
        box(x,1.22,z,.62,.40,.08,black);
        beam([x,1.22,z],[x,1.22,side*2.05],.095,iron);
        cylinder(x,1.22,side*2.02,.105,.16,iron,8);
        box(x,1.02,side*1.48,.74,.12,.16,hullDark);
      }
    }
    // Decorative wheel and anchor.
    cylinder(4.0,2.9,0,.48,.12,gold,10);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      beam([4.0,2.94,0],[4.0+Math.cos(a)*.62,3.15,Math.sin(a)*.62],.045,hullLight);
    }
    beam([-5.7,1.55,-1.4],[-6.2,.55,-2.0],.08,iron);
    beam([-6.2,.55,-2.0],[-6.7,.48,-1.85],.08,iron);
    // Gold trim and lanterns at the stern.
    for(const side of [-1,1]){
      cylinder(6.55,3.65,side*.82,.16,.48,gold,8);
      box(6.55,3.9,side*.82,.25,.26,.25,[.78,.42,.12]);
    }
  });
}

function openOceanMesh() {
  return buildMesh(({tri})=>{
    // Broad, gently undulating water surface. It extends well beyond the camera view,
    // so the hull visually enters the sea instead of appearing on a separate island.
    const cells=64,extent=105,step=extent*2/cells;
    const point=(ix,iz)=>{
      const x=-extent+ix*step,z=-extent+iz*step;
      const y=.31+Math.sin(x*.105+z*.072)*.035+Math.sin(z*.19-x*.055)*.018;
      return [x,y,z];
    };
    for(let iz=0;iz<cells;iz++){
      for(let ix=0;ix<cells;ix++){
        const a=point(ix,iz),b=point(ix+1,iz),c=point(ix+1,iz+1),d=point(ix,iz+1);
        const shade=.0+((ix*7+iz*11)%9)*.002;
        const blue=[.018+shade,.19+shade,.245+shade];
        tri(a,c,b,blue);
        tri(a,d,c,blue);
      }
    }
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
    {mesh:openOceanMesh(),x:0,y:0,z:0,r:0,s:1.0},
    {mesh:pirateGalleonMesh(),x:0,y:0,z:0,r:0,s:1.0}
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
