import { attention } from '../crown/scene-target.js';

// Work in CSS pixels. The foremost read is always the local hero, then
// other heroes, then targets. When the front rank is stunned the smaller
// bars can rise a few pixels rather than wiping out a captain's name.
export function barLayout(view,h,units,actors,hover) {
  const list=[];
  const {pixels}=view;
  for(const u of units) {
    const a=actors.get(u.id);
    if(!u.hp||!a?.node.visible)continue;
    const p=a.node.position;
    const avatar=u.kind==='hero',boss=u.kind==='boss',me=u.id===h.id;
    const mode=u.side!==h.side?attention(h,u.id,hover):'';
    const target=mode==='lock'||mode==='hover';
    const priority=me?0:avatar||target?1:boss||mode?2:3;
    const w=avatar?67:boss?122:37;
    const full=avatar||boss||target;
    const head=view.project(p.x,p.z,p.y+a.height+(u.treasure?1.38:.329));
    list.push({u,a,head,w,full,avatar,boss,me,priority,mode,
      width:avatar?(u.keys?121:95):boss?132:target?93:43,height:full?37:13});
  }
  list.sort((a,b)=>a.priority-b.priority||a.head.y-b.head.y);
  const occupied=[];
  for(const bar of list) {
    const {head,width,height,avatar}=bar;
    const above=bar.full?21:6;
    // Prefer the position just above the actor. The second choice is a
    // side step when two heroes march in the same file.
    const heroInWay=list.find(o=>o.avatar&&o!==bar&&Math.abs(head.x-o.head.x)<width/2+pixels*.58
      &&head.y>o.head.y-9&&head.y<o.head.y+o.a.height*pixels*view.tilt*.91);
    const sign=heroInWay?(head.x>heroInWay.head.x?1:-1):1;
    const offsets=heroInWay?[sign*width*.795,-sign*width*.795,0]:[0];
    let slot;
    for(let i=0;i<12&&!slot;i++) {
      const y=head.y-i*(avatar?19:12);
      for(const jump of offsets) {
        const x=head.x+jump;
        if(occupied.some(r=>Math.abs(x-r.x)<(width+r.width)/2&&y-above<r.bottom&&y-above+height>r.top))continue;
        slot={x,y,top:y-above,bottom:y-above+height,width};
        break;
      }
    }
    slot??={x:head.x,y:head.y,top:head.y-above,bottom:head.y-above+height,width};
    occupied.push(slot);
    bar.x=slot.x;
    bar.y=slot.y;
  }
  return {list,occupied};
}

export function edgeAlarm(c,w,h,ratio,time,calm) {
  if(!ratio||ratio>=.3)return;
  const urgent=1-ratio/.3;
  const pulse=calm?.7:.5+.5*Math.cos(time*6.26);
  c.save();
  c.translate(w*.5,h*.5);
  c.scale(w*.5,h*.5);
  const shade=c.createRadialGradient(0,0,.616,0,0,1.316);
  shade.addColorStop(0,'#63002100');
  shade.addColorStop(.54,'#b315251f');
  shade.addColorStop(1,'#ef083bbf');
  c.globalAlpha=urgent*(.72+.28*pulse);
  c.fillStyle=shade;
  c.fillRect(-1,-1,2,2);
  c.restore();
}
