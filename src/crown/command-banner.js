import { cleanWater } from './settlement.js';
import { portrait, sigil } from './command-art.js';
import { label } from './command-input.js';

export function clock(seconds) {
  const n = Math.max(0,Math.ceil(seconds));
  return Math.floor(n/60) + ':' + String(n%60).padStart(2,'0');
}
export const percent = (amount,total) => Math.max(0,Math.min(100,Math.round(amount*100 / (total || 1)))) + '%';
export function write(node,content) {
  const value = String(content ?? '');
  if (node.textContent !== value) node.textContent = value;
}
export function bar(node,amount,max) {
  const value = percent(amount,max);
  if (node.style.width !== value) node.style.width = value;
}

// The two kinds of mission share the same visual hierarchy. The left
// portrait and the center objective are camera controls, including on touch.
export function banner(delve) {
  const company = delve ?
    `<button type="button" class="rc-ally rc-panel">
      <span class="rc-face rc-ally-face"></span>
      <span class="rc-ally-info">
        <span><strong></strong><b></b></span>
        <span class="rc-track"><i></i></span>
        <span class="rc-autocast"></span>
      </span>
    </button>` :
    `<button type="button" class="rc-keep rc-panel" title="Look at the Keep">
      ${sigil('crown')}<span><span class="rc-keep-name"></span> <b></b><i><s></s></i></span>
      <span class="rc-guards">${sigil('shield')}<span>Defenders<b></b></span></span>
    </button>`;
  return `<div class="rc-head">
    ${company}
    <button type="button" class="rc-goal rc-panel" title="Look at your objective">
      <span>${sigil('flag')}<strong aria-live="polite"></strong><b></b></span>
      <span class="rc-hint"></span>
    </button>
    <div class="rc-tools">
      <div class="rc-time rc-panel">${sigil(delve?'heart':'wave')}<span></span><b></b></div>
      <button type="button" class="rc-pause rc-panel" aria-label="Pause and controls">${sigil('pause')}</button>
    </div>
  </div>`;
}

function fieldStatus(g,q) {
  const hold=g.mission.kind==='hold', keep=q('.rc-keep'), hp=q('.rc-keep b');
  const gauge=q('.rc-keep s'), guards=q('.rc-guards b'), wave=q('.rc-time span'), time=q('.rc-time b');
  write(q('.rc-keep-name'),g.mission.keepName || 'Keep');
  if (g.mission.keepName) keep.title='Look at ' + g.mission.keepName;
  time.title=hold ? 'Hold until this timer ends' : 'Time elapsed';
  return () => {
    keep.classList.toggle('rc-danger',g.keep.hp<g.keep.maxHp*.35);
    write(hp,percent(g.keep.hp,g.keep.maxHp));
    bar(gauge,g.keep.hp,g.keep.maxHp);
    write(guards,g.defenders+'/'+g.cap);
    write(wave,'Wave '+g.wave+(hold ? '/'+g.waves : ''));
    write(time,clock(hold ? g.mission.duration-g.time : Math.floor(g.time)));
  };
}

function roomStatus(g,q) {
  const button=q('.rc-ally'), hp=q('.rc-ally-info b'), gauge=q('.rc-ally-info i');
  const cast=q('.rc-autocast'), lives=q('.rc-time b'), status=q('.rc-time');
  const c = g.companion;
  q('.rc-ally-face').innerHTML=portrait(c.key);
  write(q('.rc-ally-info strong'),c.name);
  write(q('.rc-time span'),g.coast?'Night '+g.mission.night:'Mission '+g.mission.id+'/6');
  if(g.coast)status.parentElement.insertAdjacentHTML('beforeend',
    '<div class="rc-shore rc-panel"><span></span><span></span><span></span></div>');
  const meters=q('.rc-shore')?.children;
  status.title='Your companion can rescue you once per attempt.';
  button.setAttribute('aria-label','Locate '+c.name);
  return tracking => {
    if(g.coast) {
      const c=g.coast;
      write(meters[0],'Camp '+Math.ceil(c.hp)+'%');
      write(meters[1],cleanWater(g)?'Water ✓':'Water '+Math.ceil(c.water)+'s');
      write(meters[2],g.wave===g.waves?'Last wave':(c.storm?'Wave ':'Dusk ')+clock(g.nextWave-g.time));
      meters[0].classList.toggle('critical',c.hp<45);
      meters[1].classList.toggle('critical',c.water<16);
    }
    const ally=g.companion;
    const down=ally.hp<=0;
    button.classList.toggle('rc-out',down);
    button.classList.toggle('rc-tracking',tracking);
    write(hp,down ? Math.ceil(ally.respawn)+'s' : percent(ally.hp,ally.maxHp));
    bar(gauge,ally.hp,ally.maxHp);
    write(cast,down ? 'Recovering' : ally.ability+' · '+(ally.cd>0?Math.ceil(ally.cd)+'s':'Ready'));
    write(lives,g.rescues>0 ? (1+g.rescues)+' lives' : 'Last life');
    status.classList.toggle('rc-last',g.rescues===0);
  };
}

