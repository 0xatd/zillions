import { ease, figure, guide, reach } from './rig.js';
import { joint, mix, sides } from './sculpt.js';
import { cloak, gem, gloves, sleeves, tunic, sun, silver } from './tailor.js';
import { tabard } from './regalia.js';
import { courtBlade, leafShield, tassets } from './armory.js';
import { pellFace } from './highmere-faces.js';
import { gold, greaves } from './highmere-regalia.js';
import { rubyPlate } from './highmere-robes.js';

const pearl=0xc7c2ff, metalBlue=0x534265, iron=0x301936, crimson=0xd8003b;

function captain(rig) {
  const {head,paint,livery,before}=rig;
  pellFace(rig);
  head.position.set(0,.888,.04);
  head.scale.multiplyScalar(.913);
  for(const s of sides) {
    rubyPlate(rig,s,s>0);
    // Preserve the team-colored visor gleam on the uncovered face.
    const eye=head.getObjectByName(s>0?'eye_l':'eye_r');
    const glint=joint(eye,s>0?'visor_l':'visor_r');
    paint(glint).light.tube(livery.gem,[
      [-s*.061,-.006,.032,.006],[0,.011,.049,.015],[s*.069,.027,.027,.004],
    ],4);
    before.push(q=>{
      const lit=.73+.073*q.breath+.25*q.wind+.496*q.spell+.394*q.surge;
      glint.scale.y=lit*(1-.999*q.down);
      glint.position.z=-.051*ease(.23,.71,q.down);
    });
  }
}

function mantle(rig) {
  const {paint,body,livery}=rig;
  const {cloth,metal}=paint(body);
  const embroidery=({metal},p)=>{
    for(const s of sides) {
      const at=(u,t,w)=>[...p(u*s,t,.009),w];
      metal.tube(gold,[at(.421,.406,.012),at(.527,.514,.023),at(.449,.651,.021),
        at(.292,.726,.022),at(0,.827,.014)],5);
      for(let i=0;i<3;i++){
        const t=.68-.091*i;
        metal.tube(gold,[at(.01,t,.008),at(.166,t-.082,.045),at(.31,t-.093,.004)],4);
      }
    }
    metal.tube(sun,[[...p(0,.83,.029),.011],[...p(0,.637,.043),.024],[...p(0,.32,.033),.005]],4);
  };
  const cape=cloak(rig,{fabric:crimson,border:gold,width:.59,length:1.171,split:.018,ornament:embroidery});
  cloth.stack(crimson,[
    [.392,.339,.232,.01,0,livery.lining],[.471,.406,.302,.01,0,gold],
    [.509,.433,.299,.008],[.556,.428,.286,-.023],
    [.605,.356,.264,-.021,0,livery.lining],
  ],12,{warp(p,a,i){p[1]-=.077*Math.cos(a)+.031*Math.sin(a*2);}});
  for(const s of sides) {
    metal.tube(gold,[
      [s*.019,.097,.213,.011],[s*.091,.149,.221,.014],
      [s*.169,.201,.194,.018],[s*.25,.296,.169,.023],[s*.241,.398,.199,.039],
    ],5);
  }
  gem(metal,gold,-.083,.402,.307,.087,.122,.053);
  gem(paint(body).light,livery.gem,-.083,.401,.346,.042,.064,.037);
  return cape;
}

// A brief kneel behind the painted shield, then an open salute. Let the
// edge settle a beat after the shoulders come up.
function guardSalute({body,head,pelvis,left,right}, {triumph:t,breath}) {
  const bow=ease(0,.291,t)*ease(.621,.29,t);
  const rise=ease(.312,.691,t);
  const settle=ease(.669,.964,t);
  pelvis.position.y-=.131*bow;
  body.position.y=pelvis.position.y;
  body.rotation.x+=.21*bow-.096*rise;
  body.rotation.y+=.39*bow+.132*rise;
  head.rotation.x+=.274*bow+.043*settle;
  head.rotation.y-=.221*bow;
  guide(left.hand,ease(0,.29,t),.171+.446*rise,1.214+.022*breath-.113*rise,
    .678-.195*rise,-.144-.093*rise,-.189+.567*rise,-.097);
  guide(right.hand,ease(.032,.282,t),-.636-.077*rise,1.017+.651*rise-.102*settle+.014*breath,
    .459-.22*rise,.996-1.104*rise+.254*settle,-.317+.258*rise,.61-.142*rise-.17*settle);
}

