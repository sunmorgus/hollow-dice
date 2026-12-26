import assert from 'node:assert/strict';
import {readProfile,catalog,salvageValue} from '../dist/armory.mjs';
import {startGamble,gamblerRoll,gamblerStand,gamblerDealerRoll,claimGamble,continueGamble,GAMBLER_PRIZES,MAX_STREAK,MERC_STREAK} from '../dist/gambler.mjs';
function rng(seed){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
function draw(...faces){let i=0;return ()=>(faces[i++ % faces.length]-.5)/6}
function oldStart(p,stake,random=Math.random,prize='gold',owner=p.lastClass||'knight'){
  if(['active','claim'].includes(p.gambler.phase))return;
  p.gold-=stake;p.gambler={phase:'active',roundId:p.gambler.roundId+1,wager:stake,rules:2,prize,owner,streak:0,perfect:0,turn:'player',playerTotal:0,dealerTotal:0,playerRolls:[],dealerRolls:[],playerDice:[],dealerDice:[],outcome:'',payout:0,rewardText:''};
}
function win(p){for(let i=0;i<3;i++)gamblerRoll(p,draw(1,6));assert.equal(p.gambler.playerTotal,21);assert.equal(p.gambler.phase,'claim');assert.equal(p.gambler.outcome,'Win');assert.equal(p.gambler.dealerTotal,0);assert.deepEqual(p.gambler.dealerDice,[])}
let p=readProfile({gold:100,lastClass:'knight'});
oldStart(p,10);assert.equal(p.gold,90);assert.equal(p.gambler.playerTotal,0);assert.equal(p.gambler.dealerTotal,0);
gamblerStand(p);assert.equal(p.gambler.turn,'player');
win(p);assert.equal(p.gold,90);assert.equal(p.gambler.streak,1);assert.equal(p.gambler.perfect,1);
assert.deepEqual(readProfile(p).gambler,p.gambler);
oldStart(p,10);assert.equal(p.gold,90);
continueGamble(p);assert.equal(p.gold,90);assert.equal(p.gambler.playerTotal,0);win(p);
claimGamble(p,catalog);assert.equal(p.gold,120);assert.equal(p.scrap,2);assert.equal(p.gambler.phase,'settled');
const claimed=structuredClone(p);claimGamble(p,catalog);assert.deepEqual(p,claimed);
assert.deepEqual(readProfile(p).gambler,p.gambler);
p=readProfile({gold:100});oldStart(p,25,Math.random,'forge');win(p);continueGamble(p);
gamblerRoll(p,draw(6,6));gamblerRoll(p,draw(6,6));assert.equal(p.gambler.outcome,'Bust');assert.equal(p.gambler.streak,0);claimGamble(p,catalog);assert.equal(p.scrap,0);assert.equal(p.gold,75);
p=readProfile({gold:100});startGamble(p,10);gamblerRoll(p,draw(4,3));gamblerStand(p);gamblerDealerRoll(p,draw(4,3));
assert.equal(p.gambler.phase,'active');assert.equal(p.gambler.turn,'dealer');assert.equal(p.gambler.dealerTotal,7);
gamblerDealerRoll(p,draw(6,6));assert.equal(p.gambler.outcome,'Dealer wins');assert.equal(p.gold,90);
// At 17, a matched score forces another roll and can turn into a player win.
continueGamble(p);gamblerRoll(p,draw(6,6));gamblerRoll(p,draw(2,3));gamblerStand(p);
gamblerDealerRoll(p,draw(6,6));gamblerDealerRoll(p,draw(2,3));
assert.equal(p.gambler.dealerTotal,17);assert.equal(p.gambler.phase,'active');
p=readProfile(p);gamblerDealerRoll(p,draw(6,6));assert.equal(p.gambler.outcome,'Dealer bust');assert.equal(p.gambler.streak,1);assert.equal(p.gold,90);
for(const prize of ['forge','potion','gear','treasure']){
  p=readProfile({gold:1000,lastClass:'druid'});
  oldStart(p,GAMBLER_PRIZES[prize].cost,Math.random,prize,'druid');
  for(let i=0;i<MAX_STREAK;i++){win(p);if(i<MAX_STREAK-1)continueGamble(p)}
  assert.equal(p.gambler.streak,MAX_STREAK);continueGamble(p);assert.equal(p.gambler.phase,'claim');
  claimGamble(p,catalog,()=>.1);
  assert.equal(p.gold,1000-GAMBLER_PRIZES[prize].cost);
  assert.equal(p.scrap,5+(prize==='forge'?15:0));
  assert.deepEqual(readProfile(p).gambler,p.gambler);
  if(prize==='potion')assert.equal(p.potions.mend,5);
  if(prize==='gear'||prize==='treasure'){
    assert(Object.keys(p.copies).every(id=>!catalog[id].owner||catalog[id].owner==='druid'));
    assert(Object.keys(p.copies).every(id=>catalog[id].tier<4));
    assert.equal(Object.values(p.copies).reduce((a,b)=>a+b,0),prize==='treasure'?6:5);
    assert.equal(p.owned.filter(id=>catalog[id].gamblerExclusive).length,prize==='treasure'?1:0);
  }
}
// Old rounds retain their initial dealer pair and original immediate 17+ settlement.
p=readProfile({gold:90,gambler:{phase:'active',roundId:1,wager:10,playerRolls:[7,6],dealerRolls:[4],playerTotal:13,dealerTotal:4}});
assert.deepEqual(p.gambler.playerDice,[null,null]);gamblerStand(p,draw(6,6));assert.equal(p.gambler.phase,'settled');
p=readProfile({gold:100});oldStart(p,10);gamblerRoll(p,draw(1,6));assert.deepEqual(p.gambler.playerDice,[[1,6]]);
const malformed=structuredClone(p);malformed.gambler.playerDice[0]=[6,6];assert.equal(readProfile(malformed).gambler.playerDice[0],null);
console.log('Turn sequence, exact 21, legacy, ties, streak cap, claim-once, prize pools and reload passed');

// New games are token only; no resource payout, even on perfect 21.
p=readProfile({gold:100,lastClass:'knight'});
for(const prize of ['gold','forge','potion','gear','treasure']){
  startGamble(p, GAMBLER_PRIZES[prize].cost,Math.random,prize);assert.equal(p.gambler.phase,'ready');assert.equal(p.gold,100);
}
startGamble(p,10);assert.equal(p.gambler.prize,'mercenary');assert.equal(p.gold,90);
for(let n=1;n<=MERC_STREAK;n++){
  win(p);assert.equal(p.gambler.streak,n);
  if(n<MERC_STREAK){claimGamble(p,catalog);assert.equal(p.gambler.phase,'claim');assert.equal(p.mercenary.favors,0);continueGamble(p);}
}
claimGamble(p,catalog);assert.equal(p.mercenary.favors,1);assert.equal(p.gold,90);assert.equal(p.scrap,0);assert.deepEqual(p.owned,[]);
const bank=structuredClone(p);claimGamble(p,catalog);startGamble(p,10);assert.deepEqual(p,bank);
console.log('Token-only games, best of three, no other prizes, existing token cap and replay protection passed.');

// An older save already at 21 also wins without consuming dealer randomness.
p=readProfile({gold:100,lastClass:'knight'});startGamble(p,10);
Object.assign(p.gambler,{playerTotal:21,playerRolls:[7,7,7],playerDice:[[1,6],[1,6],[1,6]],turn:'dealer'});
p=readProfile(p);
gamblerDealerRoll(p,()=>{throw Error('dealer must not roll at exact 21')});
assert.equal(p.gambler.phase,'claim');assert.equal(p.gambler.streak,1);assert.equal(p.gambler.dealerTotal,0);
gamblerDealerRoll(p,()=>{throw Error('settled')});assert.equal(p.gambler.streak,1);
console.log('Perfect 21 is always an immediate victory, including restored rounds.');

// Best of three: one loss is allowed, two losses end the match, and the entry is paid once.
p=readProfile({gold:100});startGamble(p,10);
const lose=p=>{gamblerRoll(p,draw(6,6));gamblerRoll(p,draw(6,6));};
lose(p);assert.equal(p.gambler.phase,'claim');assert.equal(p.gambler.losses,1);
assert.equal(p.gambler.streak,0);claimGamble(p,catalog);assert.equal(p.mercenary.favors,0);
p=readProfile(p);continueGamble(p);win(p);continueGamble(p);win(p);
assert.equal(p.gambler.losses,1);assert.equal(p.gambler.streak,2);
claimGamble(p,catalog);assert.equal(p.mercenary.favors,1);assert.equal(p.gold,90);
p=readProfile({gold:100});startGamble(p,10);win(p);continueGamble(p);lose(p);continueGamble(p);lose(p);
assert.equal(p.gambler.phase,'settled');assert.equal(p.gambler.losses,2);assert.equal(p.mercenary.favors,0);
continueGamble(p);claimGamble(p,catalog);assert.equal(p.gambler.phase,'settled');assert.equal(p.gold,90);
console.log('Best-of-three: LWW earns token, WLL ends match, saves preserve score.');
