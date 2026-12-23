// node tests/floor-60-report.mjs
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {catalog,slots,fitsSlot} from '../dist/armory.mjs';

const directory=new URL('benchmarks/floor-60/',import.meta.url);
const files=readdirSync(directory).filter(path=>path.endsWith('.json')).sort();
assert.equal(files.length,12,'Expected ten screening reports and two validation reports');
const records=files.map(file=>({file,data:JSON.parse(readFileSync(new URL(file,directory),'utf8'))}));
const reference=records[0].data;
for(const {data} of records){
  assert.equal(data.engineRevision,reference.engineRevision);
  assert.deepEqual(data.sourceHashes,reference.sourceHashes);
  assert.deepEqual(data.config,reference.config);
  assert.equal(data.results.length,1);
  const result=data.results[0];
  assert.equal(result.runs.length,data.count);
  assert.equal(result.count,data.count);
  assert.equal(result.clears,result.runs.filter(run=>run.floor>=61).length);
  assert.equal(result.rate,result.clears/data.count);
  result.runs.forEach((run,i)=>{
    assert.equal(run.seed,data.first+i);
    assert.equal(run.cleared,run.floor>=61);
    assert(run.floor<=61);
  });
  assert.deepEqual(Object.keys(result.loadout),slots);
  for(const [slot,id] of Object.entries(result.loadout))assert(fitsSlot(result.owner,catalog[id],slot));
}
for(const [path,hash] of Object.entries(reference.sourceHashes)){
  const source=path.startsWith('dist/')
    ?execFileSync('git',['show',`${reference.engineRevision}:${path}`],{cwd:new URL('../',import.meta.url)})
    :readFileSync(new URL('../'+path,import.meta.url));
  assert.equal(createHash('sha256').update(source).digest('hex'),hash,`Source mismatch: ${path}`);
}
const validation=records.filter(({file})=>file.startsWith('validation-'));
const screening=records.filter(({file})=>file.startsWith('screen-'));
assert.equal(screening.length,10);
assert.equal(validation.length,2);
const sample=screening[0].data;
for(const {data} of screening){assert.equal(data.first,sample.first);assert.equal(data.count,sample.count);}
for(const {data} of validation){
  assert.equal(data.first,validation[0].data.first);
  assert.equal(data.count,validation[0].data.count);
  const matching=screening.find(({data:screen})=>screen.results[0].name===data.results[0].name).data;
  assert.deepEqual(data.results[0].loadout,matching.results[0].loadout);
  assert.equal(data.results[0].pet,matching.results[0].pet);
  assert(data.first>=sample.first+sample.count,'Validation seeds overlap screening');
}
const main=validation.find(({data})=>data.results[0].name==='amazon-storm');
const alternate=validation.find(({data})=>data.results[0].name==='barbarian-double-karl');
assert(main&&alternate);
const primary=main.data.results[0],barbarian=alternate.data.results[0];
const pct=n=>(100*n).toFixed(1)+'%';
const interval=result=>result.ci95.map(pct).join('–');
const petName=id=>id==='husky'?'Thteve':'Lord Gary';
const gearTable=result=>`| Slot | Item |\n| --- | --- |\n${Object.entries(result.loadout).map(([slot,id])=>`| ${slot==='Armor'?'Chest':slot==='Secondary'?(result.owner==='amazon'?'Quiver':'Off-hand'):slot} | ${catalog[id].name} +10 |`).join('\n')}`;
const stageRange=data=>`${data.first}–${data.first+data.count-1}`;
let guide=`# A build for clearing floor 60

## Recommended target: Amazon

This exact setup cleared floor 60 and entered floor 61 in **${primary.clears}/${primary.count} fresh-seed runs** (${pct(primary.rate)}; Wilson 95% interval ${interval(primary)}). It also cleared all ${sample.count} screening seeds. This demonstrates a viable build under the conditions below; it does not guarantee every run or prove it is the strongest possible build.

**Every piece is Super Legendary and enhanced to +10.**

${gearTable(primary)}

- **Mastery:** Split shot rank 3 and Wildfire rank 3, with Decoy unlocked.
- **Pet:** Lord Gary, rank 3.
- **Controls:** Auto Roll and Auto Potion on; use the game’s automatic workshop purchases.
- **Starting supplies:** No prepared potions. Chest tonics and naturally found potions remain enabled.

Eye of the Storm and Hydra’s Fang provide multishot and damage, Last Citadel supplies HP and shield, Starwatch adds accuracy and critical bonuses, and Hourglass of Eternity adds speed and attack. Multishot helps clear groups; its extra arrow requires a second target and does not double attacks against the lone Hollow God.

### Getting the equipment

All five Amazon pieces have a forge path:

| Legendary design, enhanced to +10 | Super Legendary result |
| --- | --- |
| Storm Recurve | Eye of the Storm |
| Viper Quiver | Hydra’s Fang |
| Bastion Plate | Last Citadel |
| Hawk Mask | Starwatch |
| Ring of Haste | Hourglass of Eternity |

Each ascension requires forge rank 5 (120 forge XP), a Legendary +10 copy, **100,000 gold and 2,500 scrap**. The five ascensions total **500,000 gold and 12,500 scrap**, excluding the cost of obtaining and enhancing the Legendary pieces. The resulting Super Legendaries retain their enhancements. K.A.R.L. is not needed for this recommendation.

## Alternative: Barbarian with two K.A.R.L.s

This setup cleared floor 60 in **${barbarian.clears}/${barbarian.count} fresh-seed runs** (${pct(barbarian.rate)}; Wilson 95% interval ${interval(barbarian)}).

${gearTable(barbarian)}

Use War cry rank 3, Echo rank 3, Whirlwind unlocked, and rank 3 Lord Gary. The controls, workshop policy and starting supplies match the Amazon test. **Two owned copies of K.A.R.L. are required.** K.A.R.L. has no forge path and must drop, making this a harder collection target.

## Validation results

The two candidates were chosen after the small screening batch: a fully forgeable Amazon and a promising double-K.A.R.L. alternative. Their gear and training were held fixed during validation. Validation uses ${main.data.count} different seeds per build (${stageRange(main.data)}), with no overlap with screening (${stageRange(sample)}).

| Build | Cleared floor 60 | Reached floor 60 | Mean simulated minutes to clear, successes only |
| --- | ---: | ---: | ---: |
${[primary,barbarian].map(r=>`| ${r.name} | ${r.clears}/${r.count} | ${r.reached60}/${r.count} | ${(r.meanClearSeconds/60).toFixed(1)} |`).join('\n')}

The simulation runs from **floor 1** at 60 ticks per second and stops at defeat or entry to floor 61. There is no region skip or artificial HP/damage boost. The profile begins with the stated equipment, +10 enhancements, both mastery branches at rank 3, the advanced skill unlocked, and the selected pet at rank 3. Natural rewards are enabled, but equipment drops are not equipped mid-run and rewards do not carry between seeds. Workshop purchases use the game’s \`workshopPlan\` function at every shop. Mean clear time is simulated game time, not benchmark execution time or a guarantee of wall-clock play time.

These results measure a floor-60 clear, not survival throughout Nightmare after floor 60. The earlier [Rare/Epic guide](BUILD-GUIDE.md) stopped well below this target; its floor-capped rankings should not be used as floor-60 evidence.

## Screening results

Each candidate used ${sample.count} seeds (${stageRange(sample)}). These small samples identify candidates for further testing, not reliable rankings between builds that all cleared.

| Candidate | Class | Pet, rank 3 | Floor 60 clears | Equipment, Weapon / Chest / Helm / Ring / Secondary |
| --- | --- | --- | ---: | --- |
`;
for(const {data} of screening){
  const r=data.results[0];
  guide+=`| ${r.name} | ${r.owner} | ${petName(r.pet)} | ${r.clears}/${r.count} | ${Object.values(r.loadout).map(id=>catalog[id].name).join(' / ')} |\n`;
}
guide+=`\nScreening equipment is +10 throughout. All listed pieces are Super Legendary except Glacier Quiver and Cinder Focus, which are Legendary. These substitutions have no Super Legendary version.\n
## Sources and reproduction

The measured game source is [${reference.engineRevision.slice(0,7)}](https://github.com/sunmorgus/hollow-dice/commit/${reference.engineRevision}). [Raw screening and validation results](tests/benchmarks/floor-60/) include every seed, outcome, final HP, timing, configuration and SHA-256 source hashes. The report generator checks these hashes against the recorded engine revision, verifies loadouts and outcomes, and checks that validation seeds do not overlap screening.

With the recorded game source and these benchmark scripts, run:

\`\`\`sh
node tests/floor-60-builds.mjs amazon-storm 100 20001 > tests/benchmarks/floor-60/validation-amazon-storm.json
node tests/floor-60-builds.mjs barbarian-double-karl 100 20001 > tests/benchmarks/floor-60/validation-barbarian-double-karl.json
node tests/floor-60-report.mjs
\`\`\`

To reproduce an individual screening file, run \`node tests/floor-60-builds.mjs <candidate> ${sample.count} ${sample.first}\` and redirect stdout to \`tests/benchmarks/floor-60/screen-<candidate>.json\` for each candidate above. \`all\` runs all candidates in one combined report for exploration; the report generator expects the individual files. Rebenchmark substitutions and weaker training rather than assuming these success rates transfer.
`;
writeFileSync(new URL('../FLOOR-60-GUIDE.md',import.meta.url),guide);
console.log(`Generated floor-60 guide from ${records.reduce((sum,{data})=>sum+data.results.length*data.count,0)} runs.`);
