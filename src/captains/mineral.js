// A repeating, hand-mixed mineral grain for the mossy colossus. Finer
// seams fade beyond the Hall through the same mip chain as cloth.
let basalt, bronze;

function deposits() {
  basalt=new Uint8Array(128*128*4);
  bronze=new Uint8Array(basalt.length);
  const put=(texture,i,r,g,b)=>{
    texture[i]=Math.min(255,Math.max(0,r));
    texture[i+1]=Math.min(255,Math.max(0,g));
    texture[i+2]=Math.min(255,Math.max(0,b));
    texture[i+3]=255;
  };
  for(let j=0;j<128;j++)for(let i=0;i<128;i++){
    const offset=4*(i+j*128);
    const x=i*Math.PI/64,y=j*Math.PI/64;
    const flake=Math.cos(31*x+17*y)*Math.cos(37*y+23*x);
    const pore=Math.sin(46*x+Math.cos(27*y))*Math.sin(42*y+Math.cos(13*x));
    const chip=Math.sin(13*x+4*y+Math.cos(2*x-3*y))*.4+Math.cos(5*x-13*y)*.6;
    const dust=.54*Math.cos(5*y-3*x+chip)+.31*Math.sin(11*x-3*y)+.15*Math.sin(29*y-x);
    const cloud=Math.sin(2*x+3*y+Math.sin(3*y-4*x)+dust*.8);
    const fault=Math.sin(3*x-2*y+.71*cloud+.16*chip+.083*flake);
    const crack=Math.pow(Math.max(0,1-7*Math.abs(fault)),2);
    const rim=Math.max(0,1-14*Math.abs(fault+.122));
    const sparkle=flake>.832?43:0;
    const pit=pore<-.80?46:0;
    const base=208+17*cloud+22*dust+19*chip+19*flake+16*pore+sparkle-pit;
    const cut=base-106*crack+54*rim;
    const salt=Math.max(0,cloud*.73+dust*.52-pore*.29-.399);
    put(basalt,offset,cut-38*salt,cut+12*salt,cut-36*salt);
    put(bronze,offset,cut+17-142*salt,cut+12+53*salt,cut+3+162*salt);
  }
}

export function weatherStone(model){
  if(!basalt)deposits();
  for(const mesh of model.node.children){
    const texture=mesh.material?.map;
    if(!texture)continue;
    const data=mesh.name==='surface_metal'?bronze:basalt;
    // Apply the stone once in his resting pose. Project through
    // the dominant plane so seams run differently across a bevel
    // and along a broad face. The UVs then move with every block.
    const {position,normal,uv}=mesh.geometry.attributes;
    for(let i=0;i<uv.count;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      const nx=Math.abs(normal.getX(i)),ny=Math.abs(normal.getY(i)),nz=Math.abs(normal.getZ(i));
      if(ny>nx && ny>nz) uv.setXY(i,1.19*x-.33*z,1.08*z+.367*x);
      else if(nx>nz) uv.setXY(i,-1.169*z-.213*y,1.116*y-.265*z);
      else uv.setXY(i,1.133*x+.17*y,1.142*y-.175*x);
    }
    texture.image={data,width:128,height:128};
    texture.needsUpdate=true;
  }
  return model;
}
