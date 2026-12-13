// The thin blades ring high and decay fast. Two edges arrive in
// succession, separated by a short rush of air.
function knife(s,at,gain,hz) {
  s.air(at,.113,.87*gain,4319,853,.002,1.74);
  s.ring(at,.226,.51*gain,hz,11,.002);
  s.ring(at+.012,.194,.34*gain,hz*1.73,21,.004);
  s.tone(at,.071,.57*gain,hz*2.61,hz*2.57,.001);
}

function wings(s,at,duration,gain) {
  s.air(at,duration,gain,911,126,.17*duration,1.57);
  s.air(at+.027,.71*duration,.73*gain,3209,547,.15*duration,1.41);
  for (let i=0;i<4;i++) {
    const t = at+duration*(.15+i*.093);
    s.air(t,.049,.38*gain,1499+i*290,358,.009,2.4);
  }
}

function call(s,at,duration,gain,hz) {
  s.rasp(at,duration,gain,hz,.76);
  s.air(at,duration,.49*gain,hz*3.4,hz*2.6,.19*duration,5.2);
  s.air(at+.017,duration*.88,.39*gain,hz*6.8,hz*4.7,.12*duration,2.33);
}

export function talonRelease(s) {
  s.air(.004,.163,.083,1299,4359,.034,1.36);
  s.air(.031,.159,.079,2122,396,.033,2.17);
  s.tone(0,.151,.084,311,142,.037);
  s.ring(.041,.161,.033,1703,10,.042);
}

export function talonContact(s) {
  knife(s,.002,.096,1266);
  knife(s,.041,.069,901);
  s.thud(.031,.164,.13,179);
  s.air(.057,.152,.066,1831,344,.011,1.36);
}

export const ravenScore = {
  raven_step: {
    cast(s) {
      wings(s,.001,.307,.115);
      wings(s,.143,.267,.083);
      call(s,.071,.389,.115,449);
      s.tone(.037,.29,.127,172,86,.04);
    },
    strike(s) {
      knife(s,.001,.081,1222);
      s.air(.014,.184,.092,2871,427,.017,1.08);
      s.thud(.019,.171,.127,158);
    },
  },
  sharp_quill: {
    release(s) {
      s.air(.003,.169,.109,1314,4021,.031,1.33);
      s.air(.007,.216,.088,1031,217,.072,2.96);
      s.ring(.011,.209,.064,1327,6.32,.043);
    },
    contact(s) {
      knife(s,0,.123,1657);
      knife(s,.024,.096,1108);
      s.thud(.013,.241,.161,158);
      s.air(.031,.214,.071,2713,681,.013,1.57);
      s.ring(.059,.303,.043,557,4,.009);
    },
  },
  wing_recall: {
    cast(s) {
      s.air(.008,.361,.091,331,2884,.062,2.07);
      s.air(.07,.346,.068,2343,487,.034,2.92);
      s.ring(.023,.256,.042,1378,6.18,.033);
    },
    strike(s) {
      knife(s,.005,.081,1108);
      knife(s,.074,.079,829);
      s.thud(.043,.236,.142,153);
      s.air(.051,.305,.058,483,207,.036,1.08);
    },
    return(s) {
      wings(s,.021,.427,.091);
      call(s,.163,.301,.062,391);
      s.ring(.239,.316,.059,554,4.2,.032);
    },
  },
  dusk_fall: {
    cast(s) {
      s.air(.003,.237,.086,264,1790,.147,3.71);
      s.air(.014,.193,.047,3116,508,.12,1.95);
      s.tone(.007,.27,.114,261,81,.041);
      call(s,.032,.173,.091,357);
    },
    strike(s) {
      s.thud(.022,.43,.168,108);
      knife(s,.005,.116,1048);
      knife(s,.046,.095,738);
      s.air(.036,.344,.084,1971,143,.067,1.45);
      wings(s,.119,.411,.098);
      s.ring(.047,.521,.074,277,8.6,.039);
      s.tone(.085,.54,.122,103,58,.091);
    },
    renew(s) {
      // Copper quill rising after a successful finisher.
      s.air(.11,.377,.045,652,3522,.251,3.3);
      s.ring(.137,.484,.073,554,5.6,.024);
      s.ring(.236,.482,.061,831,6.4,.014);
      call(s,.271,.468,.099,473);
    },
  },
};
