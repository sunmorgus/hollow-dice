export const GAMBLER_STAKES=[10,25,50];
export const GAMBLER_STAND_AT=17;

function safeRandom(random) {
  const value=random();
  return Number.isFinite(value) ? Math.min(.999999999,Math.max(0,value)) : 0;
}

export function rollTwoDice(random=Math.random) {
  const first=1+Math.floor(safeRandom(random)*6);
  const second=1+Math.floor(safeRandom(random)*6);
  return {dice:[first,second],sum:first+second};
}

export function defaultGambler(saved) {
  const state=saved?.gambler;
  if (state?.phase==='active' && Number.isSafeInteger(state.wager)
    && state.wager>0 && Array.isArray(state.playerRolls) && Array.isArray(state.dealerRolls)
    && Number.isSafeInteger(state.playerTotal) && Number.isSafeInteger(state.dealerTotal)) {
    return {phase:'active',roundId:Number.isSafeInteger(state.roundId)?state.roundId:1,
      wager:state.wager,playerRolls:state.playerRolls.map(Number),dealerRolls:state.dealerRolls.map(Number),
      playerDice:normalizeGamblerDice(state.playerRolls,state.playerDice),dealerDice:normalizeGamblerDice(state.dealerRolls,state.dealerDice),playerTotal:state.playerTotal,dealerTotal:state.dealerTotal};
  }
  if (state?.phase==='settled' && Number.isSafeInteger(state.wager) && state.wager>0
    && Array.isArray(state.playerRolls) && Array.isArray(state.dealerRolls)
    && typeof state.outcome==='string' && Number.isSafeInteger(state.payout) && state.payout>=0) {
    return {phase:'settled',roundId:Number.isSafeInteger(state.roundId)?state.roundId:1,
      wager:state.wager,playerRolls:state.playerRolls.map(Number),dealerRolls:state.dealerRolls.map(Number),
      playerDice:normalizeGamblerDice(state.playerRolls,state.playerDice),dealerDice:normalizeGamblerDice(state.dealerRolls,state.dealerDice),playerTotal:state.playerTotal,dealerTotal:state.dealerTotal,outcome:state.outcome,payout:state.payout};
  }
  return {phase:'ready',roundId:Number.isSafeInteger(saved?.gambler?.roundId)?saved.gambler.roundId:0,
    wager:0,playerRolls:[],dealerRolls:[],playerDice:[],dealerDice:[],playerTotal:0,dealerTotal:0};
}

export function normalizeGamblerDice(rolls,pairs) {
  return rolls.map((sum,i)=>{
    const pair=pairs?.[i];
    return Array.isArray(pair)&&pair.length===2&&pair.every(n=>Number.isInteger(n)&&n>=1&&n<=6)&&pair[0]+pair[1]===sum ? [...pair] : null;
  });
}
function validStakes(profile,stake) {
  return GAMBLER_STAKES.includes(stake) && Number.isSafeInteger(profile.gold) && profile.gold>=stake;
}

function settle(profile,state,random,forcedOutcome=null) {
  if (state.phase!=='active') return state;
  let outcome=forcedOutcome;
  let payout=0;
  if (!outcome) {
    if (state.playerTotal>21) outcome='Bust';
    else if (state.dealerTotal>21) outcome='Dealer bust';
    else if (state.playerTotal===state.dealerTotal) outcome='Push';
    else if (state.playerTotal>state.dealerTotal) outcome='Win';
    else outcome='Dealer wins';
  }
  if (outcome==='Win' || outcome==='Dealer bust') payout=state.wager*2;
  if (outcome==='Natural blackjack') payout=state.wager*3;
  if (outcome==='Push') payout=state.wager;
  if (outcome==='Natural push') payout=state.wager;
  if (payout>0) profile.gold+=payout;
  const settled={...state,phase:'settled',outcome,payout,
    playerRolls:[...state.playerRolls],dealerRolls:[...state.dealerRolls]};
  profile.gambler=settled;
  return settled;
}

export function startGamble(profile,stake,random=Math.random) {
  if (!validStakes(profile,stake) || profile.gambler?.phase==='active') return profile.gambler ?? defaultGambler(profile);
  profile.gold-=stake;
  const player=rollTwoDice(random);
  const dealer=rollTwoDice(random);
  const state={phase:'active',roundId:(profile.gambler?.roundId??0)+1,wager:stake,
    playerRolls:[player.sum],dealerRolls:[dealer.sum],playerDice:[player.dice],dealerDice:[dealer.dice],
    playerTotal:player.sum,dealerTotal:dealer.sum,outcome:'',payout:0};
  if (state.playerTotal===21 && state.dealerTotal===21) return settle(profile,state,random,'Natural push');
  if (state.playerTotal===21) return settle(profile,state,random,'Natural blackjack');
  if (state.dealerTotal===21) return settle(profile,state,random,'Dealer wins');
  profile.gambler=state;
  return state;
}

export function gamblerRoll(profile,random=Math.random) {
  const state=profile.gambler;
  if (state?.phase!=='active') return state ?? defaultGambler(profile);
  const roll=rollTwoDice(random);
  const active={...state,playerRolls:[...state.playerRolls,roll.sum],playerDice:[...normalizeGamblerDice(state.playerRolls,state.playerDice),roll.dice],playerTotal:state.playerTotal+roll.sum};
  if (active.playerTotal>21) return settle(profile,active,random,'Bust');
  if (active.playerTotal===21) {
    profile.gambler=active;
    return gamblerStand(profile,random);
  }
  profile.gambler=active;
  return active;
}

export function gamblerStand(profile,random=Math.random) {
  const state=profile.gambler;
  if (state?.phase!=='active') return state ?? defaultGambler(profile);
  const active={...state,dealerRolls:[...state.dealerRolls],dealerDice:normalizeGamblerDice(state.dealerRolls,state.dealerDice)};
  while (active.dealerTotal<GAMBLER_STAND_AT && active.dealerTotal<=21) {
    const roll=rollTwoDice(random);
    active.dealerRolls.push(roll.sum);
    active.dealerDice.push(roll.dice);
    active.dealerTotal+=roll.sum;
  }
  return settle(profile,active,random);
}
