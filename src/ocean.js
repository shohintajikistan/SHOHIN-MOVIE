const vertex = `
attribute vec2 position;

float shipMask(vec2 uv,float horizon,float lookX){
 float bearing=0.0;
 float delta=atan(sin(bearing-lookX),cos(bearing-lookX));
 float sx=.5+delta/1.8;
 float sy=horizon-.018;
 vec2 q=vec2((uv.x-sx)*8.0,(uv.y-sy)*8.0);
 float edge=.012;
 // Long, raised wooden hull with a tapered bow and stern.
 float halfWidth=mix(.58,.43,clamp((-q.y-.12)/.42,0.0,1.0));
 float hull=step(-.53,q.y)*step(q.y,-.12)*step(abs(q.x),halfWidth);
 float deck=step(abs(q.x),.53)*step(-.15,q.y)*step(q.y,-.045);
 float ship= max(hull,deck);
 // Raised forecastle and sterncastle.
 ship=max(ship,step(abs(q.x+.43),.16)*step(q.y,-.01)*step(-q.y,.20));
 ship=max(ship,step(abs(q.x-.42),.18)*step(q.y,-.01)*step(-q.y,.23));
 // Three masts.
 float m1=step(abs(q.x+.25),.018)*step(-.05,q.y)*step(q.y,1.35);
 float m2=step(abs(q.x+.00),.018)*step(-.05,q.y)*step(q.y,1.55);
 float m3=step(abs(q.x-.27),.018)*step(-.05,q.y)*step(q.y,1.22);
 ship=max(ship,max(m1,max(m2,m3)));
 // Cream canvas sails, triangular profiles.
 float sail1=step(q.y,.10)*step(.10,q.y)*step(q.y,1.10)*step(abs(q.x+.52*(q.y-.10)),.02);
 sail1=step(q.y,.10)*step(1.10,q.y)*step(abs(q.x+.25),.52*(q.y-.10)+.02);
 float sail2=step(q.y,.12)*step(1.28,q.y)*step(abs(q.x),.58*(q.y-.12)+.02);
 float sail3=step(q.y,.10)*step(.98,q.y)*step(abs(q.x-.27),.45*(q.y-.10)+.02);
 float sails=max(sail1,max(sail2,sail3));
 // Sails disappear outside the ship's narrow view cone.
 float visibility=1.0-smoothstep(.10,.20,abs(delta));
 ship*=visibility;
 sails*=visibility;
 // Dark wood hull, warm timber bands and pale sails.
 vec3 wood=vec3(.19,.075,.035);
 float plank=step(.5,fract((q.y+.5)*17.0));
 wood=mix(wood,vec3(.31,.13,.055),plank*.30);
 vec3 color=mix(vec3(.88,.79,.58),wood,ship);
 color=mix(color,vec3(.83,.79,.66),sails);
 float mask=max(ship,sails);
 // Soft waterline shadow beneath the hull.
 float shadow=exp(-abs(q.y+.53)*18.0)*exp(-q.x*q.x*2.0)*visibility;
 vec3 result=mix(vec3(0.0),color,mask);
 result=mix(result,vec3(.015,.035,.045),shadow*.30);
 return result;
}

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
float angleDelta(float a,float b){return atan(sin(a-b),cos(a-b));}

vec3 sky(vec2 uv){
 float y=uv.y;
 vec3 top=vec3(.12,.34,.51),mid=vec3(.48,.69,.78),low=vec3(.88,.78,.64);
 vec3 c=mix(low,mid,smoothstep(0.,.68,y));
 c=mix(c,top,smoothstep(.55,1.,y));

 float rayAngle=(uv.x-.5)*1.8+lookX;
 vec2 cloudUV=vec2(rayAngle*1.7+time*.003,uv.y*5.);
 float cloud=noise(cloudUV)*.62+noise(cloudUV*2.4)*.38;
 float mask=smoothstep(.58,.83,cloud)*smoothstep(.36,.75,y);
 c=mix(c,vec3(.82,.88,.88),mask*.24);

 float sunDelta=angleDelta(0.82,rayAngle);
 float sunX=.5+sunDelta/1.8;
 float d=length(vec2((uv.x-sunX)*1.0,(uv.y-.69-lookY*.10)*1.35));
 float glow=exp(-d*8.);
 float disk=1.-smoothstep(.018,.027,d);
 c+=vec3(.95,.63,.32)*glow*.34+vec3(1.,.91,.72)*disk*.75;
 return c;
}

vec3 sea(vec2 uv){
 float horizon=.535+lookY*.34;
 float depth=max(.002,horizon-uv.y);
 float rayAngle=(uv.x-.5)*1.8+lookX;
 vec2 ray=vec2(sin(rayAngle),cos(rayAngle));
 vec2 p=ray/(depth+.055);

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

 vec3 view=normalize(vec3(ray.x*.55,depth*1.5,ray.y));
 vec3 halfV=normalize(light+view);
 float spec=pow(max(dot(n,halfV),0.),100.);

 float sunDelta=angleDelta(0.82,rayAngle);
 float streak=exp(-pow(sunDelta*13.,2.))*exp(-depth*2.8);
 float glint=pow(max(dot(n,normalize(vec3(-.22,.3,1.))),0.),48.)*streak;
 float chop=noise(p*vec2(2.5,5.)+vec2(time*.35));
 float crest=smoothstep(.27,.53,h+chop*.08)*smoothstep(.015,.13,depth);
 float foam=crest*(.25+.75*noise(p*5.+vec2(time*.7)));
 water=mix(water,vec3(.55,.73,.72),foam*.5);
 water+=vec3(.72,.83,.79)*(spec*.75+glint*.6);
 water+=vec3(.16,.3,.31)*fresnel;
 float sunReflection=exp(-pow(sunDelta*11.,2.))*exp(-depth*1.65);
 water+=vec3(.42,.31,.19)*sunReflection*.18;
 float horizonMist=exp(-depth*22.);
 water=mix(water,vec3(.53,.69,.71),horizonMist*.23);
 return water;
}

void main(){
 vec2 uv=gl_FragCoord.xy/resolution;
 float horizon=.535+lookY*.34;
 vec3 col=uv.y>horizon?sky(uv):sea(uv);\n vec3 ship=shipMask(uv,horizon,lookX);\n float shipVisible=max(ship.r,max(ship.g,ship.b));\n col=mix(col,ship,step(.001,shipVisible));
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
    draw(seconds, width, height, yaw, pitch) {
      gl.useProgram(program);
      gl.uniform2f(resolution, width, height);
      gl.uniform1f(time, seconds);
      gl.uniform1f(lookX, yaw);
      gl.uniform1f(lookY, pitch);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  };
}
