import {rollTwoDice} from './gambler.mjs?v=195';

export const MERC_AURAS={attack:'War Cry · +5% attack',health:'Vitality · +10% max HP',defense:'Resolve · 10% damage reduction',slow:'Chill · 15% enemy movement slow',poison:'Venom · 1 damage/sec to 2 nearby foes',damage:'Ember · 2 damage every 3s to 3 nearby foes'};
export const MERC_FAVOR_CAP=1;
export const MERC_HIRE_COST=10;
export const MERC_AURA_RADIUS=3.5;
export function mercenaryConfig(saved,catalog,owned=[],copies={}){
  const loadout={};
  for(const slot of ['Weapon','Armor','Helm','Ring','Secondary']){
    const id=saved?.loadout?.[slot],item=catalog[id];
    if(item?.slot===slot&&item.tier<=3&&owned.includes(id)&&Object.values(loadout).filter(v=>v===id).length<(copies[id]??1)) loadout[slot]=id;
  }
  return {enabled:saved?.enabled===true,aura:Object.hasOwn(MERC_AURAS,saved?.aura)?saved.aura:'attack',loadout,
    favors:Math.min(MERC_FAVOR_CAP,Math.max(0,Number.isSafeInteger(saved?.favors)?saved.favors:0))};
}
// Keep the opening campaign intact; power grows with the deeper regions.
export function mercenaryProgress(floor){
  const depth=Math.max(0,floor-12);
  return {depth,normal:Math.min(1,depth/48),nightmare:Math.min(1,Math.max(0,floor-60)/60)};
}
export function mercenaryStats(floor,bonus={}){
  const {depth,normal,nightmare}=mercenaryProgress(floor);
  return {
    hp:Math.round(22+floor*.45+Math.min(45,(bonus.health??0)*.65)+depth*3),
    attack:Math.round(3+Math.min(5,floor*.07+(bonus.attack??0)*.45)+depth*.55+normal*(bonus.attack??0)*.18),
    armor:Math.min(.62,Math.min(.35,(bonus.defense??0)/125)+normal*.12+nightmare*.15)
  };
}
export function mercenaryAuraRates(floor){
  const {depth,normal,nightmare}=mercenaryProgress(floor);
  return {attack:.05+normal*.10+nightmare*.07,health:.10+normal*.12+nightmare*.13,defense:.10+normal*.10+nightmare*.10,
    slow:.15+normal*.10+nightmare*.10,poison:1+Math.floor(depth*.055),damage:2+Math.floor(depth*.15),
    recovery:normal*.18+nightmare*.07};
}
export function mercenaryAuraDescription(aura,floor=1){
  const r=mercenaryAuraRates(floor),pct=n=>Math.round(n*100)+'%';
  return {attack:'War Cry · +'+pct(r.attack)+' attack',health:'Vitality · +'+pct(r.health)+' max HP',
    defense:'Resolve · '+pct(r.defense)+' damage reduction',slow:'Chill · '+pct(r.slow)+' enemy movement slow',
    poison:'Venom · '+r.poison+' damage/sec to 2 nearby foes',damage:'Ember · '+r.damage+' damage every 3s to 3 nearby foes'}[aura];
}
export function newHire(){return {active:true,playerTotal:0,dealerTotal:0,playerDice:[],dealerDice:[],outcome:'',turn:'player',paid:false};}
export function playHire(hand,action,random=Math.random,manual=false){
  if(!hand.active)return hand;
  const add=side=>{const {dice,sum}=rollTwoDice(random);hand[side+'Dice'].push(dice);hand[side+'Total']+=sum;};
  if(action==='skip'){hand.active=false;hand.outcome='Skipped';return hand;}
  if(action==='dealer'&&hand.turn==='dealer'){
    if(hand.dealerTotal<=hand.playerTotal)add('dealer');
    if(hand.dealerTotal>hand.playerTotal){hand.active=false;hand.outcome=hand.dealerTotal>21?'Win':'Loss';}
    return hand;
  }
  if(hand.turn==='dealer')return hand;
  if(action==='roll'){
    add('player');
    if(hand.playerTotal>21){hand.active=false;hand.outcome='Bust';return hand;}
    if(hand.playerTotal<21)return hand;
  }else if(action!=='stand'||!hand.playerTotal)return hand;
  if(hand.playerTotal===21){hand.active=false;hand.outcome='Win';return hand;}
  if(manual){hand.turn='dealer';return hand;}
  while(hand.dealerTotal<=hand.playerTotal)add('dealer');
  hand.active=false;
  hand.outcome=hand.dealerTotal>21?'Win':'Loss';
  return hand;
}
export function reserveMercenaryFavors(profile,run){
  if(!run.mercenary||!profile.mercenary)return;
  run.mercenary.favors=profile.mercenary.favors;profile.mercenary.favors=0;run.mercenary.reserved=true;
}
export function refundMercenaryFavors(profile,run){
  if(!run.mercenary?.reserved||!profile.mercenary)return;
  profile.mercenary.favors=Math.min(MERC_FAVOR_CAP,profile.mercenary.favors+run.mercenary.favors);
  run.mercenary.reserved=false;
}
