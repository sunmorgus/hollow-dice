import assert from 'node:assert/strict';
import {startRun,snapshot,restore,tick,rollSkill} from '../dist/game.mjs';
import {readProfile,equip,finishRun} from '../dist/armory.mjs';

const reload = r=>restore(JSON.parse(JSON.stringify(snapshot(r))));
const profile=readProfile({owned:['lich']});
assert(equip(profile,'necromancer','lich'));
let r=startRun(35,'necromancer',profile);
r.ally={...r.hero,hp:3,maxHp:3,cooldown:0};
r.enemies=[{...r.enemies[0],x:r.hero.x+.75,y:r.hero.y,hp:100000,maxHp:100000,cooldown:999}];
let notices=0;
for(let i=0;i<60*54;i++) {
  if(i===900) r=reload(r);
  const old=r.gearNotice;
  r=tick(r,1/60,()=>.55);
  if(r.gearNotice && old!==r.gearNotice) {
    assert.deepEqual(r.gearNotice.ids,['lich']);
    notices++;
  }
}
assert.equal(notices,1);
assert(!r.drops?.length);
finishRun(profile,r);
assert.equal(profile.copies.lich,1);
const real=startRun(36,'necromancer',profile);
real.drops=Array(8).fill('lich');
finishRun(profile,real);
finishRun(profile,reload(real));
assert.equal(profile.copies.lich,9);

// Repeat a run with and without an explicit random source, matching the balance simulator.
let total=0;
for (const seed of [0,1,123,456,789,4294967295]) {
  let state=seed;
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  function simulate(random) {
    let game=startRun(seed,'necromancer',profile);
    game.autoRoll=true;
    for(let t=0;t<60000 && game.phase==='running';t++) game=tick(game,1/60,random);
    assert.equal(game.phase,'shop');
    return game;
  }
  const game=simulate();
  const expected=simulate(random);
  assert.equal(game.rollState,state);
  assert.equal(game.hp,expected.hp);
  assert.deepEqual(game.drops,expected.drops);
  total+=game.drops?.length ?? 0;
  const copy=reload(game);
  assert.equal(copy.seed,seed);
  for(const test of [game,copy]) {
    test.phase='skill';
    test.corpses.push({...test.hero,roll:null});
    assert(rollSkill(test));
  }
  assert.equal(copy.rollState,game.rollState);
  assert.equal(copy.corpses.at(-1).roll,game.corpses.at(-1).roll);
}
assert(total>0);
console.log('Seeded combat, loot and Cowl notices passed');
