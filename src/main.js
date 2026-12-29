import { createOcean } from "./ocean.js";
import { createFleetRenderer } from "./ships.js";

const canvas=document.querySelector("#ocean");
const loading=document.querySelector("#loading");
const error=document.querySelector("#error");
const isMobile=matchMedia("(pointer: coarse)").matches||innerWidth<760;
const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)").matches;
const targetFPS=reducedMotion?24:(isMobile?30:60);
const frameInterval=1000/targetFPS;
let gl=canvas.getContext("webgl",{alpha:false,antialias:false,depth:true,stencil:false,powerPreference:"low-power",preserveDrawingBuffer:false});
if(!gl)gl=canvas.getContext("experimental-webgl");
let ocean=null,fleet=null,raf=0,running=false,lastFrame=0,sampleStart=0,sampleFrames=0;
let quality=isMobile ? 0.78 : 1,yaw=0,targetYaw=0,pitch=0,targetPitch=0,dragging=false,lastX=0,lastY=0,width=1,height=1;

function showError(message){
 loading.hidden=true;error.hidden=false;error.textContent=message;
 error.style.maxWidth="92vw";error.style.padding="14px";error.style.background="rgba(0,0,0,.82)";
 error.style.textAlign="center";error.style.fontSize="13px";
}
function resize(){
 if(!gl)return;
 const dpr=Math.min(devicePixelRatio||1,isMobile?1:1.25);
 const budget=isMobile?820000:2200000;
 const scale=Math.min(dpr*quality,Math.sqrt(budget/Math.max(1,innerWidth*innerHeight)));
 width=Math.max(1,Math.floor(innerWidth*scale));height=Math.max(1,Math.floor(innerHeight*scale));
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height);}
}
function initialize(){
 if(!gl||gl.isContextLost())throw new Error("WebGL недоступен");
 const nextOcean=createOcean(gl),nextFleet=createFleetRenderer(gl);
 ocean=nextOcean;fleet=nextFleet;resize();
}
function start(){if(!running||raf||!ocean||!fleet)return;lastFrame=0;raf=requestAnimationFrame(frame);}
function pause(){running=false;if(raf)cancelAnimationFrame(raf);raf=0;}
function frame(now){
 raf=0;if(!running||!ocean||!fleet||gl.isContextLost())return;
 if(!lastFrame||now-lastFrame>=frameInterval-1){
  const delta=lastFrame?Math.min(80,now-lastFrame):frameInterval;lastFrame=now;
  const smooth=1-Math.pow(.0008,delta/1000);
  yaw+=(targetYaw-yaw)*smooth;pitch+=(targetPitch-pitch)*smooth;
  gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.disable(gl.CULL_FACE);
  ocean.draw(now*.001,width,height,yaw,pitch);
  fleet.draw(yaw,pitch,width,height);
  sampleFrames++;
  if(!sampleStart)sampleStart=now;
  if(now-sampleStart>=2200){
   const fps=sampleFrames*1000/(now-sampleStart);
   if(isMobile&&fps<25&&quality>.56){quality=Math.max(.56,quality-.10);resize();}
   else if(isMobile&&fps>29&&quality<.86){quality=Math.min(.86,quality+.04);resize();}
   sampleStart=now;sampleFrames=0;
  }
 }
 raf=requestAnimationFrame(frame);
}
if(!gl)showError("WebGL недоступен. Открой игру в Chrome с аппаратным ускорением.");
else{
 try{initialize();running=!document.hidden;loading.classList.add("hide");setTimeout(()=>loading.remove(),500);start();}
 catch(err){console.error(err);showError("ОШИБКА ГРАФИКИ: "+String(err?.message||err).slice(0,180));}
 canvas.addEventListener("pointerdown",e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;try{canvas.setPointerCapture(e.pointerId);}catch(_){}});
 canvas.addEventListener("pointermove",e=>{
  if(!dragging)return;
  const dx=e.clientX-lastX,dy=e.clientY-lastY;
  targetYaw+=dx/Math.max(1,innerWidth)*Math.PI*2;
  targetPitch=Math.max(-.28,Math.min(.28,targetPitch+dy/Math.max(1,innerHeight)*.75));
  lastX=e.clientX;lastY=e.clientY;
 });
 const stop=()=>dragging=false;
 canvas.addEventListener("pointerup",stop);canvas.addEventListener("pointercancel",stop);canvas.addEventListener("lostpointercapture",stop);
 addEventListener("resize",resize,{passive:true});
 document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();else{running=true;start();}});
 canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();pause();showError("ГРАФИКА ПЕРЕЗАГРУЖАЕТСЯ…");});
 canvas.addEventListener("webglcontextrestored",()=>{try{initialize();error.hidden=true;running=!document.hidden;start();}catch(err){showError("ОШИБКА ВОССТАНОВЛЕНИЯ: "+String(err?.message||err).slice(0,140));}});
}
