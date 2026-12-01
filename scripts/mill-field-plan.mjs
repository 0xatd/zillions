// To-scale site diagram, not a screenshot. Draw built footprints rather than
// decorative mesh extents. Dashes show actual connected walkable approach cells.
import {enableLocalCastleTrial,levelById,CASTLE_FLAGSHIP_ID} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';
import {writeFileSync} from 'node:fs';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),g=new Game(m,'normal','scott',null,l.id,'campaign');g.foundCity(m.sites.findIndex(s=>s.referenceId==='P09'));
for(const p of g.plots)if(!p.tier)g._construct(p,true);
const o=[],X=x=>36+14*(x-111),Y=z=>75+14*(z-136);
const rect=(x,y,w,h,color,stroke='none')=>o.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+color+'" stroke="'+stroke+'"/>');
const label=(x,y,text,size=16,color='#e3e9e5')=>o.push('<text x="'+x+'" y="'+y+'" font-family="DejaVu Sans,sans-serif" font-size="'+size+'" fill="'+color+'">'+text+'</text>');
rect(0,0,1020,640,'#17292a');label(32,42,'THE LAST GRIST  /  Western Mill Terrace',25);
for(let z=136;z<=171;z++)for(let x=111;x<=148;x++){const walk=m.isWalkable(x,z),build=m.isBuildable(x,z);rect(X(x),Y(z),14.1,14.1,walk?(build?'#486057':'#40584f'):'#293c40');}
for(const p of g.plots){if(p.kind==='wall')for(const [x,z]of p.tiles){const gate=p.arch.some(([a,b])=>x===a&&z===b);rect(X(x),Y(z),14,14,gate?'#eac574':'#e9ece9','#243738');}
else rect(X(p.x)+1,Y(p.z)+1,p.size*14-2,p.size*14-2,p.kind==='tower'?'#e08252':p.kind==='hq'?'#bcb9f0':p.kind.startsWith('camp_')?'#758ba4':'#728477','#304b42');}
for(const [i,x,y]of [['1',122.4,144.6],['2',132.3,164.4]]){o.push('<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="11" fill="#182626" stroke="#f3d38a"/>');label(X(x)-4,Y(y)+5,i,15);}
label(616,116,'1  /  WEST FREIGHT GATE',22);label(616,145,'Two-tile haul road through the high cut.');
label(616,170,'Two firing decks; towers flank the gate.');
label(616,242,'2  /  SOUTH SLED NOTCH',22);label(616,271,'One-tile gate where the sled trail drops.');label(616,296,'The next pair of towers sits outside it.');
label(616,366,'After the sluice winch fell, the millers');label(616,390,'hauled the last grain sled south. Hold');label(616,414,'the western cut, or push toward the');label(616,438,'exposed economy beyond the notch.');
for(const [i,c,t]of [[0,'#e08252','Tower'],[1,'#e9ece9','Wall / rifle deck'],[2,'#eac574','Friendly gate'],[3,'#bcb9f0','Keep'],[4,'#758ba4','Troop camp'],[5,'#728477','Economy']]){const x=36+(i%3)*180,y=590+Math.floor(i/3)*26;rect(x,y-13,15,15,c);label(x+23,y,t);}
const report=g.plots.map(p=>({id:p.id,kind:p.kind,xy:[p.x,p.z],cost:g.tierDef(p,1).cost,income:g.tierDef(p,1).income??0,wallWalk:p.wallWalk}));writeFileSync(process.argv[2]+'/placement.json',JSON.stringify(report,null,2));writeFileSync(process.argv[2]+'/plan.svg','<svg xmlns="http://www.w3.org/2000/svg" width="1020" height="640">'+o.join('\n')+'</svg>');
