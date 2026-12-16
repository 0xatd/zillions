// The playable route and the illustrated book share one script. A run
// visits only one of the two alternatives in rooms two and four.
export const companions = {
  turtle:{
    name:'Pell',role:'Sentinel',panel:0,
    ability:'Draws enemies away and shields you both.',
    bond:'Pell taught Fen the three knocks for a living soul trapped under stone. He was down in the cells trying to get people out when his pupil dropped the gate.',
    first:'I taught you that signal on the kitchen table. You were five. You made me practice until my fingers hurt.',
    answer:'I told them you couldn’t hear us over the fighting. What do I tell them now?',
    last:'Pell takes Fen’s hand. For once it’s the old man who’s shaking. Fen taps three times against his palm.',
  },
  danny:{
    name:'Nix',role:'Shadow thief',panel:1,
    ability:'Strikes three foes and marks them for Fen’s follow-up shots.',
    bond:'The last time Nix saw Fen, the ranger was turning the key on his cell. Nix had stolen ferry tickets for families who could never have paid. He knows exactly what a locked door costs.',
    first:'I spent three winters wondering what I’d say to you if we ever traded places. Up you get.',
    answer:'I’d have dropped it too. You wanted me to say that, didn’t you?',
    last:'Nix holds out his wrists. Fen puts the Gaoler’s keys in his hands. Nix chooses one, puts it in his pocket and throws the rest into the surf.',
  },
  vesper:{
    name:'Vesper',role:'Moth weaver',panel:2,
    ability:'Heals you both and stuns nearby enemies.',
    bond:'Vesper tended the prison infirmary. She put her first patient on the last wagon herself. Her second was too sick to climb the stairs. She keeps counting the steps between them.',
    first:'I got one of mine onto your wagon. Did she still have a little blue blanket?',
    answer:'I kept thinking, if I’d carried them in the other order, which one would I be looking for now?',
    last:'Vesper finds the blue blanket drying by a fire. Both patients are underneath it. Fen tries to walk past. She lifts one corner to make room for him.',
  },
};

export const paths = [
  ['gate'], ['cells'], ['kiln','crypt'], ['sluice'], ['choir','bridge'], ['warden'],
];

