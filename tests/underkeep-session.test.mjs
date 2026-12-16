import test from 'node:test';
import assert from 'node:assert/strict';
import { session } from '../src/underkeep/session.js';
import { randomCode, silent, LOAD_TIMEOUT } from '../src/underkeep/transport.js';
import { checksum } from '../src/underkeep/round.js';

// Queue packets until the next flush, like an ordered data channel. Keep
// each connection distinct even when two players switch sides.
function lobby(t) {
  // A shared Node global would make every guest present the first guest's
  // private return ticket. Leave per-tab persistence to the browser test.
  const store=Object.getOwnPropertyDescriptor(globalThis,'sessionStorage');
  Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:undefined});
  t.after(()=>{
    if(store) Object.defineProperty(globalThis,'sessionStorage',store);
    else delete globalThis.sessionStorage;
  });
  let server;
  const room=randomCode(),mail=[],errors=[];
  const opts={room,notice(){},change(){},fail:reason=>errors.push(reason)};
  function player(role,key,network) {
    const s=session({...opts,role,key,network});
    t.after(()=>s.close());
    return s;
  }
  function flush() {
    let budget=500;
    while(mail.length && --budget) mail.shift()();
    assert.ok(budget,'traffic settled');
  }
  const host=player('host','sniper',(room,isHost,handlers)=>{server=handlers;});
  const join=key=>{
    let client,open=true;
    const guest=player('guest',key,(room,isHost,handlers)=>{client=handlers;});
    const close=()=>{
      if(!open) return;
      open=false;
      server.lost(hostLink);client.lost(guestLink);
    };
    const pipe=(handler,to)=>msg=>{
      const copy=JSON.parse(JSON.stringify(msg));
      mail.push(()=>{if(open) handler.data(to(),copy);});
    };
    let hostLink={close,seat:undefined,send:pipe(client,()=>guestLink)};
    let guestLink={close,send:pipe(server,()=>hostLink)};
    // The real transport checks unauthenticated links after seven seconds.
    // Model the first guest claim on the live link directly.
    client.open(guestLink);
    flush();
    guest.reconnect=()=>{
      close();
      flush();
      open=true;
      hostLink={close,send:pipe(client,()=>guestLink)};
      guestLink={close,send:pipe(server,()=>hostLink)};
      client.open(guestLink);
      flush();
      return hostLink;
    };
    return guest;
  };
  return {join,host,flush,errors};
}

test('a slow arena rebuild survives missed heartbeats and silence still expires',()=>{
  const peer={last:1000,loadingUntil:1000+LOAD_TIMEOUT};
  for(let ms=1000;ms<=65000;ms+=1600) assert.equal(silent(peer,ms),false);
  assert.equal(peer.probeAt,undefined);
  peer.loadingUntil=0;
  // A blocked client must get a turn to process queued packets too.
  assert.equal(silent(peer,66000),false);
  assert.equal(silent(peer,67600),false);
  assert.equal(silent(peer,69200),true);
});

test('a returning hero keeps bot cover until its own screen is ready',t=>{
  const {host,join,flush,errors}=lobby(t);
  const a=join('turtle');
  a.send({type:'ready'});flush();
  host.send({type:'start'});flush();
  a.send({type:'loaded'});host.send({type:'loaded'});flush();
  host.tick();flush();
  const link=a.reconnect();
  const now=Date.now();
  assert.ok(link.loadingUntil>now+60000);
  assert.equal(a.id,host.id);
  for(let i=0;i<20;i++) {host.tick();flush();}
  assert.equal(host.round.game.bots[a.seat],true);
  assert.equal(checksum(a.round.game),checksum(host.round.game));
  a.send({type:'loaded'});flush();
  assert.equal(link.loadingUntil,0);
  host.tick();flush();
  assert.equal(host.round.game.bots[a.seat],false);
  assert.equal(checksum(a.round.game),checksum(host.round.game));
  assert.deepEqual(errors,[]);
});

