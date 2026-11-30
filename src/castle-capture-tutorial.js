// Timed occupation has no build-button confirmation. Evaluate each hint
// when it would be shown: a fast founder, a guest or a restored player may
// already own the Keep. Never announce unclaimed ground once it is theirs.
import {CASTLE_OCCUPATION_SECONDS as seconds} from './castle-occupation.js';
export const occupationIntro=`Stay inside an empty ruin for ${seconds} uncontested seconds to found your Keep.`;
export function occupationHint(game,seat,step,touch){
 if(!game?.castleCapture||game.over||game.heroes[seat]?.fallen)return null;
 const founded=!!game.hqFor(seat);
 if(step==='move')return touch?'Tap clear ground to move. Tap the minimap to look ahead.':'Right-click clear ground to move your hero.';
 if(step==='found')return founded?null:occupationIntro;
 if(step==='expand')return founded?`To expand, hold another empty ruin for ${seconds} seconds. Defend it to keep its gold and troops.`:null;
 if(step==='takeover')return founded&&game.castleRelations?`Break a rival command center, then hold the ruin for ${seconds} seconds to take it.`:null;
 return null;
}
