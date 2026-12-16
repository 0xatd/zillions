import { Group } from 'three';
import { joint, shade, sides, TAU, workshop } from '../captains/sculpt.js';

// Highmere's missing alarm bell. It drifts above its own clapper and
// draws the two chimes up beside it just before it strikes the floor.
export function ringer() {
  const node=new Group();
  node.name='ringer';
  const {paint,bind}=workshop(node);
  const body=joint(node,'bell');
  const clapper=joint(body,'clapper');
  const {cloth,metal,light}=paint(body);
  const gold=0xffab29, edge=0xffdf76, amber=0x924117, iron=0x291749;
  const dark=0x110929, purple=0x612db2, iris=0x9c56ff, spark=shade(0x5cffff,1.86);
  const band=(y,r,c)=>[y,r,r,0,0,c];
  metal.stack(amber,[band(-.97,1.12,amber),band(-.924,1.22,gold),band(-.82,1.26,edge),
    band(-.767,1.22,amber),band(-.68,1.077,gold),band(-.6,1.038,amber),
    band(-.532,1.03,gold),band(-.437,.914,edge)],16);
  cloth.stack(purple,[band(-.465,.94,iron),band(-.24,.861,purple),band(.57,.756,iron),
    band(.754,.78,iris),band(.9,.61,purple),band(1.062,.244,iron)],16,{flat:true});
  metal.stack(gold,[band(.57,.759,amber),band(.619,.842,gold),band(.708,.847,edge),
    band(.811,.693,amber),band(.93,.467,gold),band(1.016,.284,edge)],16);
  // Inset eye framed in gold. A second eye on the back reads from the exit.
  for(const s of sides) {
    const diamond=(r,z,c)=>[[0,.058-.646*r,s*(z+.067)],[.618*r,.147,s*(z-.09)],
      [0,.129+.711*r,s*(z-.059)],[-.618*r,.147,s*(z-.09)]].map(v=>[...v,c]);
    metal.facet(gold,diamond(1.06,.919,gold),[0,.112,s*1.021,edge]);
    cloth.facet(dark,diamond(.864,1.014,dark),[0,.118,s*1.097,iron]);
    light.oval(spark,0,.154,s*1.056,.309,.244,.116,9,5);
    light.oval(dark,0,.151,s*1.17,.063,.216,.032,6,4);
    metal.tube(gold,[[s*.611,.487,.142,.146],[s*.93,.72,.19,.179,.155,amber],
      [s*1.033,1.028,.145,.099,.084,edge],[s*.897,1.372,.093,.009]],6);
  }
  for(let i=0;i<10;i++) {
    const a=i*TAU/10;
    const at=(r,y,t=0)=>[r*Math.sin(a+t),y,r*Math.cos(a+t)];
    light.facet(0x72fedc,[at(1.22,-.89),at(1.205,-.786,.058),at(1.092,-.636),
      at(1.205,-.786,-.058)],at(1.275,-.777));
  }
  metal.tube(gold,Array.from({length:15},(_,i)=>{
    const a=i*TAU/14;
    return [.301*Math.sin(a),1.267+.323*Math.cos(a),0,.086,.095,i%2?edge:gold];
  }),6,{axis:[0,0,1]});
  paint(clapper).metal.stack(amber,[band(-1.551,.07,gold),band(-1.401,.268,edge),
    band(-1.244,.301,gold),band(-1.123,.139,amber),band(-.828,.096,gold)],8);
  const chimes=[];
  for(const s of sides) {
    const arm=joint(body,'bell-yoke',s*.568,.488,0);
    const chime=joint(arm,'chime',s*.898,.311,.026);
    paint(arm).metal.tube(amber,[[0,0,0,.097],[s*.359,.046,0,.185,.177,gold],
      [s*.766,.326,0,.126,.124,iron],[s*1.008,.298,0,.084,.067,edge]],6);
    const bell=paint(chime);
    for(let i=0;i<4;i++) {
      bell.metal.tube(gold,Array.from({length:9},(_,k)=>{
        const a=k*TAU/8, x=.092*Math.cos(a);
        return [i%2?x:0,-.113-i*.202+.141*Math.sin(a),i%2?0:x,.03];
      }),4);
    }
    bell.metal.stack(gold,[band(-1.365,.349,edge),band(-1.297,.336,gold),
      band(-1.23,.264,amber),band(-.842,.19,gold),band(-.776,.062,edge)],10);
    bell.light.oval(spark,0,-1.411,0,.109,.161,.116,6,4);
    chimes.push({s,arm,chime});
  }
  const bake=bind();
  function pose({time=0,move=0,charge=0,recovery=0,hit=0,cast=0,down=0,reduced=false}={}) {
    const damp=reduced?.18:1, wave=Math.sin(time*3.3)*damp;
    const raise=Math.sin(Math.PI*cast)*damp, slam=Math.max(charge,recovery)*damp;
    body.position.y=2.066+.137*wave+.557*raise-.359*slam-1.04*down;
    body.rotation.set(-.31+.24*move-.221*raise+.393*slam-.14*hit,.151*wave,.12*wave-down);
    clapper.rotation.x=.37*wave+.54*raise-.698*slam;
    for(const {s,arm,chime} of chimes) {
      arm.rotation.z=s*(.092*wave+.947*raise-.454*slam);
      chime.rotation.set(.464*wave+.428*move,0,s*(.159+.342*wave-.14*raise+.368*slam));
    }
    bake();
  }
  return {node,pose,height:4.08,strideLength:2.2};
}
