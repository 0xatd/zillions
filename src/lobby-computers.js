import { DIFFICULTY, HEROES, levelById } from './config.js';

// The current castle rules also apply to human-only games.
export function isCastleBotMatch(game) {
  return !!(game?.castleBotsV2 && game.commanderBases && Object.keys(game.computerSeats).length);
}

export function lobbySeatLimit(level, mode) {
  const map = levelById(level);
  if (map.laneDuel && !map.conquest) return 2;
  if (map.terrainStudy) return 1;
  return mode === 'labyrinth' ? 3 : 4;
}

export function normalizeHostSlots(raw, limit = 4, humans = 1) {
  const occupied = new Set(Array.isArray(humans) ? humans : Array.from({ length: humans }, (_, i) => i + 1));
  const slots = {};
  for (let seat = 1; seat <= limit; seat++) {
    const slot = raw?.[seat];
    if (!slot) continue;
    const team = Number.isInteger(slot.team) && slot.team >= 0 && slot.team < limit ? { team: slot.team } : {};
    let reservation;
    if (seat > 1 && slot.type === 'closed') reservation = { type: 'closed' };
    if (seat > 1 && slot.type === 'computer') reservation = {
      type: 'computer',
      hero: Object.hasOwn(HEROES, slot.hero) ? slot.hero : 'sniper',
      difficulty: Object.hasOwn(DIFFICULTY, slot.difficulty) ? slot.difficulty : 'normal',
      ...team,
    };
    if (!occupied.has(seat) && reservation) slots[seat] = reservation;
    else if (team.team != null) slots[seat] = team;
  }
  return slots;
}

export function addComputerCommanders(heroes, raw, limit = 4, seats = heroes.map((_, i) => i + 1), assignTeams = false) {
  const slots = normalizeHostSlots(raw, limit, seats);
  const withTeam = (hero, seat) => assignTeams ? { ...hero, team: slots[seat]?.team ?? seat - 1 } : hero;
  const lineup = heroes.map((hero, i) => withTeam(hero, seats[i]));
  for (const [seat, slot] of Object.entries(slots)) {
    if (slot.type === 'computer') lineup.push(withTeam({ k: slot.hero, computer: slot.difficulty }, Number(seat)));
  }
  return lineup;
}

export function hasRivalTeams(lineup) {
  return lineup.some((hero, index) => (hero.team ?? index) !== (lineup[0].team ?? 0));
}

// Roster labels use the same physical seat defaults as addComputerCommanders.
// A guest can be on the opposite side, so always describe sides from the host.
export function siegeLobbySides(mode, slots, humanSeats) {
  const team = seat => slots[seat]?.team ?? seat - 1;
  const hostTeam = team(1);
  const battle = mode === 'battle-or-ally';
  const enemy = seat => battle && team(seat) !== hostTeam;
  const bots = Object.keys(slots).filter(seat => slots[seat].type === 'computer');
  const enemies = bots.filter(enemy).length;
  return {
    team, hostTeam, battle, enemy,
    allies: bots.length - enemies,
    enemies,
    needsEnemy: battle && !enemies && !humanSeats.some(enemy),
  };
}
