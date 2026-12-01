// These alternate founding sites share the same registered pond approach.
// Select a single prospective occupation from the LOCAL scout (not the camera,
// another player's hero or fog emitter). After claim use the saved city owner.
// Individual pieces must still independently pass their actual vision test.
export function pondSurveyOwner(game,sites,hero){
 if(game?.phase!=='found')return sites?.[game?.site]?.referenceId??null;
 if(!hero||hero.dead)return null;
 let best=null,dist=19*19;
 for(const s of sites||[]){if(s.referenceId!=='played-SW'&&s.referenceId!=='P13')continue;
 const d=(s.x-hero.x)**2+(s.z-hero.z)**2;if(d<dist){dist=d;best=s.referenceId;}}
 return best;
}
