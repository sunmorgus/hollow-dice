// node tests/floor-timing.mjs [seeds per class] [pet or none] [bare|master|both]
// One JSON record per attempted floor. Count gameplay ticks, excluding menus.
import {startRun,tick,leaveShop,workshopPlan,upgradeGear} from '../dist/game.mjs';
import {readProfile,equip,companions} from '../dist/armory.mjs';
const [n='8',pet='none',scenario='both']=process.argv.slice(2);
if(pet!=='none' && !Object.hasOwn(companions,pet)) throw Error('Invalid pet');
const sets={knight:['thorn','bastion','relic','haste'],amazon:['wind','silk','quiver','haste'],
  barbarian:['hunger','bear','tusk','fury'],necromancer:['marrow','shroud','lich','pact']};
for (const build of scenario==='both'?['bare','master']:[scenario]) {
  for(const [owner,items] of Object.entries(sets)){
    const owned=build==='bare'?[]:items.map(id=>id+'-4');
    const p=readProfile({owned,pet,training:{[pet]:{rank:3,xp:36}}},()=>.4);
    for (const id of owned) if(!equip(p,owner,id)) throw Error(id);
    if(build==='master'){
      p.mastery[owner].ranks=[3,3]; p.mastery[owner].masterSkill=true;
      for(const base of items) p.enhancements[base]=10;
    }
    for(let seed=1;seed<=+n;seed++){
      let r=startRun(seed,owner,p);
      r.autoRoll=true;
      while(r.floor<=24 && r.phase!=='lost'){
        const floor=r.floor, gold=r.gold;
        let ticks=0,casts=0;
        while(r.floor===floor && r.phase==='running'){
          if(++ticks>60*300) throw Error('Stalled '+[owner,seed,floor]);
          const cooldown=r.petSkill.cooldown;
          r=tick(r,1/60);
          if(r.petSkill.cooldown>cooldown) casts++;
        }
        if(r.phase==='shop'){
          for(const key of workshopPlan(r)) upgradeGear(r,key);
          r=leaveShop(r);
        }
        if(r.phase!=='lost' && r.floor===floor) throw Error(r.phase);
        console.log(JSON.stringify({pet,build,owner,seed,floor,clear:r.floor>floor,seconds:ticks/60,casts,gold:r.gold-gold}));
      }
    }
  }
}
