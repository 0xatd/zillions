// Short optional captions on the simulation clock. Story beats that matter
// to a fast clear also appear in the illustrated scenes between rooms.
const lines = {
  gate:[
    [7,'Guard','I’ve got the stairs. Get to the gate!'],
    [22,'Bess','Up you come, love. Mind your blanket.'],
    [58,'Fen','I’m at the grate, Bess. Give me a moment.'],
    [98,'Guard','Fen! He’s ordered us to close it.'],
    [133,'Fen','Hold it! That cart’s full of kids.'],
    [177,'Bess','That empty seat’s taken. Move up.'],
    [214,'Guard','Quiet. Did you hear that?'],
    [228,'Fen','Three taps. Somebody’s alive.'],
    [252,'Bess','Fen? Was that her?'],
  ],
  cells:[[5,'Ally','Easy. You’ve been under that wall all night.'],[18,'Fen','Put your ear here. Can you hear them?']],
  kiln:[[6,'Fen','My mum had one of those on her key ring.'],[16,'Ally','That’s a whole ferry’s worth.']],
  crypt:[[6,'Ally','Careful! Don’t swamp the boats.'],[18,'Fen','Pass me that one. The ink’s still wet.']],
  sluice:[[6,'Rill','Little ones on the benches! Feet up!'],[25,'Fen','Rill, about your sister…']],
  choir:[[6,'Bell','Nobody answered. Nobody answered.'],[16,'Fen','Make it stop.']],
  bridge:[[6,'Ally','Leave the bags. Keep moving!'],[18,'Fen','Throw me the end of that rope!']],
  warden:[[4,'Gaoler','Your captain’s offering you a pardon.'],[11,'Fen','You sold those people.'],[17,'Gaoler','And you told her what, exactly?'],[23,'Fen','I lied. I heard her.']],
};
export function voices(key,ally) {
  return lines[key].map(([at,speaker,line])=>({at,speaker:speaker==='Ally'?ally.name:speaker,line}));
}
