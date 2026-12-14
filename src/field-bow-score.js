// The bows share tension and air but sit in different registers. A cue is
// one gesture, triggered by a visible event or a live channel crossing a beat.
export const rangerScore = {
  shrapnel: {
    cast(s) {
      // Three plucks spread out as the volley climbs.
      for (const [start, note] of [[0,392],[.068,494],[.143,587]]) {
        s.pluck(start,.174,.101,note,.973);
        s.tone(start+.013,.237,.043,note*.965,note*1.08,.017);
        s.knock(start+.01,.116,.054,note*.43);
        s.air(start,.176,.063,2510,1380,.019,1.6);
        s.air(start+.024,.224,.047,note*2.24,note*3.17,.08,4.3);
      }
    },
    strike(s) {
      // A staggered patter, followed by residual rustle.
      s.air(.005,.42,.065,1750,369,.047);
      s.air(.037,.48,.06,373,126,.093,1.6);
      for (const [at, note] of [[0,174],[.026,240],[.064,212],[.128,323],[.201,175]]) {
        s.knock(at,.124,.067,note*.76);
        s.pluck(at+.002,.089,.047,note*2.5,.937);
      }
    },
  },
  windstep: {
    cast(s) {
      s.air(0,.25,.077,317,3170,.037,1.4);
      s.air(.037,.326,.081,3420,267,.083,2);
      s.air(.046,.264,.068,723,416,.049,5.1);
      s.pluck(.007,.13,.068,349,.959);
      s.knock(.145,.14,.048,195);
      s.pluck(.164,.184,.062,294,.978);
      s.tone(.031,.212,.043,564,421,.021);
      for (let i=0;i<6;i++) s.air(.09+i*.03,.051,.065,2900,2130,.007);
    },
  },
  assassinate: {
    mastery(s) {
      // The returning breeze answers the lock in the octave above.
      s.pluck(.076,.184,.087,587,.975);
      s.air(.062,.269,.049,1124,3867,.098,3.91);
      s.pluck(.154,.187,.095,784,.983);
      s.ring(.169,.318,.059,1175,1.7,.041);
      s.tone(.139,.245,.048,755,784,.019);
    },
    cast(s) {
      s.knock(0,.14,.093,194);
      s.pluck(.013,.204,.08,147,.952);
      s.air(.011,.25,.086,1860,1250,.04);
      s.air(.022,.536,.087,452,215,.168,2.6);
      s.tone(.05,.75,.117,174,196,.176);
      s.tone(.064,.69,.083,261,294,.18);
      s.bell(.009,.46,.05,392,1.51);
    },
    draw(s) {
      s.air(0,.41,.068,250,1709,.14,3.7);
      s.air(.015,.32,.041,971,2640,.084,7.6);
      s.tone(.013,.39,.089,358,392,.066);
      s.tone(.034,.48,.073,562,587,.11);
    },
    lock(s) {
      s.pluck(0,.132,.068,587,.975);
      s.air(.013,.243,.065,1554,2732,.073,2.9);
      s.bell(.012,.27,.072,784,1.509);
      s.tone(.015,.264,.059,549,587,.031);
    },
    strike(s) {
      s.air(0,.151,.105,3700,1070,.021,1.71);
      s.air(.007,.237,.096,1190,310,.043,1.27);
      s.pluck(.001,.224,.102,294,.969);
      s.pluck(.012,.19,.058,587,.979);
    },
    impact(s) {
      s.knock(.01,.193,.097,140);
      s.thud(.038,.26,.155,84);
      s.bell(.042,.553,.071,784,1.505);
      s.air(.073,.461,.093,473,177,.059,1.78);
    },
  },
  headshot: {
    contact(s) {
      s.knock(0,.156,.111,138);
      s.pluck(.003,.14,.079,392,.967);
      s.air(.006,.172,.102,1750,420,.011,1.6);
      s.bell(.019,.237,.064,1046,1.51);
      s.knock(.048,.079,.054,246);
      s.ring(.056,.20,.039,784,3.7,.01);
    },
  },
};

