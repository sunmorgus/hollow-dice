import assert from 'node:assert/strict';
import {readProfile,catalog,canSalvage,finishRun,bank} from '../dist/armory.mjs';
import {startRun,tick,mercHiring,mercenaryAction,hurtMercenary,heroStats,leaveShop,beginMercenaryShopHire,mercenaryShopEligible,mercenaryGold,recoverMercenary,SIZE,snapshot,restore,simulateOffline} from '../dist/game.mjs';
import {mercenaryConfig,reserveMercenaryFavors,newHire,playHire,mercenaryStats,mercenaryAuraRates} from '../dist/mercenary.mjs';
import {claimGamble} from '../dist/gambler.mjs';
const epic=Object.values(catalog).find(i=>i.tier===3&&i.slot==='Weapon');
const legendary=Object.values(catalog).find(i=>i.tier===4&&i.slot==='Armor');
const p=readProfile({gold:100,owned:[epic.id,legendary.id],mercenary:{enabled:true,loadout:{Weapon:epic.id,Armor:legendary.id},favors:1}});
assert.equal(p.mercenary.loadout.Weapon,epic.id);
assert.equal(p.mercenary.loadout.Armor,undefined);
assert.equal(canSalvage(p,epic.id),false);
assert.equal(mercenaryConfig({aura:'health'},catalog).aura,'health');
let r=startRun(123,'necromancer',p);r.autoRoll=false;reserveMercenaryFavors(p,r);
assert.equal(p.mercenary.favors,0);assert(mercHiring(r));
const before=heroStats(r).attack;
const seq=[.99,.99,.6,.6,.99,.99,.99,.99];let i=0;
mercenaryAction(r,'roll',()=>seq[i++]);mercenaryAction(r,'roll',()=>seq[i++]);mercenaryAction(r,'stand',()=>seq[i++]);
assert(r.mercenary.actor);assert.equal(r.mercenary.favors,1);assert(heroStats(r).attack>before);
r.ally={...r.hero,hp:5,maxHp:5,cooldown:0};
r=restore(JSON.parse(JSON.stringify(snapshot(r))));
assert(r.ally&&r.mercenary.actor);assert.equal(r.mercenary.actor.hp,r.mercenary.actor.maxHp);
hurtMercenary(r,10000);assert.equal(r.mercenary.actor,null);assert.equal(heroStats(r).attack,before);
assert(!mercHiring(r));tick(r,1/60);assert(!mercHiring(r));
r.phase='shop';assert(mercenaryShopEligible(r));assert(beginMercenaryShopHire(r));assert(mercHiring(r));assert.equal(leaveShop(r),r);
mercenaryAction(r,'roll',()=>.999);mercenaryAction(r,'roll',()=>.999);
assert(r.mercenary.actor);assert.equal(r.mercenary.favors,0);assert(!mercenaryShopEligible(r));r=leaveShop(r);assert.equal(r.phase,'running');
r.phase='lost';finishRun(p,r);assert.equal(p.mercenary.favors,0);
let auto=startRun(987,'knight',p);auto.autoRoll=true;auto=simulateOffline(auto,2).run;assert(!mercHiring(auto));
const tiny=readProfile();tiny.gambler={phase:'claim',rules:2,prize:'gold',wager:10,streak:2,perfect:0};claimGamble(tiny,catalog);assert.equal(tiny.mercenary.favors,0);
tiny.gambler={phase:'claim',rules:2,prize:'gold',wager:10,streak:3,perfect:0};claimGamble(tiny,catalog);assert.equal(tiny.mercenary.favors,1);
console.log('Mercenary contract, tokens, gear protection, aura, death, shop, save and autoplay passed.');

const exact=startRun(456,'knight',readProfile({gold:100,mercenary:{enabled:true,favors:1}}));exact.autoRoll=false;
let faces=0;for(let n=0;n<3;n++)mercenaryAction(exact,'roll',()=>faces++%2===0?0:.99);
assert(exact.mercenary.actor);assert.equal(exact.mercenary.hire.playerTotal,21);assert.equal(exact.mercenary.hire.dealerTotal,0);assert.equal(exact.mercenary.favors,1);assert.equal(faces,6);
console.log('Exact 21 hires Nathan immediately without spending token or rolling dealer dice.');

