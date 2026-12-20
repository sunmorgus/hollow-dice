// Same seeds, default primary, no other gear, untrained pet. Cap at floor 13.
import {startRun,tick,upgradeGear,workshopPlan,leaveShop} from '../dist/game.mjs';
import {readProfile,equip} from '../dist/armory.mjs';
import {elements} from '../dist/equipment.mjs';
const cases={knight:['shield-rime'],barbarian:['hatchet-rime'],amazon:elements.map(e=>'quiver-'+e),necromancer:elements.map(e=>'tome-'+e)};
const n=Number(process.argv[2]??8);
for(const [owner,items] of Object.entries(cases)){
  for(const id of [null,...items]){
    const p=readProfile({owned:id?[id]:[]},()=>.5);
    if(id && !equip(p,owner,id,'Secondary')) throw Error(id);
    let boss=0,floors=0;
    for(let seed=1;seed<=n;seed++){
      let r=startRun(seed,owner,p);
      r.autoRoll=true;
      for(let t=0;t<120000 && r.phase!=='lost' && r.floor<13;t++){
        if(r.phase==='shop'){
          for(const stat of workshopPlan(r)) upgradeGear(r,stat);
          r=leaveShop(r);
        }else r=tick(r,1/60);
      }
      if(r.phase!=='lost' && r.floor<13) throw Error('Stalled '+owner+' '+id+' '+seed);
      if(r.floor>6) boss++;
      floors+=r.floor;
    }
    console.log(owner,id??'none',boss+'/'+n,floors/n);
  }
}
