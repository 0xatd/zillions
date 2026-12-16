import {connect,advertise,randomCode,validCode,LOAD_TIMEOUT} from './transport.js';
import {frame,history,newRound,tick,accept,queue,substitute,validSeat} from './round.js';
import {readSeats,lineup,admit,choose,swap,computer,canStart,fill} from './lobby.js';

const keyFor = room => 'zillions:underkeep:1:'+room;
const read = room => {
  try { return JSON.parse(sessionStorage.getItem(keyFor(room))); }
  catch { return null; }
};
function remember(room,value) {
  try {
    if (value) sessionStorage.setItem(keyFor(room),JSON.stringify(value));
    else sessionStorage.removeItem(keyFor(room));
  } catch { /* private mode still supports live rooms */ }
}

export function hostSave(room) {
  if(!validCode(room)) return null;
  const saved=read(room);
  if(!saved?.host || Date.now()-saved.at>120000 || !readSeats(saved.slots) ||
    !Array.isArray(saved.tokens) || saved.tokens.length!==4) return null;
  return saved;
}

// The host admits players and binds a seat to its actual data channel. The
// random return ticket is private to that channel and the joining tab. The
// signaling hub never sees it. A reconnect cannot displace a different seat.
export function session({role,room,key,listed=false,saved,change,notice,fail,network=connect}) {
  const solo=role==='solo', hosting=role!=='guest';
  const s={role,room,seat:hosting?0:-1,slots:lineup(key),phase:hosting?'lobby':'joining',
    round:null,listed,connection:'connecting',waiting:false,id:null};
  const links = new Map(), tokens=[null,null,null,null], loaded=new Set();
  const awayAt=new Map();
  let server,stop,unlist,readyTimer,closed=false,resyncing=false,lastSave=0,started=Date.now();
  let retryAt=0;
  let ticket=!hosting && read(room)?.ticket;
  if(!validCode(ticket)) ticket=null;

  function save() {
    if(solo || !hosting || closed) return;
    const r=s.round;
    const run=r && {initial:r.initial,id:s.id,orders:r.log,to:r.game.steps};
    remember(room,{host:true,at:Date.now(),slots:s.slots,listed:s.listed,tokens,run});
    lastSave=Date.now();
  }
  function advertiseRoom() {
    const count=()=>s.slots.filter(p=>!p.bot).length;
    const active=hosting && s.listed && s.phase==='lobby' && count()<4 && !closed;
    if(active && !unlist) unlist=advertise(room,count);
    if(!active && unlist) { unlist();unlist=null; }
  }
  function push(peer,seat) {
    peer.send({type:'seats',seat,slots:s.slots,listed:s.listed});
  }
  function update() {
    if(closed) return;
    if(hosting) {
      for(const [seat,peer] of links) push(peer,seat);
      advertiseRoom();
      save();
    }
    change(s);
  }
  function sendAll(message) {
    for(const peer of links.values()) peer.send(message);
  }
  function replay(peer) {
    if(s.phase==='playing') peer.loadingUntil=Date.now()+LOAD_TIMEOUT;
    peer.send({type:'begin',initial:s.round.initial,id:s.id,waiting:s.waiting,restoring:true});
    history(s.round,packet=>peer.send({type:'past',packet}));
    peer.send({type:'live'});
  }
  function reject(peer,reason) {
    peer.send({type:'reject',reason});
    setTimeout(()=>peer.close(),500);
  }
  function claim(peer,msg) {
    if(peer.seat!==undefined) return;
    let seat=validCode(msg.ticket)?tokens.indexOf(msg.ticket):-1;
    if(seat<1) {
      if (s.phase!=='lobby') return reject(peer,'started');
      seat=admit(s.slots,msg.key);
      if(seat<0) return reject(peer,'full');
      tokens[seat]=randomCode();
    }
    const previous=links.get(seat);
    peer.seat=seat;
    links.set(seat,peer);
    if(previous) reject(previous,'moved');
    awayAt.delete(seat);
    s.slots[seat].away=false;
    // Keep bot cover through history replay and the first new WebGL frame.
    if(s.phase==='playing') {
      peer.returning=true;
      substitute(s.round,seat,true);
    }
    peer.send({type:'ticket',ticket:tokens[seat]});
    update();
    if (s.round) replay(peer);
  }

  function dismiss(seat) {
    const peer=links.get(seat);
    links.delete(seat);
    if (s.phase==='playing') substitute(s.round,seat,true);
    s.slots[seat]=computer(s.slots[seat].key);
    if(s.phase==='lobby') fill(s.slots);
    tokens[seat]=null;
    awayAt.delete(seat);
    update();
    loadedCheck();
    if(peer) reject(peer,'left');
  }
  function loadedCheck() {
    if (!hosting || !s.waiting || !loaded.has(0)) return;
    if(s.slots.some((p,i)=>!p.bot && !p.away && !loaded.has(i))) return;
    clearTimeout(readyTimer);
    s.waiting=false;
    sendAll({type:'go'});
    change(s);
  }
  function begin() {
    if (!hosting || !canStart(s.slots) || s.phase==='playing') return;
    s.id=randomCode();
    s.round=newRound({seed:crypto.getRandomValues(new Uint32Array(1))[0],
      practiceSeat:solo?0:-1,keys:s.slots.map(p=>p.key),bots:s.slots.map(p=>p.bot)});
    s.phase='playing';s.waiting=true;
    loaded.clear();
    for(const p of s.slots) p.ready=p.bot;
    update();
    for(const peer of links.values()) peer.loadingUntil=Date.now()+LOAD_TIMEOUT;
    sendAll({type:'begin',id:s.id,initial:s.round.initial,waiting:true});
    readyTimer=setTimeout(()=>{
      for(const [seat,peer] of links) if(!loaded.has(seat)) peer.close();
      loadedCheck();
    },LOAD_TIMEOUT);
  }
  function lobby() {
    if(!hosting || s.phase!=='result') return;
    s.round=null;s.id=null;s.phase='lobby';
    s.slots.forEach((p,i)=>{p.ready=i===0 || p.bot;});
    fill(s.slots);
    sendAll({type:'reset'});
    update();
  }
  function vote(seat) {
    s.slots[seat].ready=!s.slots[seat].ready;
    update();
    if (s.phase==='result' && canStart(s.slots)) begin();
  }
  function action(seat,msg) {
    const {type}=msg;
    if(type==='loaded' && s.phase==='playing') {
      const peer=links.get(seat);
      if(peer) {
        peer.loadingUntil=0;
        if(peer.returning) substitute(s.round,seat,false);
        peer.returning=false;
      }
      loaded.add(seat);loadedCheck();return;
    }
    if(type==='input' && s.phase==='playing' && !s.waiting) return queue(s.round,seat,msg.cmd);
    if (type==='leave' && seat) return dismiss(seat);
    if (s.phase==='result' && type==='again') return vote(seat);
    if (s.phase!=='lobby') return;
    if (type==='pick' && choose(s.slots,seat,msg.key)) update();
    if (type==='ready' && seat) vote(seat);
    if (type==='moveSeat' && seat && swap(s.slots,seat,msg.target)) {
      const peer=links.get(seat);
      links.delete(seat);
      links.set(msg.target,peer);
      peer.seat=msg.target;
      tokens[msg.target]=tokens[seat];tokens[seat]=null;
      update();
    }
  }
  function finish() {
    s.phase='result';
    s.waiting=false;
    clearTimeout(readyTimer);
    update();
  }
  const denials={
    started:'The match has started. Ask the host to return to the lobby.',
    moved:'Your seat opened in another tab.',
    full:'All four seats are taken.',left:'Your seat was released.',
    closed:'The host closed this room.',version:'This version has changed. Reload the game.',
  };
  function repair() {
    resyncing=true;
    retryAt=Date.now()+5500;
    server.send({type:'repair'});
  }
  function client(msg) {
    switch(msg.type) {
      case 'ticket':
        if(validCode(msg.ticket)) remember(room,{ticket:ticket=msg.ticket});
        break;
      case 'reject':
        return fail(denials[Object.hasOwn(denials,msg.reason)?msg.reason:'closed']);
      case 'seats': {
        const slots=readSeats(msg.slots);
        if(!slots || !validSeat(msg.seat) || !msg.seat || slots[msg.seat].bot) return;
        s.slots=slots;s.seat=msg.seat;s.listed=msg.listed===true;
        if(s.phase==='joining') s.phase='lobby';
        if(!s.restoring) change(s);
        break;
      }
      case 'reset':
        s.phase='lobby';s.round=null;s.id=null;s.waiting=false;change(s);
        break;
      case 'begin':
        if(!validCode(msg.id) || s.seat<1) return;
        s.round=newRound(msg.initial);
        s.restoring=!!msg.restoring;
        s.id=msg.id;s.phase='playing';s.waiting=!!msg.waiting;
        if(!s.restoring) change(s);
        break;
      case 'go':
        s.waiting=false;change(s);
        break;
      case 'past': case 'tick': {
        if (!s.round || (resyncing && msg.type==='tick')) return;
        if (!accept(s.round,msg.packet)) {
          if(msg.type==='past') return fail('Cannot restore this match. Check that everyone has reloaded.');
          repair();
          return;
        }
        if(!s.restoring && s.round.game.outcome) finish();
        break;
      }
      case 'live':
        s.restoring=resyncing=false;
        if(s.round?.game.outcome) finish();
        else change(s);
        break;
    }
  }


  if (saved && hosting && !solo) {
    s.slots=readSeats(saved.slots);
    s.listed=saved.listed===true;
    if(saved.run) {
      s.id=saved.run.id;
      s.round=newRound(saved.run.initial);
      if(!accept(s.round,{...saved.run,from:0})) throw Error('Match restore failed');
      s.phase=s.round.game.outcome?'result':'playing';
    }
    for(let i=1;i<4;i++) {
      if(!s.slots[i].bot) {
        tokens[i]=saved.tokens[i];
        s.slots[i].away=true;
        awayAt.set(i,Date.now());
      }
      // A departure can land between ticks, before its substitution enters
      // the log. On restore every remote seat needs cover until reclaimed.
      if(s.round) substitute(s.round,i,true);
    }
  }
  if(!solo) stop=network(room,hosting,{
    open(peer) {
      if(closed) return peer.close();
      if(hosting) {
        setTimeout(()=>{ if(!peer.seat && !closed) peer.close(); },7000);
      } else {
        server=peer;
        server.send({type:'claim',ticket,key});
      }
    },
    data(peer,msg) {
      if (closed) return;
      if(hosting) {
        if(!peer.seat) {
          if(msg.type==='claim') claim(peer,msg);
          return;
        }
        if(links.get(peer.seat)!==peer) return;
        if(msg.type==='repair' && s.round && (!peer.repaired || Date.now()-peer.repaired>=5000)) {
          peer.repaired=Date.now();
          replay(peer);
        } else action(peer.seat,msg);
      } else if(server===peer) {
        try {client(msg);} catch {fail('Could not read this match. Please reload the game.');}
      }
    },
    lost(peer) {
      if(closed) return;
      if(hosting) {
        const seat=peer.seat;
        if(!seat || links.get(seat)!==peer) return;
        links.delete(seat);loaded.delete(seat);
        s.slots[seat].away=true;
        s.slots[seat].ready=false;
        awayAt.set(seat,Date.now());
        if(s.round) substitute(s.round,seat,true);
        if(s.phase==='playing') notice('A bot is covering for the disconnected player.');
        update();loadedCheck();
      } else if(peer===server) {
        server=null;started=Date.now();resyncing=false;
        s.phase='joining';s.restoring=false;
        change(s);
      }
    },
    status(status) {
      if(closed) return;
      s.connection=status;
      if(s.phase==='lobby' || s.phase==='joining') change(s);
    },
  });
  const timer=solo?null:setInterval(()=>{
    if(!hosting && s.phase==='joining' && Date.now()-started>32000)
      fail('The host could not be reached. Check the link and try again.');
    if(!hosting) {
      // A second mismatch can land inside the host's replay throttle.
      if(server && resyncing && Date.now()>=retryAt) repair();
      return;
    }
    for(const [seat,time] of awayAt) if(Date.now()-time>(s.phase==='playing'?120000:30000)) dismiss(seat);
    if(Date.now()-lastSave>5000) save();
  },1000);
  if (hosting) {
    advertiseRoom();save();
  }
  return Object.assign(s,{
    send(msg) {
      if(closed) return;
      if(!hosting) return server?.send(msg);
      if(msg.type==='start') return begin();
      if(msg.type==='lobby') return lobby();
      if(msg.type==='release' && validSeat(msg.seat) && msg.seat>0 && s.phase!=='playing') return dismiss(msg.seat);
      if(msg.type==='list' && !solo && s.phase==='lobby') {
        s.listed=!s.listed;update();return;
      }
      return action(0,msg);
    },
    tick() {
      if(closed || !hosting || s.phase!=='playing' || s.waiting) return;
      tick(s.round);
      if(!solo) sendAll({type:'tick',packet:frame(s.round)});
      if(s.round.game.outcome) finish();
    },
    close(reloading=false) {
      if(closed) return;
      if(!solo) {
        if (reloading) save();
        else {
          remember(room,null);
          if(hosting) sendAll({type:'reject',reason:'closed'});
          else server?.send({type:'leave'});
        }
      }
      closed=true;
      clearInterval(timer);clearTimeout(readyTimer);
      unlist?.();
      // Give the ordered channel a turn to deliver an explicit exit.
      if(stop && !reloading) setTimeout(stop,180);
      else stop?.();
    }
  });
}
