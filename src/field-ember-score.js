// Kesh's little fired-clay scale notes cut through the low rasp of a
// furnace. Keep the five Caldera vents light enough for swinging over.
function crackle(s,at,gain,count) {
  const times=[0,.034,.089,.104,.173,.266,.281,.317,.395,.487];
  for (let i=0;i<count;i++) {
    const t=at+times[i];
    const pitch=1+Math.sin(i*2.63)*.37;
    const size=(.86+.14*Math.sin(i*7.91))*gain;
    s.air(t,.044,size,3143*pitch,821,.001,1.94);
    s.tone(t,.029,size*.78,928*pitch,231,.001);
    if (i%3===1) s.knock(t+.009,.074,size*.72,333*pitch);
  }
}

function pot(s,at,gain,hz) {
  s.bell(at,.327,gain,hz,2.14);
  s.ring(at+.004,.274,gain*.43,hz*1.41,3.27,.004);
  s.tone(at,.062,gain*.68,hz*1.12,hz*.98,.003);
}

function claw(s,charged) {
  s.air(0,.158,.113,1425,394,.018,1.62);
  s.tone(.012,.133,.081,316,147,.017);
  s.rasp(.014,.151,.081,206,.66);
  if (charged) {
    s.air(.019,.201,.061,751,2696,.027,3.71);
    crackle(s,.029,.047,3);
  }
}

function cut(s,charged) {
  s.thud(0,.183,.146,118);
  let i=0;
  for (const t of [.004,.026,.051]) {
    s.air(t,.086,.086,2731+577*i,741,.002,3.26);
    s.tone(t,.074,.061,1091+371*i,423,.001);
    i++;
  }
  if (charged) {
    crackle(s,.087,.052,5);
    s.air(.023,.239,.074,819,243,.017,2.07);
    s.thud(.074,.216,.106,83);
  }
}

export const clawRelease=s=>claw(s,false);
export const clawContact=s=>cut(s,false);

function hotScale(hz,full=false) {
  return s=>{
    pot(s,.037,.113,hz);
    crackle(s,.023,.05,3);
    if (full) {
      s.rasp(.081,.236,.056,229,1.42);
      pot(s,.109,.067,hz*1.48);
    }
  };
}

function burst(heat) {
  const pitches=[329,494,659,989];
  return s=>{
    s.thud(.013,.371,.149,118);
    s.tone(.038,.384,.091,99,64,.019);
    s.air(.012,.422,.087,316,1310,.041,1.67);
    s.air(.089,.392,.069,3107,677,.059,1.83);
    for (let i=0;i<heat;i++) pot(s,.129+i*.061,.091,pitches[i]);
    crackle(s,.135,.056,4+heat);
    if (heat===4) {
      s.rasp(.059,.394,.068,143,1.32);
      s.ring(.301,.421,.043,660,3.47,.018);
    }
  };
}

function crack(hz,final=false) {
  return s=>{
    s.thud(0,.332,.157,hz);
    s.air(.017,.446,.077,1063,237,.073,1.17);
    s.air(.086,.323,.049,837,1947,.036,2.46);
    s.knock(.042,.153,.119,hz*2.2);
    s.tone(.067,.221,.081,hz*2.4,hz*.97,.008);
    crackle(s,.079,.057,8);
    if (final) {
      s.rasp(.161,.443,.062,176,.54);
      s.thud(.238,.404,.131,hz*.73);
      s.air(.217,.527,.064,539,249,.149,2.32);
    }
  };
}

export const kilnScore={
  hot_blood:{
    release:s=>claw(s,true),
    contact:s=>cut(s,true),
    coal1:hotScale(392),
    coal2:hotScale(494),
    coal3:hotScale(587),
    coal4:hotScale(784,true),
  },
  cinder_fan:{
    cast(s) {
      s.rasp(0,.381,.091,216,.54);
      s.air(.003,.224,.089,428,1724,.038,1.71);
      s.air(.041,.456,.107,1784,318,.096,1.28);
      s.air(.066,.419,.057,3662,739,.049,2.84);
      s.thud(.041,.369,.116,106);
      crackle(s,.101,.059,10);
    },
    strike(s) {
      s.knock(.027,.204,.132,247);
      s.thud(.009,.214,.126,128);
      s.air(.043,.212,.067,2601,386,.011,2.21);
      crackle(s,.023,.052,5);
    },
  },
  kiln_heart:{
    cast(s) {
      s.rasp(.009,.341,.075,157,1.67);
      s.air(0,.293,.091,267,2246,.134,2.07);
      s.tone(.033,.243,.069,127,396,.083);
    },
    burst0:burst(0),
    burst1:burst(1),
    burst2:burst(2),
    burst3:burst(3),
    burst4:burst(4),
  },
  caldera:{
    cast(s) {
      s.rasp(0,.649,.094,137,1.51);
      s.air(.038,.537,.069,874,241,.082,1.47);
      s.tone(.093,.531,.073,119,71,.141);
      s.rasp(.249,.457,.079,212,.47);
    },
    strike:crack(108),
    answer:crack(135),
    finish:crack(94,true),
  },
};

