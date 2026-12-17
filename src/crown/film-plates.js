import { companions, artwork } from './chronicle.js';

// Reuse the book's detail shots between character close-ups. Keep the
// name of the sheet with the panel so branches can intercut freely.
const shots={
  city:'gate0', bess:'gate1', promise:'book-12', hold:'watchman0',
  ninth:'gate1', listen:'gate2', order:'book-10', lie:'gate3', fall:'book-18',
  wake:'prison0', keys:'lockup2', free:'chains0', reply:'prison2',
  furnace:'lockup3', memory:'lockup4', coin:'lockup5', fare:'vault0',
  light:'lockup6', water:'vault1', paper:'letter1', ink:'letter0',
  wheel:'sisters0', rill:'cost0', wait:'prison2',
  confess:'sisters1', holdfast:'cost1', lastWord:'chains0',
  chimes:'vault2', echo:'chains4', silence:'chains5', moor:'letter2',
  bridge:'chains6', rear:'prison1', rope:'answer1', ship:'letter2',
  offer:'sisters2', know:'vault3', threat:'door1',
  outside:'door2', truth:'prison3', slide:'door3', knocks:'letter3',
  open:'answer0', return:'book-12', reunion:'sisters3', sail:'wake0',
  hunt:'sea0', boat:'sea1', refuse:'sea2', shoal:'sea1',walk:'sea2',sorry:'sea2',home:'wake1', helm:'wake2',
  break:'sea3', beach:'wake3', shore:'allies3', forest:'eyne2', hear:'mark0',
};
const coast={
  eyne:['answer2',null,'eyne1','answer3'],
  rill:['hearth0','hearth1','hearth2','cost2'],
  eyes:['mark0','mark1','mark2','mark3'],
  idol:'eyne0', door:'hearth3', vow:'cost3', two:'eyne3',
};

export function plate(film,shot,j) {
  let address=film.key==='coast'?coast[shot.id]:shots[shot.id];
  if (Array.isArray(address)) address=address[film.eyes];
  if (shot.id==='rescue' || shot.id==='reckon') address='allies'+companions[j.companion].panel;
  return artwork(address);
}

export function illustration(canvas) {
  const ctx=canvas.getContext('2d',{alpha:false});
  const atlas=new Map();
  async function read(frame) {
    if(!atlas.has(frame.file)) {
      const picture=new Image();
      picture.src=frame.file;
      const timeout=setTimeout(()=>picture.removeAttribute('src'),6000);
      const ready=picture.decode().then(()=>picture).catch(()=>null);
      atlas.set(frame.file,ready.finally(()=>clearTimeout(timeout)));
    }
    const picture=await atlas.get(frame.file);
    if (!picture && frame.grid>1) return read(artwork('watchman0'));
    return {picture,frame};
  }

  // An unmoving illustration is the back plate. Rain, airborne spray and
  // cinders have their own depth, wind, velocity and exposure to the flash.
  function render(film,shot,frame,picture,t,u,still) {
    const w=Math.min(1920,Math.round(canvas.clientWidth*Math.min(2,devicePixelRatio)));
    if(!w)return;
    const h=Math.round(w*.5);
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
    if(!picture){ctx.fillStyle='#080919';ctx.fillRect(0,0,w,h);return;}
    const {grid}=frame;
    const tw=picture.naturalWidth/grid,th=picture.naturalHeight/grid;
    const sw=tw-9,sh=Math.min(th-8,sw*h/w);
    const left=tw*(frame.index%grid)+4.5,top=th*Math.floor(frame.index/grid)+(th-sh)*.42;
    ctx.drawImage(picture,left,top,sw,sh,0,0,w,h);
    if(still)return;
    ctx.save();
    ctx.scale(w/1440,h/720);
    const rain=['hunt','boat','home','refuse','helm','break','hear'].includes(shot.id)
      || (film.key==='coast' && (!film.eyes || ['rill','vow','door'].includes(shot.id)));
    const cinders=film.key==='gate'||film.key==='kiln';
    if(rain && ['hunt','break'].includes(shot.id)){
      const flash=Math.max(0,1-Math.abs(u-.32)*32)+.57*Math.max(0,1-Math.abs(u-.39)*29);
      ctx.fillStyle='rgba(173,205,255,'+.38*flash+')';
      ctx.fillRect(0,0,1440,720);
    }
    for(let i=0;i<(rain?295:63);i++) {
      const depth=.32+.68*(i*71%109)/109;
      const q=((i*47%103)/103+t*depth*(rain?1.24:.169))%1;
      const y=rain?820*q-80:756-809*q;
      const x=(i*623.32+(rain?-y*.34:q*195+21*Math.sin(t*1.4+i))+488)%1540-50;
      if(rain) {
        ctx.strokeStyle='rgba(202,226,255,'+(.17*depth)+')';
        ctx.lineWidth=1.65*depth;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+12*depth,y-35*depth);ctx.stroke();
      } else {
        ctx.globalAlpha=(.48+.29*Math.sin(i*63+t*3))*Math.sin(Math.PI*q);
        ctx.fillStyle=cinders?'#ffb148':film.key==='coast'?'#a9ffd7':'#ffe5ae';
        ctx.beginPath();ctx.arc(x,y,depth*(cinders?3.5:2.34),0,Math.PI*2);ctx.fill();
      }
    }
    ctx.restore();
  }
  return {read,render,dispose(){atlas.clear();}};
}
