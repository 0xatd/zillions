import { ease, figure, reach } from './rig.js';
import { joint, shade, sides } from './sculpt.js';
import { face, lock, shout } from './faces.js';
import { feather } from './feathers.js';
import { boots, cloak, gem, gloves, sleeves, tunic, gold, brass, sun, ink, steel, silver, slate } from './tailor.js';
import { collar, spaulders, tabard } from './regalia.js';
import { greaves, tassets } from './armory.js';
import { brace } from './haft.js';

const alder=0x136342, pine=0x0d3a37, honey=0xa85c20, wheat=0xf2b249, dark=0x59331e;
const mail=0xb3b2ad, visor=0x696981, electrum=0xffdb68, light=0xffef96;
const vane=[0xb85a13,gold,sun];

function winghelm(rig) {
  const {head,paint,before}=rig;
  face(rig,{skin:0xd99769,iris:0x467077,brow:dark,arch:.103,square:1.242,
    nose:1.227,bridge:.95,lipWidth:.966,mouth:0x884137,gentle:.37,age:.373,smile:-.008});
  shout(rig,'warcry');
  const {cloth,metal}=paint(head);
  cloth.stack(honey,[[-.211,.191,.139,-.092],[-.047,.239,.168,-.068],
    [.107,.247,.176,-.051],[.191,.189,.186,-.026]],10,{caps:false});
  metal.stack(0xa19492,[
    [.022,.26,.256,0,0,brass],[.041,.284,.269,0,0,gold],
    [.086,.294,.281,0,0,brass],[.179,.289,.286],[.258,.254,.257],
    [.321,.176,.177],[.354,.047,.045,0,0,gold],
  ],14,{warp(p,a,i,j){
    const v=Math.cos(a);
    p[1]+=v*(i<4?.107:.038)-(i<4?.059:.019)*Math.max(0,v)**8+.039*Math.sin(a)**2;
    if(i>2)p[3]=shade(p[3],j%2 ? 1.19 : .694);
  }});
  // Project the engraved ribs onto the actual facets of the dome before
  // building up the raised crest. Keep them flush around both temples.
  const trim=(color,path)=>sides.map(s=>[s,color,path.map(([x,y,w])=>
    [-1,0,1].map(j=>[s*x,y+w*j,metal.depthAt(x*s,y+w*j)+(j===0 ? .017 : .004),j===0 ? color : brass]))]);
  const trimRows=[
    ...trim(electrum,[[0,.097,.015],[.074,.136,.014],[.137,.154,.014],[.199,.15,.015],
      [.242,.133,.018],[.269,.107,.014],[.278,.091,.013]]),
    ...trim(gold,[[.01,.124,.008],[.096,.201,.014],[.162,.221,.018],[.213,.213,.014],
      [.251,.186,.016],[.274,.151,.01]]),
    ...trim(gold,[[.016,.349,.006],[.09,.323,.012],[.16,.296,.012],[.213,.248,.014],
      [.24,.207,.011],[.269,.142,.008]]),
  ];
  for (const [s,color,path] of trimRows) metal.patch(color,path,{flip:s<0});
  metal.tube(electrum,[[0,.078,.281,.011],[0,.169,.297,.016],[0,.269,.264,.018],
    [0,.331,.184,.019],[0,.368,.058,.017],[0,.328,-.129,.019],
    [0,.231,-.267,.017],[0,.139,-.284,.016],[0,.054,-.269,.011]],5);
  for(const s of sides){
    metal.tube(electrum,[[0,.091,.281,.014],[s*.043,.229,.281,.022],
      [s*.087,.293,.235,.018],[s*.143,.321,.139,.008]],5);
    lock(cloth,wheat,[[s*.069,.131,.197,.041],[s*.127,.119,.209,.047],
      [s*.182,.084,.184,.037],[s*.233,.062,.147,.042],
      [s*.299,.048,.105,.034],[s*.367,-.018,.028,.005]]);
    lock(cloth,honey,[[s*.191,.08,.099,.089],[s*.229,.017,.093,.063],
      [s*.257,-.044,.076,.029],[s*.262,-.101,.081,.004]]);
    lock(cloth,0xffce7d,[[s*.144,.111,.167,.027],[s*.178,.052,.173,.025],
      [s*.229,.024,.141,.018],[s*.277,-.039,.111,.004]]);
    const curls=joint(head,s>0?'curls_l':'curls_r',s*.124,.04,-.105);
    for(let j=0;j<4;j++) {
      const x=.163*Math.sin(1.274+j*.77),z=.108*Math.cos(j*.89)-.134;
      lock(paint(curls).cloth,j%2?honey:wheat,[
        [s*x*.489,.048,z*.33,.068],[s*x*.678,-.064,z*.58,.091],
        [s*(x*.749-.037),-.116,z+.018,.076],[s*x*.861,-.22,z,.08],
        [s*x,-.31,z-.01,.037],[s*(x+.033),-.293,z-.057,.004],
      ]);
    }
    lock(paint(curls).cloth,wheat,[[s*.112,-.115,.007,.039],[s*.137,-.152,.033,.036],
      [s*.119,-.181,.046,.027],[s*.157,-.208,.071,.013],[s*.177,-.197,.052,.003]]);
    before.push(q=>curls.rotation.x=.059*q.breath+.476*q.step+.213*q.wind-.128*q.strike);
    const crest=joint(head,s>0?'eagle_l':'eagle_r',s*.251,.082,.031,0,s*.089,.043*s);
    const wing=paint(crest);
    for(let i=0;i<7;i++) {
      const u=i/6;
      feather(wing.metal,vane,[s*.031,.019,-.037],
        [s*(.291+.09*Math.sin(4.031*u)),.451-.55*u,-.16-.195*u],.083,[s*.143,.34,1],.529,-s*.248);
    }
    gem(wing.metal,gold,s*.013,.033,.028,.073,.101,.064,5);
    gem(wing.metal,brass,s*.025,.043,.064,.039,.068,.039,4);
  }
}