function dice(...faces){let i=0;return ()=>(faces[i++%faces.length]-.5)/6}
const tied=newHire();playHire(tied,'roll',dice(6,6));playHire(tied,'roll',dice(2,3));
playHire(tied,'stand',dice(6,6,2,3,6,6));
assert.equal(tied.playerTotal,17);assert.equal(tied.dealerTotal,29);assert.equal(tied.outcome,'Win');
const lostTie=newHire();playHire(lostTie,'roll',dice(4,3));playHire(lostTie,'stand',dice(4,3,2,2));
assert.equal(lostTie.dealerTotal,11);assert.equal(lostTie.outcome,'Loss');
// Same seeded autoplay strategy, 100k hands; fair two-dice rolls and no ties.
let state=137,wins=0;
const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
for(let i=0;i<100000;i++){
  const hand=newHire();
  while(hand.active)playHire(hand,hand.playerTotal<16?'roll':'stand',random);
  assert.notEqual(hand.outcome,'Push');
  if(hand.outcome==='Win')wins++;
}
assert(wins>47500&&wins<50500);
console.log('No ties: 100k autoplay hands, '+(wins/1000).toFixed(2)+'% player victories.');

const empty=readProfile({gold:100,mercenary:{enabled:true}});
let replay=startRun(987,'knight',empty,1,null,true);replay.autoRoll=true;
assert(!mercHiring(replay));assert.equal(replay.mercenary.actor,null);
tick(replay,1/60);assert.equal(replay.mercenary.actor,null);
replay.phase='shop';assert(mercenaryShopEligible(replay));
assert(beginMercenaryShopHire(replay));mercenaryAction(replay,'skip');assert(!mercenaryShopEligible(replay));
assert(!beginMercenaryShopHire(replay));assert.equal(leaveShop(replay).phase,'running');
const tokenReplay=startRun(987,'knight',readProfile({gold:100,mercenary:{enabled:true,favors:1}}),1,null,true);
assert(mercHiring(tokenReplay));tokenReplay.autoRoll=true;tick(tokenReplay,1/60);
assert(tokenReplay.mercenary.actor);
console.log('Auto replay skips entry contract without token; shop permits a single attempt; token replay hires.');

// Entry fees are charged once, survive reload, and are not charged on skip.
const wallet=readProfile({gold:25,mercenary:{enabled:true,favors:1}});
let paid=startRun(234,'knight',wallet);paid.autoRoll=false;
assert.equal(mercenaryGold(paid),25);mercenaryAction(paid,'roll',dice(1,6));bank(wallet,paid);
assert.equal(wallet.gold,15);assert.equal(mercenaryGold(paid),15);
paid=restore(JSON.parse(JSON.stringify(snapshot(paid))));
mercenaryAction(paid,'roll',dice(1,6));bank(wallet,paid);bank(wallet,paid);
assert.equal(wallet.gold,15);mercenaryAction(paid,'roll',dice(1,6));assert(paid.mercenary.actor);
hurtMercenary(paid,10000);paid.phase='shop';beginMercenaryShopHire(paid);mercenaryAction(paid,'skip');bank(wallet,paid);assert.equal(wallet.gold,15);
assert(!mercHiring(startRun(123,'knight',readProfile({gold:9,mercenary:{enabled:true,favors:1}}))));
const interactive=newHire();playHire(interactive,'roll',dice(6,6),true);playHire(interactive,'stand',dice(6,6),true);
assert.equal(interactive.turn,'dealer');assert.equal(interactive.dealerTotal,0);playHire(interactive,'dealer',dice(6,6),true);assert(interactive.active);
playHire(interactive,'dealer',dice(6,6),true);assert.equal(interactive.outcome,'Win');
console.log('Paid hire, no double debit, free skip, insufficient funds, and interactive dealer rolls passed.');
// Every aura persists, health boost is removed on death, and a stranded Nathan keeps his HP.
for(const kind of ['attack','health','defense','slow','poison','damage']){
 const q=readProfile({gold:100,mercenary:{enabled:true,aura:kind}});
 assert.equal(q.mercenary.aura,kind);
 let x=startRun(671,'knight',q);const max=x.maxHp;
 for(let i=0;i<3;i++)mercenaryAction(x,'roll',dice(1,6));
 assert(x.mercenary.actor);assert.equal(x.mercenary.aura,kind);
 if(kind==='health')assert.equal(x.maxHp,max+Math.round(max*.1));
 x.mercenary.actor.hp-=2;let hp=x.mercenary.actor.hp;
 Object.assign(x.mercenary.actor,{x:0,y:0});
 x=restore(JSON.parse(JSON.stringify(snapshot(x))));
 assert.equal(x.mercenary.actor.hp,hp);
 assert(Math.hypot(x.hero.x-x.mercenary.actor.x,x.hero.y-x.mercenary.actor.y)<2);
 // Actual generated floors: Nathan stays on a walkable tile and within the party's leash.
 for(let i=0;i<1800&&x.phase==='running'&&x.mercenary.actor;i++){
   x=tick(x,1/60,()=>.9);
   const a=x.mercenary.actor;
   if(a){assert(x.map[Math.floor(a.y)*SIZE+Math.floor(a.x)]);assert(Math.hypot(a.x-x.hero.x,a.y-x.hero.y)<6.5);}
 }
 if(x.mercenary.actor){hurtMercenary(x,10000);assert.equal(x.mercenary.actor,null);}
 assert(x.enemies.every(e=>!e.mercAura));
 if(kind==='health')assert.equal(x.maxHp,max);
}
console.log('Six aura choices, health cleanup, stranded save recovery, and actual floor navigation passed.');

