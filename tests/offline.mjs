import assert from 'node:assert/strict';
import {startRun,snapshot,restore,tick,simulateOffline,leaveShop,safeStopReached} from '../dist/game.mjs';

const seed=901;
const initial=startRun(seed,'knight');
initial.autoRoll=true;
let expected=restore(JSON.parse(JSON.stringify(snapshot(initial))));
const resumed=restore(JSON.parse(JSON.stringify(snapshot(initial))));
for(let i=0;i<90;i++) expected=tick(expected,1/60);
const result=simulateOffline(resumed,1.01,1.5);
assert.equal(result.elapsed,1);
assert.deepEqual(snapshot(result.run),snapshot(expected));

const manual=restore(JSON.parse(JSON.stringify(snapshot(initial))));
manual.autoRoll=false;
const stopped=simulateOffline(manual,30,2);
assert.equal(stopped.elapsed,0);
assert.deepEqual(snapshot(stopped.run),snapshot(manual));

assert.equal(simulateOffline(resumed,0,1).elapsed,0);
assert.equal(simulateOffline(resumed,30,0).elapsed,0);
console.log('Offline simulation matches fixed-step gameplay and respects manual pauses');

// A queued safe stop ends precisely at the next boss checkpoint even when
// hours of offline time remain. Direct ticks cannot advance it further.
for(const owner of ['knight','amazon','barbarian','necromancer']){
  let r=startRun(42,owner,null,13);
  Object.assign(r,{autoRoll:true,stopAfterBoss:18,hp:5000,maxHp:5000,power:250});
  for(let i=0;i<12 && r.floor<=18;i++){
    if(r.phase==='shop')r=leaveShop(r);
    else r=simulateOffline(r,1800,1).run;
  }
  assert.equal(r.floor,19);
  assert.equal(r.checkpoint.floor,18);
  assert(safeStopReached(r));
  assert.equal(r.checkpoint.gold,r.gold);
  assert.equal(r.checkpoint.drops,r.drops?.length??0);
  const saved=JSON.stringify(snapshot(r));
  assert.equal(simulateOffline(r,1800,1).elapsed,0);
  assert.equal(JSON.stringify(snapshot(tick(r,1/60))),saved);
  assert(safeStopReached(restore(JSON.parse(saved))));
}
console.log('Safe stop ends offline gameplay at the completed boss floor boundary');
