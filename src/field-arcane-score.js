// Tiger's stones sound like struck glass. The high, slightly mistuned
// mode falls away first, leaving a soft beating on the fundamental.
function glass(s,at,duration,gain,hz,soft=false) {
  const attack = soft ? duration*.17 : .001;
  s.ring(at,duration,gain*.84,hz,4.4,attack);
  s.ring(at+.013,duration*.83,gain*.42,hz*2.67,2.7,attack+.007);
  s.tone(at,duration*.79,gain*.46,hz*2.68,hz*2.674,attack*.63);
  s.tone(at+.002,duration*.37,gain*.27,hz*4.47,hz*4.46,attack*.32);
  if (!soft) s.air(at,.051,gain*.51,3710,1290,.001,1.7);
}

export const starScore = {
  rift_lance: {
    cast(s) {
      s.air(0,.39,.071,302,4211,.084,1.37);
      s.air(.018,.29,.068,1775,369,.07,2.04);
      glass(s,.012,.272,.076,588);
      glass(s,.058,.294,.066,880);
      s.tone(.049,.34,.13,131,73,.042);
      s.air(.11,.42,.042,530,3110,.11,6);
    },
    strike(s) {
      s.thud(0,.238,.157,137);
      s.air(0,.146,.074,2407,513,.004,1.15);
      glass(s,.019,.203,.072,698);
      glass(s,.038,.184,.056,1175);
    },
  },

  stillpoint: {
    cast(s) {
      // Three survey clicks accelerate as the glass dial comes to rest.
      s.air(0,.56,.04,390,1722,.39,2.9);
      s.tone(.047,.52,.117,291,294,.15);
      glass(s,0,.34,.092,587);
      glass(s,.229,.2,.081,880);
      glass(s,.392,.16,.072,1174);
      s.knock(.418,.09,.052,577);
    },
    strike(s) {
      s.knock(.003,.18,.067,285);
      s.air(0,.23,.086,1737,314,.003,2.3);
      s.thud(.022,.347,.124,91);
      glass(s,.008,.64,.104,349);
      glass(s,.024,.57,.075,698);
      glass(s,.03,.52,.056,880);
    },
  },

  dread_well: {
    cast(s) {
      s.air(0,.43,.072,401,1760,.17,1.93);
      s.tone(.004,.46,.113,302,147,.054);
      s.tone(.003,.52,.103,222,73,.105);
      glass(s,.019,.325,.073,440,true);
      glass(s,.07,.279,.068,293,true);
    },
    strike(s) {
      s.thud(0,.424,.187,95);
      s.air(.03,.49,.054,559,193,.099,2.27);
      s.air(.13,.61,.047,284,1363,.23,3);
      s.tone(.017,.8,.129,73,69,.076);
      s.tone(.069,.71,.118,147,146,.083);
      glass(s,.141,.54,.063,174,true);
    },
  },

  unmake: {
    cast(s) {
      for (let i=0;i<4;i++) {
        glass(s,i*.127,.34,.086,[294,440,588,699][i],i===1);
        s.air(i*.127,.173,.046,1821,383,.013,2.7);
      }
      s.air(.008,.69,.057,273,3174,.51,2.63);
      s.tone(.034,.68,.181,92,106,.17);
      s.tone(.245,.44,.146,150,145,.096);
      s.tone(.318,.37,.126,130,146,.094);
    },
    strike(s) {
      // A hairline fracture opens a beat before the plates hit.
      s.air(0,.193,.078,3174,917,.001,.87);
      glass(s,0,.34,.097,1047);
      glass(s,.016,.25,.069,1174);
      s.thud(.045,.48,.171,96);
      s.air(.041,.64,.077,918,157,.026,1.19);
      s.tone(.067,.65,.131,72,58,.038);
      glass(s,.081,.7,.097,293);
      glass(s,.141,.62,.081,220);
      s.air(.29,.47,.038,1960,1100,.07,2);
    },
  },
};

export function starRelease(s) {
  s.ring(.008,.281,.048,587,4.3,.041);
  s.ring(.039,.283,.047,880,8,.021);
  glass(s,.093,.285,.054,1174);
  s.air(.002,.292,.049,803,3480,.06,1.32);
  s.tone(0,.241,.101,194,122,.018);
}

