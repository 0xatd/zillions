import { createMatch, order, step, LIMIT } from './sim.js';
import { HEROES, ITEMS } from './heroes.js';

export const RATE = 20;
export const validSeat = n => Number.isInteger(n) && n >= 0 && n < 4;
export const heroKey = k => typeof k === 'string' && Object.hasOwn(HEROES,k);
const four = (a, valid) => Array.isArray(a) && a.length === 4 && a.every(valid);
const seedOK = n => Number.isInteger(n) && n >= 0 && n <= 0xffffffff;
const gear = new Set(ITEMS.map(i => i.key));
const slotOK = (n,max) => Number.isInteger(n) && n >= 0 && n < max;

// No packet gets to set a unit's owner, stats, currency, or effect. Only
// controls represented in the local command bar may enter the turn log.
export function input(cmd) {
  if (!cmd || typeof cmd !== 'object') return null;
  const {type,target,x,z,slot,key} = cmd;
  const point = Number.isFinite(x) && Number.isFinite(z) && Math.abs(x)<256 && Math.abs(z)<256;
  switch (type) {
    case 'attack':
      if (Number.isSafeInteger(target) && target>=0) return {type,target};
      return point ? {type,x,z} : null;
    case 'move': case 'ping': case 'dodge':
      return point ? {type,x,z} : null;
    case 'hold': case 'stop': return {type};
    case 'buy': return gear.has(key) ? {type,key} : null;
    case 'sell': case 'use': return slotOK(slot,6) ? {type,slot} : null;
    case 'cast':
      if (!slotOK(slot,4)) return null;
      if (point) return {type,slot,x,z};
      return x == null && z == null ? {type,slot} : null;
    default: return null;
  }
}

// Both ends run the same fixed tick. Only the host sequences human input.
// Sending the nonempty ticks and a watermark avoids streaming world geometry
// and lets a returning player rebuild a run without trusting a remote snapshot.
export function newRound({seed,keys,bots,practiceSeat=-1}) {
  if (!seedOK(seed) || !four(keys,heroKey) || !four(bots,b=>typeof b==='boolean')) throw Error('Invalid party');
  const initial = {seed,keys:[...keys],bots:[...bots],practiceSeat:validSeat(practiceSeat)?practiceSeat:-1};
  const game = createMatch({...initial,keys:[...keys],bots:[...bots]});
  return {initial,game,log:[],pending:[],start:0};
}

export function queue(round,seat,raw) {
  const cmd = input(raw);
  if (!cmd || !validSeat(seat) || round.game.outcome) return false;
  const list = round.pending;
  if (list.filter(a=>a[0]===seat && typeof a[1]!=='boolean').length>=6) return false;
  list.push([seat,cmd]);
  return true;
}

// Change control on a numbered tick, including disconnect and reconnect.
export function substitute(round,seat,bot) {
  if (!validSeat(seat) || typeof bot!=='boolean' || round.game.outcome) return;
  round.pending=round.pending.filter(([id])=>id!==seat);
  if (round.game.bots[seat]!==bot) round.pending.push([seat,bot]);
}

function advance(round,commands) {
  const g=round.game;
  if (commands.length) {
    round.log.push([g.steps,commands]);
    for (const [seat,cmd] of commands) {
      if (typeof cmd==='boolean') g.bots[seat]=cmd;
      else if (!g.bots[seat]) order(g,seat,cmd);
    }
  }
  step(g);
}

export function tick(round) {
  if (round.game.outcome) return;
  advance(round,round.pending);
  round.pending=[];
}

export function checksum(g) {
  const text=JSON.stringify(g);
  let hash=2166136261;
  for(let i=0;i<text.length;i++) hash=Math.imul(hash^text.charCodeAt(i),16777619);
  return hash>>>0;
}

export function frame(round,from=round.start) {
  const {game:g,log}=round;
  const last = log.findLastIndex(a=>a[0]<from);
  const packet={from,to:g.steps,orders:log.slice(last+1)};
  if (g.steps%100===0 || g.outcome) packet.hash=checksum(g);
  round.start=g.steps;
  return packet;
}

export function accept(round,packet) {
  const {from,to,orders,hash}=packet;
  const g=round.game;
  if (from!==g.steps || !Number.isInteger(to) || to<from || to>LIMIT*RATE+1 ||
      !Array.isArray(orders) || orders.length>to-from) return false;
  let cursor=0;
  while (g.steps<to) {
    if (g.outcome) return false;
    const next=orders[cursor];
    const commands=[];
    if (next) {
      if (!Array.isArray(next) || !Number.isInteger(next[0]) || next[0]<g.steps) return false;
      if (next[0]===g.steps) {
        if (!Array.isArray(next[1]) || next[1].length>28) return false;
        for(const pair of next[1]) {
          if(!Array.isArray(pair) || !validSeat(pair[0])) return false;
          const cmd=typeof pair[1]==='boolean' ? pair[1] : input(pair[1]);
          if (cmd===null) return false;
          commands.push([pair[0],cmd]);
        }
        cursor++;
      }
    }
    advance(round,commands);
  }
  round.start=g.steps;
  return cursor===orders.length && (hash===undefined || hash===checksum(g));
}

// Split by populated ticks so each historical window fits in a small
// reliable data-channel message. New live inputs follow on the same channel.
export function history(round,send) {
  let from=0,orders=[],bytes=0;
  for (const entry of round.log) {
    const length=JSON.stringify(entry).length;
    if (orders.length && bytes+length>11500) {
      send({from,to:entry[0],orders});
      from=entry[0];orders=[];bytes=0;
    }
    bytes+=length+1;
    orders.push(entry);
  }
  send({from,to:round.game.steps,orders,hash:checksum(round.game)});
}
