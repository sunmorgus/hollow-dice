// Regenerate the guide and full comparison report from checked-in benchmark JSON.
// node tests/build-guide-report.mjs
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {catalog} from '../dist/armory.mjs';

const owners=['knight','amazon','barbarian','necromancer','druid'];
const labels={
  knight:{prayer:'Prayer sustain',speed:'Fast attacker',balanced:'Balanced offense',recovery:'Recovery fighter'},
  amazon:{multishot:'Multishot explosions',fire:'Fire arrows',frost:'Armored frost archer',sustain:'Tonic frost archer'},
  barbarian:{accuracy:'Accurate dual wield',shout:'Extended Shout',balanced:'Balanced dual wield',sustain:'Tonic dual wield'},
  necromancer:{minion:'Minion commander',caster:'Direct-damage caster',hybrid:'Armored minion hybrid',sustain:'Tonic caster'},
  druid:{howl:'Howl shield stacker',speed:'Fast nature caster',hybrid:'Howl and fire hybrid',sustain:'Tonic frost caster'},
};
const descriptions={
  knight:{
    prayer:'Stacks healing and shield per successful Prayer; its benefits depend on corpse rolls.',
    speed:'Stacks attack speed and accuracy, with Iron Buckler adding speed and shield damage reduction.',
    balanced:'Combines direct damage, maximum HP, shield, critical chance and speed.',
    recovery:'Combines Thorn Rapier’s speed with HP, starting shield, stronger Prayer healing and tonic healing.',
  },
  amazon:{
    multishot:'Combines extra arrows against a second target with corpse explosions. Multishot adds no arrow against a lone boss.',
    fire:'Stacks Burn charges and fire-arrow damage; Cinder Quiver also adds fire damage to ordinary landed shots.',
    frost:'Combines multishot, extra Burn charges and speed with Bastion Plate’s survival stats and Freeze against regular enemies.',
    sustain:'Combines attack speed, extra Burn charges, stronger tonic healing and Freeze against regular enemies.',
  },
  barbarian:{
    accuracy:'Addresses the Barbarian’s 65% starting accuracy while adding speed and off-hand follow-ups.',
    shout:'Stacks Shout damage and duration. Misses consume charges; a new successful Shout resets the count.',
    balanced:'Combines Wolfbite’s speed and critical chance with Thunderhead’s Shout bonuses and Bastion Plate’s survival stats.',
    sustain:'Combines longer Shouts, speed, critical chance, armor penetration and stronger tonic healing.',
  },
  necromancer:{
    minion:'Stacks minion HP, damage and attack speed. Uncommon-or-better Pact Seal raises or fully heals the minion on boss-floor entry.',
    caster:'Combines faster armor-piercing fireballs with critical chance and additional fire damage.',
    hybrid:'Combines faster armor-piercing fireballs, defensive armor, minion damage and attack speed. Pact Seal supplies a minion on boss-floor entry.',
    sustain:'Combines faster armor-piercing fireballs and additional fire damage with defensive armor and stronger tonic healing.',
  },
  druid:{
    howl:'Stacks shield per successful Howl with Freeze against regular enemies. Howl depends on successful corpse rolls.',
    speed:'Stacks attack speed with additional fire damage per landed hit.',
    hybrid:'Combines direct damage and armor penetration with shield per Howl, speed and additional fire damage.',
    sustain:'Combines speed, critical chance, defensive armor, stronger tonic healing and Freeze against regular enemies.',
  },
};
const reports={};
let reference;
for(const owner of owners){
  reports[owner]={};
  for(const stage of ['rare','epic']){
    const data=JSON.parse(readFileSync(new URL(`benchmarks/build-guide/${owner}-${stage}.json`,import.meta.url),'utf8'));
    assert.equal(data.scenario,stage);
    assert.equal(data.results.length,4);
    reference??=data;
    assert.deepEqual(data.sourceHashes,reference.sourceHashes,'Benchmark source versions differ');
    assert.equal(data.count,reference.count);
    assert.equal(data.first,reference.first);
    for(const result of data.results){
      assert.equal(result.owner,owner);
      assert.equal(result.runs.length,data.count);
      assert.equal(new Set(result.runs.map(run=>run.seed)).size,data.count);
      result.runs.forEach((run,i)=>assert.equal(run.seed,data.first+i));
      assert.equal(result.meanFloor,result.runs.reduce((sum,run)=>sum+run.floor,0)/data.count);
      for(const [boss,stats] of Object.entries(result.bosses)){
        assert.equal(stats.clears,result.runs.filter(run=>run.floor>Number(boss)).length);
        assert.equal(stats.rate,stats.clears/data.count);
      }
    }
    reports[owner][stage]=data;
  }
}
const title=owner=>owner[0].toUpperCase()+owner.slice(1);
// Archive the measured engine revision, even if unrelated working-tree edits follow.
const engineRevision='c0683a575b89dd9430c11d7ddc84ef4434da9ebb';
for(const [path,hash] of Object.entries(reference.sourceHashes)){
  const source=path.startsWith('dist/')
    ?execFileSync('git',['show',`${engineRevision}:${path}`],{cwd:new URL('../',import.meta.url)})
    :readFileSync(new URL('../'+path,import.meta.url));
  assert.equal(createHash('sha256').update(source).digest('hex'),hash,`Benchmark source does not match recorded revision: ${path}`);
}
const ranked=report=>[...report.results].sort((a,b)=>b.meanFloor-a.meanFloor||a.name.localeCompare(b.name));
const name=(owner,key)=>labels[owner][key];
const get=(owner,stage,key)=>reports[owner][stage].results.find(r=>r.name===key);
const pct=n=>(n*100).toFixed(0)+'%';
const score=(owner,stage,key)=>{
  const r=get(owner,stage,key),boss=stage==='rare'?12:24;
  return `${r.meanFloor.toFixed(2)} | ${pct(r.bosses[boss].rate)}`;
};
const gearRow=(owner,key)=>`| ${name(owner,key)} | ${Object.values(get(owner,'rare',key).loadout).map(id=>catalog[catalog[id].base].name).join(' | ')} |`;
const n=reference.count,first=reference.first,last=first+n-1;
const methodology=`Each candidate uses ${n} seeds (${first}–${last}) per stage, starting on floor 1 at 60 simulation ticks per second. All five equipment slots are filled. Auto Roll, Auto Potion and the game’s automatic workshop plan are enabled. No potions are supplied at entry; naturally found potions, tonics, puzzle rewards and other run rewards remain enabled. Dropped equipment is not equipped during a run. Each seed starts from a fresh profile, so no XP, gold or other rewards carry between runs.

| Stage | Gear | Mastery | Pet | Stop condition |
| --- | --- | --- | --- | --- |
| Rare | All Rare, +0 | Both branches rank 0; no advanced skill | Untrained Thteve | Defeat or entry to floor 19 |
| Epic | All Epic, +10 | Both branches rank 3; advanced skill unlocked | Rank 1 Thteve | Defeat or entry to floor 37 |

Mean floor reached counts a death on that floor; it does not mean that floor was cleared. A boss clear means reaching the following floor, including any deaths before the boss in the denominator. Runs stopped at the floor cap contribute the cap to the mean, making capped means lower bounds on unrestricted depth. Comparisons use the same initial seeds, but gear changes how random events unfold; they do not force identical combat rolls. Clear-time averages, where reported, include only successful runs.`;

