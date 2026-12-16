import { script, paths } from './chronicle.js';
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
