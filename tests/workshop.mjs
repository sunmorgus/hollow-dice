import assert from 'node:assert/strict';
import {startRun,tick,leaveShop,workshopPlan,restore,snapshot} from '../dist/game.mjs';

for (const autoRoll of [true,false]) {
  let run=startRun(123);
  run.autoRoll=autoRoll;
  run.mats=12;
  const stops=[];
  for (let floor=1;floor<=24;floor++) {
    assert.equal(run.floor,floor);
    // Complete the exit interaction on each generated floor.
    run.enemies=[];
    run.chests=[];
    Object.assign(run.hero,run.exit);
    run.goal={target:run.exit,kind:'exit'};
    run.path=[];
    run.exitTime=.84;
    run=tick(run,1/60);
    if(run.phase==='shop'){
      stops.push(floor);
      run=leaveShop(restore(snapshot(run)));
    }
    assert.equal(run.mats,12);
    assert.equal(run.floor,floor+1);
  }
  assert.deepEqual(stops,[3,5,9,11,15,17,21,23]);
}
const shop={...startRun(123),phase:'shop',floor:3,mats:8};
assert.deepEqual(workshopPlan(shop),['attack']);
assert.deepEqual(workshopPlan({...shop,hp:1}),['health']);
assert.deepEqual(workshopPlan({...shop,floor:11}),['defense']);
assert.deepEqual(workshopPlan({...shop,floor:17,hp:shop.maxHp-1,mats:16}),['health','defense']);
assert.deepEqual(workshopPlan({...shop,gear:{...shop.gear,attack:1}}),['accuracy']);
assert.equal(shop.gear.attack,0);
console.log('Workshop cadence, saved exits, materials and Auto Roll priorities passed');
