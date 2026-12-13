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

// Nix's thrown crescents beat faster than Corvin's paired blades. A
// second swirl and ringing overtone distinguish the primed Ambush.
function crescent(s,at,hz,gain) {
  for (const t of [0,.054,.107]) {
    s.air(at+t,.088,gain,1428,4748,.032,3.17);
    s.air(at+t+.031,.062,gain*.61,3386,913,.021,2.71);
  }
  s.ring(at+.018,.267,gain*.91,hz,8.13,.019);
  s.ring(at+.034,.14,gain*.61,hz*1.347,15.75,.008);
}

export function moonRelease(s) {
  crescent(s,.003,1037,.069);
  s.pluck(0,.142,.084,419,.964);
}

export function moonContact(s) {
  knife(s,.006,.107,1174);
  s.thud(.002,.173,.113,146);
  s.air(.024,.132,.063,2516,304,.011,2.78);
}

function snare(s,split) {
  s.thud(.006,.289,.154,124);
  s.air(.004,.381,.074,2398,433,.044,1.89);
  s.knock(.023,.183,.113,246);
  s.pluck(.057,.241,.142,164,.983);
  for (const [at,hz] of [[.081,540],[.116,411],[.148,297]]) {
    s.knock(at,.113,.078,hz);
    s.air(at,.069,.049,hz*6,hz,.001,1.91);
  }
  if (split) {
    for (const [at,hz] of [[.164,329],[.208,494],[.233,659],[.274,830]]) {
      s.pluck(at,.319,.096,hz,.99);
      s.ring(at+.008,.369,.043,hz*1.503,6.21,.011);
    }
    s.air(.187,.417,.057,483,2718,.158,2.63);
  }
}

export const weaveScore={
  weave:{
    cast(s) {
      s.air(0,.451,.072,4514,293,.069,3.54);
      s.air(.053,.472,.071,1251,231,.157,2.79);
      s.tone(.023,.214,.087,496,146,.009);
      s.ring(.107,.43,.046,277,5.6,.128);
    },
    strike(s) {
      s.air(.004,.189,.077,4249,721,.016,2.48);
      knife(s,.003,.074,1318);
      s.tone(0,.151,.116,732,117,.009);
    },
  },
  nightthorn:{
    cast(s) {
      crescent(s,0,739,.061);
      s.pluck(.031,.296,.134,185,.983);
      s.air(.084,.357,.061,2163,223,.127,3.49);
      s.ring(.107,.474,.059,277,3.18,.064);
      s.ring(.129,.458,.048,554,4.41,.093);
    },
  },
  ambush:{
    release(s) {
      crescent(s,.002,880,.061);
      crescent(s,.077,1331,.063);
      s.knock(.003,.158,.113,344);
      s.air(.031,.183,.067,3481,718,.017,1.61);
    },
    contact(s) {
      moonContact(s);
      s.thud(.063,.217,.134,87);
      knife(s,.068,.097,739);
    },
  },
  briar_snare:{
    cast(s) {
      s.pluck(0,.318,.144,277,.981);
      s.pluck(.073,.243,.117,369,.97);
      s.air(.026,.334,.072,465,3038,.156,3.17);
      s.air(.167,.289,.061,2736,621,.086,3.42);
    },
    strike:s=>snare(s,false),
    split:s=>snare(s,true),
  },
};