// Alexander's sights wind by measured clicks. Paired ringing modes
// distinguish the glass from the dry brass and string.
function gear(s,at,gain,hz) {
  s.knock(at,.053,gain,hz);
  s.tone(at+.003,.075,gain*.42,hz*3.61,hz*3.49);
  s.air(at+.001,.047,gain*.66,3214,1337,.001,3.18);
}

function lens(s,at,duration,gain,hz) {
  s.ring(at,duration,gain,hz,3.86,.012);
  s.ring(at+.011,duration*.73,gain*.57,hz*2.72,7.83,.014);
  s.ring(at+.004,duration*.51,gain*.45,hz*1.47,2.84,.003);
}

export function brassRelease(s) {
  gear(s,.002,.093,444);
  gear(s,.026,.061,296);
  s.pluck(.009,.183,.117,164,.981);
  s.air(.007,.172,.088,1318,3826,.017,1.84);
  s.air(.053,.153,.054,2466,563,.071,2.25);
  s.tone(.009,.119,.097,359,193);
}

export function brassContact(s) {
  s.thud(0,.161,.126,116);
  s.knock(.007,.149,.127,219);
  s.air(.009,.071,.069,3763,2071,.001,2.97);
  s.bell(.038,.189,.059,748,2.19);
}

export const compassScore = {
  trueflight: {
    cast(s) {
      gear(s,.002,.112,506);
      s.pluck(.019,.173,.141,219,.967);
      s.air(.003,.191,.094,1236,3913,.041,4.36);
      s.tone(.009,.184,.062,1848,756,.017);
    },
    strike(s) {
      s.knock(.002,.163,.128,326);
      s.thud(.004,.251,.144,137);
      s.air(.017,.142,.061,3621,682,.021,1.49);
      lens(s,.041,.346,.059,991);
    },
  },
  grenade: {
    cast(s) {
      s.air(0,.296,.091,421,2172,.047,2.17);
      s.air(.083,.251,.072,3169,541,.041,1.38);
      s.knock(.081,.198,.127,227);
      gear(s,.149,.093,318);
    },
    strike(s) {
      s.thud(0,.452,.163,113);
      s.air(.002,.347,.087,3136,401,.003,1.62);
      s.air(.057,.432,.093,341,127,.157,1.2);
      s.tone(.023,.323,.132,131,58,.023);
      for (const [t,hz] of [[.134,456],[.178,333],[.213,349],[.294,519],[.378,221]])
        gear(s,t,.073,hz);
    },
  },
  glass_sight: {
    cast(s) {
      gear(s,0,.097,318);
      gear(s,.064,.079,417);
      gear(s,.101,.086,544);
      lens(s,.034,.439,.084,660);
      lens(s,.156,.472,.087,989);
      s.air(.073,.367,.051,656,4017,.148,4.61);
    },
  },
  meridian: {
    cast(s) {
      gear(s,.009,.107,254);
      gear(s,.137,.078,354);
      gear(s,.221,.064,467);
      s.pluck(.029,.314,.13,123,.989);
      s.air(0,.531,.081,337,1632,.123,2.71);
      lens(s,.187,.493,.064,493);
    },
    draw(s) {
      gear(s,0,.092,364);
      gear(s,.073,.073,447);
      s.air(.021,.362,.063,727,2312,.131,4);
      lens(s,.047,.449,.071,739);
    },
    lock(s) {
      lens(s,0,.274,.069,988);
      gear(s,.062,.103,494);
      s.ring(.083,.207,.071,1481,2.9,.012);
    },
    strike(s) {
      s.pluck(.003,.337,.126,111,.991);
      s.thud(.007,.337,.146,109);
      s.air(.007,.163,.111,4419,713,.003,1.41);
      s.air(.062,.445,.079,1064,219,.073,1.56);
      s.tone(.042,.311,.093,743,167,.017);
      gear(s,.043,.119,257);
      lens(s,.103,.618,.067,494);
      lens(s,.134,.531,.054,988);
    },
  },
};