let guide=`# Hollow Dice equipment builds

For a build tested through the Hollow God, see the [floor-60 clear guide](FLOOR-60-GUIDE.md).

Equipment recommendations based on **${owners.length*4*2*n} simulated runs**, comparing four complete loadouts per class at two progression stages. The two builds below are selected by observed mean floor reached: the Rare and Epic winners, or the Epic runner-up when the same build wins both stages. These are the best observed choices among the tested candidates, not an exhaustive search of the armory.

Small differences can be sampling noise. The [full benchmark report](tests/benchmarks/build-guide/REPORT.md) includes every candidate, confidence intervals, floor caps and reproduction commands. Results apply to the specified stages; they do not establish Super Legendary rankings or performance with other pets and mastery levels.
`;
let report=`# Equipment build benchmark report

Game source revision: [${engineRevision.slice(0,7)}](https://github.com/sunmorgus/hollow-dice/commit/${engineRevision}). Every recorded game-module hash is checked against that commit; later working-tree changes are not part of these measurements.

${methodology}

## Reading the comparisons

There are four preselected candidates per class: the original guide’s two builds plus two alternatives. All four are evaluated on every seed, with no equipment tuning after viewing these results. Selection uses observed mean floor reached, with the two stage winners retained; if one build wins both stages, its Epic runner-up supplies the second recommendation. Rankings and intervals are descriptive results on this sample, not independent validation of an optimized build. No gameplay balance was changed.

Clear rates show Wilson 95% intervals. Mean-floor intervals use mean ± 1.96 standard errors of the capped observations. Intervals are not adjusted for comparing multiple candidates, and small gaps should not be treated as reliable wins. The seed lists and individual outcomes are included in the JSON files.
`;
for(const owner of owners){
  const rareWinner=ranked(reports[owner].rare)[0].name;
  const epicOrder=ranked(reports[owner].epic);
  const selected=[...new Set([rareWinner,epicOrder[0].name])];
  if(selected.length===1)selected.push(epicOrder[1].name);
  const secondary={knight:'Shield',amazon:'Quiver',barbarian:'Off-hand',necromancer:'Tome',druid:'Focus'}[owner];
  const gearHeader=`| Build | Weapon | Chest | Helm | Ring | ${secondary} |\n| --- | --- | --- | --- | --- | --- |`;
  guide+=`\n## ${title(owner)}\n\n${gearHeader}\n${selected.map(key=>gearRow(owner,key)).join('\n')}\n\n`;
  for(const key of selected){
    const role=key===rareWinner&&key===epicOrder[0].name?'Highest observed mean floor at both stages':key===rareWinner?'Highest observed mean floor at Rare':key===epicOrder[0].name?'Highest observed mean floor at Epic':'Epic runner-up';
    guide+=`- **${name(owner,key)}:** ${role}. ${descriptions[owner][key]}\n`;
  }
  guide+=`\n| Build | Rare mean floor | Rare floor 12 clear | Epic mean floor | Epic floor 24 clear |\n| --- | ---: | ---: | ---: | ---: |\n${selected.map(key=>`| ${name(owner,key)} | ${score(owner,'rare',key)} | ${score(owner,'epic',key)} |`).join('\n')}\n`;
  if(epicOrder[0].capped>=n/2){
    guide+=`\nThe Epic results frequently reach the floor-37 cap: ${selected.map(key=>`${name(owner,key)} ${get(owner,'epic',key).capped}/${n}`).join('; ')}. These measurements do not establish which build goes deepest beyond that limit.\n`;
  }
  if(owner==='necromancer')guide+='\nThe leading Necromancer builds are close: the paired mean-floor comparisons with the runner-up include zero at both stages. Treat these as alternatives, not a clear winner.\n';
  report+=`\n## ${title(owner)}\n\n${gearHeader}\n${reports[owner].rare.results.map(r=>gearRow(owner,r.name)).join('\n')}\n`;
  for(const stage of ['rare','epic']){
    const data=reports[owner][stage],boss=stage==='rare'?12:24;
    report+=`\n### ${title(stage)}\n\n| Build | Mean floor (95% interval) | Floor 6 clear | Floor ${boss} clear (95% interval) | At cap | Mean seconds to clear floor ${boss}, successes only |\n| --- | ---: | ---: | ---: | ---: | ---: |\n`;
    for(const r of ranked(data)){
      const stats=r.bosses[boss],lo=Math.max(1,r.meanFloor-1.96*r.floorSE),hi=Math.min(data.config.limit,r.meanFloor+1.96*r.floorSE);
      report+=`| ${name(owner,r.name)} | ${r.meanFloor.toFixed(2)} (${lo.toFixed(2)}–${hi.toFixed(2)}) | ${pct(r.bosses[6].rate)} | ${pct(stats.rate)} (${stats.ci95.map(pct).join('–')}) | ${r.capped}/${n} | ${stats.meanClearSeconds?.toFixed(1)??'—'} |\n`;
    }
    const [leader,runnerUp]=ranked(data);
    const differences=leader.runs.map((run,i)=>run.floor-runnerUp.runs[i].floor);
    const delta=leader.meanFloor-runnerUp.meanFloor;
    const deltaSE=Math.sqrt(differences.reduce((sum,d)=>sum+(d-delta)**2,0)/(n-1)/n);
    const lower=delta-1.96*deltaSE,upper=delta+1.96*deltaSE;
    report+=`\nObserved leader versus runner-up: **${name(owner,leader.name)}** versus **${name(owner,runnerUp.name)}**, paired mean-floor difference **${delta.toFixed(2)}** (approximate 95% interval ${lower.toFixed(2)}–${upper.toFixed(2)}). `;
    report+=lower<=0?'This interval includes zero; the sample does not clearly separate them.\n':'This unadjusted interval excludes zero; the comparison still needs confirmation on fresh seeds.\n';
    report+=`\n[Individual runs and source hashes](${owner}-${stage}.json).\n`;
  }
}
guide+=`\n## Benchmark conditions\n\n${methodology}\n\nItem names in the loadout tables identify designs; use the stated rarity and enhancement level to reproduce the measurements. Freeze does not stop bosses. Upgrading, substituting equipment or changing mastery and pets can change the ranking.\n\n## Reproduce\n\nSee the [full benchmark report](tests/benchmarks/build-guide/REPORT.md#reproduce) for commands and all four candidates per class. The benchmark uses the real [combat engine](dist/game.mjs), [item catalog](dist/armory.mjs) and [expanded equipment](dist/equipment.mjs).\n`;
report+=`\n## Reproduce

From the repository root, run the following for each class: \`knight\`, \`amazon\`, \`barbarian\`, \`necromancer\`, \`druid\`.

\`\`\`sh
node tests/build-guide-benchmark.mjs knight rare ${n} ${first} > tests/benchmarks/build-guide/knight-rare.json
node tests/build-guide-benchmark.mjs knight epic ${n} ${first} > tests/benchmarks/build-guide/knight-epic.json
\`\`\`

After all ten JSON files have been regenerated:

\`\`\`sh
node tests/build-guide-report.mjs
\`\`\`

The runner validates class and slot restrictions, requires five equipped pieces, and fails if a floor exceeds ten simulated minutes. Each JSON records SHA-256 hashes of the benchmark runner and all game JavaScript modules. The report generator checks matching source hashes, the recorded engine revision, sample sizes, unique sequential seeds and aggregate results before writing the documentation. To reproduce this archived report, use the recorded game source revision with these benchmark scripts. When intentionally benchmarking a newer engine, update the report generator’s engine revision after rerunning every case.
`;
writeFileSync(new URL('../BUILD-GUIDE.md',import.meta.url),guide);
writeFileSync(new URL('benchmarks/build-guide/REPORT.md',import.meta.url),report);
console.log(`Generated guide and report for ${owners.length*4*2*n} simulations.`);
