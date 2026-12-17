// Blueprints are permanent. Once the first three nights are over the crew
// can keep going, choosing a new job for each storm without losing the town.
export const works={
  well:['Rain cistern','Collects clean water all night. You can stay at the fire.'],
  balm:['Infirmary','The fire heals Fen and his companion. Fetch water from the spring.'],
  beacon:['Watchfire','Scorches every enemy in the camp every two seconds.'],
  net:['Thorn fence','Cuts damage to camp in half when enemies get through.'],
  stairs:['High walk','Halves storm damage. The crew can carry supplies above the flood.'],
  stone:['Eyne shrine','The idol mends the whole camp, twice per night. Each prayer calls the deep.'],
  repair:['Brace the roofs','Restore 40 camp health when you finish the repairs.'],
  stores:['Dry stores','Keep the water clean and feed the crew. Restore 300 health to both heroes at each wave.'],
};
export const choices=[['well','balm'],['beacon','net'],['stairs','stone'],['repair','stores']];
export const titles=['The First Rains','The Empty Houses','A Light in Eyne','Storm watch'];
export const eyeNames=['Brown eyes','Green around the iris','Jade eyes','Glowing green eyes'];
export const night=j=>j.camp?.nights || 0;
export const season=j=>Math.min(3,night(j));
export const campRadius=5.8;
export const hasWorks=(g,key)=>g.mission.houses.includes(key) || (g.coast.built && g.mission.job===key);
export const cleanWater=g=>hasWorks(g,'well') || hasWorks(g,'stores');
export const canInvoke=g=>g.coast.hp<95 && g.coast.prayers<(hasWorks(g,'stone')?2:1);
export const fireside={x:40,z:43};
export const spring={x:57,z:36};
export const idol={x:40,z:17};
export const plots=[[32,48],[48,48],[40,50]];

export function readCamp(data) {
  if(!Number.isSafeInteger(data?.nights) || data.nights<0 || data.nights>999999 ||
     !Array.isArray(data.houses) || data.houses.length!==Math.min(data.nights,3) ||
     data.houses.some((id,i)=>!choices[i].includes(id))) return;
  return {nights:data.nights,houses:[...data.houses]};
}

const campLines=[
  [[1,'Rill','See those bundles? That was my deck. Bring them to the fire.'],
    [13,'Fen','Keep the little ones away from the water.'],[29,'Rill','What’s that crawling up the bank?']],
  [[1,'Fen','She knocked again. Under my bed this time.'],[14,'Rill','That ape can crush a boat. Watch its hands.'],
    [27,'Fen','The rain’s coming sideways. Get back!']],
  [[1,'Rill','Fen, you were talking in your sleep. In two voices.'],[18,'Fen','I could see every room in that city.'],
    [39,'Rill','Look up! There’s something circling the fire.']],
  [[1,'Bess','First dry night we’ve had. Let’s keep it that way.'],[20,'Rill','Hold the fire. It’s the only way home.']],
];

export function islandMission(j,job) {
  const day=season(j);
  if(!j.camp || !choices[day].includes(job)) return null;
  return {
    id:7+day,room:'coast',act:2,pattern:4,kind:'delve',biome:'coast',
    title:titles[day],eyes:day,beats:campLines[day].map(([at,speaker,line])=>({at,speaker,line})),night:night(j)+1,job,houses:[...j.camp.houses],
    objective:'Bring timber to the fire. Protect the camp through the storm.',
    tip:'Right-click gold rings for timber. The blue spring refills water. Stand at the frog to repair camp at a price.',
  };
}
