export const GAMBLER_STAKES=[10,25,50];
export const GAMBLER_STAND_AT=17; // grandfathered rounds
export const MAX_STREAK=5;
export const MERC_STREAK=2;
export const GAMBLER_PRIZES={
  mercenary:{name:'Hiring token',cost:10,description:'Win 2 of up to 3 rounds for one hiring token.'},
  gold:{name:'Gold Purse',cost:10,description:'Return your stake + 1× stake per win.'},
  forge:{name:'Forge Cache',cost:25,description:'3 scrap per win.'},
  potion:{name:'Alchemist’s Satchel',cost:60,description:'1 random potion + 1 Moonmint per win.'},
  gear:{name:'Adventurer’s Chest',cost:75,description:'1 item per win: 70% Uncommon, 30% Rare.'},
  treasure:{name:'Treasure Chest',cost:150,description:'1 item per win: 80% Rare, 20% Epic. Five wins also earn exclusive gear.'}
};
const owners=['knight','amazon','barbarian','necromancer','druid'];
const count=n=>Number.isSafeInteger(n)&&n>=0;
function safeRandom(random) {
  const value=random();
  return Number.isFinite(value) ? Math.min(.999999999,Math.max(0,value)) : 0;
}
export function rollTwoDice(random=Math.random) {
  const first=1+Math.floor(safeRandom(random)*6);
  const second=1+Math.floor(safeRandom(random)*6);
  return {dice:[first,second],sum:first+second};
}
export function normalizeGamblerDice(rolls,pairs) {
  return rolls.map((sum,i)=>{
    const pair=pairs?.[i];
    return Array.isArray(pair)&&pair.length===2&&pair.every(n=>Number.isInteger(n)&&n>=1&&n<=6)&&pair[0]+pair[1]===sum ? [...pair] : null;
  });
}
export function defaultGambler(saved) {
  const s=saved?.gambler;
  const rolls=k=>Array.isArray(s?.[k])?s[k].filter(Number.isSafeInteger):[];
  const state={phase:['active','settled'].includes(s?.phase)?s.phase:'ready',roundId:count(s?.roundId)?s.roundId:0,
    wager:count(s?.wager)?s.wager:0,playerRolls:rolls('playerRolls'),dealerRolls:rolls('dealerRolls'),
    playerTotal:count(s?.playerTotal)?s.playerTotal:0,dealerTotal:count(s?.dealerTotal)?s.dealerTotal:0,
    outcome:typeof s?.outcome==='string'?s.outcome:'',payout:count(s?.payout)?s.payout:0};
  state.playerDice=normalizeGamblerDice(state.playerRolls,s?.playerDice);
  state.dealerDice=normalizeGamblerDice(state.dealerRolls,s?.dealerDice);
  if(s?.rules===2 && Object.hasOwn(GAMBLER_PRIZES,s.prize) && owners.includes(s.owner)){
    Object.assign(state,{rules:2,prize:s.prize,owner:s.owner,streak:count(s.streak)?Math.min(MAX_STREAK,s.streak):0,
      losses:s.prize==='mercenary'&&count(s.losses)?Math.min(MERC_STREAK,s.losses):0,
      perfect:count(s.perfect)?Math.min(MAX_STREAK,s.perfect):0,turn:s.turn==='dealer'?'dealer':'player',
      phase:['active','settled','claim'].includes(s.phase)?s.phase:'ready',
      rewardText:typeof s.rewardText==='string'?s.rewardText:''});
  }
  return state;
}
function outcome(s){
  if(s.playerTotal>21)return 'Bust';
  if(s.playerTotal===21)return 'Win';
  if(s.dealerTotal>21)return 'Dealer bust';
  return s.playerTotal>s.dealerTotal?'Win':'Dealer wins';
}
function settle(profile,s){
  if(s.phase!=='active')return s;
  const result=outcome(s), won=result==='Win'||result==='Dealer bust';
  let payout=0, phase='settled', streak=s.streak, perfect=s.perfect, losses=s.losses??0;
  if(s.rules!==2){
    payout=won?s.wager*2:0;
  } else if(won){
    streak++; perfect+=Number(s.playerTotal===21); phase='claim';
  } else if(s.prize==='mercenary'){
    losses++; if(losses<MERC_STREAK)phase='claim';
  } else {streak=0;perfect=0}
  profile.gold+=payout;
  return profile.gambler={...s,phase,outcome:result,payout,...(s.rules===2?{streak,perfect,losses}: {})};
}
function blankRound(previous){
  return {...previous,phase:'active',roundId:(previous.roundId??0)+1,turn:'player',playerRolls:[],dealerRolls:[],
    playerDice:[],dealerDice:[],playerTotal:0,dealerTotal:0,outcome:'',payout:0,rewardText:''};
}
export function startGamble(profile,stake,random=Math.random,prize='mercenary',owner=profile.lastClass||'knight'){
  const prev=profile.gambler??defaultGambler(profile), offer=GAMBLER_PRIZES[prize];
  if(prize!=='mercenary'||profile.mercenary?.favors>=1||!owners.includes(owner)||!count(profile.gold)||profile.gold<stake||
      stake!==offer.cost||['active','claim'].includes(prev.phase))return prev;
  profile.gold-=stake;
  return profile.gambler=blankRound({roundId:prev.roundId,wager:stake,rules:2,prize,owner,streak:0,perfect:0,losses:0});
}
export function continueGamble(profile){
  const s=profile.gambler;
  if(s?.phase!=='claim'||s.streak>=(s.prize==='mercenary'?MERC_STREAK:MAX_STREAK)||(s.prize==='mercenary'&&(s.losses??0)>=MERC_STREAK))return s;
  return profile.gambler=blankRound(s);
}
function addRoll(s,side,random){
  const r=rollTwoDice(random);
  return {...s,[side+'Rolls']:[...s[side+'Rolls'],r.sum],[side+'Dice']:[...normalizeGamblerDice(s[side+'Rolls'],s[side+'Dice']),r.dice],
    [side+'Total']:s[side+'Total']+r.sum};
}
export function gamblerRoll(profile,random=Math.random){
  const s=profile.gambler;
  if(s?.phase!=='active'||s.turn==='dealer')return s;
  const a=profile.gambler=addRoll(s,'player',random);
  if(a.playerTotal>=21)return settle(profile,a);
  return a;
}
export function gamblerStand(profile,random=Math.random){
  const s=profile.gambler;
  if(s?.phase!=='active')return s;
  if(s.playerTotal===21)return settle(profile,s);
  if(s.turn==='dealer'||(s.rules===2&&s.playerTotal===0))return s;
  if(s.rules!==2){
    let a=s;
    while(a.dealerTotal<GAMBLER_STAND_AT||a.dealerTotal<=a.playerTotal)a=addRoll(a,'dealer',random);
    return settle(profile,a);
  }
  return profile.gambler={...s,turn:'dealer'};
}
export function gamblerDealerRoll(profile,random=Math.random){
  const s=profile.gambler;
  if(s?.phase!=='active'||s.turn!=='dealer')return s;
  // Resume rounds saved under the previous exact-21 rule without another dealer roll.
  if(s.playerTotal===21)return settle(profile,s);
  const a=profile.gambler=addRoll(s,'dealer',random);
  return a.dealerTotal>a.playerTotal?settle(profile,a):a;
}
// Grant and settle synchronously; the caller persists the entire profile as one save.
export function claimGamble(profile,catalog,random=Math.random){
  const s=profile.gambler;
  if(s?.phase!=='claim'||s.rules!==2)return s;
  const n=s.streak, rewards=[];
  // New contracts award only a token. Old in-flight rounds retain the prize promised when they began.
  if(s.prize==='mercenary'){
    if(n<MERC_STREAK||!profile.mercenary||profile.mercenary.favors>=1)return s;
    profile.mercenary.favors=1;
    return profile.gambler={...s,phase:'settled',outcome:'Claimed',payout:0,rewardText:'Mercenary hiring token'};
  }
  const add=(stock,id,num)=>{stock[id]=(stock[id]??0)+num};
  const pick=a=>a[Math.floor(safeRandom(random)*a.length)];
  let payout=0;
  function item(i){if(!profile.owned.includes(i.id))profile.owned.push(i.id);add(profile.copies,i.id,1);rewards.push(i.name);}
  if(s.prize==='gold'){payout=s.wager*(n+1);profile.gold+=payout;rewards.push(payout+' gold')}
  if(s.prize==='forge'){profile.scrap+=3*n;rewards.push(3*n+' scrap')}
  if(s.prize==='potion'){
    const names={mend:'Mellow Haze',ward:'Amber Ward',munchie:'Munchie Mix'};
    for(let i=0;i<n;i++){const id=pick(Object.keys(names));add(profile.potions,id,1);rewards.push(names[id])}
    add(profile.ingredients,'moonmint',n);rewards.push(n+' Moonmint');
  }
  if(s.prize==='gear'||s.prize==='treasure'){
    const pool=Object.values(catalog).filter(i=>!i.gamblerExclusive&&(!i.owner||i.owner===s.owner));
    for(let i=0;i<n;i++){
      const tier=s.prize==='gear'?(safeRandom(random)<.7?1:2):(safeRandom(random)<.8?2:3);
      item(pick(pool.filter(i=>i.tier===tier)));
    }
    if(s.prize==='treasure'&&n===MAX_STREAK)item(pick(Object.values(catalog).filter(i=>i.gamblerExclusive&&i.tier===3)));
  }
  if(n>=3&&profile.mercenary&&profile.mercenary.favors<1){profile.mercenary.favors++;rewards.push('Mercenary hiring token')}
  if(s.perfect){profile.scrap+=s.perfect;rewards.push(s.perfect+' bonus scrap')}
  return profile.gambler={...s,phase:'settled',outcome:'Claimed',payout,rewardText:rewards.join(' · ')};
}
