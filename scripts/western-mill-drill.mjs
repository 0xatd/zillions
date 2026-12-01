// Scoped stress fixture: same spend/roster; hold the west haul road or
// rotate between the southern exit and the lip. Not a claim about authored hive origins.
import {SIEGE_TRIALS,runCastleSiegeTrial} from './castle-siege-drill.mjs';
const H=380,W=H*190/238,uv=(x,z)=>[(x-(384-W)/2)/W,(z-2)/H];
SIEGE_TRIALS.P09={name:'Western mill terrace',choke:uv(120,148),fronts:[uv(115,142),uv(134,172)],gather:[uv(130,151),uv(135,164)]};
console.log(JSON.stringify(['hold','mobile'].map(strategy=>runCastleSiegeTrial('P09',strategy)),null,2));
