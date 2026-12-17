import * as T from 'three';
import { lens } from './film-optics.js';
import { eyne } from './film-coast.js';
import { seaSet } from './film-ship.js';
import { city, disposeSet, frameSet } from './film-stage.js';
import { prisonSet } from './film-prison.js';

function location(key,id) {
  if(key!=='dawn')return key;
  if(['open','return','reunion'].includes(id))return 'quay';
  if(['boat','refuse','home','helm','sorry','shoal','walk'].includes(id))return 'deck';
  if(['beach','shore','forest','hear'].includes(id))return 'strand';
  return id==='sail'?'sea':'storm';
}

export function projector(canvas,{low=false}={}) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  const camera=new T.PerspectiveCamera(28,2,.05,140);
  const optics=!low&&renderer.capabilities.isWebGL2?lens(renderer,camera):null;
  renderer.shadowMap.enabled=!low;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  let world,show,set,previous;
  function render(film,j,shot,t,u,speech) {
    if(renderer.getContext().isContextLost())throw Error('Lost film context');
    const place=location(film.key,shot.id);
    if(previous!==film||place!==set) {
      if(world)disposeSet(world);
      world=new T.Scene();
      set=place;previous=film;
      const tick=[];
      if(place==='coast')eyne(world,tick,film);
      else if(place==='gate')city(world,tick);
      else if(film.key==='dawn'&&place!=='quay')seaSet(world,tick,place,j);
      else prisonSet(world,tick,film,j);
      show=frameSet(world,camera,tick);
    }
    const height=Math.min(low?540:960,Math.max(1,Math.ceil(canvas.clientWidth*Math.min(low?1:2,devicePixelRatio)/2)));
    if(canvas.width!==height*2||canvas.height!==height)renderer.setSize(height*2,height,false);
    const distance=show(shot,t,u,speech);
    if(optics)optics.draw(world,height*2,height,distance);
    else renderer.render(world,camera);
  }
  function dispose() {
    if(world)disposeSet(world);
    optics?.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return {render,dispose};
}
