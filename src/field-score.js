import { marshalScore } from './field-crown-score.js';
import { rangerScore } from './field-bow-score.js';

// Three notes per captain also set the pitch family for their spells.
// Short attacks tell apart a plucked bow, turning blades, magic and stone.
// The contact note answers in the same register, with a percussive body.
export const fieldScore = {
  sniper: {
    spells: rangerScore,
    chord: [392,587,784],
    release(s) {
      s.pluck(0,.19,.126,294,.97);
      s.knock(.002,.087,.051,177);
      s.pluck(.009,.157,.05,414,.959);
      s.air(.004,.196,.072,3300,820,.022,1.84);
      s.air(.02,.171,.044,1460,624,.046,4.2);
      s.tone(.01,.195,.049,611,547,.009);
    },
    contact(s) {
      s.knock(0,.136,.105,132);
      s.air(.006,.143,.078,1170,303,.012,1.4);
      s.pluck(.012,.146,.05,371,.95);
      s.tone(.017,.145,.047,129,73,.012);
    },
  },
  alexander: {
    chord: [330,494,660],
    release(s) {
      s.wind(0,.034,.22,2760,1420);
      s.bell(.005,.079,.058,997,2.12);
      s.pluck(.014,.147,.143,196,.948);
    },
    contact(s) {
      s.thud(0,.15,.136,121);
      s.bell(.002,.135,.065,747);
    },
  },
  tynor: {
    chord: [294,440,880],
    release(s) {
      s.pluck(0,.15,.093,220);
      s.pluck(.017,.16,.075,330);
      s.tone(.01,.144,.08,330,656,.013);
      s.wind(.008,.149,.107,1220,2930,.021);
    },
    contact(s) {
      s.wind(0,.073,.152,2710,570);
      s.bell(.003,.184,.077,532,2.02);
      s.tone(.014,.059,.075,412,180);
    },
  },
  danny: {
    chord: [370,554,659],
    release(s) {
      s.wind(0,.082,.177,1460,3370,.009);
      s.wind(.036,.097,.12,1640,762,.017);
      s.bell(.012,.125,.061,1110,2.3);
    },
    contact(s) {
      s.wind(0,.091,.19,3220,1560);
      s.tone(.003,.086,.075,566,251);
      s.bell(.015,.104,.039,1400);
    },
  },
  tiger: {
    chord: [147,220,349],
    release(s) {
      s.tone(0,.257,.11,236,79,.031);
      s.tone(.014,.177,.082,147,688,.022);
      s.wind(0,.216,.127,831,2350,.05);
    },
    contact(s) {
      s.thud(0,.22,.12,91);
      s.tone(.014,.182,.074,372,164,.011);
      s.tone(.019,.113,.044,392,90,.007);
    },
  },
  lina: {
    chord: [196,294,494],
    release(s) {
      s.wind(0,.183,.42,640,2180,.015);
      s.wind(.014,.068,.105,3220,1510);
      s.tone(.008,.18,.103,303,119,.024);
    },
    contact(s) {
      s.thud(0,.17,.129,121);
      s.wind(.003,.164,.247,1810,255);
      s.wind(.041,.05,.123,3200,1610);
    },
  },
  nightshed: {
    chord: [440,523,659],
    release(s) {
      s.wind(0,.219,.191,3380,2142,.03);
      s.tone(.012,.195,.07,412,707,.02);
      s.tone(.046,.134,.056,586,759,.012);
    },
    contact(s) {
      s.wind(0,.139,.176,2720,711);
      s.tone(.006,.1,.11,380,141);
      s.tone(.047,.089,.063,621,237);
    },
  },
  draco: {
    spells: marshalScore,
    chord: [262,392,523],
    release(s) {
      s.horn(.002,.159,.046,393,.39);
      s.air(.003,.208,.076,1970,513,.027,2.1);
      s.bell(0,.196,.077,791,1.99);
      s.tone(.014,.141,.041,505,392,.014);
    },
    contact(s) {
      s.knock(0,.116,.104,179);
      s.air(.004,.164,.064,2780,457,.011,1.23);
      s.bell(.012,.257,.084,525,1.505);
      s.tone(.014,.178,.088,178,96,.004);
    },
  },
  aaron: {
    chord: [523,659,784],
    release(s) {
      s.tone(0,.218,.086,536,523,.017);
      s.tone(.03,.197,.064,784,788,.019);
      s.wind(0,.153,.124,1860,3260,.025);
    },
    contact(s) {
      s.bell(.002,.281,.073,660,1.5);
      s.tone(.008,.119,.083,413,266);
    },
  },
  scott: {
    chord: [98,147,220],
    release(s) {
      s.thud(0,.17,.133,111);
      s.wind(.025,.202,.292,481,1320,.043);
      s.wind(.042,.056,.12,2110,610);
    },
    contact(s) {
      s.thud(0,.246,.189,83);
      s.thud(.034,.136,.103,168);
      s.wind(.079,.09,.122,2030,670);
    },
  },
  john: {
    chord: [165,247,330],
    release(s) {
      s.wind(0,.17,.203,551,1270,.011);
      s.tone(.002,.103,.079,192,286);
    },
    contact(s) {
      s.thud(.009,.16,.151,123);
      s.tone(.027,.119,.068,277,518);
      s.tone(.068,.12,.058,377,566);
    },
  },
  turtle: {
    chord: [294,370,440],
    release(s) {
      s.wind(0,.098,.215,1520,3040,.008);
      s.tone(.006,.072,.073,462,230);
    },
    contact(s) {
      s.bell(.011,.19,.082,575,2.45);
      s.thud(.016,.147,.114,129);
    },
  },
  sven: {
    chord: [220,330,440],
    release(s) {
      s.wind(0,.134,.302,920,2980,.012);
      s.bell(0,.115,.05,812,2.87);
    },
    contact(s) {
      s.thud(.012,.204,.148,107);
      s.bell(.019,.309,.09,441,2.55);
      s.wind(.017,.077,.13,2780,567);
    },
  },
  axe: {
    chord: [110,165,262],
    release(s) {
      s.wind(0,.167,.312,1106,360,.014);
      s.tone(.002,.154,.094,232,75,.011);
    },
    contact(s) {
      s.thud(.012,.206,.184,99);
      s.wind(.012,.113,.178,2310,550);
      s.bell(.034,.194,.07,263,3.38);
    },
  },
  rowan: {
    chord: [294,349,587],
    release(s) {
      s.pluck(0,.212,.12,349,.989);
      s.wind(.004,.177,.161,2240,323,.019);
      s.tone(.024,.14,.069,678,700);
    },
    contact(s) {
      s.pluck(.002,.128,.147,174,.946);
      s.wind(.006,.07,.155,2900,961);
      s.tone(.008,.107,.079,329,133);
    },
  },
  iska: {
    chord: [494,587,988],
    release(s) {
      s.bell(0,.209,.075,891,2.27);
      s.bell(.018,.166,.047,1177,2.31);
      s.wind(0,.128,.138,2971,1299,.013);
    },
    contact(s) {
      s.bell(.003,.166,.068,1241,2.13);
      s.wind(.002,.147,.177,3540,1784);
      s.thud(.01,.104,.091,181);
    },
  },
  corvin: {
    chord: [185,277,440],
    release(s) {
      s.wind(0,.077,.176,3090,890,.008);
      s.wind(.026,.096,.143,641,1864,.016);
    },
    contact(s) {
      s.bell(.007,.141,.068,728,2.94);
      s.pluck(.013,.097,.153,232,.94);
      s.tone(.02,.11,.091,312,88);
    },
  },
  torren: {
    chord: [123,185,247],
    release(s) {
      s.wind(0,.104,.282,468,1030,.009);
      s.tone(0,.157,.081,159,126);
    },
    contact(s) {
      s.bell(.012,.357,.091,239,2.67);
      s.thud(.014,.234,.171,95);
      s.bell(.021,.178,.05,736,3.3);
    },
  },
  vesper: {
    chord: [392,494,740],
    release(s) {
      s.tone(0,.24,.077,493,528,.029);
      s.tone(.026,.24,.062,733,776,.037);
      s.tone(.064,.175,.04,1110,1160,.021);
    },
    contact(s) {
      s.bell(0,.289,.064,734,1.51);
      s.tone(.008,.128,.075,461,276);
      s.wind(.004,.124,.083,3600,1100);
    },
  },
  kesh: {
    chord: [131,196,311],
    release(s) {
      s.wind(0,.124,.27,1360,476,.007);
      s.wind(.013,.126,.115,3070,952,.009);
      s.tone(.009,.12,.082,243,142);
    },
    contact(s) {
      s.thud(.008,.15,.143,113);
      s.wind(.012,.053,.128,2130,601);
      s.wind(.034,.048,.145,2590,742);
      s.wind(.061,.042,.099,3270,831);
    },
  },
};

