import {createTree} from './skill-tree.mjs?v=214';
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
export const {triggers,paths,spent,total,threshold,points,ultimateCost,missing,unlocked,earned,budget,legacyBuild,available,progress,unlock,parent,cleanBook,enroll,learn,resetCost,respec}=createTree('necromancer',trees);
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
