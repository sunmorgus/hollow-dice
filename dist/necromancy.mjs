// Save keys stay independent of display names and of the order of the tabs.
export const trees={
 poison:{name:'Poison',color:'#a9eb83',ultimate:'Poison Nova',effect:'A 6-tile wave hits three times for 75% ATK.',skills:[
 ['bolt','Poison Bolt','Hits poison for 2 ticks. +1 damage per rank.'],
 ['linger','Lingering Poison','+1 poison tick per rank.'],
 ['rot','Corrosion','+4% weapon damage per rank against poisoned foes.'],
 ['spread','Contagion','Poison spreads on death. +1 tile per rank.'],
 ['cloud','Plague Cloud','Every third hit poisons nearby foes. +0.8 tiles per rank.']]},
 bone:{name:'Bone',color:'#f4dcad',ultimate:'Bone Storm',effect:'Six volleys strike all foes within 4 tiles for 45% ATK each.',skills:[
 ['spear','Bone Spear','Each landed shot deals +1 damage per rank.'],
 ['armor','Bone Armor','Start with +5 shield per rank. Successful corpse rolls restore +1 per rank.'],
 ['spikes','Bone Spikes','Every third hit scatters shards for 2 damage per rank within 3 tiles.'],
 ['prison','Bone Prison','Every fourth hit traps a non-boss for 0.3s per rank.'],
 ['lance','Splinter','Every second hit strikes a nearby foe for 12% ATK per rank.']]},
 summon:{name:'Summon',color:'#c8a6ff',ultimate:'Army of the Dead',effect:'Raise three extra skeletons for 12s. They fight until killed or time runs out.',skills:[
 ['raise','Raise Skeleton','Start with a skeleton. +2 HP per rank to all summons.'],
 ['soul','Skeleton Mastery','+1 attack per rank to all summons.'],
 ['mage','Raise Mage','A ranged mage joins on a successful corpse roll. +1 mage damage per rank.'],
 ['frenzy','Undead Frenzy','+10% summon attack speed per rank.'],
 ['golem','Summon Golem','Raise a golem on a successful corpse roll. +6 golem HP per rank.']]}
};
export const triggers={auto:'In range',crowd:'3+ foes or boss',boss:'Boss only'};
export const paths=Object.keys(trees);
export const spent=(book,key)=>trees[key].skills.reduce((sum,[id])=>sum+(book?.levels?.[id]||0),0);
export const total=b=>paths.reduce((n,k)=>n+spent(b,k),0);
// Point 1 is free. Each new point costs another 10 XP more than the last.
export const threshold=n=>5*n*(n-1);
export const points=xp=>Math.min(45,Math.floor((1+Math.sqrt(1+.8*xp))/2));
export const ultimateCost=10;
export const missing=(b,key)=>trees[key].skills.slice(3).filter(([id])=>!b.levels[id]);
export const unlocked=(b,key)=>Object.hasOwn(b.unlocks,key);
// XP spent on ultimates still counts toward lifetime skill points.
const invested=b=>paths.reduce((sum,key)=>sum+(b?.unlocks?.[key]===ultimateCost?ultimateCost:0),0);
export const earned=s=>s.xp+invested(s.book);
export const budget=s=>points(earned(s));
export const legacyBuild=s=>total(s.book)>budget(s);
export const available=s=>Math.max(0,budget(s)-total(s.book));
export function progress(s){
 const held=Math.max(budget(s),total(s.book));
 if(held>=45)return null;
 const start=threshold(held),end=threshold(held+1);
 return {next:held+1,remaining:end-earned(s),current:Math.max(0,earned(s)-start),cost:end-start};
}
export function unlock(s,key){
 const b=s.book;
 if(!b||!paths.includes(key)||unlocked(b,key)||missing(b,key).length||s.xp<ultimateCost)return false;
 s.xp-=ultimateCost;
 b.unlocks[key]=ultimateCost;
 b.active=key;
 return true;
}
export const parent=(key,index)=>index?trees[key].skills[index<3?0:index-2]:null;
export function cleanBook(input,xp){
 const b={levels:{},unlocks:{},active:null,trigger:Object.hasOwn(triggers,input?.trigger)?input.trigger:'auto'};
 // Loading a paid-for build may exceed the new budget. Only learn() awards
 // new ranks. Never truncate a live run or choose which skills to remove.
 const lifetime=xp+invested(input);
 const loadLimit=Math.min(45,1+Math.floor(lifetime/8));
 for(const key of paths)trees[key].skills.forEach(([id],i)=>{
   const rank=input?.levels?.[id],need=parent(key,i);
   if(Number.isInteger(rank)&&rank>0&&rank<=5&&(!need||b.levels[need[0]])&&total(b)+rank<=loadLimit)b.levels[id]=rank;
 });
 // Previously earned 20-point ultimates cost nothing to keep and refund no XP.
 for(const key of paths){
   if(spent(b,key)>=20&&(input?.unlocks===undefined||input.unlocks?.[key]===0))b.unlocks[key]=0;
   else if(input?.unlocks?.[key]===ultimateCost&&!missing(b,key).length)b.unlocks[key]=ultimateCost;
 }
 b.active=paths.find(k=>k===input?.active&&unlocked(b,k))??paths.find(k=>unlocked(b,k))??null;
 return b;
}
// Import legacy training once when opening the new game client. Live runs
// have independent snapshots, including legacy poison nova charges.
export function enroll(s){
 if(s.book)return 0;
 const refund=s.ranks.reduce((sum,rank)=>sum+[0,10,35,85][rank],s.masterSkill?10:0);
 s.xp=Math.min(Number.MAX_SAFE_INTEGER,s.xp+refund);
 s.ranks=[0,0];s.masterSkill=false;s.book=cleanBook(null,s.xp);
 return refund;
}
export function learn(s,key,i){
 const row=trees[key]?.skills?.[i],b=s.book;
 if(!row||!b||available(s)<1)return false;
 const [id]=row,previous=parent(key,i);
 if((previous&&!b.levels[previous[0]])||b.levels[id]>=5)return false;
 b.levels[id]=(b.levels[id]??0)+1;
 return true;
}
export const resetCost=100;
export function respec(p){
 const s=p.mastery.necromancer;
 const price=legacyBuild(s)?0:resetCost;
 if(!total(s.book)||p.gold<price)return false;
 p.gold-=price;s.xp=earned(s);s.book=cleanBook(null,s.xp);return true;
}
export function specialize(perks,b){
 const n={...b.levels};
 for(const k of paths)for(const [index,mod] of [[1,'first'],[2,'second']]){
   const id=trees[k].skills[index][0];
   if(n[id])n[id]+=perks[mod]??0;
 }
 perks.necro=n;
 if(n.armor)perks.defense=(perks.defense??0)+5*n.armor;
 if(n.raise)perks.minionHp=(perks.minionHp??0)+2*n.raise;
 if(n.soul)perks.minionDamage=(perks.minionDamage??0)+n.soul;
 if(n.frenzy)perks.minionSpeed=(perks.minionSpeed??0)+10*n.frenzy;
 if(b.active){perks.special='necromancer';perks.ultimate=trees[b.active].ultimate;}
 else delete perks.master;
 return perks;
}