// Lorn tunes two strings a fifth apart. A stopped note returns at a
// higher octave when a split mark breaks across a range boundary.
export function hartRelease(s) {
  s.knock(0,.117,.078,178);
  s.pluck(.003,.182,.104,220,.984);
  s.pluck(.016,.171,.093,330,.981);
  s.air(.008,.156,.07,2070,3130,.016,1.8);
  s.air(.029,.196,.041,1105,742,.047,6.4);
  s.tone(.015,.187,.066,283,342,.014);
}

export function hartContact(s) {
  s.air(0,.084,.093,2530,627,.003);
  s.knock(.002,.162,.106,231);
  s.pluck(.003,.097,.088,438,.969);
  s.tone(.014,.093,.073,330,122);
}

function clink(s,at,note,gain) {
  s.ring(at,.28,gain,note,4,.004);
  s.bell(at,.19,gain*.64,note*1.98,1.51);
  s.knock(at,.064,gain*.57,note*.32);
}

function crack(s,crossed) {
  s.air(.018,.29,.073,2840,844,.009);
  s.pluck(.029,.217,.094,196,.968);
  s.tone(.02,.251,.092,173,69);
  clink(s,0,588,.077);
  if (!crossed) return;
  s.air(.038,.36,.054,1165,238,.037,2.3);
  clink(s,.056,880,.088);
  clink(s,.109,1176,.066);
  s.ring(.061,.45,.047,294,4,.021);
  s.thud(.027,.237,.105,101);
}

export const hartScore = {
  fracture_rounds: {
    mark(s) {
      s.air(.001,.134,.034,2340,1730,.009,2.1);
      clink(s,.013,440,.067);
      s.pluck(.035,.147,.07,880,.987);
    },
    split(s) { crack(s,false); },
    crossed(s) { crack(s,true); },
  },
  faultline: {
    cast(s) {
      s.pluck(0,.19,.112,147,.984);
      s.pluck(.016,.21,.091,220,.977);
      s.air(0,.294,.087,193,1940,.028);
      s.air(.041,.397,.079,858,314,.039,3.4);
      for (let i=0;i<4;i++) {
        const at = .014+i*.049;
        s.knock(at,.083,.084,286-i*30);
        s.air(at,.042,.051,2470,1130);
      }
    },
    strike(s) {
      s.air(0,.118,.091,1840,321,.005);
      s.thud(.005,.172,.109,177);
      s.pluck(.01,.151,.079,330,.961);
      s.knock(.015,.138,.084,132);
    },
  },
  phase_brake: {
    cast(s) {
      // Ratchet up and stop just before the arrest.
      for (const [at,note] of [[0,294],[.16,330],[.284,440],[.369,588]]) {
        s.knock(at,.09,.076,note*.71);
        s.pluck(at+.003,.138,.069,note,.972);
        s.air(at,.114,.047,note*5,note*2,.019);
      }
      s.tone(.018,.48,.066,147,440,.152);
      s.air(0,.52,.081,436,2250,.207,3.2);
    },
    strike(s) {
      clink(s,.004,741,.091);
      s.ring(.008,.41,.077,370,7);
      s.knock(0,.163,.108,146);
      s.air(.007,.13,.097,1850,184,.017);
      s.thud(.012,.134,.093,125);
    },
  },
  compression_well: {
    cast(s) {
      s.pluck(0,.21,.117,220);
      s.horn(.003,.467,.09,147,.41);
      s.ring(.089,.525,.071,440,9,.125);
      s.air(.008,.529,.092,2460,247,.203,2.2);
      s.tone(.006,.431,.079,86,182,.093);
    },
    strike(s) {
      s.air(0,.634,.087,1420,133,.039,2);
      s.air(.028,.661,.048,738,288,.11,6.2);
      s.thud(.004,.277,.133,143);
      s.horn(.04,.71,.073,110,.35);
      s.ring(.053,.62,.073,220,9,.046);
      s.ring(.091,.656,.042,660,5,.092);
      for (let i=0;i<4;i++) s.air(.032+i*.127,.23,.054,1280,440,.039,3.2);
    },
  },
};
