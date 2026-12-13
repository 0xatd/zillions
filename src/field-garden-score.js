// Bark under tension, thorn tips splitting and soft whistle stops. The
// three growth cues climb through a shared chord before the full bloom.
function branch(s,at,gain,hz) {
  s.knock(at,.147,gain,hz);
  s.knock(at+.019,.106,gain*.72,hz*1.6);
  s.air(at+.011,.14,gain*.53,2060,526,.004,1.37);
  s.air(at+.035,.083,gain*.47,857,2412,.009,2.21);
}

function leaves(s,at,duration,gain) {
  s.air(at,duration,gain*.67,1708,495,.064,.97);
  s.air(at+.035,duration*.86,gain*.56,405,2364,.043,1.26);
  for (let i=0;i<8;i++) {
    const intro = [.02,.12,.15,.23,.36,.48,.6,.61][i];
    s.air(at+duration*intro,.051,gain*(.48-.036*i),2761+i*153,1440,.003,2.63);
  }
}

// A soft fingered whistle. Air escapes before the note seats. The
// upper octave spreads and vanishes as breath pressure falls.
function whistle(s,at,dur,gain,hz) {
  s.air(at,dur*.93,gain*.31,hz*1.1,hz,.026,4.2);
  s.ring(at+.033,dur*.84,gain,hz,2.73,.043);
  s.tone(at+.024,dur*.56,gain*.46,hz*.94,hz,.019);
  s.ring(at+.066,dur*.6,gain*.28,hz*2,3.8,.044);
}

export function thornRelease(s) {
  s.pluck(.003,.209,.132,349,.976);
  s.air(0,.233,.058,1336,3021,.021,1.51);
  s.knock(0,.072,.043,383);
  s.tone(.008,.186,.051,588,705,.019);
  s.ring(.021,.198,.046,700,7.3,.014);
}

export function thornContact(s) {
  branch(s,.002,.091,236);
  s.thud(.012,.193,.132,107);
  s.pluck(.024,.196,.089,588,.954);
  s.ring(.028,.179,.049,1174,4);
}

export const groveScore = {
  thorn_seed: {
    cast(s) {
      s.pluck(0,.25,.146,294);
      s.air(0,.227,.066,469,2130,.042,1.87);
      s.ring(.021,.253,.057,588,5,.016);
      s.pluck(.052,.211,.089,440);
    },
    strike(s) {
      s.thud(.005,.32,.119,94);
      branch(s,0,.084,203);
      branch(s,.089,.068,317);
      s.air(.032,.366,.057,499,1647,.061,1.14);
      s.pluck(.116,.253,.103,349,.961);
    },
  },
  deep_roots: {
    bud(s) {
      branch(s,0,.047,269);
      whistle(s,.006,.315,.072,588);
      s.pluck(.027,.264,.091,294);
    },
    open(s) {
      branch(s,0,.052,329);
      whistle(s,.008,.36,.078,698);
      s.pluck(.029,.28,.088,349);
    },
    strike(s) {
      s.thud(.008,.341,.121,89);
      branch(s,.007,.091,283);
      branch(s,.093,.067,346);
      s.pluck(.041,.31,.093,440);
      whistle(s,.044,.39,.089,882);
      leaves(s,.09,.392,.052);
    },
  },
  wild_bloom: {
    cast(s) {
      s.air(.003,.48,.071,384,2710,.101,1.54);
      s.pluck(0,.376,.112,294);
      s.pluck(.052,.338,.125,349);
      s.pluck(.083,.391,.115,440);
      s.pluck(.129,.412,.097,587);
      whistle(s,.092,.422,.081,698);
    },
    strike(s) {
      s.thud(0,.464,.136,102);
      s.air(.006,.372,.065,1576,421,.011,.96);
      leaves(s,.057,.52,.062);
      s.ring(.064,.419,.073,349,3.8,.024);
      whistle(s,.146,.52,.092,882);
      whistle(s,.239,.493,.064,1174);
      s.ring(.34,.441,.044,1396,4.3,.058);
    },
  },
  heartwood: {
    cast(s) {
      branch(s,.002,.074,171);
      branch(s,.075,.051,212);
      s.pluck(.084,.424,.127,196);
      s.pluck(.169,.49,.112,294);
      s.ring(.089,.65,.07,392,3,.06);
      whistle(s,.088,.39,.091,588);
      whistle(s,.244,.362,.083,698);
      whistle(s,.366,.441,.078,882);
      leaves(s,.099,.613,.058);
    },
    strike(s) {
      leaves(s,0,.42,.043);
      s.air(0,.36,.043,278,697,.043,2.13);
      s.pluck(.028,.361,.089,392,.987);
      s.ring(.067,.397,.039,588,2,.034);
      s.ring(.13,.351,.043,784,5,.091);
    },
  },
};

