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
  for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[c,d]=line[i],u=c-a,v=d-b,dx=x+.5-a,dz=z+.5-b;
   const t=Math.max(0,Math.min(1,(dx*u+dz*v)/(u*u+v*v))),r=(dx-u*t)**2+(dz-v*t)**2;
   old=Math.max(old,(broad?.78:.50)*Math.exp(-r/(broad?1.8:.85)));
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
  const mats=[0x557c78,0x929a83,0x584d3d,0xb69d60].map(color=>new T.MeshStandardMaterial({color,roughness:.82}));
  const piece=(x,z,w,h,d,angle,material,offset=0)=>{
   const o=new T.Mesh(new T.BoxGeometry(w,h,d),mats[material]);o.position.set(x,app.map.groundY(x,z)+h/2+offset,z);
   o.rotation.y=angle;o.receiveShadow=true;root.add(o);
  };
  for(let i=0;i<12;i++){const x=88.25+i*.48,z=232.8+.29*Math.sin(i*.48);piece(x,z,.59,.04,1.2,.1,0);
   if(i%2===1)piece(x,z,.45,.13,.58,.26*i,1,.045);}
  for(const [x,z] of [[88.7,232],[93.7,234]]){piece(x,z,.18,1.12,.18,0,2);piece(x,z,.23,.18,.23,0,3,.83);}
  for(const [x,z] of [[76,230],[80.5,239.7],[89.6,245.4],[102.8,243.4]]){piece(x,z,.43,.44,.39,.2,1);piece(x,z,.28,.23,.25,-.3,1,.44);}
 }
 root.visible=true;for(const c of root.children)c.visible=seen(c.position.x,c.position.z);
}
