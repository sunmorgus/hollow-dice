import assert from 'node:assert/strict';
import {readProfile,train,trainMasterSkill,advancedUnlocked,masteryPaths,masteryGain,finishRun} from '../dist/armory.mjs';
import {startRun,snapshot,restore,skillStats} from '../dist/game.mjs';
const copy=v=>JSON.parse(JSON.stringify(v));
const p=readProfile({gold:100});
assert.deepEqual(p.mastery.knight,{xp:0,ranks:[0,0],masterSkill:false});
assert.deepEqual(readProfile({mastery:{knight:{xp:-1,ranks:[4,'1']}}}).mastery.knight,p.mastery.knight);
assert(!train(p,'knight',0));
assert.deepEqual([9,10,11,18].map(masteryGain),[0,0,1,8]);
const old=startRun(1,'amazon',p);
delete old.ranks;
assert.deepEqual(restore(copy(snapshot(old))).ranks,[0,0]);
const lost={...old,phase:'lost',floor:20};
finishRun(p,lost);
finishRun(p,restore(copy(snapshot(lost))));
assert.equal(p.mastery.amazon.xp,10);
assert(train(p,'amazon',0));
assert.equal(p.mastery.amazon.xp,0);
assert.equal(startRun(2,'amazon',readProfile(copy(p))).perks.multishot,4);
assert.equal(startRun(2,'knight',p).perks.multishot,undefined);
assert.equal(restore(copy(snapshot(old))).perks.multishot,undefined);
for(const owner of Object.keys(masteryPaths)){
  const profile=readProfile({});
  profile.mastery[owner].xp=180;
  assert(!trainMasterSkill(profile,owner));
  for(const i of [0,1]){
    for(let n=0;n<3;n++) {
      const before=profile.mastery[owner].xp;
      assert(train(profile,owner,i));
      assert.equal(profile.mastery[owner].xp,before-[10,25,50][n]);
    }
    assert(!train(profile,owner,i));
  }
  assert.equal(profile.mastery[owner].xp,10);
  assert(!profile.mastery[owner].masterSkill);
  assert.equal(restore(copy(snapshot(startRun(2,owner,profile)))).masterSkill,false);
  assert(!readProfile(copy(profile)).mastery[owner].masterSkill);
  profile.mastery[owner].xp=9;
  assert(!trainMasterSkill(profile,owner));
  profile.mastery[owner].xp=10;
  assert(trainMasterSkill(profile,owner));
  assert(!trainMasterSkill(profile,owner));
  assert.equal(profile.mastery[owner].xp,0);
  assert(readProfile(copy(profile)).mastery[owner].masterSkill);
  const legacy=readProfile({mastery:{[owner]:{ranks:[3,3],xp:7}}});
  assert.equal(legacy.mastery[owner].xp,7);
  assert(legacy.mastery[owner].masterSkill);
  const legacyRun=snapshot(startRun(2,owner,legacy));
  delete legacyRun.masterSkill;
  assert(restore(copy(legacyRun)).masterSkill);
  const r=startRun(2,owner,readProfile(copy(profile)));
  assert.deepEqual(restore(copy(snapshot(r))).perks,r.perks);
  const skill=skillStats(owner,r.perks);
  if(owner==='knight') assert.deepEqual([r.defense,r.perks.prayerShield],[15,3]);
  if(owner==='amazon') assert.deepEqual([r.perks.multishot,skill.fire],[12,6]);
  if(owner==='barbarian') assert.deepEqual([skill.shout,skill.swings],[6,11]);
  if(owner==='druid') assert.deepEqual([skill.bark,r.perks.bearForm,r.power],[11,1,10]);
  if(owner==='necromancer') assert.deepEqual([skill.minionHp,r.perks.minionDamage],[12,3]);
}
console.log('Mastery migration, class isolation, training costs, combat and settlement passed');
