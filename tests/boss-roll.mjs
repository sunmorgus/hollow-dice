import assert from 'node:assert/strict';
import * as g from '../dist/game.mjs';

function bossRun(seed,autoRoll) {
  const w = g.generate(seed,6);
  return {...g.startRun(seed,Object.keys(g.HERO_CLASSES)[seed%4]),...w,
    floor:6,hero:{...w.start,hit:0,facing:1},hp:2000,maxHp:2000,power:35,autoRoll};
}
for (const auto of [true,false]) {
  for (let seed=1;seed<=32;seed++) {
    let r=bossRun(seed,auto);
    let seen=false;
    for(let t=0;t<18000 && r.floor===6;t++) {
      if (r.phase==='skill') {
        g.rollSkill(r,()=>.6);
        g.finishSkill(r);
      }
      if (r.phase==='encounter') {
        assert(!auto);
        assert(!g.autoResolveBoss(r));
        seen=true;
        assert(g.selectEncounterTactic(r,1));
        assert(g.rollEncounterDie(r,()=>.6));
        assert(g.resolveEncounterDie(r,()=>.6));
      }
      r=g.tick(r,1/60,()=>.4);
      if (r.bossNotice) {
        assert(auto);
        assert.equal(r.bossNotice.roll,3);
        assert(!r.pendingRoll);
        seen=true;
      }
    }
    assert(seen);
    assert.equal(r.floor,7);
  }
}

function pending() {
  const r=bossRun(1,true);
  r.phase='encounter';
  r.pendingRoll={kind:'summon',spot:{...r.hero},caster:r.enemies.findIndex(e=>e.kind==='boss'),
    room:r.rooms.at(-1).cell,faces:['mend','guard']};
  return r;
}
for (let face=1;face<=6;face++) {
  const r=pending();
  assert(g.autoResolveBoss(r,()=>(face-.5)/6));
  assert.equal(r.bossNotice.name,'Guard');
  assert.equal(r.bossNotice.roll,face);
  assert(!g.autoResolveBoss(r));
  assert.equal(r.hp,face===1?1800:2000);
  assert.equal(r.tactics?.guard,face<=2?undefined:face<=4?2:3);
}
const r=pending();
r.hp=1;
assert(g.selectEncounterTactic(r,0));
assert(g.rollEncounterDie(r,()=>0));
const resumed=g.restore(JSON.parse(JSON.stringify(g.snapshot(r))));
assert(g.autoResolveBoss(resumed,()=>assert.fail('Rerolled saved die')));
assert.equal(resumed.phase,'lost');
assert.equal(resumed.hp,0);
assert.equal(resumed.bossNotice.name,'Mend');
console.log('Boss auto and manual rolls passed');
