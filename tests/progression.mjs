import assert from 'node:assert/strict';
import {bank, catalog, equip, readProfile} from '../dist/armory.mjs';
import {startRun, heroStats, snapshot, restore, rollSkill, finishSkill, upgradeGear, leaveShop} from '../dist/game.mjs';

const saved = data => JSON.parse(JSON.stringify(data));
const reload = run => restore(saved(snapshot(run)));
const noKarlGift={karlGiftClaimed:true,karlLegendaryGiftClaimed:true,karlSuperTestGiftClaimed:true};
let profile = readProfile(noKarlGift);
profile.stock = ['bone','precision','iron'];
let run = startRun(1,'necromancer');
run.gold = 240;
delete run.banked; // Pre-camp save.
bank(profile,run);
assert.equal(profile.gold,240);
run = reload(run);
bank(profile,run);
assert.equal(profile.gold,240);
assert(!equip(profile,'barbarian','bone'));
assert(equip(profile,'necromancer','bone'));
assert(equip(profile,'necromancer','precision'));
assert(!equip(profile,'necromancer','iron'));
assert(equip(profile,'barbarian','precision'));
profile = readProfile(saved(profile));
assert.equal(profile.gold,10);
assert.equal(profile.loadouts.necromancer.Helm,'bone');
assert.equal(profile.loadouts.barbarian.Helm,undefined);
assert.equal(profile.loadouts.barbarian.Ring,'precision');
assert.equal(run.baseAccuracy,82);
assert.equal(startRun(2,'necromancer',profile).baseAccuracy,87);
assert(equip(profile,'barbarian','precision'));
assert.equal(profile.loadouts.barbarian.Ring,undefined);
assert.equal(profile.loadouts.necromancer.Ring,'precision');
run.gold += 30;
bank(profile,run);
assert.equal(profile.gold,40);
assert.equal(Object.keys(catalog).length,301);

for (const [id,item] of Object.entries(catalog)) {
  for (const owner of ['knight','amazon','barbarian','necromancer']) {
    const p = readProfile({...noKarlGift,gold:1000});
    p.stock = [id];
    const eligible = item.tier < 4 && (!item.owner || item.owner === owner);
    assert.equal(equip(p,owner,id),eligible);
    assert.equal(p.gold,1000-(eligible ? item.cost : 0));
    if (!eligible) continue;
    const fresh = startRun(3,owner,readProfile(saved(p)));
    assert.deepEqual(reload(fresh).perks,item.bonus);
    assert.equal(reload(fresh).loadout[item.slot],id);
  }
}
for (const [owner,weapon,helm] of [
  ['knight','oath','vow'],['amazon','ember','cinder'],
  ['necromancer','fang','bone'],['barbarian','blood','war'],
]) {
  const p = readProfile({...noKarlGift,gold:1000});
  p.stock = [weapon,helm,'scale','might'];
  for (const id of [weapon,helm,'scale','might']) assert(equip(p,owner,id));
  const r = reload(startRun(1,owner,p));
  const attack = heroStats(r).attack;
  assert.equal(attack,heroStats(startRun(1,owner)).attack+1);
  assert.equal(r.defense,10);
  r.hp -= 12;
  r.corpses.push({...r.hero,roll:null});
  r.phase = 'skill';
  assert(rollSkill(r,()=>.9));
  assert(finishSkill(r));
  if (owner === 'knight') {
    assert.equal(r.hp,r.maxHp-5);
    assert.equal(r.defense,13);
  }
  if (owner === 'amazon') {
    assert.equal(r.fireArrows,7);
    assert.equal(heroStats(r).attack,attack+5);
  }
  if (owner === 'barbarian') {
    assert.equal(r.shoutAttacks,8);
    assert.equal(heroStats(r).attack,attack+5);
  }
  if (owner === 'necromancer') assert.equal(r.ally.hp,7);
  r.phase = 'shop';
  r.mats = 16;
  r.defense = 0;
  assert(upgradeGear(r,'defense'));
  assert(upgradeGear(r,'attack'));
  const next = reload(leaveShop(r));
  assert.equal(next.defense,16);
  assert(heroStats(next).maxDefense >= 26);
  assert.equal(next.power,r.power+.25);
  assert.equal(next.gear.attack,1);
  const restart = startRun(2,owner,p);
  assert.equal(restart.defense,10);
  assert.equal(restart.gear.attack,0);
  assert.equal(restart.power,attack);
}
console.log('Progression tests passed');
