import { createOcean } from "./ocean.js";

const canvas = document.querySelector("#ocean");
const loading = document.querySelector("#loading");
const error = document.querySelector("#error");
const coarsePointer = matchMedia("(pointer: coarse)").matches;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mobile = coarsePointer || innerWidth < 760;
const targetFPS = reducedMotion ? 20 : (mobile ? 30 : 60);
const frameInterval = 1000 / targetFPS;

const contextOptions = {
  alpha: false,
  antialias: false,
  depth: false,
  stencil: false,
  powerPreference: mobile ? "low-power" : "high-performance",
  premultipliedAlpha: false,
  preserveDrawingBuffer: false
};

let gl = canvas.getContext("webgl", contextOptions);
if (!gl) gl = canvas.getContext("experimental-webgl", contextOptions);

if (!gl) {
  loading.hidden = true;
  error.hidden = false;
} else {
  let ocean;
  let width = 1, height = 1, quality = mobile ? 0.88 : 1;
  let pointerX = 0, targetX = 0, pointerY = 0, targetY = 0;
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
    ocean = createOcean(gl);
    resize();
  };

  try {
    initRenderer();
  } catch (err) {
    console.error("Ocean initialization failed:", err);
    loading.hidden = true;
    error.hidden = false;
    error.textContent = "ОШИБКА ЗАПУСКА ГРАФИКИ";
  }

  if (ocean) {
    const onPointerDown = event => {
      dragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
      canvas.setPointerCapture?.(event.pointerId);
    };
    const onPointerMove = event => {
      if (!dragging) return;
      targetX = Math.max(-1, Math.min(1, targetX + (event.clientX - lastX) / Math.max(1, innerWidth) * 1.5));
      targetY = Math.max(-.18, Math.min(.18, targetY + (event.clientY - lastY) / Math.max(1, innerHeight) * .55));
      lastX = event.clientX;
      lastY = event.clientY;
    };
    const stopDrag = () => { dragging = false; };

    canvas.addEventListener("pointerdown", onPointerDown, { passive: true });
    canvas.addEventListener("pointermove", onPointerMove, { passive: true });
    canvas.addEventListener("pointerup", stopDrag, { passive: true });
    canvas.addEventListener("pointercancel", stopDrag, { passive: true });
    addEventListener("resize", resize, { passive: true });

    const frame = now => {
      raf = 0;
      if (!running) return;

      if (now - lastFrame >= frameInterval - 1) {
        const delta = lastFrame ? now - lastFrame : frameInterval;
        lastFrame = now;
        pointerX += (targetX - pointerX) * .045;
        pointerY += (targetY - pointerY) * .045;
        ocean.draw(now / 1000, width, height, pointerX, pointerY);
        sampleFrames++;

        if (!sampleStart) sampleStart = now;
        if (now - sampleStart >= 2500) {
          const fps = sampleFrames * 1000 / (now - sampleStart);
          if (mobile && fps < 25 && quality > .68) {
            lowPerformanceTime += 1;
            highPerformanceTime = 0;
            if (lowPerformanceTime >= 1) {
              quality = Math.max(.68, quality - .10);
              resize();
              lowPerformanceTime = 0;
            }
          } else if (mobile && fps > 29 && quality < .98) {
            highPerformanceTime += 1;
            lowPerformanceTime = 0;
            if (highPerformanceTime >= 4) {
              quality = Math.min(.98, quality + .05);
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
      if (running && !raf) {
        lastFrame = 0;
        raf = requestAnimationFrame(frame);
      }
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
