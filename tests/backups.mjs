import assert from 'node:assert/strict';
import {encodeBackup,decodeBackup,replaceSave} from '../dist/backups.mjs';
import {readProfile,bank,finishRun,equip,catalog} from '../dist/armory.mjs';
import {floorRecord,restore,snapshot,startRun,tick,leaveShop} from '../dist/game.mjs';

const profile=readProfile({lastClass:'amazon',pet:'beagle',owned:['wind','iron'],copies:{wind:2},gold:100,forgeXp:12});
equip(profile,'amazon','wind');
const record=floorRecord({best:7,bestClass:'knight'},{classId:'amazon',floor:5});
const camp={profile,run:null,camp:true,...record,speed:1.5,autoRoll:true,autoReplay:true,autoShop:true,autoRuns:0,autoSalvage:false,autoSalvageTier:0};
const initial=JSON.stringify(camp);
const campFile=await encodeBackup(initial);
assert.deepEqual((await decodeBackup(campFile)).data,camp);
const slots=new Map([['save',initial]]);
const storage={getItem:k=>slots.get(k),setItem:(k,v)=>slots.set(k,v)};
const current=()=>storage.getItem('save');
const run=startRun(123,'amazon',profile);
Object.assign(run,{gold:32,drops:['iron','wind'],autoRoll:true});
bank(profile,run);
function save(r) {
  return JSON.stringify({...camp,run:snapshot(r),camp:false,autoRuns:7,lastRunFloor:6,recordBeforeRun:record});
}
const active=save(run);
const file=await encodeBackup(active);
const damaged=JSON.parse(file);
damaged.data.profile.gold++;
for (const bad of ['{','{}',JSON.stringify(damaged),JSON.stringify({...damaged,version:2})]) {
  await assert.rejects(replaceSave(storage,'save',bad,initial));
  assert.equal(current(),initial);
  assert.equal(slots.size,1);
}
await assert.rejects(encodeBackup(JSON.stringify({...camp,profile:{...profile,gold:-1}})));
await assert.rejects(encodeBackup(JSON.stringify({...camp,run:{...snapshot(run),banked:0},camp:false,recordBeforeRun:record})));
await assert.rejects(replaceSave({...storage,setItem(){throw Error('full')}},'save',file,initial));
await assert.rejects(replaceSave(storage,'save',file,'{}'));
assert.equal(current(),initial);
for (let i=0;i<2;i++) {
  await replaceSave(storage,'save',file,current());
  const data=JSON.parse(current());
  const resumed=restore(data.run);
  bank(data.profile,resumed);
  assert.equal(data.profile.gold,132);
  assert.equal(data.autoRuns,7);
  assert.equal(data.lastRunFloor,6);
  assert.deepEqual(data.classBests,{knight:7,amazon:5});
  assert.deepEqual(data.run,JSON.parse(active).run);
  resumed.phase='lost';
  finishRun(data.profile,resumed);
  finishRun(data.profile,resumed);
  assert.deepEqual(data.profile.copies,{wind:3,iron:2});
  assert.equal(data.profile.forgeXp,12);
  if (!i) {
    await replaceSave(storage,'save',storage.getItem('save-recovery'),current());
    assert.deepEqual((await decodeBackup(await encodeBackup(current()))).data,JSON.parse(initial));
  }
}
run.phase='lost';
run.floor=8;
run.hp=0;
finishRun(profile,run);
const settled=await encodeBackup(save(run));
const beforeFailure=new Map(slots);
await assert.rejects(replaceSave({...storage,setItem(k,v){
  if(k==='save') throw Error('full');
  slots.set(k,v);
}},'save',settled,current()));
assert.deepEqual(slots,beforeFailure);
const data=(await decodeBackup(settled)).data;
const lost=restore(data.run);
finishRun(data.profile,lost);
bank(data.profile,lost);
assert.deepEqual(data.profile,profile);
assert.equal(profile.forgeXp,19);
assert.equal(profile.gold,132);
for (const id of ['knight','amazon','barbarian','necromancer']) {
  let r=startRun(11,id,profile);
  r.autoRoll=true;
  for(let i=0;i<50000 && r.floor<9 && r.phase!=='lost';i++){
    if(i%600===0 || r.phase==='shop'){
      bank(profile,r);
      const raw=save(r);
      assert.deepEqual((await decodeBackup(await encodeBackup(raw))).data,JSON.parse(raw));
    }
    r=r.phase==='shop'?leaveShop(r):tick(r,1/60);
  }
}
console.log('Backup round trips, corruption, recovery, storage failure, reward settlement and four-class simulations passed');

const deep=startRun(70,'amazon',profile,85);
const recovered=(await decodeBackup(await encodeBackup(save(deep)))).data.run;
assert.equal(restore(recovered).startFloor,85);
await assert.rejects(encodeBackup(save({...deep,startFloor:84})));

