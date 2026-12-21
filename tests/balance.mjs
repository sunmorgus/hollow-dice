// node tests/balance.mjs [runs per build] [class] [first seed] [class-build|offense|hybrid|progression|forge|enhance|max]
import {startRun,tick,workshopPlan,upgradeGear,leaveShop,HERO_CLASSES} from '../dist/game.mjs';
import {equip,readProfile} from '../dist/armory.mjs';
const count = Number(process.argv[2] ?? 100);
const first = Number(process.argv[4] ?? 1);
const forge = process.argv[5]==='forge';
const enhanced = process.argv[5]==='enhance';
const maxed = process.argv[5]==='max';
const limit = maxed ? 19 : enhanced ? 18 : forge ? 12 : 7;
const builds = {
  knight:['thorn','bastion','relic','haste'],
  amazon:['wind','silk','quiver','haste'],
  barbarian:['hunger','bear','tusk','fury'],
  necromancer:['marrow','shroud','lich','pact'],
  druid:['grovestaff','leafmail','antlers','groveband','focus-ignite'],
};
function simulate(owner,items,seed,level) {
  let state = seed;
  const random = () => ((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const p = readProfile({owned:items},()=>.4);
  for (const id of items) if (!equip(p,owner,id)) throw Error(id);
  if (enhanced || maxed) for (const id of builds[owner]) p.enhancements[id]=level;
  let run = startRun(seed,owner,p);
  run.autoRoll = true;
  let purchases=0, enteredWithAlly=false, allyAttacked=false;

  for (let t=0;t<60*(maxed ? 2000 : 1200);t++) {
    if (run.floor>=limit || run.phase==='lost') return {floor:run.floor,purchases,enteredWithAlly,allyAttacked};
    if (run.phase==='shop') {
      const priority=maxed ? workshopPlan(run) : run.hp<run.maxHp*.8 ? ['health','defense','attack'] : ['defense','attack','health'];
      for(const stat of priority) if (upgradeGear(run,stat)) purchases++;
      run=leaveShop(run);
    }
    if (run.phase!=='running') throw Error(run.phase);
    const floor=run.floor;
    const cooldown=run.ally?.cooldown ?? 0;
    run=tick(run,1/60,forge || enhanced || maxed ? undefined : random);
    if (floor===5 && run.floor===6) enteredWithAlly=!!run.ally;
    if (floor===6 && run.ally?.cooldown>cooldown) allyAttacked=true;
  }
  throw Error('Timeout '+owner+' '+seed+' '+items+' '+run.floor);
}
for (const owner of process.argv[3] && process.argv[3]!=='all' ? [process.argv[3]] : Object.keys(HERO_CLASSES)) {
  const common=builds[owner];
  const offense = [owner==='knight' ? 'dawn' : owner+'-iron','silk','hawk','might'];
  const hybrid = {
    knight:['dawn','bastion','hawk','might'],
    amazon:['amazon-iron','bastion','quiver','might'],
    barbarian:['hunger','bastion','tusk','might'],
    necromancer:['necromancer-iron','bastion','lich','might'],
    druid:['druid-iron','leafmail','antlers','might'],
  }[owner];
  const options = maxed ? {10:common.map(id=>id+'-4')} : enhanced ? Object.fromEntries([0,5,10].map(level=>[level,common.map(id=>id+'-3')])) : process.argv[5]==='progression' ? {
    early:common.map((id,i)=>i===0 || i===3 ? id+'-1' : id),
    mixed:common.map((id,i)=>id+(i===0 || i===3 ? '-2' : '-1')),
    uncommon:common.map(id=>id+'-1'),rare:common.map(id=>id+'-2'),
  } : process.argv[5]==='hybrid' ? {
    rare:hybrid.map(id=>id+'-2'),epic:hybrid.map(id=>id+'-3'),legendary:hybrid.map(id=>id+'-4')
  } : process.argv[5]==='offense' ? {
    uncommon:offense.map(id=>id+'-1'), rare:offense.map(id=>id+'-2'),
    mixed:[offense[0]+'-2','silk-2','hawk-3','might-3'],
    epic:offense.map(id=>id+'-3')
  } : {
    bare:[],starter:[owner+'-iron','iron','steel','might'],common,
    uncommon:common.map(id=>id+'-1'),rare:common.map(id=>id+'-2'),
    epic:common.map(id=>id+'-3'),legendary:common.map(id=>id+'-4'),
  };
  for (const [name,items] of Object.entries(options)) {
    if (forge && !['uncommon','rare','epic','legendary'].includes(name)) continue;
    const floors = Array(limit+1).fill(0);
    let buys=0,withAlly=0,attacked=0;
    for(let i=first;i<first+count;i++) {
      const {floor,purchases,enteredWithAlly,allyAttacked}=simulate(owner,items,i,Number(name));
      floors[floor]++;
      buys+=purchases;
      if (enteredWithAlly) withAlly++;
      if (allyAttacked) attacked++;
    }
    if (maxed) console.log(owner,'Legendary +10',count,'runs reaching floors 16, 18, 19',
      ...[16,18,19].map(n=>floors.slice(n).reduce((a,b)=>a+b,0)));
    else console.log(owner,name,count,'floors 1-'+limit,floors.slice(1).join(','),'cleared',floors.slice(maxed ? 19 : enhanced ? 13 : forge ? 9 : 7).reduce((sum,n)=>sum+n,0),'buys',buys,'ally entered',withAlly,'ally attacked',attacked);
  }
}
