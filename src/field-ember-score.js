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
