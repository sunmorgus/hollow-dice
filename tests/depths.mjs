import assert from 'node:assert/strict';
import {bosses,creatures,regionName,nightmare,bossType,nextGate,beginFight,bossPulse,specialTick,reaction,resolvePhase} from '../dist/depths.mjs';
import {readProfile,bonuses,catalog,rollDrop,gearDetails,gearDeltas,bank} from '../dist/armory.mjs';
import {startRun,generate,restore,snapshot,tick,selectEncounterTactic,rollEncounterDie,resolveEncounterDie,encounterOutcome,finishSkill,rollSkill,floorRecord,simulateOffline,enemyType} from '../dist/game.mjs';
import {encodeBackup,decodeBackup} from '../dist/backups.mjs';
const noop=()=>{}, dt=1/60;
const copy=r=>restore(JSON.parse(JSON.stringify(snapshot(r))));
const profile=readProfile();
function arena(floor,autoRoll=false){
  const w=generate(4321,floor);
  return {...startRun(4321,'knight',profile),...w,hero:{...w.start,facing:1,hit:0},
    floor,autoRoll,hp:5000,maxHp:5000,power:125};
}
assert.equal(nightmare(60),0);
assert.equal(nightmare(61),1);
assert.equal(nightmare(121),2);
assert.equal(regionName(61),'Nightmare 1 · Forgotten Halls');
assert.equal(new Set([1,13,25,37,49].map(regionName)).size,5);
const seen=new Set();
for(let f=1;f<=120;f++){
  const w=generate(7392,f);
  assert.deepEqual(w.enemies,generate(7392,f).enemies);
  for(const e of w.enemies){
    seen.add(e.kind);
    assert(enemyType(e.index,e.kind).sprite);
    if(f>60)assert(e.mod);
    if(e.kind==='boss')assert.equal(bossType(e).id,(f/6-1)%10);
  }
  if(w.chests.some(c=>c.mimic))seen.add('mimic');
}
for(const kind in creatures)if(creatures[kind][2])assert(seen.has(kind),kind);
assert(seen.has('champion'));
for(const [floor,tier] of [[60,4],[61,5]]){
  const r={floor};rollDrop(r,'boss',()=>.002);
  assert.equal(catalog[r.drops[0]].tier,tier);
  rollDrop(r,'champion',()=>.99);assert.equal(catalog[r.drops[1]].tier,1);
}
for(const id of ['cleaver-3','hunger-4','karl-5']){
  const level={[catalog[id].base]:10};
  const a=bonuses({Weapon:id},level), b=bonuses({Secondary:id},level);
  const raw=catalog[id].bonus;
  for(const k of Object.keys(a))assert(Math.abs(a[k]+(raw[k]??0)-2*b[k])<.0001);
  assert(gearDetails(catalog[id],level,'Secondary').description.includes('% attack speed'));
  assert(gearDeltas(catalog[id],null,level,'Secondary').some(d=>d.change===b.speed));
}
for(const defense of [79,80,101]){
  const r=startRun(43,'knight');
  r.defense=defense;
  const target={...r.hero,reward:'Tonic'};
  r.chests=[target];r.goal={kind:'chest',target};
  tick(r,dt,()=>.6);
  assert.equal(r.defense,Math.max(80,defense));
}
for(const floor of [6,12,18,24,30,36,42,48,54,60,66,120]){
  for(const auto of [false,true]){
    let r=arena(floor,auto);
    let opening=0,stages=0;
    for(let i=0;i<16000 && r.floor===floor;i++){
      if(r.phase==='skill'){
        rollSkill(r,()=>.6);finishSkill(r);
      }
      if(r.phase==='encounter'){
        assert(!auto);
        r=copy(r);
        const pending=r.pendingRoll;
        if(pending.kind==='opening'){
          opening++;
          assert(selectEncounterTactic(r,pending.faces[0]==='silence'?1:0));
        }else {
          assert.equal(pending.kind,'phase'); stages++;
          if(floor===36)assert(!r.checkpoint);
        }
        assert(rollEncounterDie(r,()=>.60));
        const outcome=encounterOutcome(r);
        assert.equal(outcome.value,4);
        r=copy(r);
        assert.deepEqual(encounterOutcome(r),outcome);
        if(floor===60){
          bank(profile,r);
          const file=await encodeBackup(JSON.stringify({...floorRecord(),profile,run:snapshot(r),camp:false,
            autoRoll:false,autoShop:false,autoReplay:false,autoSalvage:false,autoSalvageTier:0,
            speed:1,autoRuns:0,recordBeforeRun:floorRecord()}));
          r=restore((await decodeBackup(file)).data.run);
          assert.deepEqual(encounterOutcome(r),outcome);
        }
        assert(resolveEncounterDie(r));
        assert(!resolveEncounterDie(r));
      }
      if(r.phase==='running')r=tick(r,dt);
    }
    assert.equal(r.floor,floor+1,JSON.stringify([floor,auto,r.phase,r.message]));
    assert.equal(r.checkpoint.floor,floor);
    if(!auto){
      assert.equal(opening,1);
      assert.equal(stages,floor%60===0?2:1);
    }
  }
}
for(let value=1;value<=6;value++){
  const r=arena(30),b=r.enemies.find(e=>e.kind==='boss');
  b.stage=1;b.plating=5;
  const result=reaction(b,value);
  assert.equal(result.amount,[1,1,.75,.5,0,0][value-1]);
  resolvePhase(r,b,r.rooms.at(-1),result,noop,noop);
  assert.equal(!!r.hero.stun,value===1);
  assert.equal(!!r.hero.reposition,value>=5);
  assert.equal(b.plating,0);
}
for(const floor of [6,12,18,24,30,36,42,48,54,60,66]){
  const r=arena(floor,true),b=r.enemies.find(e=>e.kind==='boss');
  const room=r.rooms.at(-1);
  b.seated=false;
  beginFight(r,b,room,noop);
  bossPulse(r,b,room,()=>.2,noop,noop);
  if(floor===12){
    assert(r.enemies.some(e=>e.kind==='egg'));
    specialTick(r,room,4,{flash:noop,hurtHero:noop});
    assert(r.enemies.some(e=>e.kind==='spawn'));
  }
  if(floor===24)assert(b.growth);
  if(floor===36)assert(r.enemies.some(e=>e.kind==='twin'));
  if(floor===42)assert(r.enemies.some(e=>e.kind==='mirror'));
  if(floor===48)assert(b.reflect>0);
  if(floor===66)assert(r.hero.zones.some(z=>z.type==='rift'));
}
const a=arena(60,true),b=copy(a);
let direct=a;
for(let i=0;i<600 && direct.phase==='running';i++)direct=tick(direct,dt);
const offline=simulateOffline(b,10).run;
assert.deepEqual(snapshot(offline),snapshot(direct));
console.log('All regions, boss phases, dice, backup restoration, Nightmare, loot and offline simulation passed');
