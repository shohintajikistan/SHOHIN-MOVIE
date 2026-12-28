import { createOcean } from "./ocean.js";
import { createShipRenderer } from "./ship3d.js";

const canvas = document.querySelector("#ocean");
const loading = document.querySelector("#loading");
const error = document.querySelector("#error");
const coarsePointer = matchMedia("(pointer: coarse)").matches;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mobile = coarsePointer || innerWidth < 760;
const targetFPS = reducedMotion ? 20 : (mobile ? 30 : 60);
const frameInterval = 1000 / targetFPS;

const contextOptions = {
  alpha: false, antialias: false, depth: true, stencil: false,
  powerPreference: mobile ? "low-power" : "high-performance",
  premultipliedAlpha: false, preserveDrawingBuffer: false
};

let gl = canvas.getContext("webgl", contextOptions);
if (!gl) gl = canvas.getContext("experimental-webgl", contextOptions);

if (!gl) {
  loading.hidden = true;
  error.hidden = false;
} else {
  let ocean, ship;
  let width = 1, height = 1, quality = mobile ? 0.88 : 1;
  let yaw = 0, targetYaw = 0, pitch = 0, targetPitch = 0;
  let dragging = false, lastX = 0, lastY = 0;
  let raf = 0, lastFrame = 0, sampleStart = 0, sampleFrames = 0;
  let lowPerformanceTime = 0, highPerformanceTime = 0;
  let running = !document.hidden;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.1 : 1.35);
    const maxPixels = mobile ? 1450000 : 2600000;
    const scale = Math.min(dpr * quality, Math.sqrt(maxPixels / Math.max(1, innerWidth * innerHeight)));
    width = Math.max(1, Math.floor(innerWidth * scale));
    height = Math.max(1, Math.floor(innerHeight * scale));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
  };

  const initRenderer = () => {
    const nextOcean = createOcean(gl);
    const nextShip = createShipRenderer(gl);
    ocean = nextOcean;
    ship = nextShip;
    resize();
  };

  try { initRenderer(); }
  catch (err) {
    console.error("Ocean initialization failed:", err);
    loading.hidden = true;
    error.hidden = false;
    const detail = err && err.message ? String(err.message) : String(err);
    error.textContent = "ОШИБКА ГРАФИКИ: " + detail.slice(0, 180);
    error.style.maxWidth = "92vw";
    error.style.padding = "14px";
    error.style.background = "rgba(0,0,0,.78)";
    error.style.textAlign = "center";
    error.style.letterSpacing = "normal";
    error.style.fontSize = "13px";
  }

  if (ocean) {
    canvas.addEventListener("pointerdown", event => {
      dragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
      canvas.setPointerCapture?.(event.pointerId);
    }, { passive: true });

    canvas.addEventListener("pointermove", event => {
      if (!dragging) return;
      // One screen-width horizontal drag rotates the camera through a full 360 degrees.
      targetYaw += (event.clientX - lastX) / Math.max(1, innerWidth) * Math.PI * 2;
      targetPitch = Math.max(-0.48, Math.min(0.48,
        targetPitch + (event.clientY - lastY) / Math.max(1, innerHeight) * 1.25));
      lastX = event.clientX;
      lastY = event.clientY;
    }, { passive: true });

    const stopDrag = () => { dragging = false; };
    canvas.addEventListener("pointerup", stopDrag, { passive: true });
    canvas.addEventListener("pointercancel", stopDrag, { passive: true });
    addEventListener("resize", resize, { passive: true });

    const frame = now => {
      raf = 0;
      if (!running) return;

      if (now - lastFrame >= frameInterval - 1) {
        lastFrame = now;
        // Smooth camera movement while keeping yaw unbounded for seamless full turns.
        yaw += (targetYaw - yaw) * 0.12;
        pitch += (targetPitch - pitch) * 0.10;
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        ocean.draw(now / 1000, width, height, yaw, pitch);
        ship.draw(now / 1000, width, height, yaw, pitch);
        sampleFrames++;

        if (!sampleStart) sampleStart = now;
        if (now - sampleStart >= 2500) {
          const fps = sampleFrames * 1000 / (now - sampleStart);
          if (mobile && fps < 25 && quality > 0.68) {
            quality = Math.max(0.68, quality - 0.10);
            resize();
            lowPerformanceTime = 0;
            highPerformanceTime = 0;
          } else if (mobile && fps > 29 && quality < 0.98) {
            highPerformanceTime++;
            if (highPerformanceTime >= 4) {
              quality = Math.min(0.98, quality + 0.05);
              resize();
              highPerformanceTime = 0;
            }
          }
          sampleStart = now;
          sampleFrames = 0;
        }
      }
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (running && !raf) { lastFrame = 0; raf = requestAnimationFrame(frame); }
    };
    const pause = () => {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) pause();
      else { running = true; start(); }
    });

    canvas.addEventListener("webglcontextlost", event => {
      event.preventDefault();
      pause();
      error.hidden = false;
      error.textContent = "ВОССТАНОВЛЕНИЕ ГРАФИКИ…";
    }, false);

    canvas.addEventListener("webglcontextrestored", () => {
      try {
        initRenderer();
        error.hidden = true;
        running = !document.hidden;
        start();
      } catch (err) {
        error.hidden = false;
        error.textContent = "НЕ УДАЛОСЬ ВОССТАНОВИТЬ ГРАФИКУ";
      }
    }, false);

    setTimeout(() => loading.classList.add("hide"), 450);
    setTimeout(() => { if (loading.isConnected) loading.remove(); }, 1000);
    start();
  }
}
