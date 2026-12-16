import {HEROES} from './heroes.js';
import {label} from './command-input.js';
import {KEY_INTERVAL} from './sim-objectives.js';
import {layout} from './map.js';
import {mastery} from './records.js';
import {canStart} from './lobby.js';
import {linkFor} from './transport.js';

export const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const styles={
  sniper:'Ranged · Control',turtle:'Tank · Protection',danny:'Assassin · Stealth',
  vesper:'Support · Healing',lina:'Magic · Burst',axe:'Melee · Sustain',
};
const tactics={
  sniper:'Open with Thorn Rain. Fire Hawkeye through slowed enemies for double damage.',
  turtle:'Leap in, then taunt enemies away from your partner. Shield them as you retreat.',
  danny:'Vanish to ambush a key carrier. Curse your target before the finishing dash.',
  vesper:'Line up allies and rivals in a single healing shot. Protect your carrier on the way home.',
  lina:'Ignite enemies with Flamewake, then call down Falling Sun while they burn.',
  axe:'Brawl in the middle of a pack. Pull a fleeing carrier back into your Whirlwind.',
};
function face(key) {
  return `<span aria-hidden="true" class="face f-${key}"></span>`;
}
export function button(action,title,classes='',extra='') {
  return `<button type="button" class="${classes}" data-act="${action}" ${extra}>${title}</button>`;
}
const badge=(t,note)=>`<strong>${t}</strong><small>${note}</small>`;
const sides=['Dawn','Dusk'];
const pt=(name,t)=>`<p><strong>${name}</strong> ${t}</p>`;

function heroes(key,friend,record) {
  const h=HEROES[key],rank=mastery(record?.points||0);
  return `<section class="selection">
    <h2>Choose your hero</h2>
    <div class="roster">${Object.entries(HEROES).map(([k,v])=>
    button('pick',face(k)+'<b>'+v.name+'</b>','pick',
      'data-key="'+k+'" aria-pressed="'+(key===k)+'"'+(friend===k?' disabled title="Your partner chose '+v.name+'"':''))).join('')}</div>
    <div class="hero-info" aria-live="polite">
      <small>${styles[key]}</small>
      <h3>${h.name}<em>${h.role}</em></h3>
      <p>${tactics[key]}</p>
    </div>
    <div class="skill-link">${button('skills','View skills &nbsp;›','text')}<span>${rank.name}</span></div>
  </section>`;
}

function front() {
  return `<section class="options">
    <h2>Enter the dungeon</h2>
    ${button('solo',badge('Practice with bots','Solo · Start instantly'),'choice gold')}
    ${button('invite',badge('Invite friends','Private room · 2–4 players'),'choice')}
    ${button('browse',badge('Find a match','Browse public rooms'),'choice')}
    ${button('join','Have an invite? &nbsp; Join a room ›','text')}
  </section>`;
}
function podium() {
  return `<div class="podium">
    <small>Dungeon &nbsp; · &nbsp; 2 vs 2 &nbsp; · &nbsp; 15 min limit</small>
    <h1>The Underkeep</h1>
    <p>Bank three keys to wake the Warden.<br>Defeat him and bring the treasure home.</p>
  </div>`;
}

