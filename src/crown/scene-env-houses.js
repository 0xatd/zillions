import { Stonework, facing, granite, cut, stone, iron, oak, brass, gold, glass } from '../briarford-heraldry.js';
import { sides, shade, blend } from '../captains/sculpt.js';
import { randomPaint } from './scene-ground.js';
import { cupola, vault } from './scene-env-masonry.js';

const ash=0x39262b, char=0x201c28, slate=0x244157;
const blaze=shade(0xfe823e,2.53);

// Tiled pitched roof. An exposed bay leaves a ragged gap between the
// courses, through which the glowing floor and blackened rafters show.
function roof(a,rand,w,d,y,rise,paint,breach) {
  for(const s of sides) {
    const broken=s===1 && breach;
    const deck=(u,v,offset,c)=>[u,y+v*rise+offset,s*d*(1-v),c];
    a.patch(char,[[deck(-w,-.03,-.091),deck(w,-.03,-.091)],
      [deck(-w,1,-.091),deck(w,1,-.091)]]);
    for(let i=0;i<10;i++) {
      const left=w*(i/5-1),right=left+w*.2-.006;
      const burnt=broken&&Math.abs((left+right)/2-breach.x)<.85;
      const start=burnt ? .024+rand()*.48 : 0;
      const end=burnt ? .9+rand()*.17 : 1.08;
      for(let k=0;k<6;k++) {
        const v=k/6,next=(k+1)/6;
        if(burnt&&v>=start&&next<=end)continue;
        const c=burnt&&next>=start-.25 ? shade(ash,.85+rand()*.43) : shade(paint,.72+rand()*.51);
        const lo=v-.045-rand()*.033;
        a.patch(c,[
          [deck(left,lo-.007,-.046,char),deck(right,lo-.007,-.046,char)],
          [deck(left,lo,.038,c),deck(right,lo,.038,shade(c,1.32))],
          [deck(left,next,.003,c),deck(right,next,.003,shade(c,.81))],
        ]);
      }
    }
    for(let i=0;i<7;i++) {
      const x=w*(i/3-1);
      const hit=broken&&Math.abs(x-breach.x)<.8;
      const c=hit?char:oak;
      a.tube(c,[[x,y-.186,s*d*1.092,.09],[x,y+.031,s*d*.875,.089],
        [x,y+rise+(hit?.22*rand():-.056),hit?-.126:.004,.067]],4,{flat:true});
    }
  }
  for(const s of sides) {
    const end=breach?breach.x+s*.366:0;
    const x=(s*(w+.072)+end)/2, width=Math.abs(s*(w+.072)-end);
    a.block(ash,x,y+rise-.046,0,width,.147,.19);
    a.block(brass,x,y+rise+.072,0,width,.052,.152);
  }
  for(const s of sides) {
    const x=s*(w-.029);
    a.triangle(stone,[x,y,d],[x,y,-d],[x,y+rise,0]);
    a.drum(x,0,[[y+rise,.087,brass],[y+rise+.186,.079,gold],[y+rise+.393,.016,brass]],5);
  }
}

function dormer(a,x,z,y,w,height) {
  const eave=y+height*.633;
  const apex=y+height;
  const wall=facing(x,z);
  a.block(cut,x,y,z-.314,w,height*.676,.652);
  a.triangle(stone,wall(-w*.5,eave,.016),wall(w*.5,eave,.016),wall(0,apex,.016));
  a.window(wall,y+.096,w*.543,height*.62);
  for(const s of sides) {
    const row=(v,c)=>[wall(s*w*.674,eave-.06,v,c),wall(s*w*.415,eave+.139,v,c),wall(0,apex+.132,v,c)];
    a.patch(slate,[row(-.79,slate),row(.082,0x476780),row(.143,brass)]);
    a.tube(oak,[[x+s*w*.484,y,z+.091,.062],[x+s*w*.484,eave,z+.091,.056],[x,apex+.082,z+.091,.05]],4);
  }
}