const sides = ['West','Center','East'];
export const breached = g => g.mission.room === 'gate' && g.focus?.label === 'Stop the breach';

// A breach takes priority over the wave announcement. Never issue an
// attack on a hidden or stale contact just because its marker survived.
function breacher(g) {
  return g.units.find(u=>u.side===1 && u.hp>0 && !u.hidden && u.x===g.focus.x && u.z===g.focus.z);
}

export function riverLane(g) {
  if (g.mission.room !== 'gate') return;
  if (!breached(g)) return sides[g.lane]+' lane';
  const threat=breacher(g);
  return threat && sides[threat.lane] ? sides[threat.lane]+' breach' : g.focus.label;
}

export function defendOrder(g) {
  if (g.mission.room!=='gate' || !g.focus || g.outcome || g.hero.hp<=0) return;
  const {x,z}=g.focus;
  if (!breached(g)) return {type:'move',x,z};
  const foe=breacher(g);
  if (foe) return {type:'attack',target:foe.id,x,z};
}

export function riverHint(g,desktop,teachLane=true) {
  const h=g.hero;
  if (g.saved===9) return 'All nine wagons are safe.';
  if (breached(g)) {
    const foe=breacher(g);
    if (!desktop || !foe || h.hp<=0) return g.hint;
    return h.target===foe.id ? 'Intercepting the breach' : 'Right-click here to attack the intruder';
  }
  const eta=Math.ceil((g.saved+1)*g.evacPeriod-g.time);
  if (desktop && h.hp>0 && Math.abs(h.x-g.focus.x)>10) {
    const lane=sides[g.lane].toLowerCase();
    if (h.goal?.x===g.focus.x && h.goal.z===g.focus.z) return 'Moving to the '+lane+' gate';
    return teachLane ? 'Right-click here to send Fen to this lane' :
      'Reinforce '+lane+' · Wagon '+(g.saved+1)+' in '+eta+'s';
  }
  return 'Wagon '+(g.saved+1)+(g.wagon?' crossing':' of 9')+' · '+eta+'s to safety';
}

export function bindBanner(g,q,delve) {
  const goal=q('.rc-goal strong'), progress=q('.rc-goal b'), hint=q('.rc-hint');
  const status=delve ? roomStatus(g,q) : fieldStatus(g,q);
  const river=g.mission.room==='gate', wide=matchMedia('(min-width:851px)');
  const desktop=matchMedia('(pointer:fine)');
  if(river && desktop.matches) q('.rc-goal').title='Click to look · Right-click to send Fen';
  return (tracking,teachLane) => {
    write(goal,riverLane(g) || g.focus?.label || g.mission.title);
    goal.classList.toggle('rc-breach',breached(g));
    write(progress,river && wide.matches
      ? g.count+'/'+g.total+' people safe' : g.progress);
    write(hint,river ? riverHint(g,desktop.matches,teachLane) : g.hint);
    status(tracking);
  };
}

export function companionTip(g,touch) {
  const a=g.companion;
  const health=Math.ceil(a.hp)+' / '+a.maxHp+' health';
  const locate=touch ? 'Tap to locate' : label('camera_keep')+' to locate';
  return {
    title:a.name+' · '+a.ability,
    copy:a.detail,
    note:health+' · '+(a.hp>0?locate:'Returns in '+Math.ceil(a.respawn)+'s'),
  };
}

// Project dungeon upgrades onto a fresh spell book. Never mutate simulation
// definitions or carry their cooldown/range changes into a replay of the siege.
export function spellBook(books,powers) {
  if (!powers.length) return books;
  return books.map((skill,slot)=>{
    const active=powers.filter(p=>p.slot===slot);
    if (!active.length) return skill;
    const has=key=>active.some(p=>p.key===key);
    return {...skill,empowered:true,
      cooldown:skill.cooldown-(has('gale')?3:0),
      radius:skill.radius+(has('pierce')?2:0),
      detail:[skill.detail,...active.map(p=>p.name+' · '+p.detail)].join('\n'),
    };
  });
}
