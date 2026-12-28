const vertex = `
attribute vec2 position;
void main(){gl_Position=vec4(position,0.,1.);}
`;

const fragment = `
precision highp float;
uniform vec2 resolution;
uniform float time;
uniform float lookX;
uniform float lookY;

float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
}
float wave(vec2 p,float t){
 float h=0.;
 h+=sin(p.x*1.15+p.y*.62+t*1.05)*.34;
 h+=sin(p.x*2.25-p.y*1.13-t*1.42)*.17;
 h+=sin(p.x*.53+p.y*1.8+t*.68)*.19;
 h+=sin(p.x*4.2+p.y*2.7-t*2.1)*.055;
 h+=sin(p.x*8.5-p.y*5.2+t*2.8)*.018;
 return h;
}
vec3 sky(vec2 uv){
 float y=uv.y;
 vec3 top=vec3(.12,.34,.51),mid=vec3(.48,.69,.78),low=vec3(.88,.78,.64);
 vec3 c=mix(low,mid,smoothstep(0.,.68,y));
 c=mix(c,top,smoothstep(.55,1.,y));
 vec2 cloudUV=vec2(uv.x*3.+time*.003,uv.y*5.);
 float cloud=noise(cloudUV)*.62+noise(cloudUV*2.4)*.38;
 float mask=smoothstep(.58,.83,cloud)*smoothstep(.36,.75,y);
 c=mix(c,vec3(.82,.88,.88),mask*.24);
 vec2 sunPos=vec2(.73+lookX*.08,.69+lookY*.08);
 float d=length((uv-sunPos)*vec2(1.,1.35));
 float glow=exp(-d*8.);
 float disk=1.-smoothstep(.018,.027,d);
 c+=vec3(.95,.63,.32)*glow*.34+vec3(1.,.91,.72)*disk*.75;
 return c;
}
vec3 sea(vec2 uv){
 float horizon=.535+lookY*.20;
 float depth=max(.002,horizon-uv.y);
 float x=(uv.x-.5)*1.8-lookX*.62;
 vec2 p=vec2(x/(depth+.055),1./(depth+.055));
 float h=wave(p,time);
 float e=.018;
 float hx=wave(p+vec2(e,0.),time)-wave(p-vec2(e,0.),time);
 float hz=wave(p+vec2(0.,e),time)-wave(p-vec2(0.,e),time);
 vec3 n=normalize(vec3(-hx*2.5,-hz*2.5,1.));
 vec3 light=normalize(vec3(-.36,.48,.8));
 float diffuse=max(dot(n,light),0.);
 float fresnel=pow(1.-max(n.z,0.),3.);
 float distanceFade=exp(-depth*1.25);
 vec3 deep=vec3(.012,.105,.17),far=vec3(.12,.36,.43);
 vec3 water=mix(deep,far,clamp(distanceFade*.9,0.,1.));
 water+=diffuse*vec3(.055,.13,.15);
 vec3 view=normalize(vec3(x*.55,depth*1.5,1.));
 vec3 halfV=normalize(light+view);
 float spec=pow(max(dot(n,halfV),0.),100.);
 float sunX=.73+lookX*.08;
 float streak=exp(-pow((uv.x-sunX)*24.,2.))*exp(-depth*2.8);
 float glint=pow(max(dot(n,normalize(vec3(-.22,.3,1.))),0.),48.)*streak;
 float chop=noise(p*vec2(2.5,5.)+vec2(time*.35));
 float crest=smoothstep(.27,.53,h+chop*.08)*smoothstep(.015,.13,depth);
 float foam=crest*(.25+.75*noise(p*5.+vec2(time*.7)));
 water=mix(water,vec3(.55,.73,.72),foam*.5);
 water+=vec3(.72,.83,.79)*(spec*.75+glint*.6);
 water+=vec3(.16,.3,.31)*fresnel;
 float sunReflection=exp(-pow((uv.x-sunX)*19.,2.))*exp(-depth*1.65);
 water+=vec3(.42,.31,.19)*sunReflection*.18;
 float horizonMist=exp(-depth*22.);
 water=mix(water,vec3(.53,.69,.71),horizonMist*.23);
 return water;
}
void main(){
 vec2 uv=gl_FragCoord.xy/resolution;
 float horizon=.535+lookY*.20;
 vec3 col=uv.y>horizon?sky(uv):sea(uv);
 float vignette=1.-smoothstep(.18,1.15,length((uv-.5)*vec2(.9,1.)));
 col*=.88+.12*vignette;
 gl_FragColor=vec4(col,1.);
}
`;

export function createOcean(gl) {
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(message || "Shader compile failed");
    }
    return shader;
  };

  const vertexShader = compile(gl.VERTEX_SHADER, vertex);
  const fragmentShader = compile(gl.FRAGMENT_SHADER, fragment);
  const program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(message || "Program link failed");
  }

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
  gl.useProgram(program);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const resolution = gl.getUniformLocation(program, "resolution");
  const time = gl.getUniformLocation(program, "time");
  const lookX = gl.getUniformLocation(program, "lookX");
  const lookY = gl.getUniformLocation(program, "lookY");

  return {
    draw(seconds, width, height, x, y) {
      gl.useProgram(program);
      gl.uniform2f(resolution, width, height);
      gl.uniform1f(time, seconds);
      gl.uniform1f(lookX, x);
      gl.uniform1f(lookY, y);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  };
}
