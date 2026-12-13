// Armor and edged steel. The plates are broader and lower than a blade.
// Give the striking point a bright, very short attack. The rest of the
// instrument can flex and resonate a little later.
function plate(s,at,dur,gain,hz) {
  s.air(at,dur*.19,gain*.96,3167,937,.001,1.2);
  s.tone(at+.001,dur*.5,gain,hz*1.094,hz,.001);
  s.ring(at+.003,dur,gain*.58,hz*1.21,6,.003);
  s.ring(at+.005,dur*.68,gain*.43,hz*2.31,4,.002);
  s.ring(at+.002,dur*.49,gain*.38,hz*3.66,13,.001);
  s.tone(at+.009,dur*.82,gain*.43,hz*4.28,hz*4.24,.002);
}

function edge(s,at,dur,gain,hz) {
  s.air(at,dur*.51,gain,4561,1179,.002,2.42);
  s.air(at+.007,dur*.38,gain*.83,1768,3619,.01,3.18);
  s.ring(at,dur*.96,gain*.49,hz,7,.002);
  s.ring(at+.01,dur*.78,gain*.39,hz*1.76,19,.002);
  s.ring(at+.016,dur*.5,gain*.32,hz*2.49,16,.002);
}

export function swordRelease(s) {
  s.air(0,.165,.068,367,1378,.026,.84);
  s.air(.009,.178,.055,2648,4387,.019,2.31);
  s.tone(.018,.131,.047,987,632,.024);
}

export function swordContact(s) {
  s.thud(.012,.218,.123,126);
  edge(s,.002,.264,.079,1139);
  plate(s,.037,.178,.071,417);
}

export const shieldScore = {
  fortify: {
    cast(s) {
      plate(s,0,.41,.085,283);
      s.thud(.016,.48,.139,98);
      plate(s,.061,.37,.079,440);
      s.air(.021,.49,.059,581,2108,.065,1.4);
      s.horn(.083,.51,.076,147,.53);
      s.horn(.123,.46,.064,220,.47);
      edge(s,.21,.35,.043,1180);
    },
    reflect(s) {
      s.air(.021,.1,.067,917,2816,.005,1.26);
      s.ring(.034,.19,.057,1746,13,.003);
      s.ring(.064,.18,.046,883,3.1,.002);
    },
  },
  bastion: {
    depart(s) {
      s.air(0,.22,.067,430,2177,.028,1.08);
      s.air(.013,.211,.049,2026,456,.032,1.83);
      edge(s,.032,.19,.047,947);
    },
    cast(s) {
      s.thud(.029,.325,.166,103);
      s.air(.021,.34,.071,934,322,.063,1.1);
      plate(s,.052,.31,.083,311);
      plate(s,.123,.28,.072,439);
      s.knock(.137,.13,.046,382);
    },
  },
  shell_guard: {
    strike(s) {
      s.air(0,.28,.051,420,2716,.083,1.24);
      plate(s,.045,.327,.06,482);
      s.ring(.089,.29,.049,740,3);
      s.ring(.114,.369,.038,884,5);
    },
  },
  iron_circle: {
    cast(s) {
      s.air(0,.64,.048,282,2137,.223,1.33);
      s.horn(.041,.63,.078,147,.67);
      s.horn(.092,.57,.056,294,.29);
      for (let i=0;i<6;i++) {
        const hz = [131,182,207,274,366,485][i];
        plate(s,.024+.057*i,.341-i*.016,.052,hz);
      }
      s.ring(.31,.45,.068,440,4.5,.076);
    },
    strike(s) {
      // A pulse repeats once a second, including on cast. Keep its
      // footprint light under the initial locking clatter.
      s.air(0,.263,.039,918,312,.019,1.84);
      s.tone(.008,.321,.087,143,93,.019);
      s.ring(.023,.38,.041,219,4,.027);
      s.air(.061,.273,.037,1374,394,.056,2.12);
    },
  },
};