export const script = {
  gate:{
    title:'The River Gate', place:'Highmere · Dusk',
    goal:'Hold the River Gate for 4:30 while nine wagons carry 63 people across the river.',
    tip:'Move between the three lanes. Your guards return automatically up to a limit of 18. Spend gold between waves.',
    shots:[
      'The captain orders Fen to drop the gate. Bess, the last wagon driver, asks him to listen for her sister Rill in the cells below.',
      'Nine wagons cross. Sixty-three people live. With the Drowned on his heels, Fen hears three knocks.',
      'He tells Bess the cells are empty and drops the gate. Highmere falls. The wall gives way beneath him.',
    ],
    speaker:'Fen',line:'The cells are empty, Bess. Go.',
    turn:'He knows the sound. He also knows who will die if he waits. He can live with pulling the lever. He can’t live with what he says afterward.',
  },
  cells:{
    title:'The Lockup',place:'Beneath the River Gate',
    goal:'Defeat the two jailers, collect their keys and reach the north door.',
    tip:'Dodge the chain or slip inside the bell’s ring. Each miss recharges Thorn Rain. Cast it on the exposed jailer to break his guard.',
    shots:[
      'Fen wakes behind bars with his cheek in the water. Someone has cut his irons. A hand reaches down to help him up.',
      'At the north door, Fen’s hands shake so badly the keys rattle against the lock. The hand that reached through the bars steadies his.',
      'Two keys turn. Three taps come from the pipes beyond the door. This time Fen taps back. The answering noise is almost deafening.',
    ],
    speaker:'Fen',line:'I hear you. Keep knocking. I’ll find you.',
    turn:'On the wall, a number made him feel safe. Below it, he is afraid of the answer.',
  },
  kiln:{
    title:'The Cinder Vault',place:'West passage · The mint',
    goal:'Get past the fire vents, defeat three forge guards and reach the north door.',
    tip:'Watch for glowing floor traps. Save Windstep for the crossing.',
    shots:[
      'Heat rolls out of the old mint. Fen remembers coming here as a boy to watch them stamp little boats on the ferry tokens.',
      'The vents spit fire. Below the roar, someone is feeding whole sacks of tokens into the furnace.',
      'Fen turns over a half-melted token. A name is stamped into the brass. Rill, the sister Bess asked him to find.',
    ],
    speaker:'Fen',line:'She paid her way out.',
    turn:'He wants a reason to blame someone else. He finds one. The sound in the pipes follows him anyway.',
  },
  crypt:{
    title:'The Sunken Crypt',place:'East passage · The vaults',
    goal:'Break through the spellcasters, defeat two drowned captains and reach the north door.',
    tip:'Focus the casters before the captains. Step out of marked circles before they burst.',
    shots:[
      'Small paper boats drift between the stone tombs. Each carries a light. More appear whenever Fen looks away.',
      'The Drowned rise in empty armor. Fen fights waist-deep until the last helmet sinks. The little boats are still coming.',
      'Fen unfolds one. “Bess, I can hear the wheels overhead.” It’s signed Rill. He dries the paper against his chest.',
    ],
    speaker:'Fen',line:'Her sister was right under us.',
    turn:'He pictured strangers behind the door. One of them knew the sound of her sister’s wagon.',
  },
  sluice:{
    title:'The Chain House',place:'Midnight · The lower ward',
    goal:'Stand at each of the three locks to release the prisoners. Defend the last lock for 15 seconds, then leave.',
    tip:'Stay inside a ring for three seconds. Keep a ward or a healing item ready for the final rush.',
    shots:[
      'Behind the three great locks, people stand on benches to keep their feet above the water. Someone recognizes the ranger from the gate.',
      'Rill thanks Fen for coming back. For one breath he lets her believe he came on purpose.',
      'He tells her he heard the knocks and lied to Bess. Rill heard every word through the grate. She puts his hands back on the wheel and goes to get a man with one leg.',
    ],
    speaker:'Rill',line:'Hold the wheel, ranger.',
    turn:'He risks losing their trust while he still needs their help. She gives him a job. Forgiveness can wait.',
  },
  choir:{
    title:'The Bell Chamber',place:'Upper passage · The belfry',
    goal:'Silence three bells by standing in their rings. Get the prisoners to the north door.',
    tip:'Watch the floor as you approach. Step into the ring just after a strike and hold for three seconds.',
    shots:[
      'Above the ward, bronze bells sound the evacuation order on a loop. Every stairwell echoes with Fen’s own words. All clear.',
      'The keepers of the bells sing the order back to him. Fen has to get close enough to feel his teeth shake before he can silence each one.',
      'He tears a strip from his green cloak and binds the clapper. In the silence Rill hears the tide turn. Her ship is moored beneath the city.',
    ],
    speaker:'Fen',line:'I thought they’d stop when I told the truth.',
    turn:'He discovers how far his words have traveled. Admitting the lie was only the beginning of undoing it.',
  },
  bridge:{
    title:'The Iron Walk',place:'Lower passage · The span',
    goal:'Cross the iron bridge, fight through three ambushes and reach the north door.',
    tip:'Keep moving past the first bend. Retreat toward your companion if you get surrounded.',
    shots:[
      'A narrow bridge spans the drowned foundations. The prisoners have to cross in single file. The first daylight in hours touches the other end.',
      'Three times the Drowned cut the line. Three times Fen turns around. With every crossing the bolts come farther out of the stone.',
      'Fen reaches the far side last. Rill holds out a rope from her ship. It’s still moored beneath the city.',
    ],
    speaker:'Rill',line:'You’re allowed to take my hand, ranger.',
    turn:'He is trying to make the debt come out even. Accepting help makes that impossible.',
  },
  warden:{
    title:'The Last Door',place:'Before dawn · Under the gate',
    goal:'Defeat the Gaoler and his guards. Reach the last door.',
    tip:'The Gaoler changes his attack twice. Avoid the marked ground and keep an active item ready for his reinforcements.',
    shots:[
      'The Gaoler waits below the River Gate. Behind his gilded iron mask is the voice Fen heard giving orders on the wall. He holds up one key. One man may leave.',
      'The bell strikes. In the ringing Fen hears the wagon driver asking again if the cells are empty. He says no. He has to keep saying it with every blow.',
      'The mask cracks. Fen takes the key and climbs to the door. The lock only turns from the quay. A mooring rope creaks overhead.',
    ],
    speaker:'Fen',line:'There are people down here. Please.',
    turn:'He could try to get himself out. Instead he puts everyone’s life, including his own, in the hands of someone on the other side.',
  },
  dawn:{
    title:'The Answer',place:'The copper coast · Orosythos',
    goal:'Save the survivors of Highmere. At landfall, start a settlement or return to the cells with another companion.',
    shots:[
      'Bess answers. She’s stolen her sister’s pirate ship, the Magpie. By dawn the sixty-three and the freed prisoners are at sea.',
      'The prison fleet catches them off Orosythos. The longboat holds eight. Fen asks Rill to run her ship onto the reef. She puts his hands on the wheel.',
      'The Magpie breaks apart. Everyone makes it ashore. Then three knocks come from a stone door in the jungle.',
    ],
    speaker:'Fen',line:'I hear you.',
    turn:'At the gate he chose who to leave behind. At the reef he asks Rill to give up her home for a chance to save everyone. She takes the risk with him.',
  },
};

export const arc = [
  ['gate',1,'Duty','Save the people on the road. He believes he can count them all.'],
  ['gate',2,'Shame','A terrible choice in a moment of panic. A lie in the quiet that follows.'],
  ['cells',1,'Dependence','He needs someone who was behind the door to help him stand.'],
  ['sluice',2,'Honesty','He admits what he did before he can be sure anyone will stay.'],
  ['warden',0,'Refusal','He hears the same order again. This time he says who is still below.'],
  ['dawn',2,'Repair','Offered eight seats, Fen finds another way. The cost is Rill’s ship.'],
];

// Each address ends in a zero-based cell. The original detail sheets are
// three across. The larger performance and landscape sheets are two across.
export function artwork(address) {
  const sheet=address.slice(0,-1);
  const grid=sheet==='watchman'?1:['book-1','lockup','chains','door'].includes(sheet)?3:2;
  const name=grid===2?'reels/'+sheet:sheet;
  return {file:'assets/crown/'+name+'.webp',index:Number(address.at(-1)),grid};
}

const panels={
  gate:['gate0','gate2','gate3'],
  cells:['prison0','lockup2','prison2'],
  kiln:['lockup3','lockup4','vault0'],
  crypt:['lockup6','vault1','letter0'],
  sluice:['chains0','sisters0','sisters1'],
  choir:['vault2','chains4','chains5'],
  bridge:['chains6','prison1','answer1'],
  warden:['sisters2','door1','door2'],
  dawn:['wake0','wake2','wake3'],
  friends:['allies0','allies1','allies2'],
  coast:['eyne3','eyne0','eyne1','hearth3'],
};
export function frame(key,i) {
  const {file,index,grid}=artwork(panels[key][i]);
  const step=100/(grid-1);
  return {file,grid,x:step*(index%grid),y:step*Math.floor(index/grid),size:grid===2?'204% 204%':'306% 306%'};
}
