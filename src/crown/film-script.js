import { companions, script } from './chronicle.js';

// A shot names an action and its framing. Times are in seconds of film,
// never game time. The camera travels from the first mark to the second.
const views={
  city:[[2,4.9,18,-1,3,-3],[-.4,3.1,12,-.5,2.7,-2]],
  two:[[-.2,2,8,-.23,1.94,0],[.44,1.8,6.6,-.22,2.03,0]],
  driver:[[-.22,2.24,3.89,-1.42,2.27,0],[.45,2.51,3.1,-1.35,2.25,0]],
  ranger:[[-.79,2.35,3.72,.87,2.49,0],[-.71,2.54,2.98,.99,2.54,0]],
  rubble:[[-.8,2.3,8,0,2.1,0,0],[.72,1.23,8,0,1.37,0,.16]],
  waking:[[-1,.64,3.66,.67,.61,-.54,.104],[-.81,1.48,5.83,.54,1.68,0,0]],
  doorway:[[1.33,2,9.61,0,2.15,-2],[.21,2.65,9.13,-.12,2.31,-1.74]],
  vault:[[2.97,1.65,11,-.57,2.352,-2],[-.67,2.86,8,-.15,2.05,-1.56]],
  ally:[[.66,2.1,3.32,-1.38,2.31,-.45],[.05,2.25,3.06,-1.393,2.3,-.42]],
  lock:[[.45,1.34,.65,0,2.4,-4],[.09,1.41,2.22,0,2.24,-4]],
  boat:[[1.45,.66,3.91,-.86,.47,.46],[.63,.29,2.86,-1.03,.34,.51]],
  shame:[[-1.52,2.49,4.25,.88,2.52,.04],[-1.04,2.9,2.57,1.03,2.49,.02]],
  token:[[-.56,1.56,3.33,-1.19,1.54,.08],[-.24,1.53,2.44,-1.16,1.53,.08]],
  wheel:[[.89,1.81,4.65,-.62,1.5,0],[-.22,1.32,3.69,-.88,1.57,0]],
  bells:[[4.96,1.27,5.57,0,2,-1.4],[-.86,2.36,4.69,-1.02,1.91,-1.07]],
  span:[[-3.63,6.75,11,0,1,-2],[1.85,5.14,8.6,.07,1,-2]],
  promise:[[1,4.2,10,-.45,1.82,0],[-1,3.02,7.84,-.24,1.94,0]],
  friend:[[.86,2.33,4.31,-1.45,2.1,-.43],[.36,2.43,3.97,-1.31,2.19,-.43]],
  mask:[[.44,2.21,5.38,-1.47,4.51,-1.02],[1.22,3.32,3.36,-1.49,4.67,-1.03]],
  gaoler:[[-.13,1.51,15,0,3.4,-.74],[2.04,1.96,13.27,-.34,3.38,-.7]],
  door:[[.21,.36,2.22,.18,.44,-1.54],[-.67,.19,-.64,.03,.43,-3.54]],
  passage:[[3.26,1.91,20,0,3.42,0],[-2.8,2.82,17,0,3.55,0]],
  storm:[[-4.3,2.14,16,.67,3.01,0,.09],[3.77,1.74,14,1,2.57,0,-.11]],
  wreck:[[4.22,2.81,13,.73,2.63,0,.09],[1.68,.71,11,1.03,1.66,0,.28]],
  island:[[-1.26,2.31,10,0,2.04,-5],[2.63,3.66,16,.32,2.46,-7]],
  ruins:[[1.4,2,1.9,0,3.22,-13],[.13,1.6,-2.42,0,3.51,-12]],
};

function shot(id,view,duration,who,line,cue) {
  const place={
    open:'Highmere · The quay',return:'Highmere · The quay',reunion:'Highmere · The quay',
    sail:'Southbound · Dawn',hunt:'The southern reefs',boat:'On deck',refuse:'On deck',home:'On deck',helm:'On deck',
    shoal:'On deck',walk:'On deck',sorry:'On deck',break:'The southern reefs',
  }[id];
  return {id,camera:views[view],duration,who,line,cue,place};
}

