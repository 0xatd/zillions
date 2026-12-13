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
