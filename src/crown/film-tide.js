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
    ['eyne',5,'Captain Rill','Eyne. See the oil on the stone? Even the rain won’t stick to it.','storm'],
    ['rill',4.6,'Rill','Seven crews tried to settle this coast. I found their hearths. Cold, every one.'],
    ['eyes',4.4,'Fen','Your ship kept us alive for nineteen days. Let’s give her one more.'],
    ['two',4.3,'Fen','Take the mast for roof beams. I’ll bring in the planks.','wash']],
  ['The first mark',
    ['idol',4.7,'At first light','Water beads like oil beneath the black frog’s eyes.','knock'],
    ['rill',4.1,'Rill','Hold still. There’s a green ring in your eyes. It wasn’t there yesterday.'],
    ['eyes',4.8,'Fen','Last night I heard a woman tapping through the floor. She wanted her house back.']],
  ['The empty houses',
    ['eyne',4.5,'The second morning','In Eyne, lights burn behind windows cut in solid stone.','chime'],
    ['eyes',4.6,'Fen','I can see the people inside. There’s a little girl with a blue blanket.'],
    ['rill',4.6,'Rill','Fen, she’s here. She’s asleep in my coat.','wash']],
  ['The eighth hearth',
    ['door',4.4,'Bess','I’ve put a door on the first house. Come and see.','chime'],
    ['eyes',4.5,'Fen','It showed me rooms for everyone. A fire. Dry clothes. All we had to do was go in.'],
    ['rill',3.9,'Rill','Seven crews. I kept wondering where the bones were.'],
    ['vow',4.2,'Fen','Bess, put a handle on both sides of our door. Promise me.'],
    ['eyne',4.7,'From inside the stone','Three knocks. Then a voice exactly like Fen’s. “I’m still in here.”','knock']],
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
