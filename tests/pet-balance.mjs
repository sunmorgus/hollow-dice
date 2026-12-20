// Compare the same seeds across all pets with no equipment or mastery.
import {startRun,leaveShop,workshopPlan,upgradeGear,tick} from '../dist/game.mjs';
import {readProfile,companions} from '../dist/armory.mjs';
const n=Number(process.argv[2]??16);
for (const pet of ['untrained',...Object.keys(companions)]) {
  const profile=readProfile({pet,training:{[pet]:{rank:3,xp:36}}},()=>.5);
  let floors=0,gold=0,boss=0,casts=0;
  for (const id of ['knight','amazon','barbarian','necromancer']) {
    for (let seed=1;seed<=n;seed++) {
      let r=startRun(seed,id,profile);
      r.autoRoll=true;
      for(let t=0;t<120000 && r.floor<13 && r.phase!=='lost';t++) {
        const cooldown=r.petSkill.cooldown;
        if(r.phase==='shop'){
          for(const key of workshopPlan(r)) upgradeGear(r,key);
          r=leaveShop(r);
        } else r=tick(r,1/60);
        if (r.petSkill.cooldown>cooldown) casts++;
      }
      if(r.phase!=='lost' && r.floor<13) throw Error('Stalled '+pet+' '+id+' '+seed);
      floors+=r.floor;
      gold+=r.gold;
      if(r.floor>6) boss++;
    }
  }
  console.log({pet,runs:n*4,meanFloor:floors/(4*n),meanGold:gold/(4*n),boss,casts});
}
