import { fireside, idol, spring, canInvoke, campRadius } from './settlement.js';
import { jailerMarks } from './scene-jailers.js';
import { poseTime, attackPhase } from './scene-timing.js';
import { attention, brackets, cadence, healthBars } from './scene-target.js';
import { rangerSpells } from './scene-spells.js';
import { TAU } from '../captains/sculpt.js';

const cap = t=>Math.min(1,Math.max(0,t));
const mint='#75ffda', gold='#ffd37a', scarlet='#ff674f', ink='#0a1423';
const team = side=>side===0?mint:side===1?scarlet:gold;

// Gates are cut away in 3D when Fen crosses them. Their projected health
// bars must leave the same opening. Keep a damaged gate visible below him.
export function clearGateBar(center,width,base,top,scale,damaged,markerY=-Infinity) {
  if(Math.abs(center.x-base.x)>width*.5+scale || center.y<top.y-12 || center.y>base.y+10)return center;
  return damaged?{x:center.x,y:Math.max(base.y+18,markerY+.81*scale+10)}:null;
}

function softDisc(colors) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=96;
  const ctx=canvas.getContext('2d');
  const grad=ctx.createRadialGradient(48,48,0,48,48,48);
  colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
  ctx.fillStyle=grad;
  ctx.fillRect(0,0,96,96);
  return canvas;
}

