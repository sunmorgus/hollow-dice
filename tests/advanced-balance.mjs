// Paired seeded comparisons: same maxed masteries and equipment, with or without capstone.
import {readProfile,equip} from '../dist/armory.mjs';
import {startRun,tick,upgradeGear,workshopPlan,leaveShop} from '../dist/game.mjs';
const count=Number(process.argv[2]??12);
const builds={
  knight:['thorn','bastion','relic','haste'],
  amazon:['wind','silk','quiver','haste'],
  barbarian:['hunger','bear','tusk','fury'],
  necromancer:['marrow','shroud','lich','pact'],
};
function run(owner,seed,special){
  const ids=builds[owner].map(id=>id+'-2');
  const p=readProfile({owned:ids,mastery:{[owner]:{ranks:[3,3],xp:0}}},()=>.4);
  for(const id of ids)if(!equip(p,owner,id))throw Error(id);
  let r=startRun(seed,owner,p,13);
  r.autoRoll=true;
  if(!special)delete r.perks.special;
  let casts=0,wasActive=false;
  for(let t=0;t<60*900 && r.phase!=='lost' && r.floor<31;t++){
    if(r.phase==='shop'){for(const stat of workshopPlan(r))upgradeGear(r,stat);r=leaveShop(r);}
    else r=tick(r,1/60);
    const active=r.special?.phase==='active';
    if(active&&!wasActive)casts++;
    wasActive=active;
  }
  return {floor:r.floor,casts};
}
for(const owner of Object.keys(builds)){
  let base=0,withSkill=0,casts=0,better=0,worse=0;
  for(let seed=1000;seed<1000+count;seed++){
    const a=run(owner,seed,false),b=run(owner,seed,true);
    base+=a.floor;withSkill+=b.floor;casts+=b.casts;
    better+=b.floor>a.floor;worse+=b.floor<a.floor;
  }
  console.log(JSON.stringify({owner,count,baseline:base/count,special:withSkill/count,delta:(withSkill-base)/count,casts:casts/count,better,worse}));
}
