const frames={
  eyne:[[-14,19,16,0,11,-22],[1,14,12,0,9.5,-19]],
  idol:[[3.7,6.5,3.7,0,7,-12],[-1.2,7.65,-1.8,0,7.6,-12]],
  door:[[-3,3,11,-.84,2.65,-1.5],[-1,2,9,-.94,2.29,-1]],
  two:[[.1,2.5,9,0,2.32,-.5],[-.52,2.15,6.8,-.13,2.03,0]],
  rill:[[.68,2.23,3.37,-1.37,2.32,-.45],[.03,2.43,2.73,-1.4,2.39,-.42]],
  eyes:[[-.78,2.35,3.4,.89,2.49,0],[-.41,2.61,2.17,1.03,2.64,0]],
  vow:[[-.86,2.45,3.5,.92,2.51,0],[-1.8,1.55,6.76,.26,2.14,0]],
};
const lines=[
  ['A place to sleep',
    ['eyne',4.25,'Rill','Eyne. My father used to spit over the rail when he said it.','storm'],
    ['rill',3.75,'Rill','Seven crews tried settling here. Seven empty camps.'],
    ['eyes',3.62,'Fen','There’s a dry spot up there. Above the tide line.'],
    ['two',2.62,'Rill','Take the mast. It’ll hold a roof.','wash']],
  ['The first mark',
    ['idol',2.94,'Bess','Fen? Who were you talking to out here?','knock'],
    ['rill',4.06,'Rill','Look at me. Since when have your eyes had green in them?'],
    ['eyes',4.37,'Fen','A woman came to the fire. Said we were sleeping in her house.']],
  ['The empty houses',
    ['eyne',2.94,'Fen','There. Third window up. See the light?','chime'],
    ['eyes',3.87,'Fen','It’s the little girl. She’s waving that blue blanket.'],
    ['rill',2.6,'Rill','Fen. She’s asleep on my lap.','wash']],
  ['The eighth hearth',
    ['door',3.31,'Bess','Try the latch. I made it out of your buckle.','chime'],
    ['eyes',3.36,'Fen','Bess, did you let anyone else in?'],
    ['rill',2.85,'Rill','Why? Who’s out there?'],
    ['vow',2.8,'Fen','Bess. Take your hand off that latch.'],
    ['eyne',5.8,'From inside the stone','Bess? It’s Fen. I found your sister. Open up.','knock']],
];

export function tide(j,eyes) {
  const [title,...list]=lines[eyes];
  return {key:'coast',place:'Orosythos · '+(eyes?'Dawn '+eyes:'Landfall'),title,eyes,
    houses:j.camp.houses.slice(0,eyes),
    shots:list.map(([id,duration,who,line,cue])=>({id,duration,who,line,cue,camera:frames[id]}))};
}

export function islandFilms(j) {
  return Array.from({length:Math.min(3,j.camp.nights)+1},(_,i)=>tide(j,i));
}
