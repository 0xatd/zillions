// Coordinates are the NW tile of each original numbered 2×2 tower plot.
// P11's northern lawn is open: these are protected flanks, not a closed city.
const flanks={
 P12:{7:[146,217],15:[153,218],16:[152,230],19:[158,230]},
 P11:{8:[210,188],16:[210,192],12:[189,188]},
};
export function fitGateFlanks(plots,ref){
 for(const p of plots){const xy=flanks[ref]?.[p.id];if(p.kind!=='tower'||!xy)continue;
 [p.x,p.z]=xy;p.cx=p.x+p.size/2;p.cz=p.z+p.size/2;
 }return plots;
}
