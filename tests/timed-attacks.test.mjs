import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {TILE} from '../src/config.js';
import {stateHash} from '../src/lockstep-hash.js';
import {guestCommand} from '../src/multiplayer-command.js';
const map=()=>{const size=48;return {size,seed:81818,sites:[],nestSpots:[],nodeSpots:[],tiles:new Uint8Array(size*size).fill(TILE.GRASS),idx:(x,z)=>z*size+x,inBounds:(x,z)=>x>=0&&z>=0&&x<size&&z<size,isBuildable:(x,z)=>x>=0&&z>=0&&x<size&&z<size,isWalkable:(x,z)=>x>=0&&z>=0&&x<size&&z<size};};
function fresh(key='scott') { const g=new Game(map(),'normal',key,null,1);g.zombies=[];g.nests=[];g.units=[...g.heroes];const h=g.heroes[0];h.x=h.z=20;h.cooldown=0;const z=g._spawnZombie('walker',21,20,true,false);z.hp=z.maxHp=10000;return {g,h,z}; }
// Exercise real hero movement and unit combat, without enemy movement obscuring the attack boundary.
function tick(g,n=1) { for(let i=0;i<n;i++){g._updateUnits(1/30);g._updateHero(1/30);} }
function order(g,z,k='attack'){g.exec({t:'horder',p:0,k,x:z.x,z:z.z,...(k==='attack'?{id:z.id}:{})});}
function until(g,fn){for(let i=0;i<120&&!fn();i++)tick(g);assert.ok(fn(),'expected combat transition within four seconds');}

test('wind-up can be cancelled without damage; released shot survives move and lands once',()=>{
 const {g,h,z}=fresh();order(g,z);tick(g);assert.equal(z.hp,10000);assert.ok(h.attack);
 order(g,{x:25,z:20},'move');tick(g,10);assert.equal(z.hp,10000);assert.equal(h.attack,null);assert.ok(h.x>20);
 order(g,z);until(g,()=>h.attackShots.length>0);assert.equal(z.hp,10000,'release is not impact');const cd=h.cooldown;
 order(g,{x:30,z:20},'move');tick(g,15);assert.ok(z.hp<10000);assert.equal(g.events.filter(e=>e.type==='heroimpact').length,1);assert.ok(h.cooldown<cd);
});
test('repeated target orders cannot cancel wind-up or bypass attack cooldown',()=>{
 const {g,h,z}=fresh();let count=0;
 for(let i=0;i<90;i++){order(g,z);tick(g);}
 const releases=g.events.filter(e=>e.type==='herorelease');count=releases.length;
 assert.ok(count>=2);assert.ok(count<=Math.ceil(3*h.weapon.rof)+1,'click spam increases rate');assert.ok(z.hp<10000);
});
test('stop cancels and suppresses attacks; hold attacks in range without pursuing',()=>{
 const {g,h,z}=fresh();order(g,z);tick(g);g.exec({t:'hhalt',p:0,k:'stop'});tick(g,30);assert.equal(z.hp,10000);assert.equal(h.x,20);
 g.exec({t:'hhalt',p:0,k:'hold'});until(g,()=>z.hp<10000);z.x=40;tick(g,60);assert.equal(h.x,20);
 assert.equal(guestCommand({t:'hhalt',k:'hold'},1,2).k,'hold');assert.equal(guestCommand({t:'hhalt',k:'teleport'},1,2),null);
});
test('explicit attack pursues chosen enemy instead of shooting a closer bystander',()=>{
 const {g,h,z}=fresh();const far=g._spawnZombie('walker',30,20,true,false);far.hp=10000;order(g,far);tick(g,12);
 assert.ok(h.x>20);assert.equal(z.hp,10000);until(g,()=>far.hp<10000);assert.equal(z.hp,10000);
});
test('attack-move pauses for a contact and resumes its original destination after death',()=>{
 const {g,h,z}=fresh();g.exec({t:'horder',p:0,k:'attack',x:30,z:20});tick(g,8);assert.equal(h.x,20);z.dead=true;z.hp=0;tick(g,10);assert.ok(h.x>20);assert.equal(h.orderX,30);
});
test('melee damage lands at the end of wind-up, with no projectile',()=>{
 const {g,h,z}=fresh('sven');order(g,z);tick(g);assert.equal(z.hp,10000);assert.ok(h.attack);until(g,()=>z.hp<10000);assert.equal(h.attackShots.length,0);assert.equal(g.events.filter(e=>e.type==='heroimpact').length,1);
});
test('wind-up and in-flight damage survive save/restore with exact peer hashes',()=>{
 for(const stage of ['windup','flight']){
  const {g,h,z}=fresh();order(g,z);tick(g);if(stage==='flight')until(g,()=>h.attackShots.length>0);
  const restored=new Game(map(),'normal','scott',g.snapshot(),1);assert.equal(stateHash(restored),stateHash(g));
  for(let i=0;i<90;i++){tick(g);tick(restored);assert.equal(stateHash(restored),stateHash(g),stage+' tick '+i);}
 }
});
test('moving target leaves melee reach before release: no phantom hit',()=>{
 const {g,h,z}=fresh('sven');g.exec({t:'hhalt',p:0,k:'hold'});tick(g);assert.ok(h.attack);z.x=40;tick(g,20);assert.equal(z.hp,10000);assert.equal(h.attack,null);
});


test('restore during movement preserves the next attack decision in actual update order',()=>{
 const {g,h,z}=fresh();order(g,{x:30,z:20},'move');tick(g,6);assert.ok(h.moving);
 const restored=new Game(map(),'normal','scott',g.snapshot(),1);
 for(const sim of [g,restored])sim.exec({t:'horder',p:0,k:'attack',x:30,z:20});
 for(let i=0;i<60;i++){tick(g);tick(restored);assert.equal(stateHash(restored),stateHash(g));}
});

