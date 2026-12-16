import * as T from 'three';
import { Stonework, gold, glass } from '../briarford-heraldry.js';
import { sides } from '../captains/sculpt.js';

const ink=0x1c102e,fang=0xffedae,fur=0x553050,mane=0xa1443f,ginger=0xf88533;
const sea=0x006887,fin=0x30efcf,reef=0xec1650,scale=0xb12728,belly=0xff9134;

// Each limb is a separate pivot at the shoulder or wing root. All three
// animals face +Z and use the same timing as their damage and telegraphs.
function piece(parent,name,x,y,z,paint) {
  const a=new Stonework();
  paint(a);
  const mesh=a.finish(name);
  mesh.position.set(x,y,z);
  parent.add(mesh);
  return mesh;
}

function ape(root) {
  const torso=piece(root,'Russet mane',0,0,0,a=>{
    a.oval(fur,0,1.6,-.27,1.18,1.38,1);
    a.oval(mane,0,2.18,0,1.52,1.2,1.12);
    for(const s of sides) {
      a.oval(fur,s*.54,.73,-.61,.54,.77,.65);
      a.oval(ink,s*.57,.25,-.37,.55,.29,.74);
      for(let i=0;i<4;i++)a.tube(i%2?ginger:mane,[[s*(.42+.24*i),2.66,.34,.43],
        [s*(.21+.42*i),3.96-.21*i,-.44,.008]],5);
    }
  });
  piece(torso,'Ivory tusks',0,2.34,.93,a=>{
    a.oval(ink,0,0,0,.94,.91,.77);
    a.oval(0xcb6861,0,-.32,.6,.692,.54,.43);
    a.oval(ink,0,-.51,.91,.58,.23,.17);
    a.oval(fur,0,-.09,1,.33,.18,.11);
    for(const s of sides) {
      a.oval(glass,s*.36,.2,.713,.164,.114,.111);
      a.tube(ginger,[[0,.26,.86,.16],[s*.6,.48,.56,.24],[s*1.13,.64,.31,.02]]);
      a.tube(fang,[[s*.49,-.67,1,.14],[s*.6,-.16,1.12,.04]]);
    }
  });
  const arms=sides.map(s=>piece(torso,'Knuckles',1.24*s,2.24,0,a=>{
    a.oval(mane,s*.04,-.06,0,.84,.79,.82);
    a.tube(fur,[[0,0,0,.62],[s*.43,-.86,.12,.57],[s*.42,-1.45,.54,.77]]);
    a.oval(ink,s*.4,-1.72,.76,.76,.62,.68);
    for(let i=-1;i<=1;i++)a.oval(fur,.42*s+i*.36,-1.91,1.15,.22,.41,.32);
    a.tube(gold,[[s*.44,-.91,.1,.66],[s*.43,-1.1,.21,.77]]);
  }));
  return ({step,lunge,cast,breath})=>{
    torso.position.y=.1*Math.abs(step)+.08*breath+.23*cast;
    torso.rotation.x=.26*lunge-.28*cast;
    torso.rotation.y=.21*step;
    arms.forEach((arm,i)=>arm.rotation.x=-2.31*cast-.83*lunge+.46*sides[i]*step);
  };
}