function slot(p,i,s) {
  const me=i===s.seat,host=s.role==='host',v=HEROES[p.key];
  const move=p.bot && !host;
  const release=host && i && !p.bot;
  const status=p.bot?'Bot':p.away?'Rejoining':i===0?'Host':p.ready?'Ready':'Choosing';
  const link=move?button('moveSeat','Join','move','data-seat="'+i+'" aria-label="Join '+sides[i>>1]+'"'):
    release?button('remove','×','remove','data-seat="'+i+'" aria-label="Remove '+v.name+'"'):'';
  return `<div class="slot${me?' me':''}">${face(p.key)}<b>${v.name}${me?' · You':''}</b>
    <span class="${p.ready&&!p.bot?'ready':''}">${status}</span>${link}</div>`;
}
function party(s) {
  const host=s.role==='host',you=s.slots[s.seat],full=s.slots.every(p=>!p.bot);
  const players=s.slots.filter(p=>!p.bot).length;
  const net=s.connection==='subscribed'?'Online':s.connection==='local'?'Same browser only':
    s.connection==='connecting'?'Connecting…':'Reconnecting…';
  return `<section class="room">
    <div class="line"><h2>${s.listed?'Public':'Private'} room</h2>${button('leave','Leave','text')}</div>
    <div class="line room-info"><span>${players} of 4 players · ${net}</span>
      ${host?button('list',s.listed?'Make private':'Make public','text'):''}</div>
    ${full?'':button('copy','Copy invite link','share')}
    ${sides.map((name,t)=>`<div class="team team-${t}"><div class="line">
       <small>${name}${(s.seat>>1)===t?' · Your team':''}</small><span>${t?'East':'West'}</span></div>
       ${slot(s.slots[t*2],t*2,s)}${slot(s.slots[t*2+1],t*2+1,s)}
    </div>`).join('')}
    ${host?button('start',canStart(s.slots)?'Start match':'Waiting for ready','gold',canStart(s.slots)?'':'disabled'):
       button('ready',you.ready?'Ready ✓ · Cancel':'Ready up',you.ready?'':'gold')}
    <p class="hint">${host?'Bots fill open seats when you start.':you.ready?'Waiting for the host to start.':'Join an open seat to switch teams.'}</p>
  </section>`;
}
export function hall(s,key,record) {
  if(s?.phase==='joining') return `<section class="middle">
    <h2>${s.seat<0?'Joining the room':'Rejoining your match'}…</h2>
    <p>${s.connection==='local'?'Only rooms in other tabs are available offline.':'Connecting to the host.'}</p>
    ${button('leave','Cancel')}</section>`;
  const mate=s?.slots[s.seat^1];
  return heroes(key,mate&&!mate.bot?mate.key:null,record)+podium()+(s?party(s):front());
}

export function showSkills(key) {
  const hero=HEROES[key];
  return `<article class="skills">
    <div class="character">${face(key)}<div><small>${styles[key]}</small><h3>${hero.role}</h3></div></div>
    ${pt('Passive',hero.passive)}
    ${hero.skills.map((skill,i)=>`<div class="spell"><kbd>${label('ability'+(i+1)).replaceAll('&','&amp;').replaceAll('<','&lt;')}</kbd>
      <div><div class="line"><strong>${skill.name}</strong><span>Lv ${skill.level} · ${skill.mana} mana · ${skill.cooldown}s</span></div>
      <p>${skill.detail}</p></div></div>`).join('')}
    <p class="hint">Earn experience to unlock each skill automatically.</p>
  </article>`;
}

// The briefing depicts the actual walkable arena, so the first key camps
// on the map line up with the player's first two routes on the ground.
function mapArt() {
  const m=layout();
  const marker=({x,z},color,glyph)=>`<g transform="translate(${x} ${z})">
    <circle r="3.85" fill="#0a102b" stroke="${color}" stroke-width=".35"/>
    <text text-anchor="middle" y="1.63" font-size="4.5" fill="${color}">${glyph}</text></g>`;
  return `<svg viewBox="0 0 80 64" role="img" aria-label="The bases flank the central vault. One key camp lies north and south of each base.">
    <rect width="80" height="64" fill="#15204a"/>
    ${m.structures.map(a=>`<rect x="${a.x-a.w/2}" y="${a.z-a.d/2}" width="${a.w}" height="${a.d}" rx=".65" fill="#455182"/>`).join('')}
    ${m.brush.map(a=>`<circle cx="${a.x}" cy="${a.z}" r="${a.r}" fill="#215665"/>`).join('')}
    ${marker(m.bases[0],'#7aefff','W')+marker(m.bases[1],'#ff8881','E')}
    ${m.camps.map(c=>c.kind==='key'?marker(c,'#ffdb53','1'):marker(c,'#efaf6d','$')).join('')}
    ${m.shrines.map(a=>marker(a,'#77ffd1','2')).join('')}
    ${marker(m.vault,'#e4adff','3')}
  </svg>`;
}
export function guide() {
  return `<div class="guide"><div>${mapArt()}<div class="line"><b>Dawn · West</b><b>Dusk · East</b></div></div>
    <div>${pt('1 · Steal the keys','Follow the gold marker. Clear the camp, walk over the key and take it home. The next camp opens after '+clock(KEY_INTERVAL)+'. On death you drop unbanked keys and treasure.')}
    ${pt('2 · Claim a shrine','Stand in the ring to call allied guards. Hide in brush to ambush carriers. Kill monsters for gold and spend it in the shop.')}
    ${pt('3 · Escape with the treasure','Bank three keys for +25% damage to the Warden. Either team can enter. Kill the Hex Keepers to break his ward. Bring the treasure home. Everyone can see the carrier.')}<p class="hint">At 15 minutes the tiebreakers are treasure possession, banked keys, shrines held, then hero kills.</p></div>
  </div>`;
}
export function inviteText(room) {
  return `<p>Share this link with the other players before the match starts.</p>
    <input readonly aria-label="Invite link" value="${linkFor(room)}">
    ${button('copy','Copy link','gold')}`;
}
export function journal(data) {
  const roster=Object.entries(data.heroes);
  if(!roster.length) return `<p>Play a match to earn your first hero title. Finished games and hero mastery are saved in this browser.</p>`;
  return `<div class="honours">${roster.map(([key,h])=>{
    const r=mastery(h.points);
    return `<article>${face(key)}<div><b>${HEROES[key].name} · ${r.name}</b>
      <div>${h.wins}/${h.played} wins · ${r.points} points${r.remaining?' · '+r.remaining+' to next title':''}</div></div></article>`;
  }).join('')}</div>
  <p class="hint">This browser · Last 30 matches · Titles are cosmetic</p>
  <table><thead><tr><th>Hero</th><th>Result</th><th>Players</th><th>K / D / A</th><th>Time</th></tr></thead>
  <tbody>${data.history.map(r=>`<tr><td>${HEROES[r.hero].name}</td>
    <td>${r.draw?'Draw':r.won?'Win':'Loss'}</td><td>${r.humanCount===1?'Solo':r.humanCount}</td>
    <td>${r.kills} / ${r.deaths} / ${r.assists}</td><td>${clock(r.seconds)}</td></tr>`).join('')}</tbody></table>`;
}


