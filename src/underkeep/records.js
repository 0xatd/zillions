import {HEROES} from './heroes.js';

const key='zillions:underkeep:records:1';
const roles=['Recruit','Pathfinder','Keybearer','Vaultbreaker','Keeper'];
const marks=[0,50,160,400,1000];
export function mastery(points) {
  const i=marks.findLastIndex(n=>points>=n);
  return {name:roles[i],points,remaining:marks[i+1] ? marks[i+1]-points : 0};
}
export function result(g,seat,id,humanCount) {
  const h=g.heroes[seat];
  const won=g.outcome.winner===h.side,draw=g.outcome.winner===-1;
  const score=10+Math.min(4,h.banked)*5+Math.min(10,h.assists+h.kills)+(won?20:0);
  return {id,at:Date.now(),hero:h.key,won,draw,score,humanCount,
    seconds:Math.floor(g.time),kills:h.kills,deaths:h.deaths,assists:h.assists,banked:h.banked};
}
function valid(entry) {
  return entry && typeof entry.id==='string' && Object.hasOwn(HEROES,entry.hero)
    && typeof entry.won==='boolean' && typeof entry.draw==='boolean'
    && ['at','score','humanCount','seconds','kills','deaths','assists','banked']
      .every(k=>Number.isSafeInteger(entry[k]) && entry[k]>=0);
}
// Device-local honours only. They don't modify a hero's match stats and
// never enter account progression, server rewards or Fen's save slots.
export function records(storage=()=>localStorage) {
  let data={history:[],heroes:{},last:'sniper'},writable=true;
  function load() {
    if(!writable) return data;
    try {
      const parsed=JSON.parse(storage().getItem(key));
      if(!parsed) return data;
      const heroes={};
      for(const [name,h] of Object.entries(parsed.heroes||{})) {
        if (!Object.hasOwn(HEROES,name)) continue;
        if([h?.points,h?.wins,h?.played].every(n=>Number.isSafeInteger(n) && n>=0)) heroes[name]=h;
      }
      data={heroes,history:Array.isArray(parsed.history)?parsed.history.filter(valid).slice(0,30):[],
        last:Object.hasOwn(HEROES,parsed.last)?parsed.last:'sniper'};
    } catch { writable=false; }
    return data;
  }
  function store() {
    try { storage().setItem(key,JSON.stringify(data)); } catch {writable=false;}
  }
  return {
    load,
    get saved(){return writable;},
    select(k) {
      if(!Object.hasOwn(HEROES,k)) return;
      load();data.last=k;store();
    },
    finish(entry) {
      if(!valid(entry)) return false;
      load();
      if(data.history.some(old=>old.id===entry.id)) return false;
      const hero=data.heroes[entry.hero] ||= {wins:0,played:0,points:0};
      hero.points+=entry.score;
      hero.played++;
      if(entry.won) hero.wins++;
      data.history=[entry,...data.history].slice(0,30);
      store();
      return true;
    },
  };
}
