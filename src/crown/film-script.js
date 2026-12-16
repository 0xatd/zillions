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
    break:'The southern reefs',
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
      s('city','city',3.9,'Captain of the watch','Drop the gate, ranger. The city is lost.','bell'),
      s('bess','driver',4.5,'Bess · Wagon driver','My sister’s in the cells. Will you check before I go?'),
      s('promise','promise',4,'Fen','If there’s anyone alive down there, they’ll knock three times.','signal'),
      s('hold','ranger',3.8,'Fen','You drive the last wagon, Bess. I’ll keep the road open.')):
    scene('Sixty-three',
      s('ninth','two',3.3,'Bess','That’s the last of them. Did you hear her?','bell'),
      s('listen','ranger',2.9,'Beneath the gate','Three knocks.','knock'),
      s('order','driver',3.1,'Captain of the watch','Keep it open and they’ll be across the bridge.'),
      s('lie','shame',3.5,'Fen','The cells are empty, Bess. Go.'),
      s('fall','rubble',3.7,'Highmere falls','Sixty-three make it across. Fen goes down with the wall.','crash'));
    case 'cells':return !after?scene('The wrong side of the bars',
      s('wake','waking',4.4,'The city prison','Fen wakes in a flooded cell. Someone has cut his irons.','wash'),
      s('rescue','ally',5.6,a,c.first),
      s('keys','vault',3.7,a,'Two jailers. Two keys. We get out together.')):
    scene('The pipes',
      s('free','doorway',3.4,'Beyond the north door','Three taps travel up the pipes.','knock'),
      s('reply','two',3.9,'Fen','I hear you. Keep knocking. I’ll find you.','answer'));
    case 'kiln':return !after?scene('The price of a seat',
      s('furnace','vault',4.1,a,'They’re burning sacks of ferry tokens. Why?','fire'),
      s('memory','ranger',3.4,'Fen','One little brass boat for every seat across the river.')):
    scene('Paid in full',
      s('coin','token',3.6,a,'Read the name on the back.','chime'),
      s('fare','ranger',4.2,'Fen','Rill. That’s Bess’s sister. She paid her way out.'));
    case 'crypt':return !after?scene('Paper boats',
      s('light','boat',3.8,a,'Look. Somebody’s floating lights up from the cells.','wash'),
      s('water','vault',3.4,'Fen','Follow them back. Watch the water.')):
    scene('A letter',
      s('paper','boat',3.9,'On the folded paper','Bess, I can hear the wheels overhead.','chime'),
      s('ink','ranger',3.7,'Fen','It’s signed Rill. Her sister was right under us.'));
    case 'sluice':return !after?scene('The woman at the wheel',
      s('wheel','wheel',3.7,'Rill',mint?'That’s my ferry token. You found it.':'My letter. Did Bess get to read it?','chain'),
      s('rill','ally',4,'Rill','You came back for us. I knew she’d send somebody.'),
      s('wait','ranger',3.2,'Fen','Get them clear of the water. Then I’ll tell you.')):
    scene('What Fen heard',
      s('confess','shame',4.9,'Fen','I heard you knock. I told Bess the cells were empty.'),
      s('holdfast','ally',4.1,'Rill','I know. I could hear you through the grate.'),
      s('lastWord','two',4.5,'Rill','Hold the wheel, ranger. I’ve got a man in there with one leg.','chain'),
      s('reckon','friend',5,a,c.answer));
    case 'choir':return !after?scene('The order',
      s('chimes','bells',3.6,'From the bells','The cells are empty. All clear.','bell'),
      s('echo','ranger',3.4,'Fen','That’s my voice. How far does it carry?')):
    scene('A gap in the ringing',
      s('silence','bells',3.7,'Rill','In the quiet you can hear the tide turning.','wash'),
      s('moor','two',4.4,'Rill','My ship’s moored under the city. Can you get us to the quay?'));
    case 'bridge':return !after?scene('One at a time',
      s('bridge','span',3.8,'Rill','One at a time. This bridge is coming out of the wall.','chain'),
      s('rear','ranger',3.4,'Fen','Go. I’ll be right behind the last one.')):
    scene('A hand on the rope',
      s('rope','ranger',3.7,'Rill','Take my hand. I’m down to my last good rope.','chain'),
      s('ship','ally',4.8,'Rill','There’s a ship under the city. Mine. Get us to the quay.'));
    case 'warden':return !after?scene('The captain of the watch',
      s('offer','mask',4.1,'The Gaoler','Leave the prisoners. One key. One ranger.','chain'),
      s('know','ranger',3.6,'Fen','I know that voice. You gave the order on the wall.'),
      s('threat','gaoler',4.2,'The Gaoler',tower?'I get a crown a head. Let the bells call you a hero.':'Cut the rope. I get paid. You go free.')):
    scene('The last door',
      s('outside','lock',3.6,a,'It only turns from the quay. Somebody’s casting off.','wash'),
      s('truth','shame',4.1,'Fen','There are people down here. Please.'),
      s('slide','door',3.5,'The quay','Fen slides the key under the door. He waits.','chime'));
    case 'dawn':return scene('The Magpie',
      s('open','doorway',3.6,'Bess','I heard you the first time, Fen.','chain'),
      s('return','driver',4.2,'Bess','Then I heard my sister knocking under the wheels.'),
      s('reunion','two',4,'Rill','You stole my ship, you beautiful girl.','chime'),
      s('sail','passage',5.2,'The Magpie · A pirate ship','By dawn the sixty-three and the freed prisoners are at sea.','sail'),
      s('hunt','storm',4.8,'Nineteen days later · The southern reefs','The prison fleet is closing in. Ahead, a reef.','storm'),
      s('boat','ally',4.6,'Captain Rill','The longboat takes eight. You can row your friends ashore.'),
      s('refuse','ranger',3.7,'Fen','How many can you get ashore if you wreck her?'),
      s('home','ally',3.8,'Captain Rill','I was born on this ship, Fen.'),
      s('helm','two',4.3,'Captain Rill','All of them. Hold the wheel, ranger.','bell'),
      s('break','wreck',3.8,'The reef','The Magpie strikes the reef broadside.','crash'),
      s('beach','island',5.1,'Orosythos · The copper coast','They carry the last man from the wreck. Fen checks the hold twice.','wash'),
      s('shore','two',4.2,a,'They’re all here, Fen. You can stop counting.'),
      s('forest','ruins',4.7,'From the jungle','Three knocks.','knock'),
      s('hear','ranger',3.3,'Fen','I hear you.'));
  }
}
