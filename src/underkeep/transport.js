// Discovery and WebRTC negotiation only. Commands, seat claims, turn logs,
// rematches and receipts travel on the peer's ordered data channel.
import {createBrowserHub,createSupabaseHub} from '../share-bus.js';
import {getSupabaseClient,loadSupabaseConfig} from '../supabase.js';
import {NetSession} from '../net.js';

const version = 'underkeep-1-';
export const validCode = code => typeof code==='string' && /^[0-9a-f]{24}$/.test(code);
export const randomCode = () => Array.from(crypto.getRandomValues(new Uint8Array(12)),
  n=>n.toString(16).padStart(2,'0')).join('');
export function linkFor(room) {
  const url = new URL('underkeep.html',location.href);
  if (validCode(room)) url.searchParams.set('room',room);
  return url.href;
}

export function inviteCode(text) {
  const value=String(text||'').trim();
  if (validCode(value)) return value;
  try {
    const url=new URL(value);
    const code=url.searchParams.get('room');
    if (url.pathname.endsWith('/underkeep.html') && /^https?:$/.test(url.protocol) && validCode(code)) return code;
  } catch { /* not a URL */ }
  return null;
}

function channel(topic,receive,status) {
  const name=version+topic;
  const paths=new Map();
  let closed=false;
  function add(hub) {
    if (!closed) paths.set(hub,hub.subscribe(name,receive));
  }
  // Discovery needs only live messages, including when storage is blocked.
  add(createBrowserHub({storage:null}));
  getSupabaseClient().then(client=>{
    if (!closed) add(createSupabaseHub(client,{onStatus:s=>{if (!closed) status(s);}}));
  }).catch(()=>{if (!closed) status('local');});
  return {
    send(packet) { for (const hub of paths.keys()) hub.publish(name,packet); },
    close() {closed=true;for(const stop of paths.values()) stop();paths.clear();},
  };
}

// Announce only open, explicitly public lobbies. Their names are generated
// from the room code. A short lease removes an abandoned lobby automatically.
export function directory(onRooms,status) {
  const offers=new Map();
  const list=channel('public',msg=>{
    if (!validCode(msg?.room)) return;
    if (msg.type==='closed') offers.delete(msg.room);
    if (msg.type==='open' && Number.isInteger(msg.count) && msg.count>0 && msg.count<4) {
      if (offers.size>=60 && !offers.has(msg.room)) offers.delete(offers.keys().next().value);
      offers.set(msg.room,{room:msg.room,count:msg.count,time:Date.now()});
    }
    update();
  },status);
  function update() {
    for(const [id,o] of offers) if(Date.now()-o.time>11000) offers.delete(id);
    onRooms([...offers.values()]);
  }
  const timer=setInterval(update,2000);
  return ()=>{clearInterval(timer);list.close();};
}
export function advertise(room,count) {
  const list=channel('public',()=>{},()=>{});
  const announce=()=>list.send({type:'open',room,count:count()});
  announce();
  const timer=setInterval(announce,3600);
  return ()=>{clearInterval(timer);list.send({type:'closed',room});list.close();};
}

// Shader compilation can stall the main thread. Give an arena rebuild
// time to finish. After a local stall, send a probe and let already queued
// messages run before treating the far end as silent. WebRTC close events
// still release the connection immediately.
export const LOAD_TIMEOUT=90000;
export function silent(peer,now) {
  if (now-peer.last<=18000 || now<peer.loadingUntil) return false;
  peer.probeAt ??= now;
  return now-peer.probeAt>=3000;
}