function gable(a,x,z,y,w,paint) {
  const at=facing(x,z),peak=y+1.462;
  a.triangle(stone,at(-w,y-.242,.04),at(w,y-.242,.04),at(0,peak,.04));
  a.window(at,y-.163,w*.638,1.043);
  a.tube(oak,[[x-w,y-.12,z+.082,.071],[x+w,y-.12,z+.082,.071]],4);
  for(const s of sides) {
    const course=(v,c)=>[at(s*w*1.126,y-.313,v,c),at(s*w*.724,y+.076,v,c),
      at(s*w*.419,y+.71,v,c),at(0,peak+.132,v,c)];
    a.patch(paint,[course(-1.481,paint),course(-.026,shade(paint,1.31)),course(.13,oak),course(.223,gold)]);
    a.tube(oak,[[x+s*w*.472,y-.368,z+.083,.056],[x+s*w*.447,y+.719,z+.087,.056]],4);
    a.tube(oak,[[x+s*w*.741,y+.043,z+.103,.062],[x+s*w*.27,y+.111,z+.114,.036]],4);
  }
  a.drum(x,z+.155,[[peak,.126,brass],[peak+.18,.106,gold],[peak+.433,.033,brass]],5);
}

function stair(a,x,z,y,paint,round) {
  a.drum(x,z,[[.031,.654,granite],[.317,.684,cut],[.561,.56,stone],
    [y-.742,.532,granite],[y-.661,.602,brass],[y-.571,.582,cut],[y+.41,.531,stone],
    [y+.617,.736,cut],[y+.694,.721,brass]]);
  for(let i=-2;i<=2;i++)a.window(facing(x,z,i*Math.PI/4,.58),y-.444,.334,.824);
  if(round)cupola(a,x,z,y+.686,.746);
  else a.drum(x,z,[[y+.689,.731,slate],[y+.741,.764,paint],[y+1.068,.49,paint],
    [y+1.114,.534,slate],[y+1.214,.473,paint],[y+1.535,.318,slate],
    [y+2.084,.071,paint],[y+2.144,.127,gold],[y+2.542,.018,brass]]);
}

function porch(a,z,width,y,cloth) {
  for(const s of sides) {
    const x=s*width;
    a.drum(x,z+.24,[[-.09,.153,granite],[.271,.124,cut],[.324,.084,oak],
      [y-.19,.081,oak],[y,.146,brass]],6);
  }
  for(let i=-3;i<=3;i++) {
    const c=i%2?cloth:0xc6b98f;
    const row=(v,h,f)=>[[width*(i-.5)/3.3,y+h,z+v,shade(c,f)],
      [width*(i+.5)/3.3,y+h,z+v,shade(c,f)]];
    a.patch(c,[row(-.037,.254,1.28),row(.306,-.041,1),row(.426,-.148,.731)]);
    a.triangle(c,[width*(i-.5)/3.3,y-.147,z+.426],[width*(i+.5)/3.3,y-.147,z+.426],
      [width*i/3.3,y-.308,z+.436]);
  }
}

function stack(a,x,z,h) {
  a.course(x,z,.221,.25,.054,[[h-2.104,0,granite],[h-.514,0,stone],[h-.478,.047,brass],
    [h-.43,.041,granite],[h-.222,0,stone],[h-.162,.071,cut],[h,.07,granite],[h+.012,-.085,char]]);
  for(const s of sides)a.drum(x+s*.143,z,[[h,.104,oak],[h+.238,.11,ash],[h+.317,.134,granite],[h+.348,.082,char]],6);
}

