// The same key travels from the shortlist to the match. This book contains
// presentation copy only. The live kit supplies names, costs and unlocks.
export const roles = ['Frontline', 'Skirmish', 'Ranged', 'Magic', 'Support'];

export const stories = {
  sniper: {
    group: 'Ranged', difficulty: 1,
    story: 'Fen guided the last wagon across South Ford on the night the bridge broke. He still walks the river at dawn, tying green ribbons to the branches where a child can safely cross.',
    play: 'Lay Thorn Rain across the crossing and Windstep away. Land Hawkeye while the target is still in your rain to recover Windstep for the chase or escape.',
    counter: 'Leave the rain before Hawkeye lands. Stun Fen during the draw or dodge the release to deny his second Windstep.',
  },
  alexander: {
    group: 'Ranged', difficulty: 2,
    story: 'Osric made his living finding safe passes through the mountains. Both Keeps bought his last map. When their armies met on a trail he had marked for shepherds, he burned his printing plates and rode north.',
    play: 'Stagger a pursuer with Trueflight, Vault away and use Glass Sight once a friend can hold the line for you.',
    counter: 'Force him to move during Meridian. When Glass Sight is up he has trouble getting away.',
  },
  tynor: {
    group: 'Ranged', difficulty: 3,
    story: 'Lorn hunted the white stag of North Ridge for seven winters. When he finally caught it in a snare he cut it free. Now its antlers appear above his brow whenever he finds a fresh trail.',
    play: 'Mark a rival up close and catch them in Stasis. Back away until Faultline shows a damage bonus, then send the wave through the double ring.',
    counter: 'Avoid standing in line with marked allies. Follow him when he backs away to deny the change in distance.',
  },
  sven: {
    group: 'Frontline', difficulty: 1,
    story: 'Aldren was the youngest of the bridge guard. On the morning after the flood he found the captain’s winged helm lodged in a willow. The survivors put it on him before he could object.',
    play: 'Aim Thunderclap at the middle of a pack. Move to its edge so Broad Sweep catches everyone behind the first target.',
    counter: 'Spread around him. Withdraw while Lionheart is active and come back when the glow has faded.',
  },
  turtle: {
    group: 'Frontline', difficulty: 1,
    story: 'Pell built a little roof of shields over the families huddled on the old bridge. His apprentices painted a turtle on the underside to keep the children smiling. Pell still carries the smallest shield.',
    play: 'Land Bastion beside your partner. Draw the wave with Last Stand. Bring your partner into Iron Circle within 3 seconds of landing for 35 extra shield.',
    counter: 'Stop firing while Last Stand reflects damage. Make him spend Bastion before pursuing the ally he guards.',
  },
  axe: {
    group: 'Frontline', difficulty: 2,
    story: 'Brann used to collect the bridge toll. The last entry in his ledger lists sixty-three refugees and a single copper coin. He carries the book to every battle in case either lord wants to dispute the account.',
    play: 'Stand where the enemy wave meets its hero. Challenge the whole group to feed Reversal. Hold Final Toll for a takedown.',
    counter: 'Draw him out of the wave. A quick kill on a soldier will end Blood Oath.',
  },
  torren: {
    group: 'Frontline', difficulty: 2,
    story: 'Torren hauled the first stones for Briarford’s new bridge down from his mountain home. When the Keeps seized his carts to build their walls, he turned his team around. He means to take back every stone.',
    play: 'Line up Horn Rush through the wave. Give your allies Iron Fleece as they catch up and save Bell Quake for the crowd.',
    counter: 'Stand off his line of approach. Make him pick between protecting his troops and chasing you.',
  },
  scott: {
    group: 'Skirmish', difficulty: 1,
    story: 'Cairn went into the quarry collapse with a handbell and came out three days later in a suit of walking stone. A faint chime still sounds from his chest when anyone knocks.',
    play: 'Leap in with Stonebound. Fire a primed shot through the guards, then slam Earthfall as they recover. Drop Aftershock across their escape.',
    counter: 'Step out of the landing area. After he jumps he needs to get close to make Earthfall count.',
  },
  danny: {
    group: 'Skirmish', difficulty: 3,
    story: 'Nix learned to slip through walls in the town gaol. He went back the next night for the other prisoners. Now two rival bailiffs pay him to steal each other’s warrants.',
    play: 'Pass through a crowd in The Weave. Cast Nightthorn as you reach the post. Shoot once for Ambush, then spread Briar Snare from the cursed target.',
    counter: 'Hold your ground while he is hidden. If he curses you, finish a weak soldier to clear Nightthorn.',
  },
  corvin: {
    group: 'Skirmish', difficulty: 3,
    story: 'Corvin wore a copper raven mask to a duel at dawn. His opponent never came. A decade later he still waits on the same rooftop each morning, trading secrets with the birds that nest in the chimney.',
    play: 'Leave your feather on safe ground. Dash through the target, land the empowered strike and recall before their partner arrives.',
    counter: 'Remember where the feather landed. Threaten that spot when he dives so the return trip is dangerous too.',
  },
  kesh: {
    group: 'Skirmish', difficulty: 2,
    story: 'Kesh hatched in a pottery kiln under South Ford. The potters raised him on charcoal and stories about the sea. He joined the fight when the new river gates left their clay beds dry.',
    play: 'Build heat by fighting the wave. Turn Cinder Fan across the front rank and spend your heat with Kiln Heart when hurt.',
    counter: 'Back away from Caldera. Fight him early, before he has built heat on your troops.',
  },
  tiger: {
    group: 'Magic', difficulty: 2,
    story: 'Zarek was an apprentice surveyor when his plumb line fell sideways. He followed it through a crack beneath the bridge and returned carrying three violet stones that refuse to touch the ground.',
    play: 'Start with Dread Well where a wave is about to gather. Place Stillpoint inside it, then fire Rift Lance down the line.',
    counter: 'Approach from two angles. Watch the ground under your feet when he drops a well.',
  },
  lina: {
    group: 'Magic', difficulty: 1,
    story: 'Mira ran the beacon on North Ridge. During the flood she kept it alight for nine nights with a flame she cupped between her palms. One red strand in her hair still smolders when rain is coming.',
    play: 'Aim Sun Seal a step ahead of a rival. As it bursts, send Wildfire through the stunned group. Chase with the speed from Embers.',
    counter: 'Change direction when you see the seal. Avoid fighting beside a full wave that can fuel her Embers.',
  },
  iska: {
    group: 'Magic', difficulty: 2,
    story: 'For forty years Iska froze the river so the winter market could meet on the ice. This year the two lords asked her to carry an army across. She sent both messengers home on the same tiny raft.',
    play: 'Line up Rime Lance through several enemies. Once they are chilled, aim Ice Break where their path narrows.',
    counter: 'Step away from chilled allies. Wait out the mark before you challenge her for the center of the circle.',
  },
  rowan: {
    group: 'Magic', difficulty: 2,
    story: 'The first bridge grew from the roots of a single tree. Rowan remembers every footstep that crossed it. A fresh shoot has appeared between the paving stones at Crossroads, and she intends to see it flower.',
    play: 'Plant Thorn Seed in the route to the post. Attack enemies inside it to grow the patch, then use Wild Bloom before it fades.',
    counter: 'Leave the patch as soon as the roots release you. Pull the fight away from her flowers.',
  },
  nightshed: {
    group: 'Magic', difficulty: 3,
    story: 'Sivra keeps a garden of lanterns for those the river took. Each spring she lowers one into the current. This year it floated upstream and came to rest beneath the walls of the East Keep.',
    play: 'Roll Coil Tide through the wave to store essence. Spend it with Venom Fang to burst the marks, or save it for Soulbloom to heal a friend.',
    counter: 'Avoid giving her a crowd of dying troops. Separate her from the ally she wants to heal.',
  },
  draco: {
    group: 'Support', difficulty: 3,
    story: 'Halvar once commanded both Keeps. He split his royal standard in two to end a quarrel over who should carry it. Now an army marches under each half. He carries a needle and gold thread in his boot.',
    play: 'Summon scouts at a friendly post and send them forward. Use Waystone to meet the more urgent fight, then set War Banner on your allies.',
    counter: 'Interrupt Waystone before he leaves. Fight beyond the edge of his War Banner.',
  },
  aaron: {
    group: 'Support', difficulty: 1,
    story: 'Eamon knows the names of every mason who died raising the old bridge. He carved them into the capstones. When the river rose, the stones stood up and carried people to shore.',
    play: 'Let your sentinel take the first hits. Mend the group together and use Choir after the sentinel has done its work.',
    counter: 'Draw him out of his ward. Approach from the side so his summons have to turn to follow.',
  },
  john: {
    group: 'Support', difficulty: 1,
    story: 'Hobb keeps the inn at Crossroads. His doors have stayed open through every siege. A painted line down the middle of the floor lets enemies share a fire without breaking their oaths.',
    play: 'Fight in Reprieve for double healing on your third hit. Aim Barrel Roll through the wave so it breaks beside a wounded friend.',
    counter: 'Force his friends to choose between chasing you and staying inside the mist.',
  },
  vesper: {
    group: 'Support', difficulty: 2,
    story: 'Vesper once wove sails so pale they were visible only by moonlight. One still hangs in the ruins of the old ferry house. She follows its silver threads through the dark to find the wounded.',
    play: 'Spend thread on Moon Stitch. Aim Silk Stream through a wounded ally and a foe to spin 2 threads for the next heal. Either can be first.',
    counter: 'Come from the flank. Make her turn away from the troops she is trying to heal.',
  },
};