function heraldry({metal,cloth},p) {
  const pt=(u,t)=>p(u,t,.026);
  for(const s of sides) {
    for(let i=0;i<4;i++) {
      const t=.177+i*.101;
      const wing=(k,w)=>[-1,0,1].map(j=>{
        const u=s*(.047+k*(.74-.071*i));
        const v=(.457+i*.051)*(1-k)+t*k+j*w;
        return [...p(u,v,.029+(j===0?.017:0)),j===0?sun:gold];
      });
      metal.patch(gold,[wing(0,.006),wing(.19,.031),wing(.41,.041),
        wing(.58,.046),wing(.807,.031),wing(1,.001)]);

    }
    metal.tube(gold,[[...pt(0,.802),.018],[...pt(s*.143,.614),.019],
      [...pt(s*.141,.449),.011]],4);
  }
  const [x,y,z]=pt(0,.504);
  gem(cloth,pine,x,y,z,.082,.201,.061,5);
  gem(metal,electrum,x,y,z-.061,.047,.148,.037,4);
}

function regent(rig){
  const {paint,body,livery}=rig;
  boots(rig,{trousers:slate,upper:mail,toe:mail,shin:visor,cuff:gold,armor:true});
  greaves(rig,mail,gold,visor);
  tassets(rig,visor,gold);
  tunic(rig,{shirt:steel,plate:true,hem:pine,sash:livery.flag,edge:gold,width:1.086});
  sleeves(rig,{shirt:slate,bracer:visor,trim:gold,armor:true,width:1.036});
  gloves(rig,{palm:ink,fingers:mail,cuff:gold,armored:true,
    release:(q,s)=>s>0 && q.skill==='storm_hammer' ? ease(.61,.43,q.cast)*q.spell : 0,
  });
  tabard(rig,{panel:livery.lining,width:.124,length:.521});
  cloak(rig,{fabric:alder,border:gold,width:.613,length:1.361,lift:.134,split:.039,ornament:heraldry});
  spaulders(rig,{plate:mail,border:gold,liner:visor,width:1.076,layers:2,point:.111});
  collar(rig,{center:mail,edge:brass,inlay:alder,width:.381,height:.631});
  const {metal,light,cloth}=paint(body);
  cloth.stack(0xc57a51,[[.546,.172,.159],[.683,.144,.131],[.755,.147,.142]],8,{caps:false});
  for(const s of sides) {
    metal.tube(gold,[[s*.161,.104,.197,.019],[s*.203,.238,.157,.038],
      [s*.184,.316,.219,.027],[s*.087,.393,.263,.016]],5);
    metal.tube(electrum,[[0,.397,.268,.025],[s*.181,.482,.239,.024],
      [s*.296,.517,.177,.039],[s*.383,.504,.017,.008]],5);
  }
  gem(metal,gold,0,.381,.279,.096,.139,.069);
  gem(light,livery.gem,0,.376,.337,.059,.096,.031);
}

