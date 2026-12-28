import assert from 'node:assert/strict';
import {readProfile,bank} from '../dist/armory.mjs';
import {points,threshold,legacyBuild,progress,unlock,earned,trees,total,spent,available,learn,enroll,respec} from '../dist/necromancy.mjs';
import {startRun,rollSkill,finishSkill,snapshot,restore,tick,floorRecord,leaveShop} from '../dist/game.mjs';
import {encodeBackup,decodeBackup} from '../dist/backups.mjs';
const hero='necromancer',copy=x=>JSON.parse(JSON.stringify(x));
for(let n=2;n<=45;n++){
 assert.equal(points(threshold(n)-1),n-1);
 assert.equal(points(threshold(n)),n);
}
assert.equal(points(192),6);
const oldProfile=readProfile({mastery:{[hero]:{xp:182,book:{
 levels:{raise:5,soul:5,mage:5,frenzy:5,golem:5},unlocks:{summon:10},active:'summon'
}}}});
const old=oldProfile.mastery[hero];
assert(legacyBuild(old));assert.equal(total(old.book),25);assert.equal(available(old),0);
assert.equal(old.book.active,'summon');assert(!learn(old,'bone',0));
assert.equal(progress(old).next,26);
assert(respec(oldProfile));assert.equal(oldProfile.gold,0);assert.equal(old.xp,192);
assert.equal(available(old),6);assert.equal(progress(old).remaining,18);
assert(!legacyBuild(old));
function build(key){
 const p=readProfile({gold:100,mastery:{[hero]:{ranks:[3,3],masterSkill:true,xp:9720}}});
 const s=p.mastery[hero];
 assert.equal(enroll(s),180);assert.equal(enroll(s),0);
 assert.equal(available(s),45);assert(!learn(s,key,3));
 for(let i=0;i<5;i++)for(let j=0;j<5;j++){
   assert(learn(s,key,i));assert.equal(s.book.active,null);
 }
 assert.equal(spent(s.book,key),25);
 assert(unlock(s,key));assert.equal(s.xp,9890);assert.equal(s.book.active,key);
 assert(!unlock(s,key));assert.equal(earned(s),9900);
 assert.deepEqual(readProfile(copy(p)).mastery[hero],s);
 return p;
}
const mixed=build('poison'),m=mixed.mastery[hero];
for(let i=0;i<4;i++)for(let j=0;j<5;j++)assert(learn(m,'bone',i));
assert.equal(available(m),0);assert(!learn(m,'summon',0));assert.equal(m.book.active,'poison');
assert(!unlock(m,'bone'));assert.equal(m.xp,9890);
m.book.levels.prison--;m.book.levels.lance=1;
assert(unlock(m,'bone'));assert.equal(m.xp,9880);assert.equal(readProfile(copy(mixed)).mastery[hero].book.active,'bone');
assert(respec(mixed));assert.equal(m.xp,9900);assert.equal(mixed.gold,0);assert.equal(available(m),45);assert(!respec(mixed));
for(const key of Object.keys(trees)){
 const p=readProfile({gold:100,mastery:{[hero]:{xp:100}}}),s=p.mastery[hero];
 enroll(s);
 assert(!learn(s,key,1));assert(!learn(s,key,4));
 for(let i=0;i<5;i++){
   assert(!unlock(s,key));assert(learn(s,key,i));
 }
 assert.equal(available(s),0);assert.equal(s.xp,100);
 assert(unlock(s,key));assert.equal(s.xp,90);assert.equal(available(s),0);
 assert.deepEqual(readProfile(copy(p)).mastery[hero],s);
 s.xp+=50;assert.equal(available(s),1);
 assert(respec(p));assert.equal(s.xp,150);assert.equal(available(s),6);
 const old=build(key),oldSkill=old.mastery[hero];
 delete oldSkill.book.unlocks;
 delete oldSkill.book.levels[trees[key].skills[4][0]];
 const migrated=readProfile(copy(old));
 assert.equal(migrated.mastery[hero].book.active,key);
 assert(!unlock(migrated.mastery[hero],key));
 assert(respec(migrated));assert.equal(migrated.mastery[hero].xp,oldSkill.xp);
}
function arena(p){
 const r=startRun(42,hero,p),room=r.rooms.at(-1);
 Object.assign(r.hero,{x:room.x+.5,y:room.y+.5,roomCell:room.cell,approach:null,reposition:null,stepWait:99});
 r.autoRoll=true;r.cooldown=999;r.chests=[];
 const model=r.enemies[0];
 r.enemies=[1,2,3].map(x=>({...model,x:r.hero.x+x,y:r.hero.y,index:0,hp:10000,maxHp:10000,frozen:99,cooldown:99,sentry:false,raised:false}));
 return r;
}
function corpse(r){
 r.phase='skill';r.corpses.push({cell:r.hero.roomCell,x:r.hero.x,y:r.hero.y,roll:null,time:3});
 assert(rollSkill(r,()=>.8));assert(finishSkill(r));
}
const steps=(r,n)=>{for(let i=0;i<n;i++)r=tick(r,1/60,()=>.5);return r;};
async function round(r,p){
 bank(p,r);
 const record=floorRecord({best:7,bestClass:hero});
 const save={profile:p,run:snapshot(r),camp:false,...record,recordBeforeRun:record,speed:1,autoRoll:true,autoReplay:false,autoShop:false,autoRuns:0,autoSalvage:false,autoSalvageTier:0};
 const loaded=(await decodeBackup(await encodeBackup(JSON.stringify(save)))).data;
 const next=restore(loaded.run);
 assert.deepEqual(next.perks,r.perks);assert.deepEqual(next.special,r.special);
 assert.deepEqual(next.retinue,r.retinue);return next;
}
for(const key of Object.keys(trees)){
 const p=build(key);
 const id='hex-4~first.1,second.1,master.20~';
 p.owned=[id];p.copies[id]=1;p.loadouts[hero].Weapon=id;
 let r=arena(p);
 assert.equal(r.perks.necro[trees[key].skills[1][0]],6);
 assert.equal(r.perks.ultimate,trees[key].ultimate);
 r.book.trigger='boss';corpse(r);steps(r,4);assert.equal(r.special.phase,'armed');
 r.book.trigger='crowd';steps(r,8);
 if(key==='summon'){
   assert.equal(r.retinue.length,5);assert(r.retinue.some(a=>a.role==='mage'));
   assert(r.retinue.find(a=>a.life).life>14);assert(!r.special);
 }else assert.equal(r.special.phase,'active');
 r=await round(r,p);
 steps(r,160);assert(!r.special);assert(r.enemies[0].hp<10000);
 if(key==='summon'){steps(r,740);assert.equal(r.retinue.length,2);}
 if(key!=='summon'){
   r=arena(p);
   const e=r.enemies[0];
   for(let n=0;n<4;n++)r.shots.push({x:e.x,y:e.y,target:0,kind:'fireball',hit:{damage:5,weaponSlot:'Weapon'}});
   steps(r,3);
   if(key==='poison')assert(r.enemies.every(x=>x.blight?.ticks));
   else {assert(e.prison>0);assert(r.enemies[1].hp<10000);}
   await round(r,p);
 }
 for(let seed=41;seed<44;seed++){
   let sim=startRun(seed,hero,p);sim.autoRoll=true;
   for(let n=0;n<24000;n++){
     if(sim.phase==='shop')sim=leaveShop(sim);
     if(sim.phase!=='running')break;
     sim=tick(sim,1/60);
     if(n%900===0)sim=restore(copy(snapshot(sim)));
   }
   assert(Number.isFinite(sim.hp)&&sim.kills>0);
   assert(sim.retinue?.every(a=>Number.isFinite(a.x)&&Number.isFinite(a.hp))??true);
   console.log(key,seed,sim.phase,sim.floor,sim.kills);
 }
}
// Start stacked, then verify the party can spread around one enemy and
// regroup around a stationary hero after the room is cleared.
{
 const p=build('summon'),r=arena(p);
 r.enemies=r.enemies.slice(-1);
 r.ally.x=r.hero.x;r.ally.y=r.hero.y;
 corpse(r);steps(r,1);
 r.hero.stun=20;
 const party=[r.ally,...r.retinue];
 const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const spacing=()=>Math.min(...party.flatMap((a,i)=>party.slice(i+1).map(b=>gap(a,b))));
 steps(r,90);
 console.log('Combat separation',spacing());
 assert(spacing()>1);
 assert(gap(r.retinue.find(a=>a.role==='mage'),r.enemies[0])>3);
 r.enemies[0].hp=0;
 steps(r,90);
 console.log('Idle separation',spacing());
 assert(spacing()>1.45);
 assert(party.every(a=>gap(a,r.hero)>2));
}
