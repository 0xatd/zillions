// A defended floor is not proof that a source-engine castle could be founded
// there. These three late-built sites are *adaptation* choices only. The main
// map builder fits a standard HQ onto existing dry, buildable ground. Append
// rather than insert: the save format records the selected site by index.
export const DEFENDED_CASTLE_SITES = [
  {id:'defended-river-fortress', u:111/190, v:92/238},
  {id:'defended-east-shelf', u:.708, v:.260},
  {id:'defended-west-cove', u:.101, v:.294},
];
const names={
  "played-SE":"The Hart’s Table",'played-south':'The Rain Jar',
  'played-SW':'Southwest pond shelf · The Pearl Bell','played-south-central':'Candlekeepers’ Hollow',
  P27:'Ninth Descent',P23:'The Painted Giant',P21:'Violet Salt Stair',P18:'Bellwether Trench',P15:'Cinderwheel Cut',P11:'The White Ledger',P08:'Last Orchard',P03:'The Broken Choir',P25:'The Blue Lung',P19:'The Lantern Whale',P17:'The Mourning Loom',P14:'Siphon Crown',P10:'Starling Fold',P07:'Ember Vault',P04:'Stormglass Light',P26:'The Letterwing',P22:'The Unfinished Face',P20:'Red Salt Kilns',P16:'The Night Dial',P13:'The Last Grip',P12:'The Last Assembly',P05:'The Hollow Keel',P02:'Counterweight Cut',P01:'North bay island',P06:'North ravine shelf',P09:'Western mill terrace',
  'defended-river-fortress':'Heron Ferry Fortress',
  'defended-east-shelf':'Prism Break',
  'defended-west-cove':'Westwater Cove · The Empty Saddle',
};
export function castleSiteName(id){return names[id]||`Survey pocket ${id}`;}

// Stationary colored core + rotating ring measured in the native 190×238
// crop of the Nov 27 '-base' sequence. Time is seconds into the 42s excerpt
// starting at 31:07, not a game clock. These markers do not prove collision.
export const RECOVERED_BASE_PINGS=[
  ['P24',111,92,16.50,'defended-river-fortress'],
  ['P25',76,121,21.50,null],
  ['P26',160,113,20.00,null],
  ['P27',185,124,14.25,null],
  ['P28',153,225,19.75,'played-south'],
].map(([id,x,z,clipSecond,representedBy])=>({
  id,u:x/190,v:z/238,clipSecond,representedBy,
  source:'base-spots-t01867-01909.mp4',confidence:'visible ping; ground footprint approximate',
}));
