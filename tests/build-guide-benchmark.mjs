// node tests/build-guide-benchmark.mjs [class|all] [rare|epic] [count] [first seed]
// Writes one JSON report to stdout; progress goes to stderr.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {catalog,equip,readProfile,slots} from '../dist/armory.mjs';
import {startRun,tick,upgradeGear,workshopPlan,leaveShop} from '../dist/game.mjs';

export const builds={
  knight:{
    prayer:['mercy','chapel','vow','grace','shield-shade'],
    speed:['thorn','silk','scout','haste','shield-ivory'],
    balanced:['dawn','bastion','hawk','haste','shield-rime'],
    recovery:['thorn','bastion','relic','haste','shield-moss'],
  },
  amazon:{
    multishot:['gale','silk','hawk','haste','quiver-blast-twin'],
    fire:['ashfall','wildfire','cinder','spark','quiver-ignite'],
    frost:['gale','bastion','quiver','haste','quiver-freeze'],
    sustain:['wind','silk','quiver','brew','quiver-freeze'],
  },
  barbarian:{
    accuracy:['hunger','ranger','scout','haste','hatchet-rime'],
    shout:['roar','bear','tusk','fury','hatchet-storm'],
    balanced:['hunger','bastion','hawk','haste','roar'],
    sustain:['blood','silk','hawk','brew','cleaver'],
  },
  necromancer:{
    minion:['marrow','shroud','lich','pact','tome-freeze'],
    caster:['hex','silk','hawk','haste','tome-ignite'],
    hybrid:['hex','bastion','lich','pact','tome-freeze'],
    sustain:['hex','bastion','hawk','brew','tome-ignite'],
  },
  druid:{
    howl:['wildwood','leafmail','antlers','groveband','focus-freeze'],
    speed:['sunbranch','silk','mosshood','haste','focus-ignite-twin'],
    hybrid:['rootcaller','leafmail','antlers','haste','focus-ignite'],
    sustain:['sunbranch','bastion','hawk','brew','focus-freeze'],
  },
};

const scenarios={
  rare:{tier:2,enhancement:0,ranks:[0,0],petRank:0,limit:19},
  epic:{tier:3,enhancement:10,ranks:[3,3],petRank:1,limit:37},
};

function profileFor(owner,ids,config){
  const owned=ids.map(id=>id+'-'+config.tier);
  const profile=readProfile({owned,pet:'husky',training:{husky:{xp:12,rank:config.petRank}},
    mastery:{[owner]:{xp:0,ranks:config.ranks,masterSkill:config.ranks[0]===3}}},()=>.5);
  // Explicit slots are essential: a Barbarian's secondary is another Weapon.
  owned.forEach((id,i)=>{
    assert(catalog[id],id);
    assert(equip(profile,owner,id,slots[i]),`${owner} ${slots[i]} ${id}`);
    profile.enhancements[catalog[id].base]=config.enhancement;
  });
  assert.equal(Object.keys(profile.loadouts[owner]).length,5);
  return profile;
}

function simulate(owner,profile,seed,limit){
  let run=startRun(seed,owner,profile),steps=0,floorSteps=0,previous=run.floor;
  run.autoRoll=true;
  run.autoPotion=true;
  const milestones={};
  while(run.phase!=='lost' && run.floor<limit){
    if(run.floor!==previous){
      previous=run.floor;
      floorSteps=0;
      if([7,13,19,25,31,37].includes(run.floor)) milestones[run.floor]=steps/60;
    }
    assert(++floorSteps<=36000,`Stalled: ${owner}, seed ${seed}, floor ${run.floor}, ${run.phase}`);
    if(run.phase==='shop'){
      for(const stat of workshopPlan(run)) assert(upgradeGear(run,stat),stat);
      run=leaveShop(run);
    }else{
      assert.equal(run.phase,'running');
      run=tick(run,1/60);
      steps++;
    }
  }
  if(run.floor>=limit) milestones[limit]=steps/60;
  return {seed,floor:run.floor,seconds:steps/60,milestones};
}

function summarize(runs,limit){
  const n=runs.length;
  const meanFloor=runs.reduce((sum,r)=>sum+r.floor,0)/n;
  const floorSE=n>1?Math.sqrt(runs.reduce((sum,r)=>sum+(r.floor-meanFloor)**2,0)/(n-1)/n):null;
  const bosses={};
  for(let floor=7;floor<=limit;floor+=6){
    const cleared=runs.filter(r=>r.floor>=floor);
    const p=cleared.length/n,z=1.96,denom=1+z*z/n;
    const center=(p+z*z/(2*n))/denom;
    const half=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/denom;
    bosses[floor-1]={clears:cleared.length,rate:p,ci95:[center-half,center+half],
      meanClearSeconds:cleared.length?cleared.reduce((sum,r)=>sum+r.milestones[floor],0)/cleared.length:null};
  }
  return {meanFloor,floorSE,capped:runs.filter(r=>r.floor>=limit).length,bosses};
}

const ownerArg=process.argv[2]??'all',scenario=process.argv[3]??'rare';
const count=Number(process.argv[4]??100),first=Number(process.argv[5]??1001);
assert(ownerArg==='all'||Object.hasOwn(builds,ownerArg),'Unknown class');
assert(Object.hasOwn(scenarios,scenario),'Unknown scenario');
assert(Number.isSafeInteger(count)&&count>0,'Count must be a positive integer');
assert(Number.isSafeInteger(first)&&first>=0&&first+count<=2**32,'Invalid seed range');
const config=scenarios[scenario];
const sourceFiles=['tests/build-guide-benchmark.mjs',...readdirSync(new URL('../dist/',import.meta.url),{recursive:true})
  .filter(path=>path.endsWith('.mjs')).sort().map(path=>'dist/'+path)];
const sourceHashes=Object.fromEntries(sourceFiles.map(path=>[path,createHash('sha256').update(readFileSync(new URL('../'+path,import.meta.url))).digest('hex')]));
const results=[];
for(const owner of ownerArg==='all'?Object.keys(builds):[ownerArg]){
  for(const [name,ids] of Object.entries(builds[owner])){
    const profile=profileFor(owner,ids,config),runs=[];
    for(let seed=first;seed<first+count;seed++) runs.push(simulate(owner,profile,seed,config.limit));
    results.push({owner,name,loadout:profile.loadouts[owner],...summarize(runs,config.limit),runs});
    console.error(`${owner} ${scenario} ${name}: mean floor ${results.at(-1).meanFloor.toFixed(2)}`);
  }
}
console.log(JSON.stringify({command:`node ${fileURLToPath(import.meta.url).split('/').slice(-2).join('/')} ${ownerArg} ${scenario} ${count} ${first}`,
  scenario,config,count,first,sourceHashes,results},null,2));
