// The playable route and the illustrated book share one script. A run
// visits only one of the two alternatives in rooms two and four.
export const companions = {
  turtle:{
    name:'Pell',role:'Sentinel',panel:0,
    ability:'Draws enemies away and shields you both.',
    bond:'Pell taught Fen the three knocks for a living soul trapped under stone. He was down in the cells trying to get people out when his pupil dropped the gate.',
    first:'I taught you that signal on the kitchen table. You were five. You made me practice until my fingers hurt.',
    answer:'I told them you couldn’t hear us over the fighting. What do I tell them now?',
    last:'Pell sets two bowls on the table. He sits opposite Fen. Neither eats. Under the table, the old man knocks three times. Fen answers.',
  },
  danny:{
    name:'Nix',role:'Shadow thief',panel:1,
    ability:'Strikes three foes and marks them for Fen’s follow-up shots.',
    bond:'The last time Nix saw Fen, the ranger was turning the key on his cell. Nix had stolen ferry tickets for families who could never have paid. He knows exactly what a locked door costs.',
    first:'I spent three winters wondering what I’d say to you if we ever traded places. Up you get.',
    answer:'I’d have dropped it too. You wanted me to say that, didn’t you?',
    last:'Nix holds out his wrists on the landing. Fen puts the keys in his hands. When he tries to give them back, Fen is already helping a woman off the boat.',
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
    title:'The River Gate', place:'Highmere · Dusk', art:['book-1',0],
    goal:'Hold the River Gate for 4:30 while nine wagons carry 63 people across the river.',
    tip:'Move between the three lanes. Your guards return automatically up to a limit of 18. Spend gold between waves.',
    shots:[
      'Highmere burns from the river up. The Drowned march out of the shallows. A young ranger named Fen has orders to close the city gate.',
      'He holds it for nine wagons. As the last wheel clears the sill, three knocks come from the prison below. The horde is almost through.',
      'Fen drops the gate. He tells the last driver the cells are empty. He ties a green strip to the wheel to mark it clear. Then the wall gives way under his feet.',
    ],
    speaker:'Fen',line:'All sixty-three. There’s nobody else.',
    turn:'He knows the sound. He also knows who will die if he waits. He can live with pulling the lever. He can’t live with what he says afterward.',
  },
  cells:{
    title:'The Lockup',place:'Beneath the River Gate',art:['lockup',0],
    goal:'Defeat the two jailers, collect their keys and reach the north door.',
    tip:'Walk over each dropped key. Pick up gold and healing on the way. Your companion can get you back on your feet once per room.',
    shots:[
      'Fen wakes to water against his cheek. High above the bars, the last of the city light goes out. His own green ribbon hangs through a crack in the ceiling.',
      'Someone in the next cell has already stretched a hand through the bars. Fen recognizes the voice. He cannot bring himself to ask who knocked.',
      'Two keys open the north door. From the pipes beyond it, three taps. This time Fen taps back. The answering noise is almost deafening.',
    ],
    speaker:'Fen',line:'How many of you are down here?',
    turn:'On the wall, a number made him feel safe. Below it, he is afraid of the answer.',
  },
  kiln:{
    title:'The Cinder Vault',place:'West passage · The mint',art:['lockup',1],
    goal:'Get past the fire vents, defeat three forge guards and reach the north door.',
    tip:'Watch for glowing floor traps. Save Windstep for the crossing.',
    shots:[
      'Heat rolls out of the old mint. Fen remembers coming here as a boy to watch them stamp little boats on the ferry tokens.',
      'The vents spit fire. Below the roar, someone is feeding whole sacks of tokens into the furnace.',
      'Fen rakes a half-melted boat from the ash. One was issued for every prisoner who should have been on those wagons. He fills his pockets until the seams give.',
    ],
    speaker:'Fen',line:'They had seats.',
    turn:'He wants a reason to blame someone else. He finds one. The sound in the pipes follows him anyway.',
  },
  crypt:{
    title:'The Sunken Crypt',place:'East passage · The vaults',art:['lockup',2],
    goal:'Break through the spellcasters, defeat two drowned captains and reach the north door.',
    tip:'Focus the casters before the captains. Step out of marked circles before they burst.',
    shots:[
      'Small paper boats drift between the stone tombs. Each carries a light. More appear whenever Fen looks away.',
      'The Drowned rise in empty armor. Fen fights waist-deep until the last helmet sinks. The little boats are still coming.',
      'He unfolds one. It is a request for passage, signed by a woman in the lower ward. On the back she has drawn the view from her window.',
    ],
    speaker:'Fen',line:'That’s the pear tree outside my house.',
    turn:'He pictured strangers behind the door. One of them has looked at the same tree every morning of his life.',
  },
  sluice:{
    title:'The Chain House',place:'Midnight · The lower ward',art:['chains',0],
    goal:'Stand at each of the three locks to release the prisoners. Defend the last lock for 15 seconds, then leave.',
    tip:'Stay inside a ring for three seconds. Keep a ward or a healing item ready for the final rush.',
    shots:[
      'Behind the three great locks, people stand on benches to keep their feet above the water. Someone recognizes the ranger from the gate.',
      'As Fen turns the last wheel, a woman with a white streak in her hair thanks him for coming back. For one breath he lets her believe he came on purpose.',
      'He kneels so she can hear him over the chains. He tells her he heard the knocking, dropped the gate and said the cells were empty. She asks him to hold the wheel while she gets her sister.',
    ],
    speaker:'Woman at the lock',line:'You can tell me the rest when I have both hands free.',
    turn:'He risks losing their trust while he still needs their help. She gives him a job. Forgiveness can wait.',
  },
  choir:{
    title:'The Bell Chamber',place:'Upper passage · The belfry',art:['chains',1],
    goal:'Silence three bells by standing in their rings. Get the prisoners to the north door.',
    tip:'Watch the floor as you approach. Step into the ring just after a strike and hold for three seconds.',
    shots:[
      'Above the ward, bronze bells sound the evacuation order on a loop. Every stairwell echoes with Fen’s own words. All clear.',
      'The keepers of the bells sing the order back to him. Fen has to get close enough to feel his teeth shake before he can silence each one.',
      'He winds the last of his green cloak around the clapper. In the sudden quiet he can hear a woman counting the feet on the stairs, two at a time.',
    ],
    speaker:'Fen',line:'I thought they’d stop when I told the truth.',
    turn:'He discovers how far his words have traveled. Admitting the lie was only the beginning of undoing it.',
  },
  bridge:{
    title:'The Iron Walk',place:'Lower passage · The span',art:['chains',2],
    goal:'Cross the iron bridge, fight through three ambushes and reach the north door.',
    tip:'Keep moving past the first bend. Retreat toward your companion if you get surrounded.',
    shots:[
      'A narrow bridge spans the drowned foundations. The prisoners have to cross in single file. The first daylight in hours touches the other end.',
      'Three times the Drowned cut the line. Three times Fen turns around. With every crossing the bolts come farther out of the stone.',
      'He reaches the far side last. The woman from the lock is there with her sister, holding a rope tied to the rail with a strip of green.',
    ],
    speaker:'Woman at the lock',line:'You’re allowed to take my hand, ranger.',
    turn:'He is trying to make the debt come out even. Accepting help makes that impossible.',
  },
  warden:{
    title:'The Last Door',place:'Before dawn · Under the gate',art:['door',0],
    goal:'Defeat the Gaoler and his guards. Reach the last door.',
    tip:'The Gaoler changes his attack twice. Avoid the marked ground and keep an active item ready for his reinforcements.',
    shots:[
      'The Gaoler waits below the River Gate. Behind his gilded iron mask is the voice Fen heard giving orders on the wall. He holds up one key. One man may leave.',
      'The bell strikes. In the ringing Fen hears the wagon driver asking again if the cells are empty. He says no. He has to keep saying it with every blow.',
      'The mask cracks. Fen takes the key and climbs to the door. The lock is on the other side. Above him he can hear a ferry casting off.',
    ],
    speaker:'Fen',line:'There are people down here. Please.',
    turn:'He could try to get himself out. Instead he puts everyone’s life, including his own, in the hands of someone on the other side.',
  },
  dawn:{
    title:'The Answer',place:'Highmere · Daybreak',art:['door',1],
    goal:'The escape is complete. A new run begins in the cells with another companion.',
    shots:[
      'Fen slides the key under the door and knocks three times. The sound of the ferry gets smaller. For a long while he keeps his palm against the cold iron.',
      'Three knocks come back. The last wagon driver has turned the ferry around. She unties Fen’s green ribbon from the wheel. Together they lift the gate.',
      'By sunrise the city has fallen. On the far bank the driver asks Fen for the names of everyone who crossed. He pulls up a stool beside her and starts with the people he left out.',
    ],
    speaker:'Last wagon driver',line:'You said nobody was left. I thought I’d better look.',
    turn:'The mercy that saves him is someone doubting his word. Now he can sit beside her and begin earning it back.',
  },
};

export const arc = [
  ['gate',1,'Duty','Save the people on the road. He believes he can count them all.'],
  ['gate',2,'Shame','A terrible choice in a moment of panic. A lie in the quiet that follows.'],
  ['cells',1,'Dependence','He needs someone who was behind the door to help him stand.'],
  ['sluice',2,'Honesty','He admits what he did before he can be sure anyone will stay.'],
  ['warden',0,'Refusal','He hears the same order again. This time he says who is still below.'],
  ['dawn',2,'Repair','He sits down to do the long, ordinary work of finding every name.'],
];

export function frame(key,i) {
  const [plate,row]=key==='friends'?['door',2]:script[key].art;
  return {file:'assets/crown/'+plate+'.webp', x:50*i, y:50*row};
}
