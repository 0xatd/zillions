// The River Gate is the only outdoor battle on Fen's route. The current
// spans seven navigation rows. Allow a little room for feet at both rails.
export const RIVER_Z = 16, RIVER_DEPTH = 7, DECK_WIDTH = 4.5;
const deckMargin = .75;

export function riverGate(mission) {
  return mission.kind==='hold' && mission.id===1;
}

export function riverCell(lanes,col,row) {
  return Math.abs(row-RIVER_Z)<RIVER_DEPTH/2 &&
    !lanes.some(x=>Math.abs(col-x)<DECK_WIDTH/2-deckMargin);
}
