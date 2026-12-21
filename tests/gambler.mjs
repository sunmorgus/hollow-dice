import assert from 'node:assert/strict';
import {readProfile} from '../dist/armory.mjs';
import {GAMBLER_STAND_AT,startGamble,gamblerRoll,gamblerStand} from '../dist/gambler.mjs';

function rng(seed) {
  let value=seed>>>0;
  return ()=>{
    value=(Math.imul(value,1664525)+1013904223>>>0);
    return value/4294967296;
  };
}

const profile=readProfile({gold:100});
let state=startGamble(profile,25,rng(15));
assert.equal(profile.gold,75);
assert.equal(state.phase==='active'||state.phase==='settled',true);
const wagered=profile.gold;
while (profile.gambler.phase==='active') state=gamblerRoll(profile,rng(profile.gambler.roundId+state.playerTotal));
assert.equal(profile.gambler.phase,'settled');
const settled=structuredClone(profile.gambler);
assert.equal(profile.gambler.payout,profile.gambler.phase==='settled'?profile.gambler.payout:0);
gamblerStand(profile,rng(99));
gamblerRoll(profile,rng(99));
assert.deepEqual(profile.gambler,settled);
assert.equal(profile.gold,wagered+settled.payout);
assert(profile.gold>=0);

const reload=readProfile({gold:75,gambler:settled});
assert.equal(reload.gambler.phase,'settled');
assert.deepEqual(reload.gambler,settled);

// Compare the fixed rules with normal camp/shop economics.
const stake=10;
const rounds=100000;
let returned=0;
for(let i=0;i<rounds;i++){
  const p=readProfile({gold:100});
  let s=startGamble(p,stake,rng(i+101));
  if(s.phase==='active'){
    while(s.phase==='active'&&s.playerTotal<GAMBLER_STAND_AT) s=gamblerRoll(p,rng(i*19+s.playerTotal));
    if(s.phase==='active') s=gamblerStand(p,rng(i*29+s.dealerTotal));
  }
  returned+=s.phase==='settled'?s.payout:0;
}
const expected=(returned-rounds*stake)/rounds;
assert(Number.isFinite(expected));
assert(expected>-stake && expected<stake);
assert.equal(GAMBLER_STAND_AT,17);
console.log(`Gambler tent simulation passed (${rounds} rounds, mean profit ${expected.toFixed(3)}g per 10g wager)`);

// New rounds retain actual faces, and historical sum-only rounds do not invent faces.
const facesProfile=readProfile({gold:100});
let i=0;
const draws=[0,.99,.2,.5,.1,.7];
const faceState=startGamble(facesProfile,10,()=>draws[i++]);
assert.deepEqual(faceState.playerDice,[[1,6]]);
assert.deepEqual(faceState.dealerDice,[[2,4]]);
const afterRoll=gamblerRoll(facesProfile,()=>draws[i++]);
assert.deepEqual(afterRoll.playerDice,[[1,6],[1,5]]);
assert.deepEqual(afterRoll.playerRolls,[7,6]);
assert.deepEqual(readProfile(facesProfile).gambler,afterRoll);
const legacy=structuredClone(facesProfile);
delete legacy.gambler.playerDice;delete legacy.gambler.dealerDice;
assert.deepEqual(readProfile(legacy).gambler.playerDice,[null,null]);
const malformed=structuredClone(facesProfile);
malformed.gambler.playerDice[0]=[6,6];
assert.equal(readProfile(malformed).gambler.playerDice[0],null);
console.log('Exact face persistence and legacy roll-sum migration passed');