// Projected marks and sparks share one transparent overlay. Health bars,
// hit shapes and aim previews stay crisp when resolution scaling is active.
export function fieldPaint(canvas,view,buildings,lights,cast,palette) {
  const layer=document.createElement('canvas');
  layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  layer.setAttribute('aria-hidden','true');
  canvas.after(layer);
  const ctx=layer.getContext('2d');
  const glow=softDisc(['#fffee6','#ffb42daa','#ff57086a','#ff530723','#ff520000']);
  const smoke=softDisc(['#251926ed','#382e40ca','#53475a8c','#6c505800']);
  const spark=softDisc(['#f8fff3','#9fffeea3','#41f8f621','#83fff900']);
  const spells=rangerSpells(ctx,view,disc,glow,spark);
  const active=[], concealed=new Set(), bars=[], strikes=new Map();
  const {project}=view;
  const hits=healthBars();
  let p, w, h, vignette, mark, now=0;
  function size(rect) {
    w=rect.width;
    h=rect.height;
    const ratio=Math.min(devicePixelRatio||1,1.5);
    layer.width=w*ratio;
    layer.height=h*ratio;
    ctx.setTransform(ratio,0,0,ratio,-rect.left*ratio,-rect.top*ratio);
    const radius=Math.hypot(w,h)*.5;
    vignette=ctx.createRadialGradient(w*.5,h*.49,radius*.32,w*.5,h*.5,radius);
    vignette.addColorStop(0,'#100f2200');
    vignette.addColorStop(.78,'#08162642');
    vignette.addColorStop(1,'#051022c6');
  }
  function disc(tex,pt,r,opacity=1) {
    ctx.globalAlpha=cap(opacity);
    ctx.drawImage(tex,pt.x-r,pt.y-r,2*r,2*r);
    ctx.globalAlpha=1;
  }
  function stroke(a,b,color,width) {
    ctx.beginPath();
    ctx.moveTo(a.x,a.y);
    ctx.lineTo(b.x,b.y);
    ctx.lineWidth=width;
    ctx.strokeStyle=color;
    ctx.stroke();
  }
  function ring(pt,r,color,width=1,fill=null,arc=1) {
    if(!(r>0))return;
    ctx.beginPath();
    ctx.ellipse(pt.x,pt.y,r*p,view.tilt*r*p,0,-Math.PI/2,TAU*arc-Math.PI/2);
    if(fill) {
      ctx.fillStyle=fill;
      ctx.fill();
    }
    ctx.lineWidth=width;
    ctx.strokeStyle=color;
    ctx.stroke();
  }
  function marker(pt,rotation) {
    ctx.save();
    ctx.translate(pt.x,pt.y);
    ctx.rotate(rotation);
    ctx.beginPath();
    ctx.moveTo(-9,-8);ctx.lineTo(0,-4);ctx.lineTo(9,-8);ctx.lineTo(0,5);ctx.closePath();
    ctx.strokeStyle=ink;
    ctx.lineWidth=3;
    ctx.stroke();
    ctx.fillStyle=gold;
    ctx.fill();
    ctx.restore();
  }
  function destination(g,t) {
    if(!g.focus)return;
    const subject=g.units.find(u=>Math.abs(u.x-g.focus.x)<.03&&Math.abs(u.z-g.focus.z)<.03);
    if(subject && (!subject.hp || concealed.has(subject.id)))return;
    const pt=project(g.focus.x,g.focus.z);
    const dx=pt.x-w/2,dy=pt.y-h/2;
    const margin=Math.min(h*.285,135);
    const f=Math.min((w*.5-24)/Math.abs(dx),(h*.5-margin)/Math.abs(dy),1);
    if(f<1) {
      marker({x:w*.5+dx*f,y:h*.5+dy*f},Math.atan2(-dx,dy));
      return;
    }
    if(Math.hypot(g.focus.x-g.hero.x,g.focus.z-g.hero.z)<1.3)return;
    if(subject) {
      const actor=cast.living.get(subject.id);
      const v=project(subject.x,subject.z,(actor?.height||1.6)+.25);
      marker({x:v.x,y:v.y-22+3*Math.cos(3*t)},0);
      return;
    }
    const y=pt.y-p*.31+3*Math.cos(3*t);
    if(g.hero.hp>0&&g.structures.some(b=>b.kind==='gate'&&b.x===g.focus.x&&b.z===g.focus.z)) {
      const {x,z,id}=g.hero;
      const base=project(x,z),top=project(x,z,(cast.living.get(id)?.height||3)+.25);
      // When the destination would cover the captain, indicate the arch
      // with a single chevron until he runs underneath it.
      if(Math.abs(pt.x-base.x)<1.8*p&&pt.y+.785*p*view.tilt>top.y-12&&pt.y-.785*p<base.y+8) {
        if(top.y>pt.y-.45*p)marker({x:pt.x,y:Math.min(y-9,top.y-21)},0);
        return;
      }
    }
    ring(pt,.66,gold,2);
    ring(pt,.785,gold+'88',1);
    marker({x:pt.x,y:y-9},0);
  }
  function queueBar(pos,width,ratio,color,heavy,shield=0,priority=0,mode='',unit=null) {
    bars.push({pos,width,ratio,color,heavy,shield,priority,mode,unit});
  }
  function placeBars() {
    // Keep the captain anchored. In a crowd, other bars take the nearest
    // free row above their actor. The busiest packs still need silhouettes.
    bars.sort((a,b)=>b.priority-a.priority);
    for(let i=0;i<bars.length;i++) {
      const item=bars[i];
      item.pos.y=Math.round(item.pos.y);
      const {x,y}=item.pos;
      for(let j=0;j<i;j++) {
        const other=bars[j];
        if(other.skip || Math.abs(x-other.pos.x)>(item.width+other.width)/2+(item.mode||other.mode?15:3))continue;
        const highlighted=item.mode||other.mode||item.unit?.kind==='hero'||other.unit?.kind==='hero';
        const gap=highlighted?16:item.heavy||other.heavy?12:7;
        if(Math.abs(item.pos.y-other.pos.y)<gap) {
          item.pos.y=other.pos.y-gap;
          j=-1;
        }
      }
      if(item.pos.y<y-22 && !item.heavy)item.skip=true;
      else bar(item);
    }
    bars.length=0;
  }
  function bar({pos,width,ratio,color,heavy,shield,mode,unit}) {
    const x=Math.round(pos.x-width/2), y=Math.round(pos.y)-7;
    const bh=heavy?6:3;
    if(heavy){
      ctx.fillStyle=color===scarlet?'#f37552':'#efd48f';
      ctx.fillRect(x-2,y-2,width+4,bh+4);
    }
    ctx.fillStyle='#0a1322eb';
    ctx.fillRect(x-1,y-1,width+2,bh+2);
    ctx.fillStyle=color;
    ctx.fillRect(x,y,Math.ceil(cap(ratio)*width),bh);
    if(heavy) {
      ctx.fillStyle='#fcf3c975';
      ctx.fillRect(x,y,Math.ceil(cap(ratio)*width),1);
      ctx.fillStyle='#1829358a';
      for(let j=1;j<4;j++)ctx.fillRect(x+Math.floor(width*.25*j),y,1,bh);
    }
    brackets(ctx,mode,x,y+bh/2,width);
    if(unit?.kind==='hero')cadence(ctx,unit,now,x,y+bh+3,width);
    if(unit?.side===1)hits.add(unit.id,x,y,width,bh);
    if(shield>0) {
      ctx.fillStyle='#c9f8ff';
      ctx.fillRect(x,y+bh-2,Math.ceil(cap(shield)*width),2);
    }
  }

  function watchfires(t,calm) {
    for(const light of lights) {
      if(light.off||!view.visible(light.x,light.z))continue;
      const pt=project(light.x,light.z,light.y);
      const size=light.size*p;
      const phase=light.x+light.z*4;
      if(light.smoke) {
        for(let j=0;j<9;j++) {
          const f=(t*.27+j*.111+phase)%1;
          const dx=f*f*1.42+f*.24*Math.cos(j*4.3);
          disc(smoke,{x:pt.x-size*dx,y:pt.y-size*(.63+2.89*f)},size*(.41+.86*f),light.opacity*(.21+.71*Math.sin(f*Math.PI))*(1-f*f));
        }
      }
      ctx.globalCompositeOperation='lighter';
      if(!calm&&light.opacity>.27) {
        for(let j=0;j<6;j++) {
          const f=(phase+1.37*j+t*.54)%1;
          ctx.fillStyle=light.ghost?palette.mist+'ba':f<.62?'#ffcc63b0':'#fe573599';
          ctx.fillRect(pt.x+size*f*(.75*Math.cos(j*1.78+t)-.61*f),pt.y-size*(.44+f*2.41),1.39,2.78);
        }
      }
      ctx.globalCompositeOperation='source-over';
    }
  }

  function atmosphere(t,calm) {
    ctx.fillStyle=vignette;
    ctx.fillRect(0,0,w,h);
    if(calm)return;
    if(palette.rain) {
      ctx.beginPath();
      for(let i=0;i<Math.min(600,w*.33);i++) {
        const y=(h*i*.74397+t*(486+127*(i%5)))%(h+40);
        const x=(i*w*.413176-y*.27+w)%w;
        const d=6+(i%4)*4;
        ctx.moveTo(x,y);ctx.lineTo(x+d*.27,y-d);
      }
      ctx.lineWidth=.91;
      ctx.strokeStyle='#c2e3ff38';ctx.stroke();
    }
    for(let i=0;i<68;i++) {
      const x=(i*w*.618034+t*(8+i%19))%w;
      const y=h-(i*h*.2311+t*(12+i%13))%h;
      const flicker=Math.sin(t*1.5+i*.84);
      ctx.fillStyle=palette.fire ? (flicker>0?'#ffb144ae':'#ff61283e') : '#f9ec9f8a';
      ctx.fillRect(x,y,1.7+flicker,1.58);
    }
  }

  function keyIcon(x,y) {
    ctx.beginPath();
    ctx.arc(x-3,y-2,4.3,0,TAU);
    ctx.moveTo(x,y+1);ctx.lineTo(x+8,y+9);
    ctx.lineTo(x+11,y+6);ctx.moveTo(x+5,y+6);ctx.lineTo(x+8,y+3);
    ctx.strokeStyle=ink;ctx.lineWidth=5;ctx.stroke();
    ctx.strokeStyle=gold;ctx.lineWidth=2.48;ctx.stroke();
  }

  function coastMarks(g,t,calm) {
    const c=g.coast;
    const pulse=calm?0:Math.sin(t*4)*.3;
    if(c.wood<g.total)for(const pile of c.piles) {
      const pt=project(pile.x,pile.z);
      ring(pt,2.3,gold,2.7,'#ffc82420');
      disc(glow,pt,p*2.2,.53+pulse);
    }
    if(!calm && view.visible(spring.x,spring.z)) {
      for(let i=0;i<3;i++) {
        const age=(t*.39+i/3)%1;
        ctx.globalAlpha=.6*Math.sin(Math.PI*age);
        ring(project(spring.x,spring.z,.26),.24+age*1.78,'#daffff',1.25);
      }
      ctx.globalAlpha=1;
    }
    ring(project(spring.x,spring.z),2.7,'#69f9ff',2.5);
    ring(project(fireside.x,fireside.z),c.built?campRadius:3.5,c.built?mint:gold,2.36,'#ffb4270d');
    if(c.work>0 && !c.built)ring(project(fireside.x,fireside.z),3.3,mint,6,null,c.work);
    if(canInvoke(g)) {
      ring(project(idol.x,idol.z),3,'#b1ff44',3,'#aefa381c');
      ring(project(idol.x,idol.z),2.8,mint,6,null,c.invoke);
    }
    if(c.storm && !calm) {
      ctx.beginPath();
      for(let i=0;i<195;i++) {
        const x=(i*381.67+114*t)%w,y=(i*77.22+t*(465+i%5*55))%h;
        ctx.moveTo(x,y);
        ctx.lineTo(x+3,y+16);
      }
      ctx.strokeStyle='#98eeff46';ctx.lineWidth=1.27;ctx.stroke();
    }
  }

  function prisonMarks(g,t,calm) {
    for(const b of g.brush) {
      if(!view.visible(b.x,b.z))continue;
      for(let j=0;j<18;j++) {
        const f=(j*.74+t*.219)%1;
        const r=b.r*(.29+.5*Math.sin(j*3.02));
        const a=project(b.x+r*Math.sin(j*1.642+f),b.z+r*Math.cos(j*1.642+f),.06+.72*f);
        disc(spark,a,p*.26,.694*Math.sin(f*Math.PI));
      }
    }
    for(const item of g.pickups) {
      if(!view.visible(item.x,item.z))continue;
      const pt=project(item.x,item.z);
      const icon=project(item.x,item.z,1.892+Math.cos(3*t+item.id)*.11);
      const key=item.kind==='key', heart=item.kind==='heart';
      const tint=heart?'#ff7d85':gold;
      ctx.globalCompositeOperation='lighter';
      disc(glow,pt,p*1.24,.422);
      ctx.globalCompositeOperation='source-over';
      ring(pt,.814+.047*Math.cos(t*3+item.id),tint,1.43,tint+'27');
      if(key)keyIcon(icon.x,icon.y);
    }
    const door=g.exit;
    if(door.open&&view.visible(door.x,door.z)) {
      const base=project(door.x,door.z-1,1.072);
      ctx.globalCompositeOperation='lighter';
      disc(spark,base,p*3.021,.756);
      for(let i=0;i<21;i++) {
        const f=(i*.587+t*.414)%1;
        const x=door.x+1.526*Math.sin(i*4.28);
        const pt=project(x,door.z-1,1.062+f*3.19);
        disc(spark,pt,p*.37,.84*(1-f));
      }
      ctx.globalCompositeOperation='source-over';
    }
    for(const z of g.zones)if(z.side===1)strikes.set(z.id+'-'+z.until+'-'+z.x,z);
    for(const [id,z] of strikes) {
      const age=now-z.until;
      if(age>.39){strikes.delete(id);continue;}
      if(age<0||!view.visible(z.x,z.z))continue;
      const f=age/.39,pt=project(z.x,z.z);
      ctx.globalAlpha=1-f;
      if(z.kind==='squall')ring(pt,z.r*(.72+.28*f),'#a0efff',3,'#54ccff75');
      else ring(pt,z.r*(.72+.28*f),'#ffc15e',2.8,'#ff853423');
      ctx.globalAlpha=1;
      if(calm)continue;
      const fire=z.kind==='fire';
      for(let j=0;j<(fire?17:7);j++) {
        const r=z.r*Math.sqrt(j/19)*.84;
        const v=project(z.x+r*Math.sin(j*2.372),z.z+r*Math.cos(j*2.372),(.23+.72*f)*(1+Math.sin(j+.34)));
        disc(glow,v,p*(fire?1.49:.79),.71*(1-f));
      }
    }
  }

  function troops(api,g,t) {
    for(const {b,mesh,height} of buildings) {
      if(!mesh.visible || !view.visible(b.x,b.z))continue;
      const pt=project(b.x,b.z);
      if (b.kind==='post') {
        ring(pt,b.r,team(b.side),2,team(b.side)+'19');
        if (b.progress>0)ring(pt,b.r-.12,mint,4,null,b.progress);
      } else if (palette.prison) {
        if(b.kind==='exit'&&g.exit.open)ring(pt,g.exit.r,mint,2.13,mint+'33');
      } else if (b.kind!=='wall'&&b.kind!=='house') {
        if(b.id===api.hover||b.id===g.hero.target)ring(pt,b.w*.556,scarlet,2);
        if (b.kind==='gate' || b.hp<b.maxHp || b.id===api.hover) {
          const width=Math.min(92,b.w*p*.42);
          let center=project(b.x,b.z,height+.17);
          if(b.kind==='gate'&&g.hero.hp>0) {
            const {x,z,id}=g.hero;
            const top=project(x,z,(cast.living.get(id)?.height||3)+.25);
            const focused=g.focus?.x===b.x&&g.focus.z===b.z;
            center=clearGateBar(center,width,project(x,z),top,p,b.hp<b.maxHp,focused?pt.y:undefined);
          }
          if(center)queueBar(center,width,b.hp/b.maxHp,team(b.side),b.kind==='keep',0,1);
        }
      }
    }
    for(const u of g.units) {
      const actor=cast.living.get(u.id);
      if(u.hp<=0 || !actor?.node.visible || (u.hidden&&u.side===1))continue;
      const hero=u.id===g.hero.id;
      const elite=u.kind==='boss'||u.kind==='champion';
      const companion=u.kind==='companion';
      const pt=project(u.x,u.z);
      const tint=team(u.side);
      const mode=u.side===1?attention(g.hero,u.id,api.hover):'';
      const target=mode==='lock'||mode==='hover'||(companion&&u.id===api.hover);
      if(hero&&u.hidden) {
        ctx.setLineDash([4,6]);ring(pt,1.2,mint,2);ctx.setLineDash([]);
      }
      if(u.shield>0) {
        const pos=project(u.x,u.z,actor.height*.45);
        if(g.hero.key==='sniper'&&!u.side)spells.shield(pos,p*actor.height*.469,t);
        else {
          ctx.beginPath();ctx.arc(pos.x,pos.y,p*actor.height*.51,0,TAU);
          ctx.strokeStyle='#96e9ffc9';ctx.lineWidth=1.7;ctx.stroke();
        }
      }
      const center=project(u.x,u.z,actor.height+.25);
      if(u.keyBearer)keyIcon(center.x+Math.min(36,p*1.1)+12,center.y-9);
      if(companion) {
        ctx.save();
        ctx.translate(center.x,center.y-17);
        ctx.beginPath();
        ctx.moveTo(-5,0);ctx.lineTo(0,-7);ctx.lineTo(5,0);ctx.lineTo(0,7);ctx.closePath();
        ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.stroke();
        ctx.fillStyle=mint;ctx.fill();
        ctx.strokeStyle=gold;ctx.lineWidth=1;ctx.stroke();
        if(target) {
          ctx.font='700 15px Rajdhani, sans-serif';
          ctx.textAlign='center';
          ctx.lineWidth=4;ctx.strokeStyle=ink;
          ctx.strokeText(u.name,0,-12);ctx.fillStyle='#fff6cd';
          ctx.fillText(u.name,0,-12);
        }
        ctx.restore();
      }
      if (hero || mode || elite || companion || u.wardFor || u.hp<u.maxHp || u.kind==='wagon') {
        const width=hero?Math.min(80,p*2.76):companion?Math.min(61,p*1.96):elite?Math.min(72,p*2.2):target?51:u.kind==='wagon'?43:Math.min(29,p*.78);
        queueBar(center,Math.round(width),u.hp/u.maxHp,tint,hero||elite||companion||target,
          u.shield/u.maxHp,hero?5:target?4:elite?3:companion||mode?2:0,mode,u);
      }
      if(u.stunUntil>now) {
        const spin=t*7;
        for(let i=0;i<3;i++) {
          ctx.fillStyle=gold;
          ctx.fillRect(center.x+9*Math.sin(spin+i*TAU/3),center.y-14+3*Math.cos(spin+i*TAU/3),3.6,3.6);
        }
      }
    }
  }

  function objectives(g,t) {
    for(const guard of g.units) {
      if(!guard.wardFor||concealed.has(guard.id)||concealed.has(guard.wardFor))continue;
      const boss=cast.living.get(guard.wardFor);
      if(!boss?.node.visible||!cast.living.get(guard.id)?.node.visible)continue;
      const u=project(guard.x,guard.z,.43),v=project(boss.x,boss.z,.876);
      const dx=v.x-u.x,dy=v.y-u.y, length=Math.hypot(dx,dy);
      if(length<p*1.83)continue;
      const along=f=>({x:u.x+dx*f,y:u.y+dy*f});
      const from=along(.68*p/length),to=along(1-1.13*p/length);
      stroke(from,to,ink+'b3',3);
      ctx.setLineDash([7,4]);
      ctx.lineDashOffset=-t*14;
      stroke(from,to,'#ffb84c',1.7);
      ctx.setLineDash([]);ctx.lineDashOffset=0;
    }
    if(g.mission.kind!=='escort'||!g.wagon?.hp)return;
    const w=project(g.wagon.x,g.wagon.z);
    ctx.setLineDash([6,12]);
    ring(w,10,'#9cf4d76b',1.4);
    ctx.setLineDash([]);
    for(const [i,beacon] of g.route.entries()) {
      const pt=project(beacon.x,beacon.z);
      const color=i<g.count?mint:i===g.count?gold:'#dfd5c6';
      const active=g.signalUntil>now&&i===g.count-1;
      ring(pt,1.61,ink+'9b',3.6,color+'21');
      ring(pt,1.61,color,1.56);
      if(active)ring(pt,1.82,gold,3,null,1-(g.signalUntil-now)/10);
      if(i>g.count)continue;
      const tip=project(beacon.x,beacon.z,1.6+.19*Math.cos(3*t));
      stroke(pt,tip,color+'8c',2);
      disc(i<g.count?spark:glow,tip,p*1.52,.839);
      ctx.fillStyle=color;
      ctx.beginPath();
      ctx.moveTo(tip.x,tip.y-9);ctx.lineTo(tip.x+6,tip.y);
      ctx.lineTo(tip.x,tip.y+9);ctx.lineTo(tip.x-6,tip.y);
      ctx.fill();
    }
  }

  function rangeMarks(api,g) {
    for(const ward of g.wards) {
      const a=project(ward.x,ward.z);
      ctx.setLineDash([4,9]);ring(a,ward.r,mint+'77',1);ctx.setLineDash([]);
      const b=project(ward.x,ward.z,1.37);
      stroke(a,b,ink,6);stroke(a,b,gold,2);disc(spark,b,18);
    }
    const hero=project(g.hero.x,g.hero.z);
    if(mark && now-mark.start<.51) {
      ring(project(mark.x,mark.z),1.11-1.73*(now-mark.start),mark.attack?scarlet:mint,2.65);
    }
    if(api.aim) {
      const {x,z,r,range,slot}=api.aim;
      const pt=project(x,z);
      const color=api.aim.valid===false ? scarlet:mint;
      if(range)ring(hero,range,color+'9d',1.36);
      if(slot===3&&range) {
        const dx=x-g.hero.x,dz=z-g.hero.z, length=Math.hypot(dx,dz)||1;
        const a=project(g.hero.x+dx*range/length,g.hero.z+dz*range/length);
        stroke(hero,a,color+'46',Math.max(2,2*p*r*view.tilt));
        stroke(hero,a,color,1.54);
      } else {
        stroke(hero,pt,color+'a8',1.3);
        ring(pt,r||.78,color,2.16,color+'25');
      }
    }
  }

  function impact(e,g,calm) {
    if(e.concealed||concealed.has(e.target)||concealed.has(e.source))return;
    const age=now-e.t, target=cast.living.get(e.target);
    if(target?.node.visible===false)return;
    const pt=project(e.x,e.z);
    if (e.type==='block' && age<.38) {
      ctx.globalAlpha=1-age/.38;
      ring(pt,1.2,gold,3,gold+'55');
      ctx.globalAlpha=1;
      return;
    }
    if (e.type==='pounce' && !calm && age<.55) {
      const u=g.units.find(v=>v.id===e.source);
      if (!u?.pounce)return;
      const end=project(u.x,u.z,.72);
      ctx.globalAlpha=1-age/.55;
      stroke(project(e.x,e.z,.74),end,'#acf7569a',3);
      ctx.globalAlpha=1;
      return;
    }
    if (e.type==='ricochet' && age<.31) {
      const a=project(e.fromX,e.fromZ,1.1),b=project(e.x,e.z,1.1);
      ctx.globalAlpha=1-age/.31;
      stroke(a,b,'#48dcbc88',calm?3:7);
      stroke(a,b,'#e7ff95',2);
      ctx.globalAlpha=1;
      if(!calm)disc(spark,b,p,1-age/.31);
      return;
    }
    if (e.type==='attack') {
      const f=attackPhase(e,g.hero,age);
      if(f<0 || f>=1 || cast.living.get(e.source)?.node.visible===false)return;
      const emitter=cast.living.get(e.source);
      const start=project(e.x,e.z,emitter?emitter.height*.6:e.kind==='keep'?5.6:4.7);
      const end=project(e.toX,e.toZ,(target?.height||2)*.54);
      const hero=e.source===g.hero.id;
      const color=e.side===1?'#ff6c4a':hero?'#ffdf7a':mint;
      ctx.globalAlpha=1-f;
      if(e.ranged) {
        const q=Math.min(1,f*1.39);
        const along=v=>({x:start.x+(end.x-start.x)*v,
          y:start.y+(end.y-start.y)*v-p*.52*Math.sin(v*Math.PI)});
        if(hero&&!calm)spells.shaft(along(Math.max(0,q-.28)),along(q),p*.053,cap(3.2*(1-f)));
        else stroke(along(Math.max(0,q-.226)),along(q),color,1.98);
      } else {
        ctx.beginPath();
        const a=Math.atan2(end.y-start.y,end.x-start.x);
        ctx.arc(start.x,start.y,Math.min(p*1.88,Math.hypot(end.x-start.x,end.y-start.y)),a-.695+f*.455,a+.34+f*.463);
        ctx.strokeStyle=color;ctx.lineWidth=hero?4:2;ctx.stroke();
      }
      ctx.globalAlpha=1;
      return;
    }
    if(e.type==='hit' || e.type==='death') {
      const death=e.type==='death';
      const pos=project(e.x,e.z,death?.26:(target?.height||1.3)*.57);
      const f=cap(age/(death?.42:.2));
      if(f>=1)return;
      if(death)disc(smoke,pos,p*(.48+.86*f),.77*(1-f));
      const large=e.critical||death;
      disc(e.side===1?glow:spark,pos,p*(large?.86:.38),.74*(1-f));
      if(!calm&&large)for(let i=0;i<6;i++) {
        const r=p*(.08+f*(i%2?.71:1.16)), a=i*TAU/6+e.seq;
        const ember=v=>({x:pos.x+Math.cos(a)*v,y:pos.y+Math.sin(a)*v-Math.sin(f*Math.PI)*p*.31});
        ctx.globalAlpha=1-f;
        stroke(ember(r*.7),ember(r),gold,1.7);
        ctx.globalAlpha=1;
      }
      return;
    }
    if(e.type==='ally') {
      const f=cap(age/.81), ally=g.companion;
      if(f>=1||!ally)return;
      const tint=ally.key==='turtle'?gold:ally.key==='danny'?'#e99bff':mint;
      const source=project(ally.x,ally.z,.93);
      const point=project(g.hero.x,g.hero.z,1);
      ctx.globalAlpha=1-f;
      ring(project(ally.x,ally.z),1+2.2*f,tint,2.57,tint+'1f');
      if(ally.key!=='danny') {
        stroke(source,point,tint+'52',4.6);
        stroke(source,point,tint,1.91);
      }
      ctx.globalAlpha=1;
      return;
    }
    if(e.type==='dodge' || e.type==='cast') {
      if(g.hero.key==='sniper'&&!calm)return spells.cast(e,age);
      const f=cap(age/.58);
      const line=e.slot===3&&g.hero.key!=='turtle';
      const dash=e.type==='dodge'||(e.slot===1&&g.hero.key==='sniper')||(e.slot===0&&g.hero.key==='turtle');
      const from=project(e.fromX,e.fromZ,.2);
      const color=g.hero.key==='danny'?'#c09cff':g.hero.key==='turtle'?gold:'#caff72';
      if(line||dash) {
        stroke(from,pt,color+'46',p*(1-f)*(line?2:.7));
        stroke(from,pt,color+'c9',(1-f)*(line?6:2.7));
      }
      const r=dash||line?.92:e.r||1.6;
      ctx.globalAlpha=1-f;
      ring(pt,r*(1-(1-f)**4),color,2.38,color+'24');
      ctx.globalAlpha=1;
      return;
    }
    if(e.type==='level'||e.type==='respawn'||e.type==='heal'||e.type==='capture'||e.type==='pickup') {
      const f=cap(age/.9);
      ctx.globalAlpha=1-f;
      ring(pt,.86+f*2.2,e.type==='heal'?mint:gold,2);
      ctx.globalAlpha=1;
    }
  }
  const paint={
    barAt:hits.at,
    last:0,
    size,
    mark(x,z,attack){if(Number.isFinite(x)&&Number.isFinite(z))mark={x,z,attack,start:now};},
    receive(event) {
      paint.last=event.seq;
      active.push(event);
    },
    draw(api,g,time,calm) {
      hits.clear();
      now=poseTime(g);
      p=view.pixels;
      const t=calm?0:time;
      ctx.clearRect(view.rect.x,view.rect.y,w,h);
      concealed.clear();
      for(const u of g.units)if(u.hidden&&u.side===1)concealed.add(u.id);
      watchfires(t,calm);
      if(g.coast)coastMarks(g,t,calm);
      if(palette.prison)prisonMarks(g,t,calm);
      objectives(g,t);
      while(active.length&&now-active[0].t>.9)active.shift();
      if(g.room==='cells'||g.gift==='toll')jailerMarks(ctx,view,g,active,now,calm);
      rangeMarks(api,g);
      for(const e of active)impact(e,g,calm);
      troops(api,g,t);
      placeBars();
      destination(g,t);
      atmosphere(t,calm);
    },
    dispose() {layer.remove();active.length=0;strikes.clear();}
  };
  return paint;
}
