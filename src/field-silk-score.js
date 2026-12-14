// Vesper plays a small harp of spun silk. Most of the note is the
// string itself. A second, lightly beating tone rings in sympathy.
function filament(s,at,duration,gain,hz) {
  s.pluck(at,duration,gain*.5,hz,.987);
  s.ring(at+.008,duration*.937,gain*.67,hz,1.34,.009);
  s.ring(at+.017,duration*.76,gain*.35,hz*2.001,2.67,.021);
  s.tone(at+.006,duration*.416,gain*.26,hz*3.003,hz*2.999,.003);
}

function flutter(s,at,gain) {
  for (const t of [0,.063,.118]) {
    s.air(at+t,.087,gain,2337,997,.021,2.34);
    s.air(at+t+.028,.131,gain*.66,574,1304,.016,1.66);
  }
}

function gather(hz) {
  return s=>{
    filament(s,.043,.337,.104,hz);
    s.air(.021,.134,.038,1597,3916,.054,4.46);
  };
}

function stitch(threads) {
  return s=>{
    s.air(0,.284,.062,1386,337,.028,1.43);
    filament(s,.013,.539,.137,440);
    filament(s,.062,.472,.109,659);
    const notes = [880,1109,1319];
    for (let i=0;i<threads;i++) filament(s,.116+.043*i,.443,.084,notes[i]);
    s.tone(.043,.24,.124,192,84,.009);
    flutter(s,.09,.038);
  };
}

function moonChord(bass,lower,upper,final=false) {
  return s=>{
    filament(s,.017,.684,.114,lower);
    filament(s,.086,.62,.103,upper);
    s.air(0,.593,.026,1244,3674,.198,2.16);
    s.ring(.036,.704,.058,bass,1.8,.102);
    s.ring(.064,.681,.039,bass*3,1.46,.147);
    s.air(.107,.543,.026,559,276,.271,.94);
    if (final) {
      filament(s,.153,.608,.084,upper*1.5);
      s.ring(.212,.551,.048,bass*4,2.57,.07);
    } else flutter(s,.241,.016);
  };
}

export function silkRelease(s) {
  filament(s,0,.271,.119,739);
  s.bell(.024,.142,.036,1479,1.5);
  flutter(s,.012,.042);
  s.tone(.017,.196,.084,342,378,.025);
  s.air(.01,.235,.035,1264,4537,.084,2.59);
}

export function silkContact(s) {
  s.thud(.002,.169,.114,138);
  s.air(.009,.216,.061,3216,577,.009,1.94);
  filament(s,.012,.291,.093,553);
  s.ring(.036,.228,.049,1107,3.4,.017);
}

export const silkScore = {
  silver_thread: {
    take1: gather(739),
    take2: gather(881),
    take3: gather(1109),
  },
  moon_stitch: {
    cast(s) {
      s.air(.003,.192,.076,645,3941,.069,2.76);
      filament(s,.002,.246,.109,1108);
      s.ring(.019,.217,.041,1761,2.48,.034);
    },
    stitch0: stitch(0),
    stitch1: stitch(1),
    stitch2: stitch(2),
    stitch3: stitch(3),
  },
  silk_stream: {
    mastery(s) {
      // Complete the chord in the gap after the wound and mend.
      filament(s,.082,.291,.081,740);
      filament(s,.144,.284,.078,1109);
      filament(s,.219,.319,.067,1479);
      s.air(.081,.41,.026,1296,3200,.149,4.25);
    },
    cast(s) {
      filament(s,.006,.451,.147,369);
      filament(s,.039,.416,.093,554);
      s.air(.018,.434,.061,683,3938,.108,2.91);
      s.air(.056,.47,.053,2884,283,.163,1.72);
      flutter(s,.019,.043);
    },
    strike(s) {
      s.thud(0,.196,.116,167);
      filament(s,.02,.301,.092,440);
      s.air(.013,.227,.057,2903,573,.019,1.22);
    },
    mend(s) {
      filament(s,.006,.454,.111,880);
      s.ring(.047,.347,.063,1321,3.47,.03);
      s.air(.014,.261,.051,831,2921,.042,1.43);
    },
  },
  moonwake: {
    cast(s) {
      flutter(s,0,.061);
      s.air(0,.409,.051,426,2350,.139,2.83);
      s.ring(0,.43,.068,294,4,.06);
      s.ring(.036,.418,.056,588,4.8,.08);
      s.ring(.083,.307,.047,882,5.11,.095);
    },
    beat1: moonChord(146.83,440,659),
    beat2: moonChord(138.59,554,830),
    beat3: moonChord(123.47,494,740),
    beat4: moonChord(146.83,587,880,true),
  },
};
