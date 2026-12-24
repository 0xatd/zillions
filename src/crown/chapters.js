import { script, paths, companions } from './chronicle.js';
import { night, season, titles } from './settlement.js';
import { stage } from './journey.js';

// Group the playable route. A fork occupies one mission, whichever door
// the player takes. These numbers never change the saved room sequence.
export const chapters = [
  { title:'The Fall', start:0 },
  { title:'Beneath Highmere', start:1 },
  { title:'The Way Out', start:4 },
];

export function campaignPosition(journey) {
  const phase=stage(journey);
  const cleared=journey.records.length;
  const index=Math.min(paths.length-1,cleared-Number(phase==='result' || phase==='power'));
  const chapter=chapters.findLastIndex(c=>index>=c.start);
  const title=journey.camp?titles[season(journey)]:({end:'The Answer',power:'Choose a gift',path:'Choose a passage'})[phase]
    || script[journey.route[index]].title;
  return { phase, cleared, index, chapter, title };
}

export function campaignLabel(journey) {
  if (!journey) return ['Begin campaign','Solo · '+paths.length+' missions'];
  const {phase,index,title}=campaignPosition(journey);
  if (phase==='camp') return ['Return to camp','Night '+(night(journey)+1)+' · '+title];
  if (phase==='end') return ['Make landfall','Escape complete'];
  return ['Continue campaign','Mission '+(index+1)+' · '+title];
}

export function campaignSynopsis(journey) {
  if (!journey?.records.length) return 'You’re Fen, the ranger on the wall. Keep the gate open for nine wagons. The last driver has one more thing to ask of you.';
  const {phase,index}=campaignPosition(journey);
  const partner=companions[journey.companion].name;
  if (phase==='camp') return 'Survive the rains of Orosythos with '+partner+'. Gather timber and keep the campfire burning outside Eyne.';
  if (phase==='end') return 'Highmere has fallen. Fen and '+partner+' survived the wreck. Build a home for the survivors on Orosythos.';
  if (phase==='result') {
    if (!index) return 'All nine wagons got across. In the silence after the last one, Fen hears three knocks from below the wall.';
    if (index===paths.length-1) return 'The Gaoler has fallen. Fen has the key, but the lock only turns from the quay.';
    return 'You and '+partner+' made it through '+script[journey.route[index]].title+'. See what happened and choose a gift for the next fight.';
  }
  if (phase==='power') return 'Choose a gift for one of Fen’s spells. It stays with you and '+partner+' until you escape.';
  if (phase==='path') return partner+' is waiting at a fork. Choose which passage to take together.';
  return partner+' is at your side. '+script[journey.route[index]].goal;
}

const numbers=['I','II','III'];
export function chapterName(index) {
  return 'Chapter '+numbers[index]+' · '+chapters[index].title;
}

// A win may already have written the next room to the route. Wait for
// the aftermath and gift choice before disclosing it to the player.
export function campaignStops(journey) {
  const {index,cleared,phase}=campaignPosition(journey);
  return paths.map((_,i)=>{
    if(i>index) return {name:'????',locked:true};
    const room=journey.route[i];
    return {name:room?script[room].title:'Choose a passage',room,cleared:i<cleared,
      current:index===i && ['cover','brief','path'].includes(phase)};
  });
}
