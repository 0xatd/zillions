// Iron Rain adaptation. Two approaches to The Last Grip, cut around the existing
// southwest skerry. The western bank stays outside all three Pearl Bell arches.
export const portageRoutes = {
 ford:[[77.5,223.5],[79.5,223.5],[86.5,223.5],[90.5,228.5],[91.5,233.5],[92.5,238.5],[95.5,240.5],[102.5,240.5],[106.5,235.5]],
 flank:[[77.5,223.5],[76.5,227.5],[76.5,233.5],[79.5,238.5],[82.5,241.5],[89.5,244.5],[97.5,244.5],[104.5,241.5],[106.5,235.5]],
};
export function portageWear(x,z,old) {
 if(x<74||x>109||z<221||z>247)return old;
 for(const [key,line] of Object.entries(portageRoutes)){
  const broad=key==='ford';
  const points=broad?[[73,223.5],...line]:line;
  for(let i=1;i<points.length;i++){const [a,b]=points[i-1],[c,d]=points[i],u=c-a,v=d-b,dx=x+.5-a,dz=z+.5-b;
   const t=Math.max(0,Math.min(1,(dx*u+dz*v)/(u*u+v*v))),r=(dx-u*t)**2+(dz-v*t)**2;
   old=Math.max(old,(broad?.91:.53)*Math.exp(-r/(broad?3.8:.58)));
  }
 }
 return old;
}
// Shallow runoff and stepping stones cross the narrow existing dry passage
// between the stone shelf and the pearl pond; no changes to recorded collision.
export function syncPortage(app,T,vis){
 let root=app.terrain.userData.pearlPortage;
 const seen=(x,z,r=0)=>vis.some(s=>Math.hypot(s.x-x,s.z-z)<s.radius+r);
 if(!seen(91,235,19)){if(root)root.visible=false;return;}
 if(!root){
  root=new T.Group();app.terrain.add(root);app.terrain.userData.pearlPortage=root;
  const mats=[0x557c78,0x929a83,0x584d3d,0xb69d60,0x626f63,0xa8e1cd,0xb77543,0xe9c880].map(color=>new T.MeshStandardMaterial({color,roughness:.82}));
  const piece=(x,z,w,h,d,angle,material,offset=0)=>{
   const o=new T.Mesh(new T.BoxGeometry(w,h,d),mats[material]);o.position.set(x,app.map.groundY(x,z)+h/2+offset,z);
   o.rotation.y=angle;o.receiveShadow=true;o.raycast=()=>{};root.add(o);
  };
  for(let i=0;i<12;i++){const x=88.25+i*.48,z=232.8+.29*Math.sin(i*.48);piece(x,z,.59,.04,1.2,.1,0);
   if(i%2===1)piece(x,z,.45,.13,.58,.26*i,1,.045);}
  for(const [x,z] of [[88.7,232],[93.7,234]]){piece(x,z,.18,1.12,.18,0,2);piece(x,z,.23,.18,.23,0,3,.83);}
  // The gate approach reads as cartwork. The narrow west path uses flat,
  // individually spaced stepping plates and teal portage lanterns.
  for (const [x, z] of [[77.5,223.5], [78.4,223.5], [87.3,224.3], [89.7,226.9], [91.2,232.1]]) {
   piece(x,z,.28,.035,1.45,-.3,6);
  }
  for (const [x, z] of [[76.7,226.6], [76.5,228.3], [76.5,230], [76.5,231.7], [77.1,234.4],
   [78,235.9], [79.5,238.5], [81.1,240.1], [82.8,241.6], [85.1,242.8], [87.3,243.7],
   [89.7,244.5], [92.1,244.5], [94.5,244.5], [97,244.5], [100.2,243.3], [102.8,242.2]]) {
   if (app.map.isWalkable(x | 0, z | 0)) piece(x,z,.65,.065,.49,.32,4);
  }
  const lamp = (x, z, color, height = 1.15) => {
   piece(x,z,.48,.22,.43,.15,2);
   piece(x,z,.13,height,.13,0,2,.22);
   piece(x,z,.23,.27,.23,.15,color,height+.19);
   piece(x,z,.32,.07,.32,.15,2,height+.45);
  };
  for (const [x,z] of [[78.6,222.5],[78.6,224.55],[90.3,227.55],[91.45,228.7]]) lamp(x,z,7);
  for (const [x,z] of [[75.9,225.7],[75.9,230],[80.5,239.7],[89.6,245.4],[102.8,243.4]]) lamp(x,z,5,.63);
  // Two small enamel wayfinding plaques sit at their path entrances.
  const plaque = (x, z, text, accent) => {
   lamp(x,z,accent === '#a8e1cd' ? 5 : 7,.91);
   const canvas=document.createElement('canvas');
   canvas.width=384; canvas.height=92;
   const ctx=canvas.getContext('2d');
   ctx.fillStyle='#25302e';ctx.fillRect(0,0,384,92);
   ctx.strokeStyle=accent;ctx.lineWidth=7;ctx.strokeRect(5,5,374,82);
   ctx.fillStyle=accent;ctx.font='700 44px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText(text,192,48,350);
   const texture=new T.CanvasTexture(canvas);
   texture.colorSpace=T.SRGBColorSpace;
   const sign=new T.Sprite(new T.SpriteMaterial({map:texture,depthWrite:false}));
   sign.geometry.userData.sharedGeometry=true;
   sign.position.set(x,app.map.groundY(x,z)+1.82,z);
   sign.scale.set(4.8,1.15,1);
   sign.raycast=()=>{};
   root.add(sign);
  };
  plaque(75.95,221.5,'GUARDED FORD','#e9c880');
  plaque(75.35,225.65,'WESTERN PORTAGE','#a8e1cd');
  plaque(104.4,245.35,'PEARL MILL','#a8e1cd');
 }
 root.visible=true;for(const c of root.children)c.visible=seen(c.position.x,c.position.z);
}