// A bronze bell has a low hum, prime, tierce, quint and nominal. Each
// decays in its own time, with the short brass lip at the very front.
function toll(s,at,duration,gain,hz) {
  s.air(at,duration*.14,gain*.57,2340,567,.001,1.37);
  s.ring(at+.006,duration*.92,gain*.48,hz*.507,2.1,.027);
  s.ring(at,duration,gain*.76,hz,3.1,.004);
  s.ring(at+.003,.81*duration,gain*.46,hz*1.187,5.4,.007);
  s.ring(at+.006,.69*duration,gain*.32,hz*1.48,4.7,.004);
  s.ring(at,.61*duration,gain*.57,hz*2.009,6.8,.001);
  s.tone(at,.71*duration,gain*.44,hz*2.714,hz*2.711,.002);
  s.tone(at,.38*duration,gain*.31,hz*4.091,hz*4.085,.001);
  s.ring(at+.003,.63*duration,gain*.253,hz*4.713,11.1,.001);
  s.air(at,.044,gain*.54,hz*10.21,hz*3.18,.002,2.78);
}

function buckle(hz) {
  return s=>{
    s.knock(0,.091,.071,368);
    s.air(.009,.13,.052,3401,922,.012,1.18);
    s.ring(.014,.313,.085,hz,7,.003);
    s.ring(.023,.242,.047,hz*1.951,4,.005);
    s.ring(.037,.191,.029,hz*3.725,9.3,.002);
  };
}

function answer(s,full) {
  s.thud(0,.292,.138,139);
  plate(s,.014,.361,.088,237);
  s.air(.014,.347,.075,2057,280,.063,1.74);
  s.air(.136,.39,.066,534,126,.067,2.83);
  s.tone(.08,.347,.144,101,53,.036);
  if (full) {
    toll(s,.111,.607,.103,294);
    s.thud(.144,.436,.132,86);
  }
}

export function maulRelease(s) {
  s.air(.002,.231,.082,366,1566,.079,1.93);
  s.air(.02,.168,.069,2174,532,.067,1.11);
  s.ring(.034,.21,.049,461,7.8,.042);
  s.tone(.027,.164,.127,157,73,.043);
}

export function maulContact(s) {
  toll(s,0,.425,.101,368);
  s.thud(.011,.237,.152,126);
  s.air(.036,.234,.067,718,143,.026,1.29);
}

export const ramScore = {
  horn_rush: {
    cast(s) {
      s.horn(0,.373,.118,147,.63);
      s.horn(.043,.347,.083,220,.47);
      s.air(.002,.47,.083,1632,287,.093,1.7);
      for (const at of [.013,.076,.162,.207]) s.knock(at,.113,.072,111);
    },
    strike(s) {
      s.thud(.003,.281,.151,134);
      s.air(.021,.242,.091,1916,473,.008,1.54);
      plate(s,.006,.367,.091,208);
    },
  },
  iron_fleece: {
    cast(s) {
      for (let i=0;i<3;i++) {
        const at = .016+.064*i;
        plate(s,at,.239,.061,257+i*169);
        s.air(at,.119,.063,1218,377,.008,1.21);
      }
      s.ring(.059,.42,.081,294,4.6,.082);
      s.thud(.1,.282,.107,124);
    },
    clasp1: buckle(440),
    clasp2: buckle(554),
    clasp3: buckle(659),
    clasp4: buckle(881),
    strike(s) { answer(s,false); },
    finish(s) { answer(s,true); },
  },
  bell_quake: {
    cast(s) {
      s.knock(0,.121,.08,201);
      s.air(.004,.381,.059,583,201,.076,2.2);
      toll(s,.018,.779,.129,218);
    },
    sway(s) {
      s.air(.008,.427,.069,620,237,.146,1.53);
      toll(s,.019,.643,.101,293);
    },
    fall(s) {
      toll(s,.01,.637,.092,437);
      s.air(.012,.514,.081,171,1442,.379,3.27);
      s.ring(.077,.41,.063,110,2.8,.17);
    },
    strike(s) {
      s.air(.003,.397,.064,2367,379,.051,1.13);
      s.thud(.011,.391,.158,104);
      toll(s,.027,.782,.127,147);
      s.air(.062,.676,.075,753,153,.141,1.46);
      s.tone(.107,.534,.089,78,51,.07);
      for (const at of [.18,.207,.323,.437]) s.knock(at,.163,.051,96+at*319);
    },
  },
};