// The masonry, stairs and canopy follow the actual blocked lot. A fire
// illuminates the breached roof, while undamaged houses keep their lamps.
export function tenement(b,light,burning) {
  const a=new Stonework(),rand=randomPaint(b.id*379+811);
  const w=b.w*.5-.131,d=b.d*.5-.164;
  const side=b.x<40?1:-1;
  const style=(Math.floor(b.z/2)+(side>0?3:0))%4;
  const tall=style===1||style===3;
  const h=(tall?3.318:2.812)+rand()*.239;
  const rise=tall?1.587:1.836;
  const tiles=[0x325866,0x7f4841,0x2c475d,0x515668][style];
  const silk=style%2 ? 0x873a3c:0x255756;
  const breach=burning&&(b.z===44 || style===1 || style===2)?{x:side*(style%2?.483:-.533)}:null;
  a.course(0,0,w,d,.084,[[-.161,.082,iron],[.352,.081,granite],[.475,.029,stone],
    [1.67,0,cut],[1.811,.093,oak],[1.927,.111,brass],[h-.184,.043,stone],
    [h-.11,.167,oak],[h,.185,breach?char:cut]]);
  for(const s of sides) {
    const x=s*(w-.098);
    for(let j=0;j<3;j++)a.window(facing(x,(j-1)*d*.611,s*Math.PI/2,.147),1.978,.356,h-2.274);
    for(let j=0;j<2;j++) {
      const u=s*(.447+.774*j);
      a.window(facing(u,d+.067),2.037,.476,h-2.234);
      if(tall)a.block(oak,u+.329*s,1.886,d+.129,.093,h-1.932,.114);
    }
    a.block(oak,x,.344,d+.022,.171,h-.39,.172);
    if(style!==1) {
      a.window(facing(.66*s*w,d+.035),.572,.532,.914);
      a.tube(oak,[[x,.658,d+.087,.067],[x*.483,1.797,d+.087,.07]],4);
    }
  }
  a.block(ash,0,.151,d+.047,.901,1.406,.071);
  vault(a,0,d+.084,1.24,.448,.346,.136,.076,granite,cut,7);
  for(let i=0;i<3;i++)a.block(stone,0,i*.081,d+.198-.087*i,1.239-.099*i,.096,.354);
  if(style%2)porch(a,d,.996,1.805,silk);
  if(style===1)for(const s of sides) {
    a.block(ash,s*1.156,.447,d+.097,.769,1.109,.068);
    a.block(glass,s*1.156,.572,d+.14,.678,.683,.054);
    vault(a,s*1.156,d+.144,1.241,.371,.317,.131,.091,granite,cut,7);
  }
  roof(a,rand,w+.145,d+.058,h,rise,tiles,breach);
  if(style===1||style===3)gable(a,-side*.768,d+.201,h,.896,tiles);
  else dormer(a,-side*1.094,d+.094,h-.271,.761,1.166);
  if(style===0)dormer(a,side*.94,d+.094,h-.227,.683,1.063);
  if(style===2||style===3)stair(a,side*(w-.356),d-.332,h+.701,tiles,style===2);
  if(style!==2)stack(a,-side*(w-.53),-.635,h+rise+.311);
  if(breach) {
    const x=breach.x;
    for(let i=-2;i<=2;i++) {
      const u=x+i*.306,y=h+.437+rand()*.396;
      a.rock(rand,u,y,.576,.346,.226,.441,i%2 ? brass:blaze);
      a.tube(i%2?char:blend(ash,brass,.37),[[u,h+.143,.963,.093],[u-.267,y+.872,.274,.071],
        [u-.047,y+1.19+rand()*.682,-.351,.066]],4);
    }
    light(x,.724,h+rise*.46,1.584,true);
    light(x+.427*side,.262,h+rise*.913,.893,true);
    if(style===1)light(-side*1.36,-.571,h+rise*.832,1.3,true);
  } else {
    a.drum(-.729,d+.201,[[1.013,.156,iron],[1.293,.129,glass],[1.344,.147,brass]],6);
    light(-.729,d+.201,1.341,.389);
  }
  return a.finish('tenement');
}
