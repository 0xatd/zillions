import * as T from 'three';
import { eyne } from './film-coast.js';
import { seaSet } from './film-ship.js';
import { city, disposeSet, frameSet } from './film-stage.js';
import { prisonSet } from './film-prison.js';

function location(key,id) {
  if(key!=='dawn')return key;
  if(['open','return','reunion'].includes(id))return 'quay';
  if(['boat','refuse','home','helm'].includes(id))return 'deck';
  if(['beach','shore','forest','hear'].includes(id))return 'strand';
  return id==='sail'?'sea':'storm';
}

export function projector(canvas) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  const camera=new T.PerspectiveCamera(28,16/7,.05,140);
  let world,show,set,previous;
  function render(film,j,shot,t,u) {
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
    const width=Math.min(1920,Math.ceil(canvas.clientWidth*Math.min(2,devicePixelRatio)));
    if(canvas.width!==width)renderer.setSize(width,Math.round(width*7/16),false);
    show(shot,t,u);
    renderer.render(world,camera);
  }
  function dispose() {
    if(world)disposeSet(world);
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return {render,dispose};
}