function brace(rig,cape) {
  const {body,head,pelvis,left,right,before}=rig;
  before.push(q=>{
    const {step,walk,spell,skill,breath,hurt,surge,follow}=q;
    const rush=skill==='bastion'?spell:0;
    const circle=skill==='iron_circle'?spell:0;
    const stand=spell-rush-circle;
    const plant=circle*ease(.065,.345,1-q.cast);
    const call=stand*surge;
    // Load over the rear foot before turning. The point crosses the
    // mark on release, then follows through low while the shield opens.
    const turn=ease(.413,.982,q.charge);
    const draw=ease(0,.49,q.charge)*(1-turn)*q.weight;
    const impact=Math.max(q.hold,turn*q.weight);
    const carry=ease(.862,.534,q.recovery)*ease(.059,.463,q.recovery)*q.weight;
    const intent=Math.min(1,draw+Math.max(impact,carry)+spell);
    const block=hurt*(1-intent);
    const run=step*(1-intent);
    const stride=.32*walk*(1-intent)+.68*Math.cos(q.phase*Math.PI*2-.17)*run;
    cape.rotation.x+=(.104*draw+.126*carry)*(1-step)-.126*step*spell;
    cape.rotation.y+=.143*draw-.173*carry;
    pelvis.position.y-=.094*draw+.112*plant+.127*rush-.023*stand+.081*follow+.03*impact+.081*block;
    pelvis.position.x+=(-.068*draw+.071*impact+.044*follow)*(1-step);
    pelvis.rotation.y+=(-.31*draw+.326*impact+.104*follow)*(1-step);
    body.position.copy(pelvis.position);
    body.position.z+=.093*impact-.052*draw+.036*follow+.059*rush+.034*plant+.031*rush*surge;
    body.rotation.y*=1-.83*intent;
    body.rotation.y+=-.236-.579*draw+.864*impact+.186*carry-.188*rush+.116*stand-.084*plant+.167*block;
    body.rotation.z*=(1-.633*hurt)*(1-.627*intent);
    body.rotation.x+=.049+.104*hurt+.13*step-.182*draw+.205*impact+.258*rush-.123*stand+.087*plant
      -.267*step*intent+.084*follow+.112*block+.105*hurt*draw;
    body.rotation.z+=.119*draw-.151*impact-.056*step+.072*plant-.078*follow;
    head.rotation.y-=.779*body.rotation.y;
    head.rotation.x-=.128+.048*hurt+.186*rush+.127*stand+.106*step-.193*step*intent-.039*plant;

    // Open both arms to call Last Stand. Bastion leads with the shield.
    // For Iron Circle its lower point meets the floor as his knees bend.
    left.elbow.set(.87,-.74,-.31);
    const guard=1.067-.074*stride+.023*breath+.122*draw-.043*impact-.118*rush
      +.136*stand+.121*(circle-plant)+.107*call+.188*block+.079*run;
    reach(left.hand,
      .497+.081*stride+.206*impact-.348*rush+.24*stand-.256*circle-.17*draw-.241*block-.057*run,
      mix(guard,.717,plant),
      .49-.061*stride+.141*draw-.223*impact+.233*rush+.126*rush*surge-.104*stand+.067*circle
        +.105*block+.046*run-.084*carry,
      -.103+.122*stride+.299*rush-.157*stand+.238*impact+.274*circle-.103*block,
      .323+.559*impact-.411*rush+.427*stand-.429*circle-.283*draw-.359*block,
      .079*stride-.191*stand);
    right.elbow.set(-.84,-.739+.547*draw,-.706);
    reach(right.hand,
      -.566-.087*stride-.056*draw+.36*impact+.127*follow-.166*stand-.054*rush+.063*circle+.108*carry,
      1.013+.068*stride+.022*breath+.483*draw+.107*impact+.237*stand-.048*rush
        +.481*circle-.081*follow-.037*hurt+.154*call-.032*carry,
      .427+.064*stride-.384*draw+.388*impact-.097*stand-.133*rush-.033*circle-.113*block+.067*carry,
      .217+.194*stride-.377*draw+1.247*impact+.277*follow+.621*rush-.363*stand-.262*circle
        +.187*run+.245*carry-.157*call,
      -.223+.291*draw+.271*impact+.231*stand+.467*carry,
      .454+.364*draw-.74*impact+.389*stand+.301*rush-.352*circle-.106*follow-.306*carry-.281*call);
    if(q.triumph) guardSalute(rig,q);
  });
}

// Try to stay up on the rim for one beat before it falls aside.
function kneel({body,head,pelvis,left,right},down) {
  const brace=ease(.048,.299,down)*ease(.678,.414,down);
  pelvis.position.x+=.092*brace;
  body.position.x=pelvis.position.x;
  body.rotation.y-=.283*brace;
  body.rotation.x+=.116*brace;
  head.rotation.x+=.225*brace;
  right.foot.position.z-=.217*brace;
  guide(left.hand,brace,.271,.717,.582,.171,-.106,0);
  guide(right.hand,brace,-.68,.833,.431,.334,-.096,.693);
}

export function sentinel(foe) {
  const rig=figure('turtle',foe,{hip:.844,shoulder:.502,span:.352,neck:.797,stance:.184,
    upper:.382,fore:.376,thigh:.381,shin:.391,ankle:.132,scale:1.073,step:.423});
  rig.collapse=kneel;
  greaves(rig,metalBlue,gold,1.089);
  sleeves(rig,{shirt:iron,bracer:metalBlue,trim:gold,width:1.104,armor:true});
  gloves(rig,{palm:iron,fingers:pearl,width:1.09,armored:true});
  tunic(rig,{shirt:metalBlue,hem:iron,sash:0x513446,edge:gold,plate:true,width:1.108,length:.16});
  tassets(rig,metalBlue,gold);
  tabard(rig,{panel:rig.livery.lining,edge:gold,width:.132,length:.449});
  const cape=mantle(rig);
  captain(rig);
  courtBlade(rig,{length:.814,edge:silver,steel:metalBlue});
  leafShield(rig);
  brace(rig,cape);
  return rig.finish();
}
