// Keep only four terrain images across retries. A failed image may be
// retried on the next visit. Either terrain painter can fill in missing art.
const pending=new Map();

function swatch(name) {
  if(!pending.has(name)) {
    const image=new Image();
    image.src=`assets/crown/${name}.webp`;
    pending.set(name,image.decode().then(()=>image,()=>{pending.delete(name);}));
  }
  return pending.get(name);
}

export async function loadPaint(kind,room) {
  const names=room==='coast'?['shore']:kind==='delve'?['floor']:['moss','road'];
  const loaded={};
  let timeout;
  const deadline=new Promise(done=>{ timeout=setTimeout(done,2600); });
  const all=Promise.all(names.map(async name=>{
    const image=await swatch(name);
    if(image)loaded[name]=image;
  }));
  await Promise.race([deadline,all]);
  clearTimeout(timeout);
  return {...loaded};
}
