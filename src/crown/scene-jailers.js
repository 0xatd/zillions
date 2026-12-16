const tau=Math.PI*2;
const red='#ff5941', hot='#ffcc76', mint='#78ffce', gold='#ffd36d';

// Work in tiles on the projected floor. This preserves the exact angle
// and width of a chain, including when the player zooms halfway through.
function ground(ctx,view,s) {
  const a=view.project(s.x,s.z), b=view.project(s.x+1,s.z), c=view.project(s.x,s.z+1);
  ctx.save();
  ctx.transform(b.x-a.x,b.y-a.y,c.x-a.x,c.y-a.y,a.x,a.y);
  ctx.lineJoin='round';
}

function circle(ctx,r,tint,width,arc=1) {
  ctx.beginPath();
  ctx.arc(0,0,r,-tau/4,tau*(arc-.25));
  ctx.strokeStyle=tint;
  ctx.lineWidth=width;
  ctx.stroke();
}

function dart(ctx,x,y,sign,tint) {
  ctx.beginPath();
  ctx.moveTo(x-.38,y);
  ctx.lineTo(x,y+.41*sign);
  ctx.lineTo(x+.38,y);
  ctx.lineTo(x,y+.16*sign);
  ctx.closePath();
  ctx.fillStyle=tint;
  ctx.fill();
}

function lane(ctx,s,f,impact) {
  const {length,width}=s;
  ctx.rotate(Math.atan2(s.dz,s.dx));
  ctx.fillStyle=impact?'#ff802673':'#e1282839';
  ctx.fillRect(0,-width,length,width*2);
  ctx.lineWidth=.12;
  ctx.strokeStyle=impact?hot:red;
  ctx.strokeRect(0,-width,length,width*2);
  const y=width*(1-f);
  for (const sign of [-1,1]) {
    ctx.fillStyle='#ff443424';
    ctx.fillRect(0,sign*y,length,sign*(width-y));
    ctx.fillStyle=impact?'#fff4be':hot;
    ctx.fillRect(0,sign*y-.031,length,impact?.36:.062);
    if (!impact) for(let x=1;x<length;x+=2.7) dart(ctx,x,sign*(width-.58),sign,hot);
  }
  // Interlocking links foreshadow the trajectory of the actual strike.
  ctx.strokeStyle=impact?'#fff6cb':'#ff9b668e';
  ctx.lineWidth=impact?.14:.075;
  for(let i=0;i<16;i++) {
    ctx.beginPath();
    ctx.ellipse(.65+i*1.11,0,.68,i%2?.145:.32,0,0,tau);
    ctx.stroke();
  }
}

function bell(ctx,s,f,impact) {
  const {inner,outer}=s;
  const r=outer+(inner-outer)*f;
  const stain=ctx.createRadialGradient(0,0,inner,0,0,outer);
  stain.addColorStop(0,impact?'#ffbc4788':'#ff3e3557');
  stain.addColorStop(.5,'#e025262b');
  stain.addColorStop(1,'#ff392d55');
  ctx.fillStyle=stain;
  ctx.beginPath();
  ctx.arc(0,0,outer,0,tau);
  ctx.arc(0,0,inner,0,tau,true);
  ctx.fill();
  circle(ctx,outer,red,.1);
  circle(ctx,r,hot,impact?.27:.071);
  circle(ctx,inner,mint,.125);
  if(impact)return;
  ctx.fillStyle='#42efa623';
  ctx.fill();
  circle(ctx,inner-.29,mint+'88',.044);
  for(let i=0;i<16;i++) {
    ctx.rotate(tau/16);
    dart(ctx,0,inner+.71,-1,mint);
  }
}

function danger(ctx,view,s,f,impact=false) {
  ground(ctx,view,s);
  if(impact)ctx.globalAlpha=1-f;
  const progress=impact?1-f*.28:f;
  if (s.kind==='chain') lane(ctx,s,progress,impact);
  else bell(ctx,s,progress,impact);
  ctx.restore();
}

export function jailerMarks(ctx,view,g,active,now,calm) {
  for(const u of g.units) {
    if(!u.hp || !u.jailer || u.hidden)continue;
    const s=u.strike;
    if(s)danger(ctx,view,s,Math.min(1,(now-s.start)/(s.until-s.start)));
    if(u.openUntil>now) {
      ground(ctx,view,u);
      circle(ctx,1.9,'#271125',.21);
      circle(ctx,1.9,gold,.145,(u.openUntil-now)/2.5);
      ctx.fillStyle='#ffcd5d32';
      ctx.fill();
      for(let i=0;i<4;i++) {
        ctx.rotate(tau/4);
        dart(ctx,0,2.36,-1,gold);
      }
      ctx.restore();
    }
  }
  for(const e of active) {
    if(e.concealed)continue;
    const age=now-e.t;
    if(e.type==='slam' && age<.32 && !calm) danger(ctx,view,e.shape,age/.32,true);
    if((e.type!=='shatter' && e.type!=='nova') || age>=.58)continue;
    const f=age/.58;
    ground(ctx,view,e);
    ctx.globalAlpha=1-f;
    const r=e.r*(calm?1:1-(1-f)**4);
    circle(ctx,r,e.type==='nova'?mint:gold,.13);
    circle(ctx,r*.94,mint,.055);
    if(!calm)for(let i=0;i<20;i++) {
      ctx.rotate(tau/20);
      dart(ctx,0,r*(.78+.18*Math.cos(23*i)),1,i%2?mint:gold);
    }
    ctx.restore();
  }
}
