import {registerHooks} from 'node:module';import {createHash} from 'node:crypto';
const mode=process.argv[2]||'live';registerHooks({load(url,ctx,next){
 const r=next(url,ctx);
 if(mode==='without-cut'&&url.endsWith('/castle-reference-relief.js'))return {...r,source:String(r.source).replace('gradeCut(map);','')};
 if(mode==='without-coast'&&url.endsWith('/castle-reference.js'))return {...r,source:String(r.source).replace('applyCoastalRuinTerrain(map);','')};
 if(mode==='ungraded'&&url.endsWith('/castle-reference.js'))return {...r,source:String(r.source).replace('applyCoastalRuinTerrain(map);\n  gradeCastleIndexedJoins(map);','gradeCastleIndexedJoins(map);\n  applyCoastalRuinTerrain(map);')};
 return r;
}});
const {TerrainField}=await import('../src/terrain.js'),{CUSTOM_LEVELS}=await import('../src/config.js');const l=CUSTOM_LEVELS[0],m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),bad=[];
for(let z=1;z<m.size-1;z++)for(let x=1;x<m.size-1;x++)for(const [dx,dz]of [[1,0],[0,1]]){const delta=Math.abs(m.heightAt(x,z)-m.heightAt(x+dx,z+dz));if(delta>=.221&&m.isWalkable(x,z)&&m.isWalkable(x+dx,z+dz))bad.push([x,z,dx,dz,delta]);}
const xs=bad.map(v=>v[0]),zs=bad.map(v=>v[1]);console.log(JSON.stringify({mode,count:bad.length,bounds:bad.length?[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]:null,max:Math.max(0,...bad.map(v=>v[4])),sha:createHash('sha256').update(JSON.stringify(bad)).digest('hex')}));
