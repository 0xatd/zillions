// Two original exercise columns (NOT recovered wave origins); no full playthrough.
import {SIEGE_TRIALS,runCastleSiegeTrial} from './castle-siege-drill.mjs';
const H=380,W=H*190/238,L=(384-W)/2,uv=(x,z)=>[(x-L)/W,(z-2)/H];
SIEGE_TRIALS.P06={
 name:'The Quiet Line',
 choke:uv(223,105),
 fronts:[uv(195,123),uv(231,112)],
 gather:[uv(198,101),uv(225,109)]
};
for(const tactic of ['hold','mobile'])console.log(JSON.stringify(runCastleSiegeTrial('P06',tactic)));
