// Low-poly but fully volumetric wooden sailing warship. All geometry is generated locally.
const VERT=`
attribute vec3 position;
attribute vec3 color;
uniform mat4 mvp;
varying vec3 vColor;
void main(){gl_Position=mvp*vec4(position,1.0);vColor=color;}
`;
const FRAG=`
precision mediump float;
varying vec3 vColor;
void main(){gl_FragColor=vec4(vColor,1.0);}
`;
function perspective(fov,aspect,near,far){
 const f=1/Math.tan(fov/2),nf=1/(near-far);
 return new Float32Array([f/aspect,0,0,0, 0,f,0,0, 0,0,(far+near)*nf,-1, 0,0,2*far*near*nf,0]);
}
function viewMatrix(yaw,pitch){
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 // Camera at (0, 1.7, 0), looking toward negative Z.
 return new Float32Array([
 cy,sp*sy,-cp*sy,0,
 0,cp,sp,0,
 sy,-sp*cy,cp*cy,0,
 -0,-(1.7*cp),-(1.7*sp),1
 ]);
}
function multiply(a,b){
 const o=new Float32Array(16);
 for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];
 return o;
}
function geometry(){
 const p=[],c=[];
 const tri=(a,b,d,col)=>{for(const v of [a,b,d]){p.push(...v);c.push(...col);}};
 const quad=(a,b,d,e,col)=>{tri(a,b,d,col);tri(a,d,e,col);};
 const box=(x0,y0,z0,x1,y1,z1,col)=>{
  const a=[x0,y0,z0],b=[x1,y0,z0],d=[x1,y1,z0],e=[x0,y1,z0],
        f=[x0,y0,z1],g=[x1,y0,z1],h=[x1,y1,z1],i=[x0,y1,z1];
  quad(a,b,d,e,col);quad(g,f,i,h,col);quad(f,a,e,i,col);quad(b,g,h,d,col);quad(e,d,h,i,col);quad(f,g,b,a,col);
 };
 const beam=(a,b,r,col)=>{
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz);
  const ux=dx/len,uy=dy/len,uz=dz/len;
  let ax=Math.abs(uy)<.9?0:1, ay=Math.abs(uy)<.9?1:0, az=0;
  let vx=uy*az-uz*ay,vy=uz*ax-ux*az,vz=ux*ay-uy*ax;
  const vl=Math.hypot(vx,vy,vz)||1;vx/=vl;vy/=vl;vz/=vl;
  const wx=uy*vz-uz*vy,wy=uz*vx-ux*vz,wz=ux*vy-uy*vx;
  const n=8,ring=[];
  for(let k=0;k<n;k++){const t=k*2*Math.PI/n;ring.push([Math.cos(t)*r*vx+Math.sin(t)*r*wx,Math.cos(t)*r*vy+Math.sin(t)*r*wy,Math.cos(t)*r*vz+Math.sin(t)*r*wz]);}
  for(let k=0;k<n;k++){const q=(k+1)%n;quad([a[0]+ring[k][0],a[1]+ring[k][1],a[2]+ring[k][2]],[a[0]+ring[q][0],a[1]+ring[q][1],a[2]+ring[q][2]],[b[0]+ring[q][0],b[1]+ring[q][1],b[2]+ring[q][2]],[b[0]+ring[k][0],b[1]+ring[k][1],b[2]+ring[k][2]],col);}
 };
 // Hull cross sections: narrow pointed bow and stern, deep keel, raised gun deck.
 const stations=[[-3.2,.06],[-2.8,.48],[-2.1,.72],[-1,.83],[1,.83],[2.1,.72],[2.8,.48],[3.2,.06]];
 const section=(x,w)=>[[x, -.48,0],[x,-.27,w*.62],[x,.10,w],[x,.48,w*.88],[x,.48,-w*.88],[x,.10,-w],[x,-.27,-w*.62]];
 const hullColors=[[.25,.105,.047],[.34,.145,.062],[.39,.18,.078],[.29,.12,.05],[.29,.12,.05],[.39,.18,.078],[.34,.145,.062]];
 const rings=stations.map(([x,w])=>section(x,w));
 for(let s=0;s<rings.length-1;s++)for(let k=0;k<6;k++)quad(rings[s][k],rings[s+1][k],rings[s+1][k+1],rings[s][k+1],hullColors[Math.min(6,Math.floor(k*7/7))]);
 // Deck and planked surface.
 quad([-2.75,.48,-.43],[2.75,.48,-.43],[2.75,.48,.43],[-2.75,.48,.43],[.47,.27,.12]);
 for(let x=-2.45;x<2.5;x+=.34)beam([x,.492,-.40],[x,.492,.40],.012,[.22,.10,.045]);
 // Upper forecastle and sterncastle; cabin and raised quarterdeck.
 box(-2.95,.49,-.40,-2.18,.92,.40,[.31,.13,.055]);
 box(2.12,.49,-.40,2.95,1.05,.40,[.30,.12,.05]);
 box(2.18,1.05,-.34,2.88,1.13,.34,[.43,.23,.10]);
 // Decorative railings and posts.
 for(const z of [-.46,.46]){
  beam([-2.65,.82,z],[2.68,.82,z],.035,[.20,.075,.035]);
  for(let x=-2.55;x<=2.56;x+=.38)beam([x,.48,z],[x,.82,z],.026,[.24,.09,.04]);
 }
 // Gun ports and outward-facing cannon barrels on both sides.
 for(const z of [-1,1])for(const x of [-1.85,-1.05,-.25,.55,1.35]){
  box(x-.12,.12,z*.70,x+.12,.34,z*.77,[.075,.035,.02]);
  beam([x,.24,z*.72],[x,.24,z*1.02],.065,[.12,.12,.115]);
  beam([x,.24,z*.97],[x,.24,z*1.02],.078,[.25,.25,.23]);
 }
 // Three sturdy masts, yards, rigging and cream canvas sails.
 const masts=[-1.72,0,1.72], heights=[3.45,4.05,3.30];
 for(let m=0;m<3;m++){
  const x=masts[m],top=heights[m];
  beam([x,.52,0],[x,top,0],.095,[.23,.105,.045]);
  beam([x-.95,top*.69,0],[x+.95,top*.69,0],.045,[.24,.11,.05]);
  beam([x-.72,top*.38,0],[x+.72,top*.38,0],.038,[.24,.11,.05]);
  // Triangular sail canvas, two-sided by duplicated triangles.
  const sail=(a,b,d)=>{
   tri(a,b,d,[.83,.79,.66]);tri(d,b,a,[.83,.79,.66]);
  };
  sail([x-.78,top*.69,.035],[x+.78,top*.69,.035],[x+.15,top*.38,.035]);
  sail([x-.78,top*.69,-.035],[x+.15,top*.38,-.035],[x+.78,top*.69,-.035]);
  sail([x-.58,top*.38,.04],[x+.58,top*.38,.04],[x+.08,.72,.04]);
  sail([x-.58,top*.38,-.04],[x+.08,.72,-.04],[x+.58,top*.38,-.04]);
  // Standing rigging to deck.
  beam([x,.58,.02],[x-.82,top*.69,.02],.012,[.16,.13,.09]);
  beam([x,.58,-.02],[x+.82,top*.69,-.02],.012,[.16,.13,.09]);
 }
 // Bowsprit and flag.
 beam([2.55,.78,0],[3.75,1.08,0],.07,[.25,.11,.045]);
 beam([0,heights[1],0],[0,heights[1]+.38,0],.035,[.24,.1,.04]);
 tri([0,heights[1]+.34,0],[.55,heights[1]+.20,0],[0,heights[1]+.08,0],[.58,.12,.07]);
 // Stern windows and lanterns.
 for(let x of [2.35,2.58,2.81])box(x,.72,.405,x+.10,.91,.43,[.08,.12,.14]);
 return {positions:new Float32Array(p),colors:new Float32Array(c)};
}
export function createShipRenderer(gl){
 const compile=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const e=gl.getShaderInfoLog(s);gl.deleteShader(s);throw new Error(e||"Ship shader compile failed");}return s;};
 const vs=compile(gl.VERTEX_SHADER,VERT),fs=compile(gl.FRAGMENT_SHADER,FRAG),program=gl.createProgram();
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program)||"Ship program link failed");
 const mesh=geometry(),pb=gl.createBuffer(),cb=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,pb);gl.bufferData(gl.ARRAY_BUFFER,mesh.positions,gl.STATIC_DRAW);
 gl.bindBuffer(gl.ARRAY_BUFFER,cb);gl.bufferData(gl.ARRAY_BUFFER,mesh.colors,gl.STATIC_DRAW);
 const pos=gl.getAttribLocation(program,"position"),col=gl.getAttribLocation(program,"color"),mvpLoc=gl.getUniformLocation(program,"mvp");
 return {draw(seconds,width,height,yaw,pitch){
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.CULL_FACE);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,pb);gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,cb);gl.enableVertexAttribArray(col);gl.vertexAttribPointer(col,3,gl.FLOAT,false,0,0);
  const projection=perspective(58*Math.PI/180,width/Math.max(1,height),.1,100);
  const view=viewMatrix(yaw,pitch);
  const modelView=view;
  // Ship rests ahead of the viewer; yaw naturally rotates the view around its fixed world bearing.
  const translated=new Float32Array(modelView);
  translated[12]+=translated[8]*-13;
  translated[13]+=translated[9]*-13;
  translated[14]+=translated[10]*-13;
  const mvp=multiply(projection,translated);
  gl.uniformMatrix4fv(mvpLoc,false,mvp);
  gl.drawArrays(gl.TRIANGLES,0,mesh.positions.length/3);
 }};
}
