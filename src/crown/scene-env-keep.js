import { pennant } from '../briarford-pennant.js';
import { Stonework, facing, granite, stone, cut, iron, oak, brass, gold, sun, glass } from '../briarford-heraldry.js';
import { sides, shade, TAU } from '../captains/sculpt.js';
import { cupola, vault } from './scene-env-masonry.js';
import { bronzeBell } from './scene-landmarks.js';

const slate=0x275675,blue=0x183449;
const livery={cloth:0x147c81,shadow:0x133d56};

function gatehouse(a) {
  a.course(0,0,4.036,2.844,.279,[[-.184,.277,iron],[.174,.294,granite],[.497,.128,cut],
    [.581,.109,granite],[1.786,0,stone],[2.043,.13,granite],[2.184,.154,cut],[2.228,.148,brass],[2.333,.061,granite]]);
  const at=facing(0,2.969);
  const door=[at(-1.17,.041,.101),at(1.17,.041,.101)];
  for(let j=0;j<=12;j++) {
    const t=Math.PI*j/12;
    door.push(at(1.17*Math.cos(t),1.227+.939*Math.sin(t),.101));
  }
  a.facet(blue,door,at(0,1.079,.129));
  vault(a,0,3.052,1.233,1.139,.791,.324,.187,granite,cut,13);
  for(let j=-5;j<=5;j++) {
    const x=j*.201,y=1.088+.841*Math.sqrt(1-x*x*.762);
    a.block(j%2?oak:0x4b3433,x,.023,3.129,.186,y,.117);
    a.block(brass,x,.844,3.216,.042,y-.932,.055);
  }
  for(const y of [.476,1.324])a.block(brass,0,y,3.211,2.021,.071,.061);
  a.crest(facing(0,3.31),2.139,.263,.021);
  for(const s of sides) {
    a.course(1.318*s,3.056,.147,.176,.047,[[-.101,.102,granite],[.292,.061,cut],[1.168,0,stone],[1.29,.065,sun]]);
    a.block(stone,s*1.794,.363,3.012,.574,1.456,.117);
    a.window(facing(s*1.79,3.078),.467,.383,1.197);
    for(let i=0;i<6;i++) {
      const x=s*4.024,z=(i-2.5)*.776;
      a.window(facing(x,z,s*Math.PI/2,.137),.673,.413,.954);
      a.block(stone,x,2.316,z,.429,.368,.413);
      a.block(cut,x,2.638,z,.489,.088,.49);
    }
  }
}

function beacon(a,x,z,light) {
  a.drum(x,z,[[-.153,1.227,iron],[.217,1.187,stone],[.356,1.182,cut],
    [.679,1.037,granite],[2.413,.88,stone],[2.504,.918,sun],[2.597,1.004,granite],
    [2.845,1.117,cut],[2.913,1.103,brass],[3.049,1.021,granite]],10);
  for(let i=-2;i<=2;i++) {
    const t=i*TAU/10;
    const wall=facing(x,z,t,.974);
    if(i===0)a.banner(wall,2.526,1.054,1.801,livery);
    else a.window(wall,1.097,.257,.967);
  }
  for(let i=0;i<10;i++) {
    const t=i*TAU/10;
    const u=x+.947*Math.sin(t),v=z+.947*Math.cos(t);
    a.block(stone,u,3.026,v,.416,.46,.294,-t);
    a.block(cut,u,3.404,v,.451,.118,.345,-t);
  }
  a.drum(x,z,[[3.025,.647,iron],[3.224,.515,stone],[3.327,.531,brass],[3.566,.296,iron],
    [3.68,.283,brass],[3.928,.463,iron],[3.996,.462,gold],[4.068,.367,glass]]);
  light(x,z,4.081,1.072);
}

