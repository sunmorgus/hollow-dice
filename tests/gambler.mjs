import assert from 'node:assert/strict';
import {readProfile,catalog,salvageValue} from '../dist/armory.mjs';
import {startGamble,gamblerRoll,gamblerStand,gamblerDealerRoll,claimGamble,continueGamble,GAMBLER_PRIZES,MAX_STREAK} from '../dist/gambler.mjs';
function rng(seed){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
function draw(...faces){let i=0;return ()=>(faces[i++ % faces.length]-.5)/6}
function win(p){for(let i=0;i<3;i++)gamblerRoll(p,draw(1,6));assert.equal(p.gambler.playerTotal,21);assert.equal(p.gambler.turn,'dealer');while(p.gambler.phase==='active')gamblerDealerRoll(p,draw(6,6));assert.equal(p.gambler.phase,'claim')}
let p=readProfile({gold:100,lastClass:'knight'});
startGamble(p,10);assert.equal(p.gold,90);assert.equal(p.gambler.playerTotal,0);assert.equal(p.gambler.dealerTotal,0);
gamblerStand(p);assert.equal(p.gambler.turn,'player');
win(p);assert.equal(p.gold,90);assert.equal(p.gambler.streak,1);assert.equal(p.gambler.perfect,1);
assert.deepEqual(readProfile(p).gambler,p.gambler);
startGamble(p,10);assert.equal(p.gold,90);
continueGamble(p);assert.equal(p.gold,90);assert.equal(p.gambler.playerTotal,0);win(p);
claimGamble(p,catalog);assert.equal(p.gold,120);assert.equal(p.scrap,2);assert.equal(p.gambler.phase,'settled');
const claimed=structuredClone(p);claimGamble(p,catalog);assert.deepEqual(p,claimed);
assert.deepEqual(readProfile(p).gambler,p.gambler);
p=readProfile({gold:100});startGamble(p,25,Math.random,'forge');win(p);continueGamble(p);
gamblerRoll(p,draw(6,6));gamblerRoll(p,draw(6,6));assert.equal(p.gambler.outcome,'Bust');assert.equal(p.gambler.streak,0);claimGamble(p,catalog);assert.equal(p.scrap,0);assert.equal(p.gold,75);
p=readProfile({gold:100});startGamble(p,10);gamblerRoll(p,draw(4,3));gamblerStand(p);gamblerDealerRoll(p,draw(4,3));assert.equal(p.gambler.outcome,'Push');assert.equal(p.gold,100);
startGamble(p,10);win(p);continueGamble(p);gamblerRoll(p,draw(4,3));gamblerStand(p);gamblerDealerRoll(p,draw(4,3));assert.equal(p.gambler.phase,'claim');assert.equal(p.gambler.streak,1);assert.equal(p.gold,90);
for(const prize of ['forge','potion','gear','treasure']){
  p=readProfile({gold:1000,lastClass:'druid'});
  startGamble(p,GAMBLER_PRIZES[prize].cost,Math.random,prize,'druid');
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
p=readProfile({gold:100});startGamble(p,10);gamblerRoll(p,draw(1,6));assert.deepEqual(p.gambler.playerDice,[[1,6]]);
const malformed=structuredClone(p);malformed.gambler.playerDice[0]=[6,6];assert.equal(readProfile(malformed).gambler.playerDice[0],null);
console.log('Turn sequence, exact 21, legacy, ties, streak cap, claim-once, prize pools and reload passed');

// Independent random stream, fixed strategy, earned gold only. Claim each first win.
const random=rng(137);p=readProfile({gold:10000000});const initial=p.gold,rounds=100000;
let wins=0,ties=0;
for(let i=0;i<rounds;i++){
  startGamble(p,10,random);
  while(p.gambler.phase==='active'&&p.gambler.turn==='player'&&p.gambler.playerTotal<16)gamblerRoll(p,random);
  if(p.gambler.phase==='active'&&p.gambler.turn==='player')gamblerStand(p,random);
  while(p.gambler.phase==='active')gamblerDealerRoll(p,random);
  if(p.gambler.phase==='claim'){wins++;claimGamble(p,catalog,random)}
  else if(p.gambler.outcome==='Push')ties++;
}
const mean=(p.gold-initial)/rounds;
assert(mean<0&&mean>-.2*10);
console.log(`100k rounds: win ${(wins/rounds*100).toFixed(2)}%, ties ${(ties/rounds*100).toFixed(2)}%, mean ${mean.toFixed(3)}g per 10g entry`);
