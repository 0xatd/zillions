import test from 'node:test';
import assert from 'node:assert/strict';
import { HeroRoute } from '../src/hero-route.js';
import { selectionOrders } from '../src/combat-input.js';

const move = (x, id) => ({...selectionOrders({ hero:true, x, z:16, id, k:id?'attack':'move' })[0],p:2});
const hero = () => ({ hp:500, x:12, z:16, orderKind:'move', orderX:18, orderZ:16 });

test('a short shared flag arrival releases Shift once without relaxing ordinary ground orders', () => {
  const h = {...hero(),x:39.2,z:39.4,orderKind:null};
  for (const [k,x,ready] of [['attack',40,true],['move',40,false],['attack',40+1/64,false]]) {
    const path = new HeroRoute();
    path.issued({t:'horder',p:2,k,x,z:40.5},0);
    path.append(h,move(24));
    assert.deepEqual(path.next(h,.1),ready ? move(24) : undefined);
    assert.equal(path.next(h,.2),undefined);
  }
});

test('Shift waits for the current order to take effect and spends each leg only once', () => {
  const path = new HeroRoute(), h = hero();
  path.issued(move(18), 0);
  assert.equal(path.append(h,move(28)), 'queued');
  assert.equal(path.append(h,move(33)), 'queued');
  assert.equal(path.next({ ...h,orderKind:null }, .1), undefined);
  assert.equal(path.next(h,.2), undefined);
  assert.deepEqual(path.next({ ...h,orderKind:null,x:18 }, 1.2),move(28));
  assert.equal(path.pending.length,1);
  assert.equal(path.next({ ...h,orderKind:null,x:18 }, 1.3), undefined);
  assert.equal(path.next({ ...h,orderX:28 },1.4), undefined);
  assert.deepEqual(path.next({ ...h,orderKind:null,x:28 },3.4),move(33));
  assert.equal(path.pending.length,0);
});

test('an expired target is skipped without retargeting or scouting through fog', () => {
  const path = new HeroRoute(), h = hero();
  path.issued(move(18), 0);
  path.append(h,move(28,99));
  path.append(h,move(24,101));
  path.append(h,move(14));
  path.next(h,.1);
  const target = path.next({ ...h,orderKind:null,x:18 },1.1,id => id===101);
  assert.deepEqual(target,move(24,101));
  path.issued(target,1.1);
  assert.equal(path.next({ ...h,orderKind:'attack',orderId:101 },1.2),undefined);
  assert.deepEqual(path.next({ ...h,orderKind:null },1.3),move(14));
});

test('Stop, Hold, casts, dodge, stick input and replacement clicks cancel. Sprint does not.', () => {
  for (const cmd of [{ t:'hhalt', k:'stop' },{ t:'hhalt', k:'hold' },{ t:'cast' },
    { t:'dodge' },{ t:'hdir', x:1, z:0 },{ t:'focus' },move(23),{...move(28),rival:3}]) {
    const path = new HeroRoute(), h = hero();
    path.issued(move(18),0);
    path.append(h,move(26));
    path.issued({t:'hdir',x:0,z:0,s:true},.05);
    assert.equal(path.pending.length,1);
    path.issued(cmd,.1);
    assert.equal(path.pending.length,0);
  }
});

test('a short move can complete between rendered frames. Death and unconfirmed orders clear the route', () => {
  const h = hero(), path = new HeroRoute();
  path.issued(move(12.125),0);
  path.append(h,move(13));
  assert.deepEqual(path.next({ ...h,orderKind:null },.1),move(13));
  path.append(h,move(25));
  assert.equal(path.next({ ...h,dead:true },.2),undefined);
  assert.equal(path.pending.length,0);
  path.issued(move(25),.25);
  for (let i=0;i<8;i++) assert.equal(path.append(h,move(26+i)),'queued');
  assert.equal(path.append(h,move(33)), 'repeat');
  assert.equal(path.append(h,move(34)), 'full');
  path.next(h,3.1);
  assert.equal(path.current,null);
  assert.equal(path.pending.length,0);
});