function pinnacle(a,x,z,offset) {
  const y=4.862+offset;
  a.drum(x,z,[[.472,.883,stone],[2.617,.792,cut],[2.818,.694,granite],
    [y-.57,.668,stone],[y-.459,.836,sun],[y-.314,.859,granite],[y-.068,.928,cut],
    [y,.99,brass],[y+.096,1.019,blue],[y+.516,.632,slate],
    [y+.589,.703,blue],[y+.912,.447,slate],[y+.979,.513,blue],[y+1.369,.247,slate],
    [y+1.638,.172,gold],[y+1.821,.173,brass],[y+2.364,.019,sun]]);
  for(let j=-2;j<=2;j++)a.window(facing(x,z,j*TAU/8,.694),2.94,.394,y-3.557);
  for(let i=0;i<8;i++) {
    const t=i*TAU/8;
    const ribs=[[0,1.05],[.474,.735],[.59,.74],[.989,.53],[1.593,.19]];
    a.tube(brass,ribs.map(([h,r])=>[x+r*Math.sin(t),y+h,z+r*Math.cos(t),.031]),4);
  }
}

function hall(a) {
  a.course(0,-.216,2.127,1.71,.176,[[2.278,.291,granite],[2.49,.223,cut],[2.679,.133,stone],[2.783,.093,brass]]);
  a.drum(0,0,[[2.792,1.396,oak],[2.933,1.266,iron],[2.99,1.216,granite],[3,.963,brass]]);
  for(const s of sides) {
    const x=1.691*s;
    for(const z of [1.112,-1.322])a.course(x,z,.244,.293,.103,[[2.611,.266,stone],[2.899,.224,cut],
      [2.981,.088,brass],[4.208,.063,stone],[4.363,.128,cut],[4.456,.167,granite],[5.277,.197,stone]]);
    a.banner(facing(x,1.576),4.411,.663,1.444,livery);
    a.tube(cut,[[s*2.994,2.397,.547,.245],[s*2.493,2.991,.632,.206],
      [s*2.226,4.047,.856,.137],[s*1.963,4.414,1.131,.181]],6,{flat:true});
    a.block(oak,0,4.824,s*1.193,3.446,.214,.156);
  }
  vault(a,0,1.031,4.314,1.387,.867,.33,.463,granite,cut,13);
  a.drum(0,-.046,[[5.177,1.986,stone],[5.27,2.049,cut],[5.337,2.107,brass],[5.416,2.049,iron]],12);
  cupola(a,0,-.046,5.411,1.939);
  bronzeBell(a,3.186,1.539,1.233);
  const ribbon=0x55bc69;
  a.patch(ribbon,[[.079,4.92,1.362,.106],[-.077,4.464,1.581,.132],[.148,4.162,1.884,.146],
    [.193,3.737,2.019,.131],[.351,3.295,2.228,.121],[.617,2.912,2.347,.053]].map(([x,y,z,w])=>
    [[x-w,y,z,shade(ribbon,.637)],[x+w,y+.026,z,shade(ribbon,1.341)]]));
  for(let i=0;i<5;i++)a.block(i%2?stone:cut,0,2.226,2.781-i*.22,2.397-i*.172,.143+i*.091,.276);
}

// Highmere's River Gate occupies the same nine-by-seven keep footprint.
// Its bell and knotted green ribbon are visible from the city approach.
export function riverGate(light) {
  const a=new Stonework();
  gatehouse(a);
  for(const s of sides) {
    beacon(a,s*3.071,2.194,light);
    pinnacle(a,s*3.152,-1.969,s>0?.317:0);
  }
  hall(a);
  a.drum(0,-.046,[[7.318,.127,brass],[8.746,.05,gold],[8.844,.113,sun],[9.099,.012,brass]],6);
  const mesh=a.finish('river-gate');
  const flag=mesh.userData.flag=pennant(0);
  flag.mesh.position.set(0,7.995,-.046);
  flag.mesh.scale.set(1.41,1.07,1.02);
  flag.mesh.castShadow=false;
  flag.mesh.material.color.multiplyScalar(1.32);
  flag.update(0,0,true);
  mesh.add(flag.mesh);
  return mesh;
}