export function starContact(s) {
  s.tone(.002,.183,.112,103,71,.006);
  s.air(0,.19,.081,3419,354,.002,1.27);
  s.air(.022,.24,.05,870,277,.008,2.04);
  glass(s,.014,.316,.067,882);
  glass(s,.057,.331,.056,698);
  s.ring(.071,.286,.029,1471,3.2,.013);
}

// The short, sliding modes of cracking ice carry farther than individual
// flakes. Space them unevenly so a shatter trails off in tiny fractures.
function crack(s,at,duration,gain,hz,count) {
  const breaks = [0,.078,.236,.328,.58,.68,.82];
  for (let i=0;i<count;i++) {
    const pitch = hz*[1,1.5,1.13,1.81,2.44,1.67,2.19][i];
    const t = at+breaks[i]*duration;
    const size = gain*(1-i*.093);
    s.tone(t,duration*(.173-i*.019),size*.79,pitch,pitch*.938,.0008);
    s.air(t,.044,.68*size,pitch*2.9,pitch,.001,1.18);
    s.ring(t+.004,duration*(.53-i*.058),size*.33,pitch*1.72,9,.001);
  }
}

export function spindleRelease(s) {
  s.air(0,.22,.066,747,4821,.069,2.1);
  s.air(.016,.236,.046,2241,349,.077,1.51);
  s.tone(.032,.24,.098,258,179,.017);
  glass(s,.007,.26,.068,740,true);
  crack(s,.06,.146,.049,1327,3);
}

export function spindleContact(s) {
  s.air(0,.208,.055,2819,376,.003,1.32);
  s.thud(.006,.167,.125,133);
  crack(s,0,.202,.131,881,4);
  s.ring(.021,.282,.062,1174,6.17,.019);
}

export const frostScore = {
  rime_lance: {
    cast(s) {
      s.air(.004,.497,.076,965,3323,.093,3.02);
      s.air(.037,.391,.064,3041,356,.073,1.46);
      s.tone(.018,.37,.12,357,127,.027);
      glass(s,.038,.287,.082,987,true);
      s.ring(.067,.391,.061,740,5.6,.04);
      crack(s,.133,.3,.064,1187,4);
    },
    strike(s) {
      s.thud(0,.183,.132,157);
      s.air(0,.193,.076,2834,953,.004,1.33);
      crack(s,.013,.201,.114,988,5);
      s.ring(.016,.34,.046,1480,5.1,.003);
    },
  },
  ice_break: {
    cast(s) {
      // An inward breath ends as the frost pattern reaches full size.
      s.air(0,.315,.065,267,1728,.227,3.12);
      s.air(.041,.253,.071,1159,4739,.18,2.73);
      s.ring(0,.317,.083,492,7,.128);
      s.ring(.074,.215,.066,741,8.6,.047);
      crack(s,.009,.147,.062,1264,3);
    },
    strike(s) {
      s.thud(.018,.367,.163,111);
      s.air(.002,.382,.081,3082,408,.023,1.05);
      s.air(.046,.434,.061,836,182,.059,1.13);
      crack(s,0,.416,.141,517,7);
      crack(s,.091,.42,.094,1317,6);
      glass(s,.039,.562,.079,494);
      s.ring(.13,.476,.051,1175,11.21,.076);
    },
  },
  whiteout: {
    cast(s) {
      s.air(.002,.371,.066,365,1633,.209,5.3);
      s.air(.05,.41,.086,513,2340,.237,1.36);
      s.ring(0,.49,.094,247,4.3,.132);
      s.ring(.051,.386,.071,370,4.2,.105);
      glass(s,.13,.276,.069,740,true);
    },
    strike(s) {
      s.air(.003,.714,.074,1452,462,.06,1.63);
      s.air(.079,.73,.061,329,711,.312,6.27);
      s.air(.11,.52,.046,4466,2740,.16,1.36);
      s.thud(.023,.374,.14,96);
      crack(s,.053,.298,.087,639,4);
      s.ring(.1,.663,.057,494,6.9,.18);
    },
    finish(s) {
      s.air(0,.508,.085,2131,316,.038,1.24);
      s.thud(0,.494,.173,117);
      s.tone(.09,.548,.13,98,58,.013);
      crack(s,.019,.364,.128,711,7);
      crack(s,.19,.386,.093,1337,5);
      glass(s,.057,.659,.077,370);
      glass(s,.079,.72,.057,740,true);
      s.ring(.183,.594,.052,494,4.7,.106);
    },
  },
};
