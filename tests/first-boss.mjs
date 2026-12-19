import assert from 'node:assert/strict';
import {catalog,equip,readProfile} from '../dist/armory.mjs';
import {generate,startRun,tick,leaveShop,snapshot,restore,skillStats} from '../dist/game.mjs';

function enterFloor(floor,ring,alive=false) {
  const items=['marrow-1','shroud-1','lich-1',ring];
  const profile=readProfile({owned:items});
  for (const id of items) assert(equip(profile,'necromancer',id));
  const r=startRun(15,'necromancer',profile);
  r.floor=floor-1;
  r.enemies=[];
  r.chests=[];
  Object.assign(r.hero,r.exit);
  r.exitTime=.84;
  if (alive) r.ally={...r.hero,hp:1,maxHp:skillStats(r.classId,r.perks).minionHp,cooldown:0};
  const exit=tick(r,1/60);
  if (floor%6===0) assert.equal(exit.phase,'shop');
  const next=leaveShop(exit);
  assert.equal(next.floor,floor);
  return next;
}
for (let seed=1;seed<=20;seed++) {
  const enemies=generate(seed,6).enemies;
  assert.equal(enemies.find(e=>e.kind==='boss').maxHp,80);
  const guards=enemies.filter(e=>e.kind==='bossMinion');
  assert.equal(guards.length,3);
  assert(guards.every(e=>e.maxHp===(e.index===0 ? 22 : 24)));
  for (const [floor,hp] of [[12,98],[18,136],[24,173],[30,211]]) {
    const bosses=generate(seed,floor).enemies.filter(e=>e.kind==='boss');
    assert.equal(bosses.length,1);
    assert.equal(bosses[0].maxHp,hp);
    assert.equal(bosses[0].hp,hp);
  }
}
assert(!enterFloor(6,'pact').ally);
assert(!enterFloor(3,'pact-1').ally);
assert.equal(enterFloor(3,'pact-1',true).ally.hp,1);
for (const ring of ['pact-1','pact-2','pact-3','pact-4']) {
  assert.match(catalog[ring].description,/boss floor/);
  for (const alive of [true,false]) {
    const r=enterFloor(6,ring,alive);
    assert.equal(r.ally.hp,skillStats(r.classId,r.perks).minionHp);
    assert.equal(r.ally.hp,r.ally.maxHp);
    assert.deepEqual(r.gearNotice.ids,[ring]);
    r.ally.hp=1;
    assert.equal(restore(snapshot(r)).ally.hp,1);
    r.ally=null;
    assert(!restore(snapshot(r)).ally);
  }
}
assert(enterFloor(12,'pact-1').ally);
console.log('First boss and Pact Seal tests passed');
