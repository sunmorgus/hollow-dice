import assert from 'node:assert/strict';
import {catalog,readProfile,shopOffers,equip,forge,enhance,salvage,rollDrop,slots} from '../dist/armory.mjs';
import {startRun,tick,snapshot,restore,floorRecord} from '../dist/game.mjs';
import {encodeBackup,decodeBackup} from '../dist/backups.mjs';
import {elements} from '../dist/equipment.mjs';
const base=Object.values(catalog).filter(i=>!i.tier);
assert.equal(new Set(base.map(i=>i.name)).size,381);
assert.deepEqual(slots.map(slot=>base.filter(i=>i.slot===slot).length),[163,62,62,62,32]);
assert.equal(new Set(base.map(i=>JSON.stringify([i.slot,i.owner,Object.entries(i.bonus).sort()]))).size,381);
for(const item of base.filter(i=>i.slot==='Secondary')) {
  const {id,owner}=item;
  const weapon=owner+'-iron';
  const p=readProfile({owned:[weapon,id],gold:9999,scrap:100,forgeXp:150});
  assert(equip(p,owner,weapon));
  assert(equip(p,owner,id));
  assert.equal(p.loadouts[owner].Weapon,weapon);
  assert.equal(p.loadouts[owner].Secondary,id);
  assert(!salvage(p,id,true));
  assert(enhance(p,id));
  assert(forge(p,owner,id));
  assert.equal(readProfile(p).loadouts[owner].Secondary,id+'-1');
  if(['amazon','necromancer','druid'].includes(owner)) {
    assert.equal(elements.filter(k=>item.bonus[k]).length,1);
    assert(Object.keys(item.bonus).length>=3);
  }
}
const old=readProfile({owned:['wind'],loadouts:{amazon:{Weapon:'wind'}}});
old.stock=old.stock.filter(id=>catalog[id].owner!=='druid').filter((id,i)=>i>=16 || i%4<2);
const migrated=readProfile(old);
assert.deepEqual(migrated.stock.slice(0,20),old.stock);
assert.deepEqual(migrated.loadouts,old.loadouts);
for(const owner of Object.keys(old.loadouts)) assert.equal(shopOffers(migrated,owner).length,10);
const save={profile:old,run:null,...floorRecord(),camp:true,speed:1,autoRuns:0,autoRoll:true,autoReplay:false,autoShop:false,autoSalvage:false,autoSalvageTier:0};
assert.deepEqual((await decodeBackup(await encodeBackup(JSON.stringify(save)))).data.profile,migrated);
const drops={};
rollDrop(drops,'boss',()=>.95);
assert.equal(catalog[drops.drops[0]].slot,'Secondary');
const reload=r=>restore(JSON.parse(JSON.stringify(snapshot(r))));
const step=(r,frames=1)=>{for(let i=0;i<frames;i++) tick(r,1/60,()=>.5);};
function duel(owner,id) {
  const p=readProfile({owned:id?[id]:[]});
  if(id) assert(equip(p,owner,id,'Secondary'));
  const r=startRun(1,owner,p);
  const e={...r.enemies[0],x:r.hero.x+.8,y:r.hero.y,hp:100,maxHp:100,index:0,cooldown:500};
  r.enemies=[e];
  return r;
}
assert.equal(duel('knight','shield-rime').defense,12);
let b=duel('barbarian','hatchet-rime');
step(b);
const first=b.enemies[0].hp;
assert(b.hero.followUp);
b=reload(b);
step(b,10);
assert.equal(b.enemies[0].hp,first-Math.max(1,Math.round((100-first)*.35)));
for(const [owner,type] of [['amazon','quiver'],['necromancer','tome'],['druid','focus']]) {
  for(const element of elements) {
    let r=duel(owner,type+'-'+element);
    r.enemies.push({...r.enemies[0],x:r.hero.x+1.6},{...r.enemies[0],x:r.hero.x+8});
    step(r);
    assert.equal(r.shots[0].element,element);
    const damage=r.shots[0].hit.damage;
    r.cooldown=999;
    r=reload(r);
    step(r,10);
    const e=r.enemies[0];
    assert.equal(e.hp,100-damage-(element==='ignite'?3:0));
    if(element==='blast') {
      assert(e.blastMarked);
      assert(!r.effects.some(e=>e.burst));
      assert.equal(r.enemies[1].hp,100);
      assert.equal(r.enemies[2].hp,100);
    }
    if(element==='freeze') {
      assert(e.frozen>0);
      const pos=[e.x,e.y];
      step(r,12);
      assert.deepEqual([e.x,e.y],pos);
      step(r,35);
      assert(e.frozen<=0 && e.thaw>0);
    }
    if(element==='venom') {
      r=reload(r);
      step(r,180);
      assert.equal(r.enemies[0].hp,100-damage-6);
    }
  }
}
console.log('All five slots, secondary combat, migration and gear upgrades passed');

// A legacy file has only 20 offers at checksum time. Import keeps those exact offers.
const legacy={format:'hollow-dice',version:1,savedAt:new Date().toISOString(),data:save};
legacy.checksum=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(legacy)))).toString('hex');
const loaded=(await decodeBackup(JSON.stringify(legacy))).data;
assert.deepEqual(loaded.profile.stock,migrated.stock);
const multi=readProfile({owned:['gale','quiver-venom','tome-freeze'],lastClass:'amazon',pet:'demon',training:{demon:{rank:2,xp:12}}});
assert(equip(multi,'amazon','gale'));
assert(equip(multi,'amazon','quiver-venom'));
assert(equip(multi,'necromancer','tome-freeze'));
let active=startRun(1,'amazon',multi);
active.enemies=[.75,1.4].map(offset=>({...active.enemies[0],index:0,x:active.hero.x+offset,y:active.hero.y,hp:150,maxHp:150,cooldown:50}));
active.fireArrows=2;
active.autoRoll=true;
tick(active,1/60,()=>.1);
assert.equal(active.shots.length,2);
assert(active.shots.every(s=>s.fire && s.element==='venom'));
assert.equal(active.fireArrows,1);
active.cooldown=30;
step(active,10);
assert(active.enemies.every(e=>e.poisonTicks && e.venom));
const mid=await encodeBackup(JSON.stringify({...save,profile:multi,camp:false,run:snapshot(active),recordBeforeRun:floorRecord(),...floorRecord({},active)}));
const result=(await decodeBackup(mid)).data;
assert.deepEqual(result.profile.loadouts,multi.loadouts);
const restored=restore(result.run);
step(restored,180);
assert.equal(restored.enemies[0].hp,active.enemies[0].hp-6-9);
assert.equal(restored.enemies[1].hp,active.enemies[1].hp-6-9);
console.log('Prior backup format, active loadouts, Burn, Multishot and independent poisons passed');
