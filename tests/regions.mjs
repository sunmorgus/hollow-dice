import assert from 'node:assert/strict';
import {startRun,restore,snapshot,floorRecord,regionUnlocked,unlockedRegion,heroStats,generate} from '../dist/game.mjs';
import {regions,regionName,nightmare} from '../dist/depths.mjs';
import {readProfile,finishRun,forfeitRun,forfeitSummary,runXp} from '../dist/armory.mjs';
for(let i=0;i<10;i++){
  const floor=1+12*i;
  const p=readProfile({lastClass:'knight'});
  const r=startRun(123,'knight',p,floor);
  assert.equal(r.floor,floor);
  assert(regionName(floor).endsWith(regions[i%5]));
  assert.equal(nightmare(floor),Number(i>=5));
  assert.equal(r.enemies.every(e=>!!e.mod),i>=5);
  assert.equal(restore(JSON.parse(JSON.stringify(snapshot(r)))).startFloor,floor);
  assert.equal(floorRecord({},r).best,i?0:1);
  assert.equal(runXp(r).cleared,0);
  finishRun(p,{...r,phase:'lost'});
  assert.equal(p.forgeXp,0);
  assert.equal(p.mastery.knight.xp,0);
  r.floor+=7;
  r.checkpoint={floor:floor+5,gold:0,drops:0};
  assert.equal(floorRecord({},r).best,floor+7);
  assert.equal(forfeitSummary(r).forgeXp,1);
  assert.equal(forfeitSummary(r).masteryXp,i?1:0);
  forfeitRun(p,r);
  assert.equal(p.forgeXp,6);
  assert.equal(p.mastery.knight.xp,i?6:0);
}
const old=snapshot(startRun(1));
delete old.startFloor;
assert(restore(old));
assert.equal(startRun(1,'knight',null,60).floor,1);
console.log('All ten starts, restore, XP, checkpoint and class record tests passed');

// Route access follows the current class's actual last reached floor.
assert.deepEqual([1,13,25,37,49,61,73,85,97,109].filter(f=>regionUnlocked(f,27)),[1,13,25]);
assert.equal(unlockedRegion(109,61),61);
assert.equal(unlockedRegion(109,60),49);
assert.equal(unlockedRegion(49,6),1);
assert.equal(unlockedRegion(61,60),1);
assert.equal(unlockedRegion(25,24),13);
assert.equal(unlockedRegion(109,109),109);
assert.equal(unlockedRegion(12,99),1);

// Preparation is a stable preview, independent of actual dungeon seed and
// consumable stack. No skipped floors can be banked or awarded to camp.
for (const owner of ['knight','barbarian','amazon','necromancer']) {
  const p=readProfile({potions:{mend:2,ward:1,munchie:3},lastClass:owner});
  const before=structuredClone(p);
  let last=heroStats(startRun(42,owner,p)).attack;
  for(const floor of [13,25,37,49,61,73,85,97,109]) {
    const a=startRun(42,owner,p,floor), b=startRun(567,owner,p,floor,{});
    const shape=r=>({gear:r.gear,hp:r.hp,maxHp:r.maxHp,defense:r.defense,power:r.power,mats:r.mats});
    assert.deepEqual(shape(a),shape(b));
    assert.deepEqual(shape(restore(JSON.parse(JSON.stringify(snapshot(a))))),shape(a));
    assert(heroStats(a).attack>last);
    last=heroStats(a).attack;
    assert(a.hp>0 && a.hp<=a.maxHp && a.defense>=0 && a.mats>=0);
    assert.deepEqual(a.potionInventory,before.potions);
    assert.equal(a.gold,0);
    assert.equal(a.kills,0);
    assert.equal(a.loot,0);
    assert.deepEqual(a.ingredients.earned,{moonmint:0,emberroot:0});
    assert.equal(a.checkpoint,null);
    assert.equal(runXp(a).cleared,0);
    assert.equal(floorRecord({},a).best,0);
    // All workshop materials come from the generated skipped chests.
    let budget=0;
    for(let f=1;f<floor;f++)budget+=generate(304,f).chests.length;
    const spent=Object.values(a.gear).reduce((sum,n)=>sum+8*n+5*n*(n-1)/2,0);
    assert.equal(spent+a.mats,budget);
    assert.deepEqual(p,before);
  }
}
console.log('Region access, deterministic preparation, material accounting, no free loot/XP, potions and reloads passed');