test('released projectile survives shooter death; cancelled melee never damages',()=>{
 const {g,h,z}=fresh();order(g,z);until(g,()=>h.attackShots.length>0);h.dead=true;tick(g,10);
 assert.ok(z.hp<10000);assert.equal(g.events.filter(e=>e.type==='heroimpact').length,1);
 const f=fresh('sven');order(f.g,f.z);tick(f.g);f.h.dead=true;tick(f.g,20);assert.equal(f.z.hp,10000);
});

test('Concussive Shells commits its roll at release but staggers only on impact, including restore',()=>{
 const {g,h,z}=fresh('sniper');h.level=2;z.x=30;g.rng.setState(0);order(g,z);
 until(g,()=>h.attackShots.length>0);
 assert.equal(z.hp,10000);assert.equal(z.stunT||0,0,'Headshot must not stun during projectile flight');assert.equal(z.x,30);
 const restored=new Game(map(),'normal','sniper',g.snapshot(),1);
 g.exec({t:'hhalt',p:0,k:'stop'});restored.exec({t:'hhalt',p:0,k:'stop'});
 for(let i=0;i<30&&z.hp===10000;i++){tick(g);tick(restored);assert.equal(stateHash(g),stateHash(restored));}
 assert.ok(z.hp<10000);assert.ok(z.stunT>0);assert.equal(z.x,30);
 const hp=z.hp;tick(g,20);assert.equal(z.hp,hp,'one projectile produces one hit');
});

function hiveMarch() {
  const field = { ...map(), nestSpots: [[30, 20], [44, 44]] };
  const game = new Game(field, 'normal', 'sniper', null, 1);
  const hero = game.hero, hive = game.nests[0];
  game.zombies = [];
  hero.x = 20.5;
  hero.z = 20.5;
  hive.defendT = 100;
  return { game, hero, hive, field };
}

test('attack-move fires from outside hive blight, restores mid-shot, and resumes after the kill', () => {
  const { game, hero, hive, field } = hiveMarch();
  hive.hp = 1;
  game.exec({ t: 'horder', p: 0, k: 'attack', x: 44, z: 20.5 });
  until(game, () => hero.attackShots.length > 0);
  assert.equal(hero.x, 20.5);
  assert.equal(hero.orderX, 44);
  const restored = new Game(field, 'normal', 'sniper', game.snapshot(), 1);
  for (let i = 0; i < 30; i++) {
    tick(game);
    tick(restored);
    assert.equal(stateHash(game), stateHash(restored));
  }
  assert.equal(hive.alive, false);
  assert.ok(hero.x > 20.5);
  assert.equal(hero.orderX, 44);
});

test('a visible hive never diverts direct movement or an explicit attack, and a close guard comes first', () => {
  for (const kind of ['move', 'target', 'guard']) {
    const { game, hero, hive } = hiveMarch();
    const enemy = game._spawnZombie('walker', kind === 'guard' ? 22 : 25, 20.5, true, false);
    enemy.hp = enemy.maxHp = 1000;
    if (kind === 'target') order(game, enemy);
    else game.exec({ t: 'horder', p: 0, k: kind === 'move' ? 'move' : 'attack', x: 44, z: 20.5 });
    tick(game, 30);
    assert.equal(hive.hp, hive.maxHp);
    if (kind === 'move') {
      assert.ok(hero.x > 20.5);
      assert.equal(enemy.hp, 1000);
    } else assert.ok(enemy.hp < 1000, kind);
  }
});

test('attack-move waits for personal sight and weapon reach before stopping for a hive', () => {
  for (const bonus of [0, 15]) {
    const { game, hero, hive } = hiveMarch();
    hero.x = 6.5;
    hero.mods.range = bonus;
    game.exec({ t: 'horder', p: 0, k: 'attack', x: 44, z: 20.5 });
    until(game, () => hero.attackShots.length > 0);
    const distance = hive.x - hero.x;
    assert.ok(distance < 19 && distance <= game.heroRange(hero) + 2.5);
    assert.ok(distance > Math.min(19, game.heroRange(hero) + 2.5) - 1);
  }
});

test('tiny differences in enemy steps converge before collision checks', () => {
  const move = (error, daily = false) => {
    const {g, z} = fresh();
    if (daily) g.mode = 'daily';
    z.x = 21.125 + error;
    g._moveZombie(z, 0.6, 0.8, 1.7, 1 / 30, true);
    return [z.x, z.z];
  };
  assert.deepEqual(move(1e-13), move(-1e-13));
  assert.deepEqual(move(0, true), [21.125 + 0.6 * 1.7 / 30, 20 + 0.8 * 1.7 / 30]);

  const {g, z} = fresh();
  z.x = 21.9;
  g.occ[20 * g.map.size + 22] = 101;
  g._moveZombie(z, 1, 0, 0.1 - 1e-12, 1, true);
  assert.equal(z.x, 21.9, 'a destination rounded onto an occupied tile stays blocked');
});

test('sub-picosecond projectile differences produce identical pending shots and peer hashes', () => {
  const release = error => {
    const {g, h, z} = fresh('sniper');
    z.x = 24.1234 + error;
    h.z += error;
    z.z = 21;
    order(g, z);
    until(g, () => h.attackShots.length > 0);
    const shot = h.attackShots[0];
    assert.ok(shot.t > .08 && shot.t < .45);
    return [shot.t, stateHash(g)];
  };
  assert.deepEqual(release(1e-13), release(-1e-13));
});