export function report(s,r,data,saved) {
  const g=s.round.game,h=g.heroes[s.seat],p=s.slots[s.seat];
  const rank=mastery(data.heroes[h.key]?.points||0);
  const solo=s.role==='solo',party=s.slots.filter(p=>!p.bot);
  const ready=party.filter(p=>p.ready).length;
  const main=solo?'Play again':(p.ready?'Cancel':'Rematch')+' · '+ready+'/'+party.length;
  return `<section class="report">
    <div class="summary"><small>${clock(r.seconds)} &nbsp; / &nbsp; ${r.humanCount===1?'Practice':'Team battle'}</small>
      <h1>${r.won?'Victory':r.draw?'Draw':'Defeat'}</h1><p>${g.outcome.reason}</p>
    </div>
    <div class="ranking">${face(h.key)}
      <div><strong>${HEROES[h.key].name} · ${rank.name}</strong>
      <p>+${r.score} mastery &nbsp; · &nbsp; ${saved?rank.remaining?rank.remaining+' to next title':'Top title earned':'Storage unavailable'}</p></div>
    </div>
    <table><thead><tr><th>Hero</th><th>K / D / A</th><th>Monsters</th><th>Gold</th><th>Keys</th></tr></thead>
    <tbody>${g.heroes.map((u,i)=>`${i%2?'':'<tr class="team-'+u.side+'"><th colspan="5">'+sides[u.side]+' · '+g.bank[u.side]+(g.bank[u.side]===1?' key':' keys')+' banked</th></tr>'}
      <tr class="${i===s.seat?'my-score':''}"><td>${HEROES[u.key].name} ${i===s.seat?'· You':g.bots[i]?'· Bot':''}</td>
      <td>${u.kills} / ${u.deaths} / ${u.assists}</td><td>${u.monsters}</td><td>${u.goldEarned}</td><td>${u.banked}</td></tr>`).join('')}</tbody></table>
    <div class="actions">${button('again',main,'gold')}${s.role==='host'?button('lobby','Change lineup'):''}
      ${button('leave',solo?'Choose hero':s.role==='host'?'Close room':'Leave room')}</div>
  </section>`;
}

export function publicRows(rooms) {
  return rooms.length?rooms.map(({room,count})=>`<div class="public-row">
    <div><b>Underkeep · ${room.slice(-5).toUpperCase()}</b><p>${count} of 4 players</p></div>
    ${button('enter','Join','', 'data-room="'+room+'"')}</div>`).join(''):
    '<p>No open rooms yet. Host a public match to let other players join.</p>';
}
