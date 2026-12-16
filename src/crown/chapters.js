import { script, paths, companions } from './chronicle.js';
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
  const title=({end:'The Answer',power:'Choose a gift',path:'Choose a passage'})[phase]
    || script[journey.route[index]].title;
  return { phase, cleared, index, chapter, title };
}

export function campaignLabel(journey) {
  if (!journey?.records.length) return ['Begin campaign','Solo · '+paths.length+' missions'];
  const {phase,index,title}=campaignPosition(journey);
  if (phase==='end') return ['Return to the ending','Campaign complete'];
  return ['Continue campaign','Mission '+(index+1)+' · '+title];
}

export function campaignSynopsis(journey) {
  if (!journey?.records.length) return 'You’re Fen, the ranger on the wall. Get the last nine wagons out of Highmere. Then go back for the people you left behind.';
  const {phase,index}=campaignPosition(journey);
  const partner=companions[journey.companion].name;
  if (phase==='end') return 'Highmere has fallen. Read how Fen and '+partner+' made it out, or return to the cells with a different companion.';
  if (phase==='result') {
    if (!index) return 'All nine wagons got across. In the silence after the last one, Fen hears three knocks from below the wall.';
    if (index===paths.length-1) return 'The Gaoler has fallen. Fen has the key, but the lock is on the other side of the door.';
    return 'You and '+partner+' made it through '+script[journey.route[index]].title+'. See what happened and choose a gift for the next fight.';
  }
  if (phase==='power') return 'Choose a gift for one of Fen’s spells. It stays with you and '+partner+' until you escape.';
  if (phase==='path') return partner+' is waiting at a fork. '+ahead[index][1];
  return partner+' is at your side. '+script[journey.route[index]].goal;
}

const numbers=['I','II','III'];
export function chapterName(index) {
  return 'Chapter '+numbers[index]+' · '+chapters[index].title;
}

// The map discloses the kind of challenge, never the consequences of
// a choice or the identity of a companion who has not met Fen yet.
const ahead=[
  ['The River Gate','Move between lanes and cast spells to cover the wagons.'],
  ['The Lockup','Fight beside a companion and recover two keys.'],
  ['A fork in the tunnels','Choose between fire vents and drowned spellcasters.'],
  ['The Chain House','Hold three locks while the prisoners escape.'],
  ['A fork in the stairs','Silence the bells or survive three ambushes.'],
  ['The Last Door','Read the Gaoler’s attacks and find a way through.'],
];

export function campaignStops(journey) {
  const {index,cleared}=campaignPosition(journey);
  return ahead.map(([name,goal],i)=>{
    const room=journey.route[i];
    return {
      name:room?script[room].title:name,
      goal:room && paths[i].length>1?script[room].goal:goal,
      room,cleared:i<cleared,current:index===i,
      chapter:chapters.findIndex(c=>c.start===i),
    };
  });
}
