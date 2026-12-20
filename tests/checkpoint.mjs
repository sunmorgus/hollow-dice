import assert from 'node:assert/strict';
import {startRun,tick,snapshot,restore,workshopPlan,upgradeGear,leaveShop} from '../dist/game.mjs';
import {readProfile,equip,bank,forfeitRun,forfeitSummary,finishRun,salvageThroughTier,catalog} from '../dist/armory.mjs';

// Actual deterministic combat, not simulated reward counters.
const owned=['thorn-4','bastion-4','relic-4','haste-4','shield-rime-4'];
const profile=readProfile({gold:100,owned,enhancements:{thorn:10,bastion:10,relic:10,haste:10}},()=>.4);
for(const id of owned) assert(equip(profile,'knight',id));
let run=startRun(1,'knight',profile);
run.autoRoll=true;
let seen6=false,seen12=false;
for(let i=0;i<180000 && run.floor<14 && run.phase!=='lost';i++) {
  if(run.phase==='shop') {
    for(const key of workshopPlan(run)) upgradeGear(run,key);
    run=leaveShop(run);
  } else run=tick(run,1/60);
  if(run.floor===6 && run.checkpoint?.floor===6 && !seen6) {
    seen6=true;
    assert.equal(run.checkpoint.gold,run.gold);
    assert.equal(run.checkpoint.drops,run.drops.length);
    assert.deepEqual(restore(snapshot(run)).checkpoint,run.checkpoint);
  }
  if(run.floor===12 && run.checkpoint?.floor===12 && !seen12) {
    seen12=true;
    assert.equal(run.checkpoint.gold,run.gold);
    assert.equal(run.checkpoint.drops,run.drops.length);
  }
}
assert(seen6 && seen12);
assert.equal(run.floor,14);
assert.equal(run.checkpoint.floor,12);
assert(run.gold>run.checkpoint.gold);
assert.equal(run.checkpoint.floor,restore(snapshot(run)).checkpoint.floor);
const expected=forfeitSummary(run);
assert.equal(expected.forgeXp,1);
assert.equal(expected.masteryXp,1);
const old=structuredClone(snapshot(run));
delete old.checkpoint;
const migrated=restore(old);
assert.deepEqual(migrated.checkpoint,{floor:12,gold:run.gold,drops:run.drops.length,ingredients:run.ingredients.earned});
const p=readProfile({gold:100});
bank(p,run);
assert.equal(p.gold,100+run.gold);
const secured=forfeitRun(p,run);
assert.equal(p.gold,100+expected.checkpoint.gold);
assert.equal(p.forgeXp,12);
assert.deepEqual(p.ingredients,run.checkpoint.ingredients);
assert.equal(p.mastery.knight.xp,3);
assert.deepEqual(secured.drops,run.drops.slice(0,expected.checkpoint.drops));
const settled=JSON.stringify(p);
assert.equal(forfeitRun(p,run),null);
assert.equal(JSON.stringify(p),settled);

// Defeat keeps all rewards, without double-crediting checkpoint XP.
const defeat=restore(snapshot(migrated));
defeat.phase='lost';
const q=readProfile({gold:100});
bank(q,defeat);
finishRun(q,defeat,()=>.4);
assert.equal(q.gold,100+defeat.gold);
assert.equal(q.forgeXp,13);
assert.equal(q.mastery.knight.xp,4);
finishRun(q,defeat,()=>.4);
assert.equal(q.forgeXp,13);

// Inclusive rarity threshold and last copy protection.
for(let tier=0;tier<=3;tier++) {
  const all=['iron','steel','wind-1','wind-2','wind-3','wind-4','karl-5'];
  const valid=all.filter(id=>catalog[id]);
  const r=readProfile({owned:valid,copies:{iron:2},loadouts:{knight:{Armor:'iron'}}});
  const sold=salvageThroughTier(r,tier);
  assert(sold.count>=1);
  assert.equal(r.copies.iron,1);
  for(const id of valid.filter(id=>id!=='iron')) assert.equal(r.owned.includes(id),catalog[id].tier>tier);
  assert.equal(salvageThroughTier(r,tier).count,0);
  assert.equal(salvageThroughTier(r,4).count,0);
}
console.log('Actual multi-boss checkpoints, save migration, forfeiture, defeat settlement and salvage thresholds passed');
