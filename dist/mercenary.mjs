import {rollTwoDice} from './gambler.mjs?v=188';

export const MERC_AURAS={attack:'War Cry · +5% attack',health:'Vitality · +10% max HP',defense:'Resolve · 10% damage reduction'};
export const MERC_FAVOR_CAP=1;
export function mercenaryConfig(saved,catalog,owned=[],copies={}){
  const loadout={};
  for(const slot of ['Weapon','Armor','Helm','Ring','Secondary']){
    const id=saved?.loadout?.[slot],item=catalog[id];
    if(item?.slot===slot&&item.tier<=3&&owned.includes(id)&&Object.values(loadout).filter(v=>v===id).length<(copies[id]??1)) loadout[slot]=id;
  }
  return {enabled:saved?.enabled===true,aura:'attack',loadout,
    favors:Math.min(MERC_FAVOR_CAP,Math.max(0,Number.isSafeInteger(saved?.favors)?saved.favors:0))};
}
export function mercenaryStats(floor,bonus={}){
  return {hp:Math.round(22+floor*.45+Math.min(45,(bonus.health??0)*.65)),attack:Math.round(3+Math.min(5,floor*.07+(bonus.attack??0)*.45)),armor:Math.min(.35,(bonus.defense??0)/125)};
}
export function newHire(){return {active:true,playerTotal:0,dealerTotal:0,playerDice:[],dealerDice:[],outcome:''};}
export function playHire(hand,action,random=Math.random){
  if(!hand.active)return hand;
  const add=side=>{const {dice,sum}=rollTwoDice(random);hand[side+'Dice'].push(dice);hand[side+'Total']+=sum;};
  if(action==='skip'){hand.active=false;hand.outcome='Skipped';return hand;}
  if(action==='roll'){
    add('player');
    if(hand.playerTotal>21){hand.active=false;hand.outcome='Bust';return hand;}
    if(hand.playerTotal<21)return hand;
  }else if(action!=='stand'||!hand.playerTotal)return hand;
  if(hand.playerTotal===21){hand.active=false;hand.outcome='Win';return hand;}
  while(hand.dealerTotal<hand.playerTotal)add('dealer');
  hand.active=false;
  hand.outcome=hand.dealerTotal>21?'Win':hand.dealerTotal===hand.playerTotal?'Push':'Loss';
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
