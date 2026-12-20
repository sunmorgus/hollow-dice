// node tests/field.mjs before|after|builds|weapons|deep|holdout-old|holdout-new [seeds] [shard] [shards] > rows.jsonl
// Instrument a private copy of the real engine. No hooks or RNG draws in production.
import {readFile} from 'node:fs/promises';
import {readProfile,equip,catalog} from '../dist/armory.mjs';
import {elements} from '../dist/equipment.mjs';
import assert from 'node:assert/strict';
const [mode='after',n='48',shard='0',shards='1']=process.argv.slice(2);
assert(['before','after','builds','weapons','deep','holdout-old','holdout-new'].includes(mode));
const path=new URL('../dist/game.mjs',import.meta.url);
let code=await readFile(path,'utf8');
function edit(from,to) {
  assert(code.includes(from),from);
  code=code.replace(from,to);
}
if(mode==='before' || mode==='holdout-old') edit('tookDamage || entryShot','tookDamage');
code=code.replaceAll("from './","from '"+new URL('./',path).href);
edit('const absorbed = Math.min(run.defense,damage);',`
  if(run.floor<=6) metrics.damage+=Math.min(run.hp+run.defense,damage);
  const absorbed = Math.min(run.defense,damage);`);
edit('const roll = body.roll = d6(random);','const roll = body.roll = d6(random); if(roll>=4) metrics.skills++;');
edit('const ranged = range && !gettingTonic',`
  if(range && room && hero.approach && !entry) {
    entry={floor:run.floor,cell:room.cell,start:frame};
  }
  if(!room || entry && (entry.floor!==run.floor || entry.cell!==room.cell)) entry=null;
  if(entry && !entry.valid && run.enemies.some(e=>e.hp && !e.seated && !e.rising &&
    inRoom(e,room) && gap(hero,e)<=range && clearShot(run.map,hero,e))) {
    entry.valid=point(hero);
    entry.reason=gettingTonic?'tonic':run.cooldown>0?'cooldown':hero.approach?'approach':priority?'priority':'ready';
  }
  const ranged = range && !gettingTonic`);
edit('launch(enemy,aim,tactics);',`
  if(!room && !enemy.pursuing) throw Error('Hallway attack on idle target');
  if(entry && !entry.shot && entry.valid && inRoom(enemy,room)) {
    entry.shot=point(hero);
    metrics.entries.push(entry);
  }
  launch(enemy,aim,tactics);`);
code+=`
let metrics,entry,frame;
const point=h=>[frame,+h.x.toFixed(2),+h.y.toFixed(2)];
export function begin(s){metrics=s;entry=null;}
export function clock(t){frame=t;}
`;
const {begin,clock,startRun,tick,workshopPlan,upgradeGear,leaveShop}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const sets={
  knight:['dawn','shield-rime'],barbarian:['hunger','roar'],
  amazon:['gale','quiver-venom'],necromancer:['hex','tome-freeze']
};
let job=0;
function run(owner,label,items=[],pet='husky',rank=0,ranks=[0,0],level=0,cap=13) {
  const ids=items.filter(Boolean);
  const p=readProfile({owned:ids,pet,training:{[pet]:{rank,xp:36}},mastery:{[owner]:{ranks,xp:180}}},()=>.5);
  items.forEach((id,i)=>{
    if(!id) return;
    assert(equip(p,owner,id,i===1?'Secondary':catalog[id].slot),id);
    if(level) p.enhancements[catalog[id].base]=level;
  });
  const first=mode.startsWith('holdout')?49:1;
  for(let seed=first;seed<first+Number(n);seed++){
    if(job++%+shards!==+shard) continue;
    const s={mode,owner,label,seed,damage:0,casts:0,skills:0,entries:[]};
    begin(s);
    let r=startRun(seed,owner,p);
    r.autoRoll=true;
    let t=0;
    for(;r.phase!=='lost' && r.floor<cap;t++){
      if(t>=480000) throw Error('stalled '+JSON.stringify([owner,label,seed,r.floor]));
      clock(t);
      const cooldown=r.petSkill.cooldown;
      if(r.phase==='shop'){
        for(const key of workshopPlan(r)) upgradeGear(r,key);
        r=leaveShop(r);
      } else r=tick(r,1/60);
      if(r.petSkill.cooldown>cooldown) s.casts++;
    }
    if(['builds','deep','weapons'].includes(mode)) delete s.entries;
    console.log(JSON.stringify({...s,floor:r.floor,gold:r.gold,time:t/60}));
  }
}
for(const [owner,[main,off]] of Object.entries(sets)){
  if(mode==='deep'){
    for(const tier of [4,5]){
      const kit=[main,off,'bastion','hawk','haste'].map(id=>id+'-'+tier);
      run(owner,'tier'+tier,kit,'demon',3,[3,3],10,49);
      if(tier===5) run(owner,'karl',['karl-5',...kit.slice(1)],'demon',3,[3,3],10,49);
    }
    continue;
  }
  if(mode.startsWith('holdout')){
    if(['amazon','necromancer'].includes(owner)) run(owner,'none');
    continue;
  }
  if(mode==='weapons'){
    for(const item of Object.values(catalog)){
      if(item.tier || (item.owner && item.owner!==owner)) continue;
      if(item.slot==='Weapon') run(owner,item.id,[item.id]);
      if(item.slot==='Secondary' || (owner==='barbarian' && item.slot==='Weapon')) run(owner,'off/'+item.id,[null,item.id]);
    }
    continue;
  }
  if(mode!=='builds'){
    run(owner,'none');
    if(['amazon','necromancer'].includes(owner)){
      for(const e of elements) run(owner,e,[null,off.split('-')[0]+'-'+e]);
    } else run(owner,off,[null,off]);
    continue;
  }
  const gear=[main,off];
  run(owner,'common',gear);
  for(const pet of ['husky','beagle','demon']) for(const rank of [1,2,3]) run(owner,pet+rank,gear,pet,rank);
  for(const ranks of [[3,0],[0,3],[3,3]]) run(owner,'mastery'+ranks.join(''),gear,'husky',0,ranks);
  for(const tier of [2,4,5]){
    const kit=[main,off,'bastion','hawk','haste'].map(id=>id+'-'+tier);
    run(owner,'tier'+tier,kit,'demon',3,[3,3],tier===2?0:10,25);
    if(tier===5) run(owner,'karl',['karl-5',...kit.slice(1)],'demon',3,[3,3],10,25);
  }
}
