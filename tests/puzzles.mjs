import assert from 'node:assert/strict';
import {createPuzzle,puzzleActive,puzzleClue,puzzleReward,tapPuzzle,puzzleHint,claimPuzzleReward,PUZZLE_RATE} from '../dist/puzzles.mjs';
import {startRun,generate,restore,snapshot,tick,stairOpen,simulateOffline,leaveShop,workshopType} from '../dist/game.mjs';
import {readProfile,bank} from '../dist/armory.mjs';
import {encodeBackup,decodeBackup} from '../dist/backups.mjs';

const exit={x:9.5,y:9.5};
let count=0,lanterns=0,relics=0;
for(let seed=0;seed<3000;seed++){
  const p=createPuzzle(seed,7,exit);
  assert.deepEqual(p,createPuzzle(seed,7,exit));
  assert.equal(createPuzzle(seed,6,exit),null);
  assert.equal(createPuzzle(seed,12,exit),null);
  if(p){
    count++;
    p.kind==='lanterns'?lanterns++:relics++;
    assert.equal(new Set(p.layout).size,4);
    assert(p.solution.every(s=>p.layout.includes(s)));
    assert(puzzleClue(p).length>20);
  }
}
assert(Math.abs(count/3000-PUZZLE_RATE)<.025);
assert(lanterns>100&&relics>100);

function fixture(kind,floor) {
  let seed=0;
  while(createPuzzle(seed,floor,exit)?.kind!==kind)seed++;
  const prof=readProfile({lastClass:'knight',pet:'husky',training:{husky:{rank:1,xp:0}}});
  const run=startRun(seed,'knight',prof);
  Object.assign(run,generate(seed,floor),{floor,autoRoll:false});
  run.enemies.forEach(e=>e.hp=0);
  run.chests.forEach(c=>c.opened=true);
  Object.assign(run.hero,run.start);
  assert(!stairOpen(run));
  for(let i=0;i<18000&&!puzzleActive(run);i++)tick(run,1/60);
  assert(puzzleActive(run),'hero must reach the master via real floor navigation');
  return {run,prof};
}
for(const kind of ['lanterns','relic']){
  const {run,prof}=fixture(kind,7);
  assert(!stairOpen(run));
  const p=run.puzzle;
  const wrong=p.layout.find(s=>s!==p.solution[0]);
  const before=run.gold;
  tapPuzzle(run,wrong);
  assert.equal(p.progress,0);
  assert.equal(p.mistakes,1);
  assert(puzzleHint(run));
  assert.equal(p.hint,p.solution[0]);
  assert(!puzzleHint(run));
  let resumed=restore(JSON.parse(JSON.stringify(snapshot(run))));
  assert.deepEqual(resumed.puzzle,p);
  assert.equal(simulateOffline(resumed,100,2).elapsed,0,'manual puzzle must not auto-solve');
  for(const symbol of p.solution)assert(tapPuzzle(resumed,symbol));
  assert(stairOpen(resumed));
  assert.equal(resumed.gold,before,'reward must wait for escape');
  assert(!tapPuzzle(resumed,p.solution[0]));
  resumed=restore(JSON.parse(JSON.stringify(snapshot(resumed))));
  assert(stairOpen(resumed));
  for(let i=0;i<6000&&resumed.floor===7;i++)resumed=tick(resumed,1/60);
  assert.equal(resumed.floor,8);
  assert.equal(resumed.gold,before+puzzleReward(7).gold);
  assert.equal(resumed.mats,puzzleReward(7).mats);
  assert.match(resumed.message,/Puzzle escaped/);
  assert(!claimPuzzleReward(resumed));
  // Old saves already on this floor must not retroactively gain a lock.
  const old=snapshot(run);delete old.puzzle;
  assert(stairOpen(restore(old)));
  bank(prof,run);
  const save={profile:prof,run:snapshot(run),camp:false,best:7,bestClass:'knight',classBests:{knight:7},recordBeforeRun:{best:0,bestClass:null,classBests:{}},speed:1,autoRoll:false,autoShop:true,autoReplay:true,autoRuns:0,autoSalvage:false,autoSalvageTier:0};
  const encoded=await encodeBackup(JSON.stringify(save));
  assert.deepEqual((await decodeBackup(encoded)).data.run.puzzle,p);
  const corrupted=structuredClone(save);corrupted.run.puzzle.solution=['bad'];
  await assert.rejects(encodeBackup(JSON.stringify(corrupted)));
}
// Workshop boundary: the reward and solved-state stay in the save and cannot
// be claimed a second time by reloading or leaving the shop.
let {run}=fixture('lanterns',9);
run.autoRoll=true;
let elapsed=simulateOffline(run,120,1);
assert.equal(elapsed.run.phase,'shop');
assert.equal(elapsed.run.puzzle.state,'rewarded');
assert.equal(elapsed.run.gold,puzzleReward(9).gold);
assert.equal(elapsed.run.mats,puzzleReward(9).mats);
run=restore(JSON.parse(JSON.stringify(snapshot(elapsed.run))));
assert.equal(run.puzzle.state,'rewarded');
assert.equal(claimPuzzleReward(run),null);
run=leaveShop(run);
assert.equal(run.floor,10);
assert.equal(run.gold,puzzleReward(9).gold);
assert.equal(run.mats,puzzleReward(9).mats);
console.log('Seeded puzzle frequency: '+(100*count/3000).toFixed(1)+'% · '+lanterns+' lanterns / '+relics+' relics');
console.log('Puzzle navigation, clues, wrong taps, trained companion hint, manual pause, offline solve, save and backup, exactly-once exit reward and workshop passed');

// The offline simulator stops at the puzzle activation boundary, not on the
// next shop or after automatically solving the room.
let paused=fixture('lanterns',9).run;paused.autoRoll=true;
paused.puzzle.state='waiting';paused.puzzle.progress=0;paused.puzzle.autoTime=0;
Object.assign(paused.hero,paused.puzzle.master);
const halt=simulateOffline(paused,120,2,true);
assert.equal(halt.run.puzzle.state,'active');
assert.equal(halt.run.puzzle.progress,0);
assert(halt.elapsed<120);
assert.equal(simulateOffline(halt.run,120,2,true).elapsed,0);
assert.equal(halt.run.autoRoll,true);
assert.equal(simulateOffline(halt.run,120,2,false).run.puzzle.state,'rewarded');
console.log('Offline stop at puzzle activation, no lost progress and resume passed');
