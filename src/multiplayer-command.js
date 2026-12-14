import { BUILDER_ORDERS } from './builder-orders.js';
import { gameKit } from './wall-kit.js';
import { normalizeRaiseGroup } from './fortification-group.js';
import { validAbilitySlot } from './hero-abilities.js';
// The transport identifies a guest seat; packet payloads never choose it.
// Return a minimal command or null before anything enters the lockstep queue.
export function guestCommand(input, player, playerCount, game=null) {
  if (!Number.isInteger(playerCount) || playerCount < 2 || playerCount > 4) return null;
  if (!Number.isInteger(player) || player < 1 || player >= playerCount) return null;
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  if (input.p !== undefined && input.p !== player) return null;
  const command = { t: input.t, p: player };
  const integer = value => Number.isSafeInteger(value) && value >= 0;
  const text = value => typeof value === 'string' && value.length > 0 && value.length <= 64;
  const axis = value => Number.isFinite(value) && Math.abs(value) <= 1;
  switch (input.t) {
    case 'expandBase':return game?.commanderBases && integer(input.s) && input.s<game.map.sites.length?{...command,s:input.s}:null;
    case 'diplomacy':return game?.castleRelations && input.action==='offer' && integer(input.to) && input.to<playerCount && input.to!==player ? {...command,to:input.to,action:'offer'} : null;
    case 'builderOrder':return game?.commanderBases && typeof input.s==='string' && Object.hasOwn(BUILDER_ORDERS,input.s)?{...command,s:input.s}:null;
    case 'builderReserve':return game?.commanderBases && integer(input.gold)&&input.gold<=1000?{...command,gold:input.gold}:null;
    case 'builderPause':return game?.commanderBases && typeof input.on==='boolean'?{...command,on:input.on}:null;
    case 'builderDoctrine':return game?.commanderBases && ['tower','wall'].includes(input.kind) && (input.kind==='tower'?['ask','ballista','flame']:['ask','shock','bastion']).includes(input.branch)?{...command,kind:input.kind,branch:input.branch}:null;
    case 'builderZone': {
      if (!game?.commanderBases || typeof input.on !== 'boolean' || !Array.isArray(input.ids) || input.ids.length > 400 || !input.ids.every(integer)) return null;
      return { ...command, on: input.on, ids: [...new Set(input.ids)].sort((a, b) => a - b) };
    }
    case 'hdir':
      return axis(input.x) && axis(input.z) && typeof input.s === 'boolean'
        ? { ...command, x: input.x, z: input.z, s: input.s } : null;
    case 'hhalt':
      return ['stop','hold'].includes(input.k) ? {...command,k:input.k} : null;
    case 'horder': {
      const coord = (value) => Number.isFinite(value) && value >= 0 && value <= 512;
      const kind = input.k === 'attack' ? 'attack' : input.k === 'move' ? 'move' : null;
      if (!kind || !coord(input.x) || !coord(input.z)) return null;
      if (input.id !== undefined && input.id !== null && !integer(input.id)) return null;
      const order = {
        ...command,
        x: Math.round(input.x * 64) / 64,
        z: Math.round(input.z * 64) / 64,
        k: kind,
      };
      if(input.rival!=null){
        if(!game?.castleRelations || !integer(input.rival) || input.rival>=playerCount || input.rival===player || input.id!=null || kind!=='attack')return null;
        if(input.site!=null){if(!integer(input.site)||input.site>=game.map.sites.length)return null;order.site=input.site;}
        order.rival=input.rival;
      }
      if (input.id != null) order.id = input.id;
      return order;
    }
    case 'dodge':
      return axis(input.x) && axis(input.z) ? { ...command, x: input.x, z: input.z } : null;
    case 'pay':
      return typeof input.on === 'boolean' ? { ...command, on: input.on } : null;
    case 'outpost':
      return game?.conquest && integer(input.site) && input.site < game.conquest.sites.length
        && (input.kind === 'camp' || input.kind === 'spring')
        ? { ...command, site: input.site, kind: input.kind } : null;
    case 'callPost':
    case 'fieldOrder':
      return game?.conquest && Number.isInteger(input.site) && input.site >= (input.t === 'callPost' ? 0 : -1)
        && input.site < game.conquest.sites.length
        ? { ...command, site: input.site } : null;
    case 'callKeep':
      return game?.conquest && typeof input.attack === 'boolean' ? { ...command, attack: input.attack } : null;
    case 'armyRally':
    case 'rally':
      if (input.t === 'armyRally' && !game?.conquest) return null;
      return Number.isFinite(input.x) && Number.isFinite(input.z) && input.x >= 0 && input.z >= 0 && input.x <= 512 && input.z <= 512 ? {...command,x:Math.round(input.x*64)/64,z:Math.round(input.z*64)/64} : null;
    case 'raise': {
      if (!integer(input.id)) return null;
      if (input.b !== undefined && !text(input.b)) return null;
      return { ...command, id: input.id, ...(input.b ? { b: input.b } : {}) };
    }
    case 'raiseGroup': {
      const group = normalizeRaiseGroup(input);
      return group ? { ...command, ...group } : null;
    }
    case 'unraise':
      return integer(input.id) ? { ...command, id: input.id } : null;
    case 'stance':
      return ['defend', 'guard', 'attack'].includes(input.s) ? { ...command, s: input.s } : null;
    case 'heroUpgrade':
      return text(input.key) ? { ...command, key: input.key } : null;
    // `choose` was the removed build-mode branch and is not a lockstep command.
    case 'setGate':return (game?.commanderBases || gameKit(game)?.doors) && integer(input.id) && typeof input.open==='boolean' && game.plots.some(q=>q.id===input.id && (!game.commanderBases || q.ownerSeat===player) && q.gate)?{...command,id:input.id,open:input.open}:null;
    case 'reinforceDoor':return gameKit(game)?.doors && integer(input.id) && game.plots.some(q=>q.id===input.id && q.gate && (!game.commanderBases || q.ownerSeat===player))?{...command,id:input.id}:null;
    case 'restoreRuin': return integer(input.id)?{...command,id:input.id}:null;
    case 'found':
      return integer(input.s) ? { ...command, s: input.s } : null;
    case 'drop':
      if (input.i !== undefined && (!Number.isSafeInteger(input.i) || input.i < -1)) return null;
      if (input.key !== undefined && !text(input.key)) return null;
      return { ...command, i: input.i ?? -1, ...(input.key === undefined ? {} : { key: input.key }) };
    case 'blessing':
      return integer(input.i) ? { ...command, i: input.i } : null;
    case 'focus':
      return input.id === null || integer(input.id) ? { ...command, id: input.id } : null;
    case 'uorder': {
      // Box-selected troops: ids are plain integers, at most a squad's worth.
      const coord = (value) => Number.isFinite(value) && value >= 0 && value <= 512;
      if (!coord(input.x) || !coord(input.z) || !Array.isArray(input.ids) || !input.ids.length || input.ids.length > 64) return null;
      if (!input.ids.every((id) => integer(id))) return null;
      const kind = input.k === 'attack' ? 'attack' : 'move';
      const order = { ...command, x: Math.round(input.x * 64) / 64, z: Math.round(input.z * 64) / 64, k: kind, ids: [...new Set(input.ids)].sort((a, b) => a - b) };
      if (kind === 'attack' && input.id != null) { if (!integer(input.id)) return null; order.id = input.id; }
      return order;
    }
    case 'cast':
      if (input.slot !== undefined && !validAbilitySlot(input.slot)) return null;
      if (input.id !== undefined && !integer(input.id)) return null;
      if ((input.x !== undefined || input.z !== undefined) && !(Number.isFinite(input.x) && Number.isFinite(input.z) && input.x >= 0 && input.z >= 0)) return null;
      if (input.stepIn !== undefined) {
        if (input.stepIn !== true || input.slot === undefined) return null;
        if (input.id !== undefined) return input.x === undefined
          ? { ...command, slot:input.slot, id:input.id, stepIn:true } : null;
        if (input.x === undefined || !game?.conquest || !(input.x < game.map?.size && input.z < game.map.size)) return null;
        return { ...command, slot:input.slot, x:input.x, z:input.z, stepIn:true };
      }
      return {...command, ...(input.slot !== undefined ? {slot:input.slot} : {}), ...(input.id !== undefined ? {id:input.id} : {}), ...(input.x !== undefined ? {x:input.x,z:input.z} : {})};
    case 'towerpri':
      // The tower picked in the building panel, if any; else the nearest.
      return input.id === undefined || integer(input.id) ? { ...command, ...(input.id !== undefined ? { id: input.id } : {}) } : null;
    case 'swapset':
      return command;
    // Builder strategy spends the shared treasury: only the host can set it.
    // Guest packets, including forged p:0 packets, cannot enter those commands.
    default: return null;
  }
}