export function connect(room,host,{open,data,lost,status}) {
  if(!validCode(room)) throw Error('Invalid room code');
  const id=randomCode(), peers=new Map(), waiting=new Map();
  let closed=false,joined=false;
  const ice=loadSupabaseConfig().then(config=>config.iceServers).catch(()=>null);
  const signal=channel(room,onSignal,s=>{
    status(s);
    if (!host && s==='subscribed' && !joined) hello();
  });
  const hello=()=>signal.send({type:'hello',id});
  function drop(peer,notify=true) {
    if(peers.get(peer.id)!==peer) return;
    peers.delete(peer.id);
    if(!host) joined=false;
    peer.net?.destroy();
    if(peer.live && notify) lost(peer);
  }
  function post(peer,kind,part) {
    if(peers.get(peer.id)===peer) signal.send({id:peer.id,type:kind,session:peer.session,part});
  }
  async function dial(remote,session,offer) {
    const peer={id:remote,session,created:Date.now(),live:false,queue:[],last:Date.now(),
      close:()=>drop(peer),
      send:message=>{
        if (!peer.net?.open) return;
        try {
          if (peer.net.ch.bufferedAmount>3e6) drop(peer);
          else peer.net.send(message);
        } catch { drop(peer); }
      }};
    peers.set(remote,peer);
    try {
      const servers=await Promise.race([ice,new Promise(resolve=>setTimeout(resolve,1800))]);
      if(peers.get(remote)!==peer) return;
      const net=peer.net=new NetSession(servers);
      net.onOpen=()=>{
        if(peers.get(remote)!==peer) return;
        joined=peer.live=true;
        peer.last=Date.now();
        open(peer);
      };
      net.onMessage=packet=>{
        if (peers.get(remote)!==peer || !peer.live || !packet || typeof packet!=='object') return;
        peer.last=Date.now();
        peer.probeAt=null;
        if(packet.type!=='beat') data(peer,packet);
      };
      net.onClose=()=>drop(peer);
      net.onIce=c=>{if(c) post(peer,host?'host-ice':'guest-ice',c);};
      const description=host ? await net.hostTrickle() : await net.joinTrickle(offer);
      post(peer,host?'offer':'answer',description);
      for (const candidate of peer.queue) await net.addIce(candidate);
      peer.queue=[];
      if(!host) {
        for (const candidate of waiting.get(session)||[]) await net.addIce(candidate);
        waiting.clear();
      }
    } catch { drop(peer); }
  }
  function onSignal(msg) {
    if (closed || !validCode(msg?.id) || (!host && (msg.id!==id || joined))) return;
    const {type,id:remote,session,part}=msg;
    const peer=peers.get(remote);
    if (host && type==='hello') {
      if(!peer && peers.size<8) dial(remote,randomCode());
      return;
    }
    if(!validCode(session)) return;
    if(type===(host?'guest-ice':'host-ice')) {
      if(!part || typeof part.candidate!=='string' || part.candidate.length>2048) return;
      if (!host && !peer) {
        if (!waiting.has(session) && waiting.size<4) waiting.set(session,[]);
        const list=waiting.get(session);
        if (list && list.length<24) list.push(part);
      } else if(peer?.session===session && !peer.live) {
        if(peer.net?.pc) peer.net.addIce(part);
        else if(peer.queue.length<24) peer.queue.push(part);
      }
    } else if(typeof part==='string' && part.length<24000) {
      if(!host && type==='offer' && !peer) dial(remote,session,part);
      if(host && type==='answer' && peer?.session===session && peer.net && !peer.answered) {
        peer.answered=true;
        peer.net.acceptReply(part).catch(()=>drop(peer));
      }
    }
  }
  const timer=setInterval(()=>{
    const now=Date.now();
    for(const peer of peers.values()) {
      if(!peer.live) {
        if (now-peer.created>11000) drop(peer);
      } else if (silent(peer,now)) drop(peer);
      else peer.send({type:'beat'});
    }
    if(!host && !peers.size) hello();
  },1600);
  if(!host) hello();
  return ()=>{
    closed=true;
    clearInterval(timer);
    signal.close();
    for(const peer of peers.values()) drop(peer,false);
    waiting.clear();
  };
}