function dawnblade(rig) {
  const {paint,right,left,before}=rig;
  const sword=joint(right.hand,'weapon');
  const {cloth,metal}=paint(sword);
  cloth.stack(pine,[[-.459,.044],[-.322,.057],[-.195,.048],[.131,.058],[.199,.069]],7);
  gem(metal,gold,0,-.414,0,.091,.131,.081,7);
  const fuller=joint(sword,'gilded_fuller',0,.211,0);
  const edge=paint(fuller).light;
  for(const s of sides) {
    const station=(y,w,z)=>[-1,-.68,-.21,0,.21,.68,1].map((u,i)=>[
      w*u,y,(1-Math.abs(u))*.064*s+z*s,[silver,steel,visor,gold,visor,steel,silver][i],
    ]);
    metal.patch(mail,[
      station(.172,.083,.005),station(.389,.159,.007),station(.489,.148,.006),
      station(1.008,.132,.005),station(1.201,.098,.004),station(1.489,.004,.002),
    ],{flat:true,flip:s<0});
    metal.tube(gold,[[0,.171,0,.063],[s*.146,.166,0,.056],
      [s*.246,.228,0,.055],[s*.333,.347,0,.011]],6);
    for(let i=0;i<3;i++) {
      feather(metal,vane,[s*.06,.183,.021],[s*(.169+i*.091),.436-i*.056,.004],.058,[0,.183,1]);
    }
    edge.facet(light,[[0,.062,s*.083],[s*.049,.237,s*.069],[0,1.248,s*.071],
      [-s*.049,.237,s*.069]],[0,.462,.084*s,sun]);
  }
  gem(metal,gold,0,.207,0,.124,.186,.089);
  gem(metal,alder,0,.212,.081,.069,.124,.041);
  joint(sword,'socket_muzzle',0,1.438,0);
  const mallet=joint(left.hand,'storm_hammer');
  const bright=paint(mallet);
  bright.light.stack(light,[[0,.029],[.419,.036]],5);
  for(const s of sides){
    bright.metal.tube(gold,[[0,.371,0,.091],[s*.161,.371,0,.096],
      [s*.197,.371,0,.117],[s*.231,.371,0,.109]],5);
    gem(bright.light,sun,s*.152,.373,.081,.063,.072,.044,4);
  }
  gem(bright.light,0xadf4ff,0,.376,.017,.109,.157,.118,5);
  joint(left.hand,'socket_ability',0,.379,.063);
  before.push(q=>{
    const {skill,cast,spell,might}=q;
    fuller.scale.setScalar(might||skill==='gods_strength'&&spell>.42 ? 1 : .001);
    // Let the support hand clear the brim before the hammer forms.
    mallet.scale.setScalar(.001+(skill==='storm_hammer'?ease(.871,.727,cast)*ease(.491,.612,cast):0));
  });
  right.rest={x:-1.555,y:.94,z:.103,height:.183,width:.794,depth:-.591};
}

function cleave(rig){
  const {body,pelvis,head,right,left,before}=rig;
  const support=brace(rig,.249);
  before.push(q=>{
    const {wind,strike,follow,walk,step,breath,spell,skill}=q;
    const thrower=skill==='storm_hammer'?spell:0;
    const shout=skill==='warcry'?spell:0;
    const power=skill==='gods_strength'?spell:0;
    const free=thrower+shout;
    const hammer=thrower*ease(.77,.512,q.cast);
    body.position.y-=.049*wind+.074*strike+.023*follow-.062*power+.041*hammer;
    pelvis.position.y=body.position.y;
    const intent=Math.min(1,wind+strike+follow+spell);
    body.rotation.x*=1-.76*intent;
    body.rotation.z*=1-.72*intent;
    body.rotation.y*=1-.74*intent;
    head.rotation.x+=.121*step*intent;
    body.rotation.y+=.129-.817*wind+.428*strike+.297*follow+.153*thrower-.698*hammer;
    body.rotation.x+=.061-.207*wind+.084*strike-.139*shout-.109*power-.081*thrower+.214*hammer;
    head.rotation.y-=.864*body.rotation.y;
    head.rotation.x-=.111-.128*strike+.101*shout+.113*hammer;
    right.elbow.set(-.96,-.573+.248*wind,-.241);
    left.elbow.set(1.106,-.693+.181*strike-.412*thrower,.567-1.66*thrower+.137*power);
    reach(right.hand,
      -.262-.213*wind+.225*strike+.398*follow-.341*free+.031*walk,
      1.106+.027*breath+.127*wind+.098*strike+.024*follow-.137*free+.226*power-.078*walk*(1-intent),
      .626-.193*wind+.236*strike-.013*follow-.261*free+.128*power+.033*step,
      .342+.684*wind+1.304*strike+.36*follow+.048*walk-.314*power,
      -.183-.831*wind+.284*strike+.821*follow-.154*free-.111*walk,
      .682-.255*wind-.621*strike-.194*follow-.338*free-.682*power);
    reach(left.hand,
      .617-.298*hammer-.573*shout-.036*(thrower-hammer),
      1.248+.057*breath+.36*thrower-.21*hammer+.107*shout,
      .414+.411*hammer-.048*shout,
      -.588*thrower+1.591*hammer-.819*hammer*ease(.495,.329,q.cast),
      -.137*thrower-.627*shout,.447*shout+.325*hammer);
    support(free);
  });
}

export function paladin(foe){
  const rig=figure('sven',foe,{hip:.937,span:.333,neck:.861,shoulder:.495,
    upper:.388,fore:.394,ankle:.123,thigh:.436,shin:.432,scale:1.061});
  winghelm(rig);
  regent(rig);
  dawnblade(rig);
  cleave(rig);
  return rig.finish();
}
