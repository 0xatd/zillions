import { ease, figure, reach } from './rig.js';
import { joint, shade, sides } from './sculpt.js';
import { face, lock, shout } from './faces.js';
import { feather } from './feathers.js';
import { boots, cloak, gem, gloves, sleeves, tunic, gold, brass, sun, ink, steel, silver, slate } from './tailor.js';
import { collar, spaulders, tabard } from './regalia.js';
import { greaves, tassets } from './armory.js';
import { brace } from './haft.js';
import { star } from './inlays.js';

const alder=0x136342, pine=0x0d3a37, honey=0xd18429, wheat=0xffca59, dark=0x6b3421;
const mail=0xb3b2ad, visor=0x696981, electrum=0xffdb68, light=0xffef96;
const vane=[0xb85a13,gold,sun];

function winghelm(rig) {
  const {head,paint,before}=rig;
  face(rig,{skin:0xe19c73,iris:0x458493,brow:dark,arch:.155,square:.871,
    nose:1.035,bridge:.907,lipWidth:1.049,mouth:0x864637,gentle:.19,age:0,smile:-.004});
  shout(rig,'warcry');
  const {cloth,metal}=paint(head);
  cloth.stack(honey,[[-.211,.191,.139,-.092],[-.047,.239,.168,-.068],
    [.107,.247,.176,-.051],[.191,.189,.186,-.026]],10);
  metal.stack(mail,[
    [.022,.26,.256,0,0,brass],[.041,.284,.269,0,0,gold],
    [.086,.294,.281,0,0,brass],[.179,.289,.286],[.258,.254,.257],
    [.321,.176,.177],[.354,.047,.045,0,0,gold],
  ],14,{warp(p,a,i,j){
    const v=Math.cos(a);
    p[1]+=v*(i<4?.087:.035)-(i<4?.064:.022)*Math.max(0,v)**8+.039*Math.sin(a)**2;
    if(i>2)p[3]=shade(p[3],j%2?1:.739);
  }});
  metal.tube(electrum,[[0,.077,.281,.011],[0,.169,.297,.016],[0,.269,.264,.018],
    [0,.331,.184,.019],[0,.368,.058,.017],[0,.328,-.129,.019],
    [0,.231,-.267,.017],[0,.139,-.284,.016],[0,.054,-.269,.011]],5);
  for(const s of sides){
    metal.tube(gold,[[0,.067,.271,.011],[s*.091,.134,.268,.016],
      [s*.193,.138,.213,.019],[s*.281,.107,.094,.021],[s*.276,.058,-.087,.017]],5);
    metal.tube(electrum,[[0,.074,.269,.014],[s*.046,.229,.269,.021],
      [s*.107,.286,.219,.016],[s*.149,.311,.138,.012],[s*.131,.339,.083,.006]],5);
    lock(cloth,wheat,[[s*.063,.083,.196,.031],[s*.133,.117,.19,.041],
      [s*.216,.061,.129,.067],[s*.255,.023,.131,.048],[s*.257,-.064,.172,.021],[s*.201,-.113,.182,.004]]);
    lock(cloth,honey,[[s*.224,.053,.072,.064],[s*.229,-.027,.088,.049],
      [s*.249,-.063,.076,.029],[s*.208,-.129,.129,.004]]);
    const curls=joint(head,s>0?'curls_l':'curls_r',s*.124,.04,-.105);
    for(let j=0;j<4;j++) {
      const x=.177*Math.sin(1.274+j*.77),z=.131*Math.cos(j*.89)-.097;
      lock(paint(curls).cloth,j%2?honey:wheat,[
        [s*x*.489,.048,z*.33,.068],[s*x*.678,-.064,z*.58,.091],
        [s*(x*.749-.043),-.116,z+.018,.076],[s*x*.811,-.22,z,.082],
        [s*x,-.262,z-.01,.046],[s*(x+.033),-.271,z-.053,.004],
      ]);
    }
    before.push(q=>curls.rotation.x=.059*q.breath+.476*q.step+.213*q.wind-.128*q.strike);
    const crest=joint(head,s>0?'eagle_l':'eagle_r',s*.251,.082,.031,0,s*.089,.043*s);
    const wing=paint(crest);
    for(let i=0;i<7;i++) {
      const u=i/6;
      feather(wing.metal,vane,[s*.031,.019,-.037],
        [s*(.291+.09*Math.sin(4.031*u)),.451-.55*u,-.16-.195*u],.083,[s*.143,.34,1],.529,-s*.248);
    }
    gem(wing.metal,gold,s*.013,.033,.028,.079,.11,.063);
    gem(wing.metal,brass,s*.025,.043,.064,.047,.076,.046);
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
  gloves(rig,{palm:ink,fingers:mail,cuff:gold,armored:true});
  tabard(rig,{panel:livery.lining,width:.124,length:.521});
  cloak(rig,{fabric:alder,border:gold,width:.613,length:1.361,lift:.134,split:.039,ornament:heraldry});
  spaulders(rig,{plate:mail,border:gold,liner:visor,width:1.076,layers:2,point:.111});
  collar(rig,{center:mail,edge:brass,inlay:alder,width:.381,height:.674});
  const {metal,light}=paint(body);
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
    mallet.scale.setScalar(.001+(skill==='storm_hammer'?ease(.998,.831,cast)*ease(.491,.612,cast):0));
  });
  right.rest={x:-1.555,y:.94,z:.103,height:.183,width:.794,depth:-.591};
}