const pendingStop=startRun(90,'amazon',profile,13);
pendingStop.stopAfterBoss=18;
const savedStop=(await decodeBackup(await encodeBackup(save(pendingStop)))).data.run;
assert.equal(restore(savedStop).stopAfterBoss,18);
await assert.rejects(encodeBackup(save({...pendingStop,stopAfterBoss:19})));

// Legacy backups grandfather an already-unlocked capstone; new locked max ranks stay locked.
const legacyMastery=structuredClone(camp);
legacyMastery.profile.mastery.amazon={ranks:[3,3],xp:12};
const migratedMastery=(await decodeBackup(await encodeBackup(JSON.stringify(legacyMastery)))).data.profile.mastery.amazon;
assert.deepEqual(migratedMastery,{ranks:[3,3],xp:12,masterSkill:true});
const lockedMastery=structuredClone(camp);
lockedMastery.profile.mastery.amazon={ranks:[3,3],xp:10,masterSkill:false};
const lockedRun=startRun(42,'amazon',lockedMastery.profile);
assert(!lockedRun.perks.special);
const lockedSave={...lockedMastery,run:snapshot(lockedRun),camp:false,recordBeforeRun:record};
const decodedLocked=(await decodeBackup(await encodeBackup(JSON.stringify(lockedSave)))).data;
assert.equal(decodedLocked.profile.mastery.amazon.masterSkill,false);
assert.equal(restore(decodedLocked.run).masterSkill,false);
assert(!restore(decodedLocked.run).perks.special);
console.log('Master skill purchase flag, legacy backup migration and locked run round trip passed');

// Latest camp addition must not invalidate older exported version-3 saves.
const legacyCamp=structuredClone(camp);
delete legacyCamp.profile.gambler;
const migratedGambler=(await decodeBackup(await encodeBackup(JSON.stringify(legacyCamp)))).data.profile.gambler;
assert.equal(migratedGambler.phase,'ready');
const {startGamble,gamblerRoll,gamblerStand,gamblerDealerRoll,claimGamble}=await import('../dist/gambler.mjs');
const gamblingCamp=structuredClone(camp);
startGamble(gamblingCamp.profile,10,()=>.2);
gamblerRoll(gamblingCamp.profile,()=>.2);
assert.equal(gamblingCamp.profile.gambler.phase,'active');
const activeGamble=(await decodeBackup(await encodeBackup(JSON.stringify(gamblingCamp)))).data;
assert.deepEqual(activeGamble.profile.gambler,gamblingCamp.profile.gambler);
gamblerStand(activeGamble.profile,()=>.6);
const dealerBackup=(await decodeBackup(await encodeBackup(JSON.stringify(activeGamble)))).data;
assert.equal(dealerBackup.profile.gambler.turn,'dealer');
while(activeGamble.profile.gambler.phase==='active')gamblerDealerRoll(activeGamble.profile,()=>.6);
const settledGamble=(await decodeBackup(await encodeBackup(JSON.stringify(activeGamble)))).data;
assert.deepEqual(settledGamble.profile.gambler,activeGamble.profile.gambler);
console.log('Legacy camp backups and active/settled Gambler’s Tent round trips passed');
const oldGamble=structuredClone(gamblingCamp);
delete oldGamble.profile.gambler.playerDice;
delete oldGamble.profile.gambler.losses;
delete oldGamble.profile.gambler.dealerDice;
const migratedFaces=(await decodeBackup(await encodeBackup(JSON.stringify(oldGamble)))).data.profile.gambler;
assert.deepEqual(migratedFaces.playerDice,[null]);
assert.deepEqual(migratedFaces.dealerDice,[]);

// A pending streak survives backup/import, and claims cannot be repeated.
const pendingGame=structuredClone(camp);
startGamble(pendingGame.profile,10);
pendingGame.profile.gambler.streak=1;
pendingGame.profile.gambler.losses=1;
for(let n=0;n<3;n++)gamblerRoll(pendingGame.profile,(()=>{let i=0;return ()=>i++%2===0?0:.99})());
while(pendingGame.profile.gambler.phase==='active')gamblerDealerRoll(pendingGame.profile,()=>.99);
assert.equal(pendingGame.profile.gambler.phase,'claim');
const pendingImport=(await decodeBackup(await encodeBackup(JSON.stringify(pendingGame)))).data;
assert.deepEqual(pendingImport.profile.gambler,pendingGame.profile.gambler);
claimGamble(pendingImport.profile,catalog);
const claimedImport=(await decodeBackup(await encodeBackup(JSON.stringify(pendingImport)))).data;
const goldAfter=claimedImport.profile.gold;
claimGamble(claimedImport.profile,catalog);
assert.equal(claimedImport.profile.gold,goldAfter);
console.log('Pending streak and claimed rewards survive import without double payout');