function brine(root) {
  const head=piece(root,'Coral crown',0,0,0,a=>{
    a.oval(sea,0,1.77,0,.77,.95,.69);
    a.oval(0x1ab5bf,0,2.13,0,.92,.77,.82);
    for(const s of sides) {
      a.oval(ink,s*.43,2.21,.63,.36,.28,.21);
      a.oval(glass,s*.43,2.21,.79,.207,.144,.116);
      for(let i=0;i<3;i++) {
        a.facet(reef,[[s*.21,2.13,-.61],[s*(.47+.47*i),3.66-i*.49,-.47],[s*.58,1.61,-.51]],
          [s*.65,2.44,-.26,belly]);
        a.tube(fin,[[s*(.11+i*.18),1.86,.71,.15],[s*(.13+.25*i),1.28,.9,.11],[s*(.13+.31*i),1.21-.23*(2-i),1.19,.01]]);
      }
    }
  });
  const tails=Array.from({length:6},(_,i)=>{
    const leg=piece(head,'Undertow',0,1.17,0,a=>{
      a.tube(i%2?sea:0x11b2ae,[[0,0,0,.39],[.56,-.51,.19,.28],[.93,-.94,.37,.22],[1.33,-.9,.47,.11],[1.5,-.6,.53,.01]]);
    });
    leg.rotation.y=i*Math.PI/3;
    return leg;
  });
  return ({time,step,cast,lunge,breath})=>{
    head.position.y=.11+.12*breath+.34*cast;
    head.rotation.x=lunge*.33;
    tails.forEach((part,i)=>part.rotation.z=.24*Math.sin(time*5+i)+.24*step+.76*cast);
  };
}

function wyvern(root) {
  const body=piece(root,'Cinderwing',0,0,0,a=>{
    a.tube(scale,[[0,.51,-3.3,.04],[.38,.25,-1.97,.28],[0,.08,-.62,.66],[0,.36,.38,.94],[0,1.25,.94,.61]]);
    a.tube(belly,[[0,0,.52,.57],[0,.44,1.01,.53],[0,1.16,1.29,.47]]);
    for(let i=0;i<6;i++)a.tube(ink,[[0,.64,-2+i*.5,.29],[0,1.36+.17*i,-2.33+i*.5,.01]]);
    for(const s of sides)a.tube(ink,[[.48*s,0,0,.32],[.64*s,-.9,-.5,.17],[s*.61,-1.19,.04,.05]]);
  });
  const head=piece(body,'Furnace jaws',0,1.44,1.24,a=>{
    a.oval(scale,0,0,0,.81,.67,1);
    a.oval(ink,0,-.22,.61,.66,.22,.86);
    a.oval(belly,0,0,.74,.63,.23,.83);
    for(const s of sides) {
      a.tube(fang,[[s*.51,.33,-.11,.279],[s*.84,.78,-.51,.18],[s*.87,1.32,-1.19,.015]]);
      a.oval(glass,s*.45,.23,.69,.24,.14,.17);
      a.tube(fang,[[s*.41,-.09,1.17,.12],[s*.43,-.57,1.27,.01]]);
    }
  });
  const wings=sides.map(s=>piece(body,'Sail',s*.53,.46,0,a=>{
    const elbow=[s*2.19,1.56,.5];
    a.tube(scale,[[0,0,0,.41],[...elbow,.27],[s*4.68,1.23,-.17,.02]]);
    let last=[0,0,-1.33];
    for(let i=0;i<4;i++) {
      const tip=[s*(1.14+i*1.18),.03+i*.32,-2.91+.37*i+.19*i*i];
      a.facet(i%2?scale:reef,[[0,0,0],last,tip,elbow],[s*(1.15+i*.72),.84,-1.1,belly]);
      a.tube(ink,[[...elbow,.14],[...tip,.018]]);
      last=tip;
    }
  }));
  return ({time,cast,lunge})=>{
    const beat=Math.sin(time*4.91);
    body.position.y=2.39-.28*beat+.5*cast;
    head.rotation.x=.57*lunge-.41*cast;
    wings.forEach((wing,i)=>wing.rotation.z=sides[i]*(beat*.48+.23*cast));
  };
}

export function wildlife(kind) {
  const node=new T.Group();
  const pose=({brute:ape,mage:brine,boss:wyvern})[kind](node);
  return {node,height:{brute:3.96,mage:3.82,boss:5.8}[kind],strideLength:3.2,pose(q) {
    const time=q.reduced?0:q.time+q.offset;
    pose({time,step:q.reduced?0:q.move*Math.sin(q.phase*6.283),
      lunge:q.recovery-q.charge*.4,breath:Math.sin(time*3.16),cast:q.cast?1.2-q.cast:0});
  }};
}
