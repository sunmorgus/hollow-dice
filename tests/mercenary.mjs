import assert from 'node:assert/strict';
import {readProfile,catalog,canSalvage,finishRun} from '../dist/armory.mjs';
import {startRun,tick,mercHiring,mercenaryAction,hurtMercenary,heroStats,leaveShop,beginMercenaryShopHire,mercenaryShopEligible,snapshot,restore,simulateOffline} from '../dist/game.mjs';
import {mercenaryConfig,reserveMercenaryFavors,newHire,playHire} from '../dist/mercenary.mjs';
import {claimGamble} from '../dist/gambler.mjs';
const epic=Object.values(catalog).find(i=>i.tier===3&&i.slot==='Weapon');
const legendary=Object.values(catalog).find(i=>i.tier===4&&i.slot==='Armor');
const p=readProfile({owned:[epic.id,legendary.id],mercenary:{enabled:true,loadout:{Weapon:epic.id,Armor:legendary.id},favors:1}});
assert.equal(p.mercenary.loadout.Weapon,epic.id);
assert.equal(p.mercenary.loadout.Armor,undefined);
assert.equal(canSalvage(p,epic.id),false);
assert.equal(mercenaryConfig({aura:'health'},catalog).aura,'attack');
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

const exact=startRun(456,'knight',readProfile({mercenary:{enabled:true,favors:1}}));exact.autoRoll=false;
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

const empty=readProfile({mercenary:{enabled:true}});
let replay=startRun(987,'knight',empty,1,null,true);replay.autoRoll=true;
assert(!mercHiring(replay));assert.equal(replay.mercenary.actor,null);
tick(replay,1/60);assert.equal(replay.mercenary.actor,null);
replay.phase='shop';assert(mercenaryShopEligible(replay));
assert(beginMercenaryShopHire(replay));mercenaryAction(replay,'skip');assert(!mercenaryShopEligible(replay));
assert(!beginMercenaryShopHire(replay));assert.equal(leaveShop(replay).phase,'running');
const tokenReplay=startRun(987,'knight',readProfile({mercenary:{enabled:true,favors:1}}),1,null,true);
assert(mercHiring(tokenReplay));tokenReplay.autoRoll=true;tick(tokenReplay,1/60);
assert(tokenReplay.mercenary.actor);
console.log('Auto replay skips entry contract without token; shop permits a single attempt; token replay hires.');
