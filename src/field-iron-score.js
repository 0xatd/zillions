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