// Sivra's poison is a dry reed over wet drops. A tilted column of air
// opens at the same intervals as her six essence sockets.
function reed(s,at,duration,gain,note) {
  s.tone(at,duration,gain,note*.88,note,.031);
  s.air(at,duration,gain*.76,note*.98,note*1.14,.032,8.87);
  s.ring(at+.048,duration*.78,gain*.56,note*1.98,3.8,.039);
  s.tone(at+.039,duration*.64,gain*.4,note*2.84,note*3.03,.039);
}
function bead(s,at,hz,gain) {
  s.tone(at,.116,gain,hz*.72,hz*1.53,.003);
  s.tone(at+.007,.074,gain*.54,hz*1.13,hz*2.26,.004);
  s.air(at+.001,.083,gain*.69,hz*1.97,hz*.83,.008,3.41);
}
function hiss(s,at,dur,gain) {
  s.air(at,dur,gain,3900,1720,.036,1.47);
  s.air(at+.021,dur*.72,gain*.81,3040,4540,.029,3.71);
  s.air(at+.019,dur*.84,gain*.59,1030,611,.076,4.31);
}

export function willowRelease(s) {
  hiss(s,0,.195,.073);
  reed(s,.017,.19,.063,371);
  bead(s,.008,523,.077);
}

export function willowContact(s) {
  s.thud(0,.148,.105,123);
  s.air(.008,.136,.073,2381,430);
  bead(s,.014,297,.104);
  bead(s,.052,553,.067);
}

const seedNotes=[494,554,660,740,830,988];
function essence(note,full=false) {
  return s=>{
    bead(s,.021,note*.81,.069);
    s.ring(.043,.331,.057,note,3.47,.017);
    if (full) {
      bead(s,.116,note,.062);
      s.ring(.117,.429,.038,note*1.51,3.17,.021);
    }
  };
}

function unleash(s,n) {
  for (let i=0;i<n;i++) {
    const at=.017+i*.038;
    const hz=seedNotes[i+1];
    s.pluck(at,.182,.063,hz);
    s.ring(at+.026,.26,.041,hz,7.13,.018);
  }
}

function bareFangs(n) {
  return s=>{
    hiss(s,0,.405,.079);
    s.tone(.008,.273,.087,201,101);
    s.air(.023,.381,.076,180,1083,.026,1.72);
    s.air(.082,.327,.052,2230,441,.037,1.64);
    reed(s,.036,.336,.064,246);
    unleash(s,n);
  };
}

function tend(n) {
  return s=>{
    s.air(.004,.322,.073,168,1644,.143,1.87);
    s.pluck(0,.214,.091,247);
    reed(s,.008,.37,.088,329);
    unleash(s,n);
  };
}

function openBloom(n) {
  return s=>{
    leaves(s,0,.545,.082);
    reed(s,.034,.72,.076,330);
    whistle(s,.064,.651,.067,494);
    s.ring(.027,.661,.047,165,2.6,.041);
    for (let i=0;i<=n;i++) {
      const at=.076+i*.079;
      const hz=[494,659,831,988][i];
      s.bell(at,.344,.051,hz,2.014);
      s.ring(at+.032,.369,.042,hz,3.48,.023);
    }
  };
}

export const serpentScore={
  fracture_rounds:{
    mark(s) {
      bead(s,.031,644,.093);
      s.ring(.057,.21,.044,831,4.1);
      hiss(s,.019,.139,.047);
    },
    split(s) {
      s.air(0,.246,.089,3141,281,.007);
      s.thud(.007,.261,.121,121);
      s.tone(.008,.176,.079,614,218);
      bead(s,.024,611,.073);
      bead(s,.082,484,.076);
      bead(s,.126,391,.054);
      hiss(s,.091,.307,.044);
    },
    seed1:essence(seedNotes[0]),seed2:essence(seedNotes[1]),seed3:essence(seedNotes[2]),
    seed4:essence(seedNotes[3]),seed5:essence(seedNotes[4]),seed6:essence(seedNotes[5],true),
  },
  faultline:{
    cast:bareFangs(0),draw1:bareFangs(1),draw2:bareFangs(2),draw3:bareFangs(3),
    strike(s) {
      s.air(.004,.174,.081,1384,434);
      s.thud(.013,.221,.126,159);
      s.knock(.006,.071,.079,378);
      s.knock(.026,.096,.067,401);
    },
  },
  phase_brake:{
    cast(s) {
      s.air(.004,.551,.082,2320,191,.073,1.64);
      s.air(.103,.47,.059,433,1439,.065,2.21);
      s.air(.224,.482,.067,1287,244,.162,2.13);
      s.ring(.028,.539,.054,164,5.62,.031);
      for (const [i,at] of [.022,.084,.163,.184,.294,.392,.451,.536].entries())
        bead(s,at,397+156*Math.sin(i*2.66),.068-.003*i);
    },
    strike(s) {
      s.tone(.003,.225,.091,296,163);
      s.air(.005,.192,.061,3066,578);
      bead(s,.018,332,.089);
      bead(s,.043,515,.079);
      bead(s,.138,603,.041);
    },
  },
  soulbloom:{
    cast:tend(0),draw1:tend(1),draw2:tend(2),draw3:tend(3),
    strike:openBloom(0),bloom1:openBloom(1),bloom2:openBloom(2),bloom3:openBloom(3),
  },
};
