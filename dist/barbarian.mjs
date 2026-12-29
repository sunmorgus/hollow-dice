import {createTree} from './skill-tree.mjs?v=214';

export const trees={
  fury:{name:'Fury',color:'#ff906a',ultimate:'Whirlwind',
    effect:'Spin through the room for 2.4 seconds. Eight strikes hit nearby enemies for 80% ATK each.',skills:[
    ['haste','Frenzy','+4% attack speed per rank.'],
    ['twinAxes','Twin Axes','With two weapons, off-hand hits deal an extra 6% of main-hand damage per rank.'],
    ['keen','Keen Edge','+2% critical hit chance per rank.'],
    ['cleave','Cleave','Main-hand hits strike a second foe within 2 tiles of the target for 8% of the damage per rank.'],
    ['finish','Executioner','Main-hand hits deal +6% damage per rank to enemies below 30% HP.']]},
  cry:{name:'War Cry',color:'#ffce75',ultimate:'Earthshatter',
    effect:'Slam every foe within 4 tiles for 220% ATK. Stun non-bosses for 1.5 seconds.',skills:[
    ['roar','War Cry','+1 attack per rank while Shout is active.'],
    ['echo','Echo','Shout lasts 2 more swings per rank.'],
    ['rally','Rally','Successful Shouts restore 2 HP per rank.'],
    ['tempo','Battle Rhythm','+6% attack speed per rank while Shout is active.'],
    ['defiance','Defiance','Successful Shouts grant 2 shield per rank.']]},
  iron:{name:'Iron Skin',color:'#8bd7ef',ultimate:'Iron Fortress',
    effect:'Gain 20 shield plus 5 per foe within 4 tiles, up to 45. Hit those foes for 100% ATK.',skills:[
    ['vigor','Vitality','+5 maximum HP per rank.'],
    ['spines','Spiked Mail','Return 1 damage per rank to nearby melee attackers.'],
    ['brace','Brace','+3% chance per rank to halve incoming damage.'],
    ['endure','Endurance','Recover 1 HP per rank every 10 seconds in combat.'],
    ['harden','Harden','+2% damage reduction per rank.']]}
};
export const {triggers,paths,spent,total,threshold,points,ultimateCost,missing,unlocked,earned,budget,legacyBuild,available,progress,unlock,parent,cleanBook,enroll,learn,resetCost,respec}=createTree('barbarian',trees);

export function specialize(perks,b){
  const n={...b.levels};
  for(const key of paths)for(const [index,mod] of [[1,'first'],[2,'second']]){
    const id=trees[key].skills[index][0];
    if(n[id]) n[id]+=perks[mod]??0;
  }
  perks.barb=n;
  for(const [skill,stat,value] of [
    ['haste','speed',4],['keen','critChance',2],['roar','shout',1],['echo','swings',2],
    ['vigor','health',5],['spines','thorns',1],['brace','block',3],['endure','regen',1],['harden','resist',2]
  ]) if(n[skill]) perks[stat]=(perks[stat]??0)+value*n[skill];
  if(b.active){
    perks.special='barbarian';
    perks.ultimate=trees[b.active].ultimate;
  }else delete perks.master;
  return perks;
}