function cleave(rig){
  const {body,pelvis,head,right,left,before}=rig;
  const support=brace(rig,.249);
  before.push(q=>{
    const {wind,strike,loose,walk,step,breath,spell,surge,skill}=q;
    const thrower=skill==='storm_hammer'?spell:0;
    const shout=skill==='warcry'?spell:0;
    const power=skill==='gods_strength'?spell:0;
    const free=thrower+shout;
    const hammer=thrower*surge;
    body.position.y-=.054*wind+.093*strike-.053*power;
    pelvis.position.y=body.position.y;
    body.rotation.y+=.129-.817*wind+.428*strike+.219*loose-.54*hammer;
    body.rotation.x+=.061-.207*wind+.113*strike-.139*shout-.196*power;
    head.rotation.y-=.864*body.rotation.y;
    head.rotation.x-=.079-.152*strike-.071*shout;
    right.elbow.set(-.96,-.573+.248*wind,-.241);
    left.elbow.set(1.106,-.693+.181*strike,.364);
    reach(right.hand,
      -.204-.271*wind+.187*strike+.433*loose-.341*free+.031*walk,
      1.106+.027*breath+.127*wind+.098*strike+.071*loose-.137*free+.179*power-.078*walk,
      .591-.189*wind+.219*strike-.091*loose-.231*free+.062*power+.033*step,
      .342+.684*wind+1.304*strike+.433*loose+.048*walk-.314*power,
      -.183-.831*wind+.284*strike+1.058*loose-.154*free-.111*walk,
      .618-.191*wind-.557*strike-.368*loose-.274*free-.618*power);
    reach(left.hand,
      .663-.289*hammer-.628*shout,
      1.312+.057*breath+.344*thrower-.269*hammer+.039*shout,
      .247+.471*hammer+.119*shout,
      -.716*thrower+1.818*hammer,-.279*thrower-.627*shout,.447*shout);
    support(free);
  });
}

export function paladin(foe){
  const rig=figure('sven',foe,{hip:.937,span:.333,neck:.826,shoulder:.495,
    upper:.388,fore:.394,ankle:.123,thigh:.436,shin:.432,scale:1.061});
  winghelm(rig);
  regent(rig);
  dawnblade(rig);
  cleave(rig);
  return rig.finish();
}
