import assert from 'node:assert/strict';
import {startRun,tick,heroClass} from '../dist/game.mjs';
import {equip,readProfile,passiveBonuses} from '../dist/armory.mjs';

function duel(ids,owner='knight',index=2) {
  const p=readProfile({owned:ids});
  for(const id of ids) assert(equip(p,owner,id));
  const r=startRun(1,owner,p);
  const e=r.enemies[0];
  r.enemies=[e];
  Object.assign(e,{x:r.hero.x+.75,y:r.hero.y,hp:100000,maxHp:100000,index,cooldown:1000});
  return r;
}
function attacks(r,seconds,minion=false) {
  if(minion) {
    r.ally={...r.hero,hp:3,cooldown:0};
    r.cooldown=1000;
  }
  let hits=0;
  for(let t=0;t<60*seconds;t++) {
    const hp=r.enemies[0].hp;
    tick(r,1/60,()=>.5);
    if(r.enemies[0].hp<hp) hits++;
  }
  return hits;
}
for(const [owner,items] of [
  ['knight',[]],['knight',['haste']],['amazon',['wind','silk','haste','quiver']],
  ['barbarian',['hunger']],['necromancer',['hex']]
]) {
  const r=duel(items,owner);
  const hits=attacks(r,60);
  const expected=60*(1+(r.perks.speed ?? 0)/100)/heroClass(owner).interval;
  console.log(owner,items,hits,expected.toFixed(2));
  assert(Math.abs(hits-expected)<1);
}
const pet=duel(['dirge','lich','pact'],'necromancer');
assert(Math.abs(attacks(pet,60,true)-60*1.6/.85)<1);
const combo=duel(['lich','pact-1'],'necromancer');
assert.deepEqual(passiveBonuses(combo.loadout).find(b=>b.text.includes('minion attack speed')),{
  text:'+40% minion attack speed',sources:['Lich’s Cowl','Pact Seal']
});
assert(Math.abs(attacks(combo,60,true)-60*1.4/.85)<1);
assert(!combo.gearNotice);
for(const item of ['haste','might']) {
  const hero=duel([item]);
  tick(hero,1/60,()=>.5);
  assert(!hero.gearNotice);
}
const idle=duel(['haste']);
idle.cooldown=-12;
assert.equal(attacks(idle,1),3);
for(const [item,roll,label] of [
  ['luck',.20,'Bonus critical hit'],['precision',.77,'Miss turned into a hit'],
  ['breach',.5,'2 armor bypassed']
]) {
  const r=duel([item]);
  tick(r,1/60,()=>roll);
  assert.deepEqual(r.gearNotice.ids,[item]);
  assert.equal(r.gearNotice.text,label);
}
const unarmored=duel(['breach'],'knight',0);
tick(unarmored,1/60,()=>.5);
assert(!unarmored.gearNotice);
console.log('Gear feedback and attack timing passed');

function volley(id,roll,distance=1.6) {
  const r=duel([id],'amazon');
  r.enemies.push({...r.enemies[0],x:r.hero.x+distance});
  r.fireArrows=1;
  tick(r,1/60,()=>roll);
  return r;
}
const double=volley('gale',.2);
assert.equal(double.shots.length,2);
assert.deepEqual(double.shots.map(s=>s.target),[0,1]);
assert(double.shots.every(s=>s.fire && s.hit));
assert.equal(double.fireArrows,0);
assert.match(double.gearNotice.text,/Multishot/);
for(let i=0;i<8;i++) tick(double,1/60,()=>.5);
assert(double.enemies.every(e=>e.hp<e.maxHp));
assert.equal(volley('gale',.25).shots.length,1);
assert.equal(volley('gale-4',.44).shots.length,2);
assert.equal(volley('gale',.1,8).shots.length,1);
assert.equal(volley('wind',.1).shots.length,1);
const solo=duel(['gale'],'amazon');
tick(solo,1/60,()=>.1);
assert.equal(solo.shots.length,1);
console.log('Multishot chance, range, separate targets and shared Burn charge passed');
