import { createOcean } from "./ocean.js";

const canvas = document.querySelector("#ocean");
const loading = document.querySelector("#loading");
const error = document.querySelector("#error");
const gl = canvas.getContext("webgl", {
  alpha: false, antialias: false, depth: false, stencil: false,
  powerPreference: "high-performance", premultipliedAlpha: false
});
if (!gl) {
  loading.hidden = true;
  error.hidden = false;
} else {
  const ocean = createOcean(gl);
  let width = 0, height = 0, dpr = 1;
  let pointerX = 0, targetX = 0, pointerY = 0, targetY = 0;
  let dragging = false, lastX = 0, lastY = 0;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.35);
    width = Math.max(1, Math.floor(innerWidth * dpr));
    height = Math.max(1, Math.floor(innerHeight * dpr));
    canvas.width = width; canvas.height = height;
    gl.viewport(0, 0, width, height);
  };
  addEventListener("resize", resize, { passive: true });
  canvas.addEventListener("pointerdown", e => {
    dragging = true; lastX = e.clientX; lastY = e.clientY;
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener("pointermove", e => {
    if (!dragging) return;
    targetX = Math.max(-1, Math.min(1, targetX + (e.clientX - lastX) / innerWidth * 1.5));
    targetY = Math.max(-.18, Math.min(.18, targetY + (e.clientY - lastY) / innerHeight * .55));
    lastX = e.clientX; lastY = e.clientY;
  });
  const stop = () => dragging = false;
  canvas.addEventListener("pointerup", stop);
  canvas.addEventListener("pointercancel", stop);
  resize();
  const start = performance.now();
  function frame(now) {
    pointerX += (targetX - pointerX) * .035;
    pointerY += (targetY - pointerY) * .035;
    ocean.draw((now - start) / 1000, width, height, pointerX, pointerY);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  setTimeout(() => loading.classList.add("hide"), 650);
  setTimeout(() => loading.remove(), 1300);
}