export function screenplay(key,after,j) {
  const c=companions[j.companion], a=c.name;
  const mint=j.route[2]==='kiln',tower=j.route[4]==='choir';
  const scene=(title,...shots)=>({key,title,place:script[key].place,shots});
  const s=shot;
  switch(key) {
    case 'gate':return !after?scene('The last wagon',
      s('city','city',2.85,'Captain of the watch','Drop the gate! That’s an order!','bell'),
      s('bess','driver',4.25,'Bess · Wagon driver','Fen! My sister’s down there. Rill. She’s in the cells.'),
      s('promise','promise',3.9,'Bess','Three knocks on the grate. She’ll know it’s me.','signal'),
      s('hold','ranger',3.1,'Fen','Keep a seat for her. I’ll go.')):
    scene('Sixty-three',
      s('ninth','two',2.8,'Bess','Did she answer? Fen?','bell'),
      s('listen','ranger',2.42,'Beneath the gate','Three knocks.','knock'),
      s('order','city',2.65,'Captain of the watch','They’re on the bridge! Shut it!'),
      s('lie','shame',3.95,'Fen','Nobody answered, Bess. Go.'),
      s('fall','rubble',3.37,'Bess · Highmere falls','Fen!','crash'));
    case 'cells':return !after?scene('The wrong side of the bars',
      s('wake','waking',3.55,'Fen','Bess? Did the wagon get across?','wash'),
      s('rescue','ally',3.95,a,c.first),
      s('keys','vault',3.1,a,'Those two have our keys. Can you stand?')):
    scene('The pipes',
      s('free','doorway',2.65,'Beyond the north door','Three taps travel up the pipes.','knock'),
      s('reply','two',3.16,'Fen','I hear you! Keep doing that!','answer'));
    case 'kiln':return !after?scene('The price of a seat',
      s('furnace','vault',3.33,a,'All that brass. Why melt it down?','fire'),
      s('memory','ranger',3.53,'Fen','Ferry tokens. There’s a name on every one.')):
    scene('Paid in full',
      s('coin','token',2.9,a,'Here. This one’s still warm.','chime'),
      s('fare','ranger',4.12,'Fen','Rill. She bought a seat. They locked her up anyway.'));
    case 'crypt':return !after?scene('Paper boats',
      s('light','boat',3.42,a,'Mind your feet. There’s a candle in that one.','wash'),
      s('water','vault',2.9,'Fen','Somebody’s folded these by hand.')):
    scene('A letter',
      s('paper','boat',3.48,'On the folded paper','Bess, I can hear your bad wheel squeaking.','chime'),
      s('ink','ranger',3.46,'Fen','Rill. She was right under the cart.'));
    case 'sluice':return !after?scene('The woman at the wheel',
      s('wheel','wheel',3.48,'Rill',mint?'That’s my token. Where did you get it?':'My letter! Did Bess send you?','chain'),
      s('rill','ally',3.35,'Rill','She’d have come herself. Is she hurt?'),
      s('wait','ranger',3.77,'Fen','She got across. Here, let me take the weight.')):
    scene('What Fen heard',
      s('confess','shame',4.45,'Fen','I heard you. I told Bess nobody answered.'),
      s('holdfast','ally',4.08,'Rill','I heard that too, Fen. It’s a grate.'),
      s('lastWord','two',3.76,'Rill','Keep turning. There’s a man in there with one leg.','chain'),
      s('reckon','friend',3.87,a,c.answer));
    case 'choir':return !after?scene('The order',
      s('chimes','bells',3.31,'From the bells','Nobody answered, Bess. Go.','bell'),
      s('echo','ranger',3.35,'Fen','How many times have they played that?')):
    scene('A gap in the ringing',
      s('silence','bells',2.56,'Rill','Listen. That’s the tide.','wash'),
      s('moor','two',3.72,'Rill','If the Magpie’s still afloat, I can get us out.'));
    case 'bridge':return !after?scene('One at a time',
      s('bridge','span',3.3,'Rill','One at a time. Wait till I say.','chain'),
      s('rear','ranger',2.89,'Fen','You go. I’ll bring up the rear.')):
    scene('A hand on the rope',
      s('rope','ranger',2.8,'Rill','Give me your hand. Fen!','chain'),
      s('ship','ally',3.91,'Rill','See those red sails? That’s my girl.'));
    case 'warden':return !after?scene('The captain of the watch',
      s('offer','mask',3.92,'The Gaoler','Take the key, ranger. Walk out alone.','chain'),
      s('know','ranger',3.57,'Fen','Captain? You were up there with me.'),
      s('threat','gaoler',4.05,'The Gaoler',tower?'Want the bells to tell them what you did?':'Cut the rope. You’ve left them once.')):
    scene('The last door',
      s('outside','lock',3.38,a,'No keyhole on this side. Try the gap.','wash'),
      s('truth','shame',3.63,'Fen','Can anybody hear me? There are people down here!'),
      s('slide','door',3.1,'Fen','Here. I’m sliding you the key.','chime'));
    case 'dawn':return scene('The Magpie',
      s('open','doorway',3.28,'Bess','I drove all the way across that bridge.','chain'),
      s('return','driver',4.05,'Bess','Got to the other side. Looked at the empty seat.'),
      s('reunion','two',3.26,'Rill','You came back for me.','chime'),
      s('sail','passage',4.0,'Bess','I had to borrow your ship.','sail'),
      s('hunt','storm',3.792,'Bess','Rill! They’re gaining on us!','storm'),
      s('boat','ally',3.92,'Captain Rill','The boat takes eight. Give me eight names.'),
      s('refuse','ranger',3.08,'Fen','How deep is it past that reef?'),
      s('shoal','ally',3.18,'Captain Rill','Waist deep. Fen, don’t.'),
      s('walk','ranger',2.87,'Fen','They could walk ashore.'),
      s('home','ally',5.8,'Captain Rill','Dad used to stand me on his boots so I could reach this wheel.'),
      s('sorry','ranger',2.75,'Fen','Rill, I’m sorry.'),
      s('helm','two',4.25,'Captain Rill','Other side. Both hands. Pull!','bell'),
      s('break','wreck',3.75,'The reef','The mast snaps.','crash'),
      s('beach','island',3.61,'Fen','We’re one short. Where’s the girl in blue?','wash'),
      s('shore','two',3.8,a,'She’s with Bess. Sit down before you fall down.'),
      s('forest','ruins',3.24,'From the jungle','Three knocks.','knock'),
      s('hear','ranger',2.68,'Fen','I hear you.'));
  }
}
