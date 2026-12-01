// Scouting choices from the paired scouting and paid-build field review.
export const castleClaimNotes = {
  "P01": [
    "Lowwater Signal Station",
    "Repair the tide gate to hold the ford, or leave the waterline and defend the inland court."
  ],
  "P02": [
    "Counterweight Cut",
    "Guard the narrow cable throat, or take the wider brake gate to cover two exposed timber mills."
  ],
  "P03": [
    "The Broken Choir",
    "Use the wind harp as your rally point; send rifles south if you want the timber road to stay open."
  ],
  "P04": [
    "Stormglass Light",
    "Hold the salt landing beneath the lighthouse, or draw the defenders back to the inland gate."
  ],
  "P05": [
    "The Hollow Keel",
    "Hold the slipway beside the beached hull to contest the mill; falling back shortens the line."
  ],
  "P06": [
    "The Quiet Line",
    "Cover the lower road from the relay shelf; losing the forward line leaves the receiver yard to defend."
  ],
  "P07": [
    "Ember Vault",
    "Repair the kiln gap for an early firing line; leave it broken to spend on the economy first."
  ],
  "P08": [
    "Last Orchard",
    "Rifles at the frost door can protect the mill. Holding only the nursery leaves its workers exposed."
  ],
  "P09": [
    "The Last Grist",
    "Guard the western haul road or the southern sled route: they do not meet until the keep apron."
  ],
  "P10": [
    "Starling Fold",
    "Follow the glider scar down to defend the nursery, or hold the gate on higher ground."
  ],
  "P11": [
    "The White Ledger",
    "The millrace leads from the press yard to the wheel. Hold the resource route or fall back to the yard."
  ],
  "P12": [
    "The Last Assembly",
    "Leave the four gate towers protected inside the court. The Deep Mine is outside their enclosure."
  ],
  "P13": [
    "The Last Grip",
    "Keep the broken span and sluice covered, or send support down the skid road to the exposed timber watch."
  ],
  "P14": [
    "Siphon Crown",
    "Hold the reservoir gates or move defenders outward to protect the filter beds."
  ],
  "P15": [
    "Cinderwheel Cut",
    "The turntable ties two freight gates together. Choose which line will cover the timber mill."
  ],
  "P16": [
    "The Night Dial",
    "Choose between the foundry approach and the timber grade; the completed colony leaves both routes open."
  ],
  "P17": [
    "The Mourning Loom",
    "Use the dye pits as the inner line, or take the eastern road to protect the mill."
  ],
  "P18": [
    "Bellwether Trench",
    "Defenders at the oil pass can cover the supply route; troops held at the bell pit cannot."
  ],
  "P19": [
    "The Lantern Whale",
    "Hold the amber gate to contest the excavation, or keep the squad with the fossil inside."
  ],
  "P20": [
    "Red Salt Kilns",
    "Repair the dike to hold the salt pans, or extend the defense to the fuel mills outside."
  ],
  "P21": [
    "Violet Salt Stair",
    "Three salt roads lead out. The ash gate is the place to post troops if the mill matters more than the inner stair."
  ],
  "P22": [
    "The Unfinished Face",
    "Follow the scaffolding beneath the cliff portrait to guard the quarry instead of concentrating at the keep."
  ],
  "P23": [
    "The Painted Giant",
    "Hold the parade route at the showboat, or put the squad on the rope gate to cover the rope mill."
  ],
  "P25": [
    "The Blue Lung",
    "Extend the line to the garden gate to defend the terrace; the inner court is the shorter fallback."
  ],
  "P26": [
    "The Letterwing",
    "Take the runners' shortcut to the loading quay or use the long freight ramp to rotate defenders."
  ],
  "P27": [
    "Ninth Descent",
    "Guard the pump mill below the winch, or keep the defense beside the survey globe."
  ],
  "played-SE": [
    "The Hart's Table",
    "The sheltered pantry mills sit near the hall; across the Feast Gate the grazing field needs its own defense."
  ],
  "played-south": [
    "The Rain Jar",
    "The inner ward keeps the caravan and pitcher gates close. Forward mill watch buys protection for outside income."
  ],
  "played-SW": [
    "The Pearl Bell",
    "Pearl Gate shelters the near mill. Defending the western portage leaves it exposed."
  ],
  "played-south-central": [
    "Candlekeepers' Hollow",
    "Use the forward towers to cover the flax field outside the oak, or hold the deeper fallback line."
  ],
  "defended-river-fortress": [
    "Heron Ferry Fortress",
    "Rally down the ferry switchback to protect the landing mill, or stay at the keep."
  ],
  "defended-east-shelf": [
    "Prism Break",
    "Hold the Lens Gate at the bridge, or send support to the exposed cutting yard beyond it."
  ],
  "defended-west-cove": [
    "The Empty Saddle",
    "Stable Gate covers the supply mill. Holding Cairn Gate leaves the mill exposed."
  ]
};

// Keep the existing eight-tile radius and stable array-order tiebreak for all maps.
export function claimSiteIndex(sites, hero) {
  let best = -1, limit = 64;
  if (!hero || hero.dead) return best;
  sites.forEach((site, index) => {
    const distance = (hero.x - site.x) ** 2 + (hero.z - site.z) ** 2;
    if (distance < limit) { limit = distance; best = index; }
  });
  return best;
}
