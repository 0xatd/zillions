import { quarryScore, stoneContact, stoneRelease } from './field-quarry-score.js';
import { brewScore, cupContact, cupRelease } from './field-brew-score.js';
import { dawnScore, ignite, singe, kilnScore, clawRelease, clawContact } from './field-ember-score.js';
import { silkScore, silkRelease, silkContact } from './field-silk-score.js';
import { moonRelease, moonContact, ravenScore, talonRelease, talonContact, weaveScore } from './field-blade-score.js';
import { groveScore, thornRelease, thornContact, serpentScore, willowRelease, willowContact } from './field-garden-score.js';
import {
  highlandScore, axeRelease, axeContact, oathScore, bladeRelease, bladeContact,
  ramScore, maulRelease, maulContact, shieldScore, swordRelease, swordContact,
} from './field-iron-score.js';
import { frostScore, spindleRelease, spindleContact, starScore, starRelease, starContact } from './field-arcane-score.js';
import { choirScore, doveRelease, doveContact, marshalScore } from './field-crown-score.js';
import { rangerScore, compassScore, brassRelease, brassContact, hartScore, hartRelease, hartContact } from './field-bow-score.js';

// Short attacks tell apart a plucked bow, turning blades, magic and stone.
// The contact note answers in the same register, with a percussive body.
export const fieldScore = {
  sniper: {
    spells: rangerScore,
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
    spells: compassScore,
    release: brassRelease,
    contact: brassContact,
  },
  tynor: {
    spells: hartScore,
    release: hartRelease,
    contact: hartContact,
  },
  danny: {
    spells: weaveScore,
    release: moonRelease,
    contact: moonContact,
  },
  tiger: {
    spells: starScore,
    release: starRelease,
    contact: starContact,
  },
  lina: {
    spells: dawnScore,
    release: ignite,
    contact: singe,
  },
  nightshed: {
    spells: serpentScore,
    fixedPitch: true,
    release: willowRelease,
    contact: willowContact,
  },
  draco: {
    spells: marshalScore,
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
    spells: choirScore,
    fixedPitch: true,
    release: doveRelease,
    contact: doveContact,
  },
  scott: {
    spells: quarryScore,
    release: stoneRelease,
    contact: stoneContact,
  },
  john: {
    spells: brewScore,
    release: cupRelease,
    contact: cupContact,
  },
  turtle: {
    spells: shieldScore,
    release: swordRelease,
    contact: swordContact,
  },
  sven: {
    spells: oathScore,
    release: bladeRelease,
    contact: bladeContact,
  },
  axe: {
    spells: highlandScore,
    release: axeRelease,
    contact: axeContact,
  },
  rowan: {
    spells: groveScore,
    release: thornRelease,
    contact: thornContact,
  },
  iska: {
    spells: frostScore,
    release: spindleRelease,
    contact: spindleContact,
  },
  corvin: {
    spells: ravenScore,
    release: talonRelease,
    contact: talonContact,
  },
  torren: {
    spells: ramScore,
    release: maulRelease,
    contact: maulContact,
  },
  vesper: {
    fixedPitch: true,
    spells: silkScore,
    release: silkRelease,
    contact: silkContact,
  },
  kesh: {
    spells: kilnScore,
    release: clawRelease,
    contact: clawContact,
  },
};

// Hall previews have one arrival, even for a multi-pulse spell. The
// field asks for every beat by name on its own simulation event.
export function perform(s,key,cue,spell) {
  const voice=fieldScore[key];
  if (spell==='moonwake' && cue==='strike') cue='beat1';
  const note=voice.spells[spell]?.[cue];
  if (note) note(s);
  else if (cue==='release' || cue==='contact') voice[cue](s);
}
