import { TAU } from '../captains/sculpt.js';

const cap=t=>Math.min(1,Math.max(0,t));
const brass='#ffaf32', ivory='#fff6c2', frost='#91eeff';

// Use the distance between points for the stroke length. Width is always
// in world units so the edge of a cast stays clear as the camera zooms.
export function rangerSpells(ctx,view,disc,glow,spark) {
  const {project}=view;
  function quill(from,to,width,tint,bend=0) {
    const x=to.x-from.x,y=to.y-from.y;
    const length=Math.hypot(x,y)||1;
    const dx=-y/length,dy=x/length;
    const a=from.x+x*.68,b=from.y+y*.68;
    ctx.beginPath();
    ctx.moveTo(from.x,from.y);
    ctx.quadraticCurveTo(a+dx*(bend+width),b+dy*(bend+width),to.x,to.y);
    ctx.quadraticCurveTo(a+dx*(bend-width),b+dy*(bend-width),from.x,from.y);
    ctx.fillStyle=tint;
    ctx.fill();
  }

  function shaft(a,b,width,alpha) {
    ctx.globalAlpha=cap(alpha);
    quill(a,b,width*3.3,'#ff682747');
    quill(a,b,width*1.74,brass);
    quill(a,b,width*.72,ivory);
    const tail={x:a.x*.78+b.x*.22,y:a.y*.78+b.y*.22};
    for(const s of [-1,1])quill(a,tail,width*.67,ivory,s*width*2.42);
    ctx.globalAlpha=1;
    disc(glow,b,width*9,alpha*.74);
  }

  function rain(e,f,p) {
    // Start and end the volley in staggered clusters across the actual
    // thorn field. The luminous tips follow the same arc down to y=0.
    for(let i=0;i<27;i++) {
      const k=cap((f-.051*(i%9))*1.91);
      if(k<=0||k>=1)continue;
      const r=e.r*Math.sqrt((i+.43)/27),a=i*2.4;
      const x=e.x+r*Math.cos(a),z=e.z+r*Math.sin(a);
      const fall=h=>project(x+h*.44,z+.059*h,h);
      const height=6.51*(1-cap(k*1.42)**1.25);
      const point=fall(height);
      const left=cap((1-k)*3.42);
      shaft(fall(height+left*2.17),point,p*.046,left);
      if(height<=0) {
        disc(glow,point,p*.81,left*.82);
        for(let j=0;j<3;j++) {
          const d=(.7-left*.43)*Math.cos(a+2.1*j);
          const tip=project(x+d,z+d*.58,(1-left)*.77);
          quill(point,tip,p*.067,brass);
        }
      }
    }
  }

  function ward(e,f,p) {
    // A climbing spiral of paired leaves opens out to the ward radius.
    const r=e.r*(1-(1-f)**4);
    const vine=(a,d,h)=>project(e.x+d*Math.cos(a),e.z+d*Math.sin(a),h);
    for(let j=0;j<29;j++) {
      const a=TAU*j/29+.24*f;
      const rise=.23+Math.sin(a*5+f*7)*.21;
      const at=vine(a,r,rise);
      const end=vine(a+.24,r,rise+.2);
      ctx.globalAlpha=1-f*f;
      quill(at,end,p*.085,'#99e841',-.21*p);
      const leaf=vine(a+.105,r+.39,rise+.48);
      quill(at,leaf,p*.167,'#d8ff78',p*.11);
      quill(at,leaf,p*.052,'#fff9cd',p*.11);
      ctx.globalAlpha=1;
      disc(spark,at,p*.58,.39*(1-f));
    }
  }

  function flight(e,f,p) {
    const hawk=e.slot===3;
    const dodge=e.type==='dodge';
    const tone=hawk?brass:dodge?'#56abff':frost;
    const a=project(e.fromX,e.fromZ,hawk?1.36:.53);
    const end=project(e.x,e.z,hawk?1.32:.53);
    const dx=end.x-a.x,dy=end.y-a.y;
    const u=cap(f*(hawk?1.82:4.2));
    const tip={x:a.x+u*dx,y:a.y+u*dy};
    const power=1-f;
    const trail=hawk?glow:spark;
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=power;
    quill(a,tip,p*(hawk?.93:.58),tone+'50');
    quill(a,tip,p*.19,ivory);
    for(const side of [-1,1]) {
      const bend=side*(hawk?2.49:1.11)*p*power;
      quill(a,tip,p*.228,tone+'6a',bend);
      quill(a,tip,p*.068,ivory,bend);
      quill(a,tip,p*.053,tone,bend*1.43);
    }
    ctx.globalAlpha=1;
    disc(trail,tip,p*(hawk?2.16:1.4),power);
    const angle=Math.atan2(dy,dx);
    const co=Math.cos(angle)*p,si=Math.sin(angle)*p;
    const point=(x,y)=>({x:tip.x+co*x-si*y,y:tip.y+si*x+co*y});
    // Long primaries fan back behind the beak. Windstep sheds the same
    // feathers in a shorter, cooler wake.
    for(const side of [-1,1])for(let i=0;i<7;i++) {
      const stretch=(i+1)/7;
      const span=side*(hawk?2.27:1.11)*(.42+.58*stretch)*(.8+.2*Math.cos(9*f));
      const x=hawk?-.32-1.62*(1-stretch):(-u*i*.77);
      const from=point(x,span*.35);
      const to=point(x-.94-f,span);
      ctx.globalAlpha=power;
      quill(from,to,.27*p,tone,p*side*.17);
      quill(from,to,.11*p,ivory,p*side*.17);
    }
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='source-over';
  }

  return {
    shaft,
    cast(e,age) {
      const f=cap(age/(e.slot===0?.69:.56));
      if(f>=1)return;
      const p=view.pixels;
      if(e.slot===0)rain(e,f,p);
      else if(e.slot===2)ward(e,f,p);
      else flight(e,f,p);
    },
    shield(pos,r,t) {
      const aura=ctx.createRadialGradient(pos.x,pos.y,r*.69,pos.x,pos.y,r);
      aura.addColorStop(0,'#84ffaa00');
      aura.addColorStop(.8,'#c9ff7654');
      aura.addColorStop(1,'#edffadb5');
      ctx.fillStyle=aura;
      ctx.beginPath();
      ctx.arc(pos.x,pos.y,r,0,TAU);
      ctx.fill();
      for(let i=0;i<6;i++) {
        const a=t*1.39+i*TAU/6;
        const leaf=(q,d)=>({x:pos.x+d*r*Math.cos(q),y:pos.y+d*r*Math.sin(q)});
        quill(leaf(a,.94),leaf(a+.48,1.12),r*.12,i%2?'#dbff94':'#7fe557',r*.13);
      }
    },
  };
}
