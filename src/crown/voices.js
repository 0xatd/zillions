// Short optional captions on the simulation clock. Story beats that matter
// to a fast clear also appear in the illustrated scenes between rooms.
const lines = {
  gate:[
    [7,'Guard','The wall will fill again. Take whichever gate needs you.'],
    [22,'Bess','Seven in each wagon. The girl with the blue blanket goes first.'],
    [58,'Fen','I’ll check the grate, Bess. I promise.'],
    [98,'Guard','They want the gate shut, Fen.'],
    [133,'Fen','Look at those lights. They’re still loading the carts.'],
    [177,'Bess','The last wagon’s mine. I’ll wait for your signal.'],
    [214,'Guard','Something’s knocking in the stones.'],
    [228,'Fen','Three taps means there’s somebody down there.'],
    [252,'Bess','Can you hear my sister yet?'],
  ],
  cells:[[5,'Ally','You were out for hours. The jailers split the keys.'],[18,'Fen','That sound again. Put your ear to the pipe.']],
  kiln:[[6,'Fen','I used to watch them stamp the coins.'],[16,'Ally','Look what they’re melting down.']],
  crypt:[[6,'Ally','Someone’s sending us lights.'],[18,'Fen','Keep one of those boats for me.']],
  sluice:[[6,'Rill','Get the little ones up on the benches!'],[25,'Fen','There’s something I have to tell you.']],
  choir:[[6,'Bell','All clear. All clear. All clear.'],[16,'Fen','I know that voice.']],
  bridge:[[6,'Ally','Take the front. I’ll watch behind us.'],[18,'Fen','If the bridge goes, they’ll need a rope.']],
  warden:[[4,'Gaoler','The fleet paid for every last one of them.'],[11,'Fen','They asked me if the cells were empty.'],[17,'Gaoler','And what did you tell them?'],[23,'Fen','I lied. There are people down here.']],
};
export function voices(key,ally) {
  return lines[key].map(([at,speaker,line])=>({at,speaker:speaker==='Ally'?ally.name:speaker,line}));
}
