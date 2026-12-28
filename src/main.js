import { createOcean } from "./ocean.js";

const canvas = document.querySelector("#ocean");
const loading = document.querySelector("#loading");
const error = document.querySelector("#error");

const isMobile = matchMedia("(pointer: coarse)").matches || innerWidth < 760;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const targetFPS = reducedMotion ? 24 : (isMobile ? 30 : 60);
const frameInterval = 1000 / targetFPS;

const contextOptions = {
  alpha: false,
  antialias: false,
  depth: false,
  stencil: false,
  powerPreference: "low-power",
  preserveDrawingBuffer: false
};

let gl = canvas.getContext("webgl", contextOptions);
if (!gl) gl = canvas.getContext("experimental-webgl", contextOptions);

let ocean = null;
let raf = 0;
let running = false;
let lastFrame = 0;
let sampleStart = 0;
let sampleFrames = 0;
let quality = isMobile ? 0.82 : 1;
let yaw = 0;
let targetYaw = 0;
let pitch = 0;
let targetPitch = 0;
let dragging = false;
let lastX = 0;
let lastY = 0;
let width = 1;
let height = 1;

function showError(message) {
  loading.hidden = true;
  error.hidden = false;
  error.textContent = message;
  error.style.maxWidth = "92vw";
  error.style.padding = "14px";
  error.style.background = "rgba(0,0,0,.78)";
  error.style.textAlign = "center";
  error.style.fontSize = "13px";
}

function resize() {
  if (!gl) return;
  const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1 : 1.25);
  const pixelBudget = isMobile ? 900000 : 2200000;
  const scale = Math.min(dpr * quality, Math.sqrt(pixelBudget / Math.max(1, innerWidth * innerHeight)));
  width = Math.max(1, Math.floor(innerWidth * scale));
  height = Math.max(1, Math.floor(innerHeight * scale));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
    gl.viewport(0, 0, width, height);
  }
}

function initialize() {
  if (!gl || gl.isContextLost()) throw new Error("WebGL context unavailable");
  const nextOcean = createOcean(gl);
  ocean = nextOcean;
  resize();
}

function start() {
  if (!running || raf || !ocean) return;
  lastFrame = 0;
  raf = requestAnimationFrame(frame);
}

function pause() {
  running = false;
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
}

function frame(now) {
  raf = 0;
  if (!running || !ocean || gl.isContextLost()) return;

  if (!lastFrame || now - lastFrame >= frameInterval - 1) {
    const delta = lastFrame ? Math.min(80, now - lastFrame) : frameInterval;
    lastFrame = now;

    // A full screen-width swipe makes one complete 360-degree turn.
    const smoothing = 1 - Math.pow(0.0008, delta / 1000);
    yaw += (targetYaw - yaw) * smoothing;
    pitch += (targetPitch - pitch) * smoothing;

    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    ocean.draw(now * 0.001, width, height, yaw, pitch);
    sampleFrames++;

    if (!sampleStart) sampleStart = now;
    if (now - sampleStart >= 2200) {
      const fps = sampleFrames * 1000 / (now - sampleStart);
      if (isMobile && fps < 25 && quality > 0.58) {
        quality = Math.max(0.58, quality - 0.10);
        resize();
      } else if (isMobile && fps > 29 && quality < 0.88) {
        quality = Math.min(0.88, quality + 0.04);
        resize();
      }
      sampleStart = now;
      sampleFrames = 0;
    }
  }

  raf = requestAnimationFrame(frame);
}

if (!gl) {
  showError("WebGL недоступен. Открой игру в Chrome и включи аппаратное ускорение.");
} else {
  try {
    initialize();
    running = !document.hidden;
    loading.classList.add("hide");
    setTimeout(() => loading.remove(), 500);
    start();
  } catch (err) {
    console.error("Graphics initialization failed:", err);
    showError("ОШИБКА ГРАФИКИ: " + String(err?.message || err).slice(0, 180));
  }

  canvas.addEventListener("pointerdown", event => {
    dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;
    try { canvas.setPointerCapture(event.pointerId); } catch (_) {}
  });

  canvas.addEventListener("pointermove", event => {
    if (!dragging) return;
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    targetYaw += dx / Math.max(1, innerWidth) * Math.PI * 2;
    targetPitch = Math.max(-0.30, Math.min(0.30,
      targetPitch + dy / Math.max(1, innerHeight) * 0.85));
    lastX = event.clientX;
    lastY = event.clientY;
  });

  const stopDrag = () => { dragging = false; };
  canvas.addEventListener("pointerup", stopDrag);
  canvas.addEventListener("pointercancel", stopDrag);
  canvas.addEventListener("lostpointercapture", stopDrag);
  addEventListener("resize", resize, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
    else { running = true; start(); }
  });

  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    pause();
    showError("ГРАФИКА ПЕРЕЗАГРУЖАЕТСЯ…");
  });

  canvas.addEventListener("webglcontextrestored", () => {
    try {
      initialize();
      error.hidden = true;
      running = !document.hidden;
      start();
    } catch (err) {
      showError("ОШИБКА ВОССТАНОВЛЕНИЯ: " + String(err?.message || err).slice(0, 140));
    }
  });
}