// Mira uses faster air and a ringing harmonic above each ignition.
// Her seven local Ember notes climb from A to its upper octave.
function flicker(s,at,hz,volume) {
  s.ring(at,.256,volume,hz,4.7,.007);
  s.tone(at+.004,.16,volume*.52,hz*2.01,hz*2.09,.021);
  s.air(at+.014,.124,volume*.64,hz*1.41,hz*2.49,.026,5.3);
}

export function ignite(s) {
  s.air(.002,.188,.079,496,1947,.031,1.53);
  s.tone(.009,.186,.091,321,131,.014);
  s.air(.014,.161,.067,2742,522,.017,2.46);
  s.air(.011,.19,.047,987,1380,.054,6.8);
  crackle(s,.007,.059,4);
}

export function singe(s) {
  s.thud(0,.186,.136,127);
  s.air(.003,.177,.096,2522,396,.008,1.86);
  s.air(.022,.147,.068,644,202,.018,2.32);
  crackle(s,.019,.063,4);
}

function gather(hz,full=false) {
  return s=>{
    // Leave the attack of Sun Seal and the near thunder crack clear.
    flicker(s,.047,hz,.078);
    s.pluck(.039,.093,.066,hz*1.5,.97);
    if (full) {
      flicker(s,.098,hz*1.5,.046);
      s.ring(.103,.373,.036,hz/2,2.37);
      crackle(s,.127,.034,3);
    }
  };
}

export const dawnScore={
  fiery_soul:{
    ember1:gather(440),ember2:gather(494),ember3:gather(554),ember4:gather(588),
    ember5:gather(659),ember6:gather(740),ember7:gather(880,true),
  },
  dragon_slave:{
    cast(s) {
      // A long wingbeat and a short whistle as each feather opens.
      s.air(.006,.479,.089,321,1897,.049,1.61);
      s.air(.048,.599,.072,2376,339,.077,1.47);
      s.air(.047,.476,.058,731,1483,.118,7.83);
      s.tone(.064,.357,.059,535,884,.048);
      s.tone(.034,.394,.093,179,101,.028);
      s.air(.174,.38,.046,173,783,.119,1.2);
      crackle(s,.024,.047,10);
    },
    strike(s) {
      s.tone(0,.273,.118,224,67);
      s.air(.003,.236,.093,3415,319,.007);
      s.thud(.037,.25,.071,95);
      crackle(s,.021,.073,5);
    },
  },
  light_strike_array:{
    cast(s) {
      s.tone(.003,.457,.089,144,523,.051);
      s.air(.005,.421,.071,253,3320,.143,2.16);
      flicker(s,.007,294,.087);
      flicker(s,.145,440,.067);
      flicker(s,.239,588,.059);
      flicker(s,.301,880,.057);
    },
    strike(s) {
      s.thud(.003,.341,.157,124);
      s.tone(.041,.373,.104,128,63);
      s.air(.001,.256,.091,2637,402,.007);
      s.air(.027,.48,.083,307,1268,.061,1.72);
      s.ring(.042,.457,.054,294,6.64);
      s.ring(.077,.423,.041,588,4.13);
      crackle(s,.113,.061,9);
    },
  },
  laguna_blade:{
    cast(s) {
      s.air(.003,.247,.089,771,3941,.127,3.53);
      s.tone(.012,.221,.102,169,479,.027);
      s.tone(.029,.207,.049,364,964,.049);
      s.pluck(.001,.089,.096,220,.964);
      crackle(s,.026,.034,4);
    },
    strike(s) {
      // The near crack splits, followed by a much lower diffuse roll.
      for (const [at,hz,gain] of [[0,3947,.102],[.024,2481,.086],[.069,1624,.069]]) {
        s.air(at,.104,gain,hz,346,.001,1.29);
        s.tone(at,.062,gain*.91,hz*.53,143);
      }
      s.thud(.006,.287,.132,117);
      s.tone(.014,.36,.103,219,51);
      s.air(.085,.63,.081,614,87,.094,1.42);
      s.air(.17,.614,.069,187,63,.136,1.72);
      s.thud(.146,.438,.096,79);
      s.thud(.279,.461,.068,63);
      s.thud(.424,.38,.059,99);
      crackle(s,.197,.051,10);
    },
  },
};