// Offsets are in seconds on one local buffer. Delayed abilities get the
// arrival sound on the simulation event, never as a tail of the cast.
const quiet = new Set(['weave','windstep','raven_step','nightthorn','wing_recall']);
const shelter = new Set(['still_ward','mending_pulse','hearthmist','soulbloom','bastion','fortify','warcry','iron_fleece','relay_field']);
const great = new Set(['choir','meridian','assassinate','compression_well','dread_well','unmake','gods_strength',
  'laguna_blade','culling_blade','whiteout','heartwood','moonwake','caldera','bell_quake','dusk_fall','relay_step']);

export function perform(s, key, cue, spell) {
  const voice = fieldScore[key];
  const track = voice.spells?.[spell]?.[cue];
  if (track) return track(s);
  if (cue === 'release' || cue === 'contact') return voice[cue](s);
  const [a,b,c] = voice.chord;
  if (cue === 'strike') {
    voice.contact(s);
    s.wind(.017,.278,.216,961,220);
    s.tone(.029,.237,.073,b,a*.52);
  } else if (quiet.has(spell)) {
    s.wind(0,.27,.203,3040,571,.019);
    s.tone(.019,.36,.083,a*1.5,c*.51,.018);
    s.pluck(.035,.242,.081,b);
  } else if (shelter.has(spell)) {
    s.wind(.006,.48,.163,1060,3340,.105);
    s.bell(.008,.531,.097,a,2.01);
    s.bell(.054,.553,.081,b,1.5);
    s.tone(.11,.497,.069,c,c,.092);
  } else if (great.has(spell)) {
    voice.release(s);
    s.tone(.017,.536,.125,a*.5,a,.043);
    s.tone(.071,.476,.099,b*.5,b,.054);
    s.bell(.112,.54,.09,c,1.5);
    s.wind(.038,.547,.283,580,2670,.167);
  } else {
    voice.release(s);
    s.wind(.022,.311,.224,612,2510,.028);
    s.tone(.032,.27,.093,a*.78,b,.038);
  }
}
