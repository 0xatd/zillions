// Music follows presentation state only. This module never writes to the
// simulation, snapshots, or shared co-op state.
import { castleSideResult } from './castle-relations.js';

export function localScoreWin(game, seat) {
  if (!game?.over || !game.castleRelations) return game?.won;
  return !!castleSideResult(game.castleRelations)?.winners.includes(seat);
}

export const CASTLE_CUES = Object.freeze({
  preparation: 'Stones at Dawn',
  scouting: 'The Chalk Road',
  warning: 'Signal on the Ridge',
  assault: 'Iron Above the Clouds',
  repair: 'Lanterns in the Breach',
  rally: 'Standard Through the Smoke',
});

const MINIMUM_CUE_SECONDS = 8;
const ASSAULT_RELEASE_SECONDS = 10;
const CUE_CONFIRM_SECONDS = { preparation: 2, scouting: 3, warning: 0.75, assault: 0.75, repair: 2, rally: 2 };
const URGENT_CUES = new Set(['warning', 'assault']);
const REPAIR_ORDERS = new Set(['repair', 'rebuild']);

// Use only public post state, the listener's orders and their own Keep.
// Distant enemies behind fog must never change the music.
function bannerCue(game, nearby, seat) {
  const hero = game.heroes[seat] || game.heroes[0];
  const keep = game.hqFor(seat);
  if (keep && keep.hp < keep.maxHp * .32) return 'warning';
  if (hero.dead) return 'repair';
  const { sites } = game.conquest;
  if (nearby >= 2 || sites.some(s => s.contested && Math.hypot(hero.x - s.x, hero.z - s.z) < 10)) return 'assault';
  if (hero.raidSeat != null || sites.filter(s => s.owner === (seat >> 1)).length >= 2) return 'rally';
  if (sites.some(s => s.claimant != null && s.owner === (seat >> 1))) return 'warning';
  return 'scouting';
}

function classify(game, nearby, seat) {
  if (game.conquest) return bannerCue(game, nearby, seat);
  if (game.phase === 'found') return 'preparation';
  if (nearby >= 4 || game.firstSiege?.stage === 'defend') return 'assault';
  if (game.ironRain.prep > 0 || game.firstSiege?.stage === 'opening') return 'preparation';
  if (game.upcomingSiege().some(({ seconds }) => seconds <= 12)) return 'warning';
  if (game.plots.some(plot => !plot.offMap && REPAIR_ORDERS.has(plot.work?.mode))) return 'repair';
  if (game.stance === 'rally' || game.stance === 'attack') return 'rally';
  return 'scouting';
}

export class CastleScoreDirector {
  constructor() {
    this.game = null;
    this.time = 0;
    this.cue = null;
  }

  update(game, nearby = 0, seat = 0) {
    if ((!game?.ironRain && !game?.conquest) || game.over) {
      this.game = null;
      this.cue = null;
      return null;
    }

    const time = game.time;
    const next = classify(game, nearby, seat);
    if (game !== this.game || time < this.time) {
      this.game = game;
      this.time = time;
      this.cue = this.candidate = next;
      this.cueSince = this.candidateSince = time;
      return this.cue;
    }

    this.time = time;
    if (next !== this.candidate) {
      this.candidate = next;
      this.candidateSince = time;
    }
    const leavingAssault = this.cue === 'assault' && next !== 'assault';
    const stableFor = leavingAssault ? ASSAULT_RELEASE_SECONDS : CUE_CONFIRM_SECONDS[next];
    if (next === this.cue || time - this.candidateSince < stableFor) return this.cue;
    const urgent = !leavingAssault && URGENT_CUES.has(next);
    if (urgent || time - this.cueSince >= MINIMUM_CUE_SECONDS) {
      this.cue = next;
      this.cueSince = time;
    }
    return this.cue;
  }
}