test('Loading gate releases a player that leaves while opening the arena',t=>{
  const {host,join,flush}=lobby(t);
  const a=join('axe');
  a.send({type:'ready'});flush();
  host.send({type:'start'});flush();
  host.send({type:'loaded'});
  assert.ok(host.waiting);
  a.close();flush();
  assert.ok(!host.waiting);
  host.tick();
  assert.equal(host.round.game.steps,1);
  assert.equal(host.round.game.bots[1],true);
});

test('Four players share a result, repair a dropped turn and rematch by consent',t=>{
  const {host,join,flush,errors}=lobby(t);
  const guests=['turtle','lina','axe'].map(join);
  const players=[host,...guests];
  const [a,b,c]=guests;
  assert.deepEqual(players.map(p=>p.seat),[0,1,2,3]);
  host.send({type:'start'});
  assert.equal(host.phase,'lobby');
  for(const guest of guests) guest.send({type:'ready'});
  flush();
  host.send({type:'start'});flush();
  for(const p of players) p.send({type:'loaded'});
  flush();
  for(const p of players) assert.ok(!p.waiting);
  assert.equal(host.round.game.practiceSeat,-1);
  b.send({type:'input',seat:0,cmd:{type:'buy',key:'tonic'}});flush();
  host.tick();flush();
  assert.equal(c.round.game.heroes[2].items[0],'tonic');
  assert.notEqual(c.round.game.heroes[0].items[0],'tonic');
  a.round.game.steps--;
  host.tick();flush();
  assert.equal(checksum(a.round.game),checksum(host.round.game));
  const first=host.id;
  for(let i=0;i<18000 && host.phase==='playing';i++) {
    host.tick();flush();
  }
  for(const p of players) {
    assert.equal(p.phase,'result');
    assert.equal(p.id,first);
    assert.equal(checksum(p.round.game),checksum(host.round.game));
  }
  for(const p of [a,b,host]) p.send({type:'again'});
  flush();
  assert.equal(host.phase,'result');
  c.send({type:'again'});flush();
  assert.notEqual(host.id,first);
  for(const p of players) {
    assert.equal(p.id,host.id);
    assert.equal(p.phase,'playing');
    assert.equal(p.round.game.steps,0);
    assert.ok(p.waiting);
  }
  assert.deepEqual(errors,[]);
  host.close();flush();
  assert.deepEqual(errors,Array(3).fill('The host closed this room.'));
});

test('A host reloading between a guest exit and the next tick restores bot control',t=>{
  const {host,join,flush}=lobby(t);
  const a=join('turtle');
  a.send({type:'ready'});flush();
  host.send({type:'start'});flush();
  a.send({type:'loaded'});host.send({type:'loaded'});flush();
  host.tick();flush();
  a.close();flush();
  const {slots,round,id,room}=host;
  assert.ok(slots[1].bot && !round.game.bots[1]);
  const saved={slots,tokens:[null,null,null,null],
    run:{id,initial:round.initial,orders:round.log,to:round.game.steps}};
  host.close(true);
  const restored=session({role:'host',room,key:'sniper',network(){},change(){},saved});
  t.after(()=>restored.close());
  restored.tick();
  assert.deepEqual(restored.round.game.bots,[false,true,true,true]);
});

test('A guest retries repair when another bad turn arrives inside the host cooldown',t=>{
  t.mock.timers.enable({apis:['Date','setInterval'],now:50000});
  const {host,join,flush,errors}=lobby(t);
  const a=join('turtle');
  a.send({type:'ready'});flush();
  host.send({type:'start'});flush();
  a.send({type:'loaded'});host.send({type:'loaded'});flush();
  host.tick();flush();
  for(let i=0;i<2;i++) {
    a.round.game.steps--;
    host.tick();flush();
  }
  assert.notEqual(a.round.game.steps,host.round.game.steps);
  t.mock.timers.tick(6000);flush();
  host.tick();flush();
  assert.equal(checksum(a.round.game),checksum(host.round.game));
  assert.deepEqual(errors,[]);
});

test('Only practice asks for forgiving enemy decisions',t=>{
  const s=session({role:'solo',key:'vesper',change(){},notice(){},fail:assert.fail});
  t.after(()=>s.close());
  s.send({type:'start'});
  assert.equal(s.round.game.practiceSeat,0);
  assert.deepEqual(s.round.game.bots,[false,true,true,true]);
});
