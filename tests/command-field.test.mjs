import assert from 'node:assert/strict';
import test from 'node:test';
import {battleInput} from '../src/crown/command-input.js';
import {controls} from '../src/underkeep/command-input.js';
import {setKeybindBackend} from '../src/keybinds.js';

test.before(()=>setKeybindBackend({load:()=>null}));
test.after(()=>setKeybindBackend(null));

const sendEvent=(node,type,fields={})=>node.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),fields));

function surface(doc) {
  const pointers=new Set();
  return Object.assign(new EventTarget(),{
    ownerDocument:doc,style:{},getBoundingClientRect:()=>({x:0,y:0,width:800,height:640}),
    setPointerCapture:id=>pointers.add(id),hasPointerCapture:id=>pointers.has(id),
    releasePointerCapture:id=>pointers.delete(id),
  });
}

function field(campaign) {
  const doc=new EventTarget(), win=doc.defaultView=new EventTarget();
  const canvas=surface(doc),map=surface(doc);
  const orders=[],marks=[],pans=[];
  const hero={x:10,z:20,id:1,seat:0,hp:50,side:0};
  const ally={x:30,z:20,id:2,hp:30,side:0};
  // Interpolation still draws the brute a tile west of the next tick.
  const enemy={x:21,z:20,id:3,kind:'brute',radius:1,side:1,hp:20};
  const g={time:3,hero,companion:ally,heroes:[hero,ally],units:[enemy],structures:[]};
  const scene={
    project:(x,z,y=0)=>({x:x*40,y:(z-y)*30}),ground:(x,y)=>({x:x/40,z:y/30}),
    center(x,z){this.location=x==null?null:[x,z];},
    body:id=>id===3 ? {x:20,z:20,height:3} : null,
    mark:(...args)=>marks.push(args),pan:(...args)=>pans.push(args),
  };
  const send=cmd=>{orders.push(cmd);return true;};
  const noop=()=>{};
  const common={scene,canvas,map,send,tell:noop};
  const input=campaign ? battleInput({...common,g,readPanel:noop,announce:noop,audio:{start:noop},
    signal:new AbortController().signal}) : controls({...common,seat:0,read:()=>g,toggle:noop,
    on:(node,name,listener)=>node.addEventListener(name,listener),
  });
  function pointer(kind,x,y,button=0,node=canvas) {
    sendEvent(node,'pointer'+kind,{pointerId:1,isPrimary:true,pointerType:'mouse',
      clientX:x,clientY:y,button,buttons:kind==='up'?0:[1,4,2][button]});
  }
  function click(x,y,button=0,surface) {
    pointer('down',x,y,button,surface);pointer('up',x,y,button,surface);
  }
  const key=k=>sendEvent(win,'keydown',{key:k});
  const detached=()=>campaign ? input.free : input.camera!=='self';
  return {doc,win,canvas,map,scene,hero,ally,enemy,g,orders,marks,pans,input,key,pointer,click,detached};
}

for(const mode of ['Campaign','Underkeep']) {
  const fixture=()=>field(mode==='Campaign');

  test(mode+' holds a deliberate drag and returns from map and partner inspections',()=>{
    const {map,ally,scene,input,key,pointer,click,detached}=fixture();
    pointer('down',500,240,0,map);
    input.update(8);
    assert.deepEqual(scene.location,[50,24]);
    pointer('up',500,240,0,map);
    input.update(2);
    assert.ok(detached() && input.followIn>0);
    input.update(1.6);
    assert.equal(scene.location,null);
    assert.equal(detached(),false);
    key('j');
    ally.x=37;
    input.update(.2);
    assert.deepEqual(scene.location,[37,20]);
    key('a');
    input.update(5);
    assert.ok(detached(),'keep the shot steady until a decision');
    click(400,250);
    assert.equal(scene.location,null);
    click(400,160,0,map);
    click(590,390,2);
    assert.equal(detached(),false,'a move resumes follow');
  });

  test(mode+' releases drag capture, held camera keys and stale aim on interruption or respawn',()=>{
    const {doc,win,canvas,hero,input,key,pointer,detached}=fixture();
    for (const reason of ['pointercancel','lostpointercapture','blur','visibilitychange','space']) {
      pointer('down',240,300,1);
      pointer('move',280,310,1);
      assert.ok(canvas.hasPointerCapture(1));
      key('ArrowUp'); input.update(.2);
      assert.ok(detached());
      if (reason==='blur') sendEvent(win,reason);
      else if (reason==='visibilitychange') {doc.hidden=true;sendEvent(doc,reason);doc.hidden=false;}
      else if (reason==='space') key(' ');
      else sendEvent(canvas,reason,{pointerId:1});
      assert.equal(canvas.hasPointerCapture(1),false);
      pointer('move',290,310,1);
      input.update(.5);
      assert.equal(detached(),false,reason);
    }
    key('a');
    sendEvent(win,'blur');
    assert.equal(input.arm,null);
    hero.hp=0;input.update(.1);
    key('j');input.update(.2);
    assert.ok(detached());
    hero.hp=40;input.update(.1);
    assert.equal(detached(),false);
  });

  test(mode+' uses a raised health bar over a body and ignores stale, allied and concealed IDs',()=>{
    const {g,scene,input,key,pointer,click,enemy,hero,orders}=fixture();
    const behind={...enemy,x:20,z:22,id:7};
    g.units.push(behind);
    let bar=behind.id;
    scene.barAt=(x,y)=>x===800 && y===540 ? bar : null;
    pointer('move',800,540);
    input.update(.1);
    assert.equal(scene.hover,behind.id);
    key('a');
    click(800,540);
    assert.equal(orders.at(-1).target,behind.id);
    behind.hidden=true;
    for (bar of [behind.id,hero.id,999,null]) {
      click(800,540,2);
      assert.equal(orders.at(-1).target,enemy.id);
    }
    behind.hidden=false;
    bar=behind.id;
    behind.hp=0;
    click(800,540,2);
    assert.equal(orders.at(-1).target,enemy.id);
  });

  test(mode+' right-click and A-click focus the drawn body, ignore concealed foes and preserve ground orders',()=>{
    const {g,enemy,input,key,pointer,click,scene,marks,orders}=fixture();
    const crowd={...enemy,x:20,z:18,id:4,kind:'guard',radius:.65};
    g.units.push(crowd);
    pointer('move',800,520);
    input.update(.1);
    assert.equal(scene.hover,enemy.id);
    click(800,520,2);
    assert.equal(orders.at(-1).target,enemy.id);
    assert.deepEqual(marks.at(-1),[enemy.x,enemy.z,true]);
    key('a');
    input.update(.1);
    assert.equal(scene.hover,enemy.id);
    click(798,599);
    assert.equal(orders.at(-1).target,enemy.id);
    enemy.hidden=true;
    click(800,520,2);
    assert.equal(orders.at(-1).target,crowd.id);
    crowd.hidden=true;
    key('a');
    click(800,520);
    assert.equal(orders.at(-1).type,'attack');
    assert.equal(orders.at(-1).target,undefined);
    click(800,520,2);
    assert.equal(orders.at(-1).type,'move');
    key('s'); key('h');
    assert.deepEqual(orders.slice(-2),[{type:'stop'},{type:'hold'}]);
  });
}
