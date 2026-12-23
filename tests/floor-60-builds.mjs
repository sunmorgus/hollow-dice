// node tests/floor-60-builds.mjs [build|all] [count] [first seed]
// JSON report on stdout; per-build progress on stderr. Start on floor 1; stop at 61.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,readdirSync} from 'node:fs';
import {catalog,equip,readProfile,slots} from '../dist/armory.mjs';
import {startRun,tick,workshopPlan,upgradeGear,leaveShop} from '../dist/game.mjs';

const shared=['bastion-5','hawk-5','haste-5'];
const builds={
  'amazon-storm':{owner:'amazon',items:['gale-5',...shared,'quiver-venom-5']},
  'amazon-storm-guard':{owner:'amazon',pet:'husky',items:['gale-5',...shared,'quiver-venom-5']},
  'amazon-karl':{owner:'amazon',items:['karl-5',...shared,'quiver-venom-5']},
  'amazon-frost':{owner:'amazon',items:['gale-5',...shared,'quiver-freeze-4']},
  'barbarian-wolf':{owner:'barbarian',items:['hunger-5',...shared,'roar-5']},
  'barbarian-karl':{owner:'barbarian',items:['karl-5',...shared,'roar-5']},
  'barbarian-double-karl':{owner:'barbarian',items:['karl-5',...shared,'karl-5']},
  'necromancer-soul':{owner:'necromancer',items:['hex-5',...shared,'tome-freeze-5']},
  'knight-sun':{owner:'knight',items:['dawn-5',...shared,'shield-rime-5']},
  'druid-karl':{owner:'druid',items:['karl-5',...shared,'focus-ignite-4']},
};
const selected=process.argv[2]??'all',count=Number(process.argv[3]??16),first=Number(process.argv[4]??10001);
assert(selected==='all'||Object.hasOwn(builds,selected),'Unknown build');
assert(Number.isSafeInteger(count)&&count>0,'Count must be a positive integer');
assert(Number.isSafeInteger(first)&&first>=0&&first+count<=2**32,'Invalid seed range');
const sources=['tests/floor-60-builds.mjs',...readdirSync(new URL('../dist/',import.meta.url),{recursive:true})
  .filter(path=>path.endsWith('.mjs')).sort().map(path=>'dist/'+path)];
const sourceHashes=Object.fromEntries(sources.map(path=>[path,createHash('sha256').update(readFileSync(new URL('../'+path,import.meta.url))).digest('hex')]));
const engineRevision=execFileSync('git',['rev-parse','HEAD'],{cwd:new URL('../',import.meta.url),encoding:'utf8'}).trim();
const results=[];
for(const [name,{owner,items,pet='demon'}] of Object.entries(builds)){
  if(selected!=='all'&&selected!==name)continue;
  const copies={};
  for(const id of items)copies[id]=(copies[id]??0)+1;
  const profile=readProfile({owned:items,copies,pet,training:{[pet]:{xp:36,rank:3}},
    mastery:{[owner]:{xp:0,ranks:[3,3],masterSkill:true}}},()=>.5);
  items.forEach((id,i)=>{
    assert(catalog[id],id);
    assert(equip(profile,owner,id,slots[i]),`${owner} ${slots[i]} ${id}`);
    profile.enhancements[catalog[id].base]=10;
  });
  assert.equal(Object.keys(profile.loadouts[owner]).length,5);
  const runs=[];
  for(let seed=first;seed<first+count;seed++){
    let run=startRun(seed,owner,profile),steps=0,floorSteps=0,previous=1;
    run.autoRoll=true;
    run.autoPotion=true;
    while(run.floor<61&&run.phase!=='lost'){
      if(run.floor!==previous){previous=run.floor;floorSteps=0;}
      assert(++floorSteps<=36000,`Stalled ${name}, seed ${seed}, floor ${run.floor}`);
      if(run.phase==='shop'){
        for(const stat of workshopPlan(run))assert(upgradeGear(run,stat),stat);
        run=leaveShop(run);
      }else{
        assert.equal(run.phase,'running');
        run=tick(run,1/60);
        steps++;
      }
    }
    runs.push({seed,floor:run.floor,cleared:run.floor>=61,seconds:steps/60,
      hp:run.hp,maxHp:run.maxHp,shield:run.defense,defeatedBy:run.defeatedBy??null});
  }
  const successes=runs.filter(r=>r.cleared),p=successes.length/count,z=1.96,denom=1+z*z/count;
  const center=(p+z*z/(2*count))/denom,half=z*Math.sqrt(p*(1-p)/count+z*z/(4*count*count))/denom;
  const summary={name,owner,pet,loadout:profile.loadouts[owner],copies,clears:successes.length,count,rate:p,ci95:[center-half,center+half],
    reached60:runs.filter(r=>r.floor>=60).length,meanFloor:runs.reduce((n,r)=>n+r.floor,0)/count,
    meanClearSeconds:successes.length?successes.reduce((n,r)=>n+r.seconds,0)/successes.length:null,runs};
  results.push(summary);
  console.error(`${name}: ${successes.length}/${count} cleared floor 60; mean floor ${summary.meanFloor.toFixed(2)}`);
}
const raw={engineRevision,sourceHashes,config:{startFloor:1,stopFloor:61,enhancement:10,mastery:[3,3],masterSkill:true,
  petRank:3,startingPotions:0,autoRoll:true,autoPotion:true,workshop:'workshopPlan'},first,count,results};
console.log(JSON.stringify(raw,null,2));
