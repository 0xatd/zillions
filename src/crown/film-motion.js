import { illustration, plate } from './film-plates.js';
import { leadIn } from './spoken.js';

// Editorial cuts at 24 fps. The score and hand animation share these marks.
// A second "home" or "walk" in another chapter must never load this footage.
const frames={sail:96,hunt:91,boat:95,refuse:74,shoal:77,walk:69,home:140,sorry:66,helm:102,break:90};
const cuts=new Map();
let frame=0;
for(const [name,count] of Object.entries(frames)){
  cuts.set(name,{offset:frame/24,duration:count/24});
  frame+=count;
}
export const reelCut=(film,shot)=>film.key==='dawn'?cuts.get(shot.id):undefined;
export const reelURL=name=>'assets/crown/motion/'+name;
export const clipURL=shot=>reelURL(shot.id+'.mp4');

// RMS drives jaw travel. The changing high-frequency share narrows the
// lips for the consonants. Sampling the decoded line also covers all casts.
export function articulation(take,t) {
  if(!take || t<0 || t>=take.duration)return {open:0,wide:0};
  const data=take.getChannelData(0),rate=take.sampleRate;
  const first=Math.max(1,Math.floor((t-.026)*rate));
  const end=Math.min(data.length,Math.ceil((t+.056)*rate));
  let sum=0,high=0;
  for(let i=first;i<end;i+=2){
    sum+=data[i]**2;
    high+=(data[i]-data[i-1])**2;
  }
  const rms=Math.sqrt(2*sum/Math.max(1,end-first));
  return {open:Math.min(1,Math.max(0,(rms*3.35)**.72-.067)),wide:Math.min(1,1.8*Math.sqrt(high/(sum+.001)))};
}

function filmStrip(shot) {
  const v=document.createElement('video');
  v.muted=true;
  v.playsInline=true;
  v.preload='auto';
  let resolve;
  const ready=new Promise(done=>{resolve=done;});
  const timer=setTimeout(()=>finish(null),6000);
  function finish(result) {
    clearTimeout(timer);
    v.oncanplaythrough=v.onerror=null;
    resolve(result);
  }
  v.oncanplaythrough=()=>finish(v);
  v.onerror=()=>finish(null);
  v.src=clipURL(shot);
  return {ready,dispose(){
    finish(null);
    v.pause();
    v.removeAttribute('src');
    v.load();
  }};
}

// A video seek briefly drops HAVE_CURRENT_DATA. Keep the last decoded
// frame on the canvas during that gap. A broken or stalled clip still
// hands off to the live scene.
export function drawMovie(asset,elapsed,draw) {
  const v=asset.movie;
  if(!v || v.error)return false;
  if(v.seeking || v.readyState<2) {
    return asset.lastFrame!=null && elapsed-asset.lastFrame<.5;
  }
  draw(v,v.videoWidth,v.videoHeight,'movie');
  asset.lastFrame=elapsed;
  if(Math.abs(v.currentTime-elapsed)>.16)v.currentTime=elapsed;
  return true;
}

export function motion(canvas,j,reduced) {
  const still=illustration(canvas),ctx=canvas.getContext('2d');
  const surface=document.createElement('canvas');
  Object.defineProperty(surface,'clientWidth',{get:()=>canvas.clientWidth});
  const cache=new Map();
  let live,loading,active,disposed=false,failed=false;

  function filmFor(shot) {
    if(!cache.has(shot))cache.set(shot,filmStrip(shot));
    return cache.get(shot).ready;
  }
  function stage() {
    if(!loading)loading=import('./film-render.js').then(({projector})=>{
      if(disposed)return;
      const gl=surface.getContext('webgl2',{antialias:true});
      if(!gl)throw Error('WebGL 2 unavailable');
      const info=gl.getExtension('WEBGL_debug_renderer_info');
      const low=info && /swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
      live=projector(surface,{low});
    }).catch(degrade);
    return loading;
  }
  function degrade(error){
    failed=true;
    console.warn('Using story illustrations.',error);
  }
  async function read(film,shot) {
    active=null;
    for(const [key,item] of cache)if(key!==shot){
      item.dispose();
      cache.delete(key);
    }
    const fallback=still.read(plate(film,shot,j));
    const movie=!reduced&&reelCut(film,shot)?await filmFor(shot):null;
    if(!reduced&&!movie&&!disposed)await stage();
    // Load the illustration alongside the moving shot. A failed image
    // request must never hold up a healthy live scene or video.
    const asset={movie};
    if(reduced || (!movie&&failed))asset.plate=await fallback;
    else fallback.then(result=>{asset.plate=result;});
    return asset;
  }
  function preload(film,shot) {
    if(!reduced&&reelCut(film,shot))filmFor(shot);
    else if(!reduced)stage();
    if(reduced||failed)still.read(plate(film,shot,j));
  }
  function pause(value) {
    const video=active?.movie;
    if(!video)return;
    if(value)video.pause();
    else video.play().catch(error=>{
      if(!disposed && active?.movie===video && error.name!=='AbortError'){
        active.movie=null;
        stage();
      }
    });
  }
  function draw(source,w,h,mode) {
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
    ctx.drawImage(source,0,0,w,h);
    canvas.dataset.mode=mode;
  }
  function render(film,shot,asset,t,u,elapsed,take) {
    active=asset;
    if(drawMovie(asset,elapsed,draw))return;
    if(asset.movie)stage();
    if(!reduced&&live&&!failed){
      try{
        live.render(film,j,shot,t,u,articulation(take,elapsed-leadIn(shot)));
        draw(surface,surface.width,surface.height,'stage');
        return;
      }catch(error){degrade(error);}
    }
    const image=asset.plate;
    if(image)still.render(film,shot,image.frame,image.picture,t,u,reduced);
    canvas.dataset.mode='illustration';
  }
  function dispose() {
    disposed=true;
    for(const item of cache.values())item.dispose();
    cache.clear();
    live?.dispose();
    still.dispose();
  }
  return {read,preload,render,pause,dispose};
}