// Hostile auras actually affect only nearby enemies while Nathan is alive.
for(const kind of ['slow','poison','damage']){
 let a=startRun(901,'knight',readProfile({gold:30,mercenary:{enabled:true,aura:kind}}));
 for(let i=0;i<3;i++)mercenaryAction(a,'roll',dice(1,6));
 const h=a.hero,merc=a.mercenary.actor;
 const foe={...a.enemies.find(e=>e.kind!=='boss'),x:h.x+.1,y:h.y+.1,hp:100,maxHp:100,seated:false,rising:0,sentry:false,cooldown:99};
 const remote={...foe,x:0,y:0};a.enemies=[foe,remote];merc.cooldown=99;a.cooldown=99;
 a=tick(a,1/60,()=>.99);
 assert.equal(foe.mercAura,kind);assert.equal(remote.mercAura,undefined);
 assert.equal(foe.hp,kind==='slow'?100:kind==='poison'?99:98);
 hurtMercenary(a,10000);assert.equal(foe.mercAura,undefined);
}
console.log('Hostile auras mark only nearby targets, apply damage, and clear when Nathan falls.');

// Nightmare scaling leaves the opening region alone, tracks depth, and preserves wounds.
const baseGear={health:30,attack:20,defense:30};
for(let floor=1;floor<=12;floor++){
 const old={hp:Math.round(22+floor*.45+Math.min(45,baseGear.health*.65)),attack:Math.round(3+Math.min(5,floor*.07+baseGear.attack*.45)),armor:Math.min(.35,baseGear.defense/125)};
 assert.deepEqual(mercenaryStats(floor,baseGear),old);
}
assert(mercenaryStats(121,baseGear).hp>mercenaryStats(61,baseGear).hp*1.5);
assert(mercenaryStats(121,baseGear).attack>mercenaryStats(61,baseGear).attack*1.5);
assert(Math.abs(mercenaryAuraRates(121).attack-.22)<1e-9);
assert(Math.abs(mercenaryAuraRates(121).health-.35)<1e-9);
assert(Math.abs(mercenaryAuraRates(121).defense-.30)<1e-9);
let scaled=startRun(891,'knight',readProfile({gold:100,mercenary:{enabled:true,aura:'health'}}),61);
const noAuraMax=scaled.maxHp;
for(let i=0;i<3;i++)mercenaryAction(scaled,'roll',dice(1,6));
assert.equal(scaled.maxHp,noAuraMax+Math.round(noAuraMax*mercenaryAuraRates(61).health));
const previous=scaled.mercenary.actor.maxHp;
scaled.mercenary.actor.hp=Math.round(previous*.4);
let savedScale=snapshot(scaled);
// An old under-scaled actor is upgraded without erasing its wounds.
savedScale.mercenary.actor={...savedScale.mercenary.actor,hp:20,maxHp:50,attack:8};
scaled=restore(JSON.parse(JSON.stringify(savedScale)));
assert.equal(scaled.mercenary.actor.maxHp,previous);assert.equal(scaled.mercenary.actor.hp,Math.round(previous*.4));
scaled.phase='shop';scaled=leaveShop(scaled);
assert.equal(scaled.floor,62);assert(scaled.mercenary.actor.maxHp>previous);
assert(scaled.mercenary.actor.hp/scaled.mercenary.actor.maxHp>.55);assert(scaled.mercenary.actor.hp<scaled.mercenary.actor.maxHp);
hurtMercenary(scaled,100000);assert.equal(scaled.maxHp,noAuraMax);
console.log('Nightmare scaling, opening balance, wounded save migration, workshop recovery and health aura cleanup passed.');

// The longer lead is measured along the walkable route, not through walls.
const lead=startRun(671,'knight',readProfile({gold:100,mercenary:{enabled:true}}));
for(let i=0;i<3;i++)mercenaryAction(lead,'roll',dice(1,6));
const room=lead.rooms.find(r=>r.width>=6&&r.height>=4);
Object.assign(lead.hero,{x:room.left+1.5,y:room.top+1.5,approach:null});
lead.path=[{x:lead.hero.x+3,y:lead.hero.y}];
Object.assign(lead.mercenary.actor,{x:0,y:0});
recoverMercenary(lead);
assert(Math.abs(lead.mercenary.actor.x-lead.hero.x-2.1)<1e-8);
assert.equal(lead.mercenary.actor.y,lead.hero.y);
assert(lead.map[Math.floor(lead.mercenary.actor.y)*SIZE+Math.floor(lead.mercenary.actor.x)]);
console.log('Nathan recovers to the longer 2.1-tile forward lead.');
