const vertexShaderSource = `
attribute vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const fragmentShaderSource = `
precision mediump float;
uniform vec2 resolution;
uniform float time;
uniform float yaw;
uniform float pitch;

const float PI = 3.14159265359;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float wave(vec2 p, float t) {
  float a = sin(p.x * 1.15 + p.y * 0.62 + t * 0.75) * 0.34;
  float b = sin(p.x * 2.05 - p.y * 1.10 - t * 1.05) * 0.19;
  float c = sin(p.x * 4.0 + p.y * 2.3 + t * 1.55) * 0.055;
  return a + b + c;
}

vec3 sky(vec2 uv, float angle) {
  vec3 low = vec3(0.88, 0.78, 0.65);
  vec3 mid = vec3(0.48, 0.69, 0.78);
  vec3 high = vec3(0.12, 0.34, 0.52);
  vec3 color = mix(low, mid, smoothstep(0.0, 0.68, uv.y));
  color = mix(color, high, smoothstep(0.55, 1.0, uv.y));

  vec2 cloudUV = vec2(angle * 1.35 + time * 0.002, uv.y * 4.0);
  float clouds = noise(cloudUV) * 0.7 + noise(cloudUV * 2.1) * 0.3;
  float cloudMask = smoothstep(0.62, 0.86, clouds) * smoothstep(0.40, 0.78, uv.y);
  color = mix(color, vec3(0.84, 0.89, 0.90), cloudMask * 0.26);

  float sunAngle = atan(sin(0.82 - angle), cos(0.82 - angle));
  float sunX = 0.5 + sunAngle / 1.45;
  float distanceToSun = length(vec2((uv.x - sunX) * 1.1, (uv.y - 0.70 - pitch * 0.08) * 1.35));
  float glow = exp(-distanceToSun * 8.0);
  float disk = 1.0 - smoothstep(0.018, 0.028, distanceToSun);
  color += vec3(0.95, 0.63, 0.32) * glow * 0.32;
  color += vec3(1.0, 0.91, 0.73) * disk * 0.72;
  return color;
}

vec3 sea(vec2 uv, float angle) {
  float horizon = 0.535 + pitch * 0.30;
  float depth = max(0.004, horizon - uv.y);
  vec2 direction = vec2(sin(angle), cos(angle));
  vec2 p = direction / (depth + 0.065);

  float h = wave(p, time);
  float e = 0.012;
  float hx = (wave(p + vec2(e, 0.0), time) - wave(p - vec2(e, 0.0), time)) / (2.0 * e);
  float hz = (wave(p + vec2(0.0, e), time) - wave(p - vec2(0.0, e), time)) / (2.0 * e);
  vec3 normal = normalize(vec3(-hx * 0.20, -hz * 0.20, 1.0));
  vec3 light = normalize(vec3(-0.36, 0.48, 0.80));

  float diffuse = max(dot(normal, light), 0.0);
  float fresnel = pow(1.0 - max(normal.z, 0.0), 3.0);
  float distanceFade = exp(-depth * 1.25);

  vec3 deep = vec3(0.012, 0.105, 0.17);
  vec3 farColor = vec3(0.12, 0.36, 0.43);
  vec3 water = mix(deep, farColor, clamp(distanceFade * 0.9, 0.0, 1.0));
  water += diffuse * vec3(0.055, 0.13, 0.15);

  vec3 viewDirection = normalize(vec3(direction.x * 0.55, depth * 1.5, direction.y));
  vec3 halfVector = normalize(light + viewDirection);
  float specular = pow(max(dot(normal, halfVector), 0.0), 72.0);

  float sunDelta = atan(sin(0.82 - angle), cos(0.82 - angle));
  float sunStreak = exp(-pow(sunDelta * 10.0, 2.0)) * exp(-depth * 2.6);
  float glint = pow(max(dot(normal, normalize(vec3(-0.22, 0.3, 1.0))), 0.0), 36.0) * sunStreak;

  float chop = noise(p * vec2(2.0, 4.0) + vec2(time * 0.25, 0.0));
  float crest = smoothstep(0.27, 0.52, h + chop * 0.07) * smoothstep(0.015, 0.13, depth);
  float foam = crest * (0.25 + 0.75 * noise(p * 4.0 + vec2(time * 0.45)));

  water = mix(water, vec3(0.60, 0.77, 0.77), foam * 0.42);
  water += vec3(0.72, 0.83, 0.80) * (specular * 0.65 + glint * 0.55);
  water += vec3(0.16, 0.30, 0.31) * fresnel;

  float reflection = exp(-pow(sunDelta * 10.0, 2.0)) * exp(-depth * 1.6);
  water += vec3(0.42, 0.31, 0.19) * reflection * 0.16;
  water = mix(water, vec3(0.53, 0.69, 0.71), exp(-depth * 22.0) * 0.22);
  return water;
}

void main() {
  vec2 uv = gl_FragCoord.xy / resolution;
  // A narrow panoramic viewport; yaw wraps seamlessly through all 360 degrees.
  float angle = (uv.x - 0.5) * 1.45 + yaw;
  float horizon = 0.535 + pitch * 0.30;
  vec3 color = uv.y > horizon ? sky(uv, angle) : sea(uv, angle);
  float vignette = 1.0 - smoothstep(0.18, 1.15, length((uv - 0.5) * vec2(0.9, 1.0)));
  color *= 0.88 + 0.12 * vignette;
  gl_FragColor = vec4(color, 1.0);
}
`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Не удалось создать шейдер");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader) || "Ошибка компиляции шейдера";
    gl.deleteShader(shader);
    throw new Error(message);
  }
  return shader;
}

export function createOcean(gl) {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
  let fragment;
  let program;
  let buffer;

  try {
    fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource);
    program = gl.createProgram();
    if (!program) throw new Error("Не удалось создать WebGL program");
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) || "Ошибка связывания шейдеров");
    }

    buffer = gl.createBuffer();
    if (!buffer) throw new Error("Не удалось создать буфер");
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1, 1, -1, -1, 1, 1, 1
    ]), gl.STATIC_DRAW);

    const position = gl.getAttribLocation(program, "position");
    if (position < 0) throw new Error("Атрибут position не найден");

    const uniforms = {
      resolution: gl.getUniformLocation(program, "resolution"),
      time: gl.getUniformLocation(program, "time"),
      yaw: gl.getUniformLocation(program, "yaw"),
      pitch: gl.getUniformLocation(program, "pitch")
    };

    return {
      draw(seconds, width, height, cameraYaw, cameraPitch) {
        gl.useProgram(program);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.enableVertexAttribArray(position);
        gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
        gl.uniform2f(uniforms.resolution, width, height);
        gl.uniform1f(uniforms.time, seconds);
        gl.uniform1f(uniforms.yaw, cameraYaw);
        gl.uniform1f(uniforms.pitch, cameraPitch);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    };
  } catch (error) {
    if (buffer) gl.deleteBuffer(buffer);
    if (program) gl.deleteProgram(program);
    throw error;
  } finally {
    gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
  }
}
