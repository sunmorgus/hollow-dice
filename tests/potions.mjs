import assert from 'node:assert/strict';
import {readProfile,craftPotion,preparePotions,bankIngredients,POTION_RECIPES,forfeitRun,finishRun} from '../dist/armory.mjs';
import {startRun,snapshot,restore,tick,activateCraftedPotions,consumePotion,BOSS_INTERVAL,heroStats,wildPotionAt,WILD_POTION_CHANCE,leaveShop} from '../dist/game.mjs';

const profile=readProfile({gold:300,ingredients:{moonmint:4,emberroot:3}});
assert(craftPotion(profile,'mend'));
assert.equal(profile.gold,240);
assert.equal(profile.ingredients.moonmint,2);
assert.equal(profile.ingredients.emberroot,2);
assert.equal(profile.potions.mend,1);
assert(craftPotion(profile,'ward'));
assert.equal(profile.gold,165);
assert.equal(profile.ingredients.moonmint,1);
assert.equal(profile.ingredients.emberroot,0);
assert.equal(profile.potions.ward,1);
const prepared=preparePotions(profile);
assert.deepEqual(prepared,{mend:1,ward:1,munchie:0});
assert.deepEqual(profile.potions,{mend:0,ward:0,munchie:0});

let run=startRun(4182748254,'knight',profile,1,prepared);
run.hp=run.maxHp;
assert(activateCraftedPotions(run));
assert.equal(run.defense,Math.ceil(run.maxHp*.25));
assert.equal(run.potionInventory.ward,0);
assert(!activateCraftedPotions(run));
assert.equal(run.defense,run.defense);
run.hp=Math.ceil(run.maxHp*.5);
assert(activateCraftedPotions(run));
assert.equal(run.hp,Math.min(run.maxHp,Math.ceil(run.maxHp*.5)+Math.ceil(run.maxHp*.30)));
assert.equal(run.potionInventory.mend,0);

const snackProfile=readProfile({gold:100,ingredients:{moonmint:2,emberroot:2}});
assert(craftPotion(snackProfile,'munchie'));
assert.equal(snackProfile.gold,20);
assert.deepEqual(snackProfile.potions,{mend:0,ward:0,munchie:1});
const snackInventory=preparePotions(snackProfile);
const snackRun=startRun(17,'knight',snackProfile,1,snackInventory);
snackRun.hp=Math.floor(snackRun.maxHp*.65);
const snackHp=snackRun.hp;
const baseAttack=heroStats(snackRun).attack;
assert(activateCraftedPotions(snackRun));
assert.equal(snackRun.hp,snackHp+Math.ceil(snackRun.maxHp*.15));
assert.equal(snackRun.munchieAttacks,5);
assert.equal(heroStats(snackRun).attack,baseAttack*1.1);
assert.equal(snackRun.potionInventory.munchie,0);
const snackResume=restore(JSON.parse(JSON.stringify(snapshot(snackRun))));
assert.equal(snackResume.munchieAttacks,5);
assert.equal(heroStats(snackResume).attack,baseAttack*1.1);

const chestRun=startRun(42,'knight');
chestRun.floor=BOSS_INTERVAL;
chestRun.ingredients={earned:{moonmint:0,emberroot:0},banked:{moonmint:0,emberroot:0}};
const target={...chestRun.hero,reward:'Tonic'};
chestRun.chests=[target];
chestRun.goal={kind:'chest',target};
tick(chestRun,1/60,()=>.5);
assert(target.opened);
assert.equal(chestRun.ingredients.earned.moonmint,1);
assert.equal(chestRun.ingredients.earned.emberroot,1);
const ingredientProfile=readProfile({gold:0});
bankIngredients(ingredientProfile,chestRun);
assert.equal(ingredientProfile.ingredients.moonmint,1);
assert.equal(ingredientProfile.ingredients.emberroot,1);
bankIngredients(ingredientProfile,chestRun);
assert.equal(ingredientProfile.ingredients.moonmint,1);
assert.equal(ingredientProfile.ingredients.emberroot,1);

const saved=restore(JSON.parse(JSON.stringify(snapshot(run))));
assert.deepEqual(saved.potionInventory,{mend:0,ward:0,munchie:0});
assert(Object.hasOwn(POTION_RECIPES,'mend'));
assert(Object.hasOwn(POTION_RECIPES,'ward'));
assert(Object.hasOwn(POTION_RECIPES,'munchie'));

console.log('Greenhouse crafting, automatic potion timing and reload state passed');


// Depleted-shield auto rule: never consume multiple wards while shield remains.
const wardRun=startRun(4,'knight',null,1,{ward:3});
assert(activateCraftedPotions(wardRun));
assert.equal(wardRun.potionInventory.ward,2);
assert(!activateCraftedPotions(wardRun));
wardRun.defense=0;wardRun.hp=15;
assert(activateCraftedPotions(wardRun));
assert.equal(wardRun.potionInventory.ward,1);
// With Auto Potions off, explicit use is independent of thresholds and survives reload.
let manual=startRun(5,'knight',null,1,{mend:2,ward:2,munchie:2});
manual.autoPotion=false;
manual.hp=25;
assert(!activateCraftedPotions(manual));
assert(consumePotion(manual,'mend'));
assert.equal(manual.hp,37);
assert(consumePotion(manual,'ward'));
assert(consumePotion(manual,'munchie'));
manual=restore(JSON.parse(JSON.stringify(snapshot(manual))));
assert.equal(manual.autoPotion,false);
assert.equal(manual.munchieAttacks,5);
assert.deepEqual(manual.potionInventory,{mend:1,ward:1,munchie:1});
assert(!consumePotion(manual,'mend')); // full health
manual.phase='shop';assert(!consumePotion(manual,'ward'));manual.phase='running';
// Checkpoint settlement: only post-boss ingredients are discarded and unused potions return once.
const wallet=readProfile({ingredients:{moonmint:10,emberroot:5}});
manual.ingredients={earned:{moonmint:12,emberroot:3},banked:{moonmint:0,emberroot:0}};
manual.checkpoint={floor:6,gold:0,drops:0,ingredients:{moonmint:8,emberroot:2}};
manual.floor=8;bankIngredients(wallet,manual);
assert(forfeitRun(wallet,manual));
assert.deepEqual(wallet.ingredients,{moonmint:18,emberroot:7});
assert.deepEqual(wallet.potions,{mend:1,ward:1,munchie:1});
assert(!forfeitRun(wallet,manual));
assert.deepEqual(wallet.potions,{mend:1,ward:1,munchie:1});
const defeated=startRun(6,'knight',null,1,{ward:2});
defeated.phase='lost';finishRun(wallet,defeated);finishRun(wallet,defeated);
assert.equal(wallet.potions.ward,3);
console.log('Auto potion toggle, manual consumption, shield depletion, checkpoint ingredients and unused potion refunds passed');


// Wild potions are deterministic bonus loot, with a separate RNG stream.
assert.equal(WILD_POTION_CHANCE,1/200);
const distribution={mend:0,ward:0,munchie:0};
for(let seed=0;seed<50000;seed++) {
  const id=wildPotionAt(seed,17,{x:10.5,y:4.5});
  if(id) distribution[id]++;
}
const finds=Object.values(distribution).reduce((a,b)=>a+b,0);
assert(finds>=190 && finds<=310,JSON.stringify(distribution));
assert(Object.values(distribution).every(n=>n>45),JSON.stringify(distribution));
let wild;
for(let seed=1;seed<=5000;seed++) {
  const candidate=startRun(seed,'knight',null,1,{ward:1});
  if(wildPotionAt(seed,1,candidate.hero)==='ward'){wild=candidate;break;}
}
assert(wild,'find a seeded ward chest');
wild.autoPotion=false;
const wildChest={x:wild.hero.x,y:wild.hero.y,reward:'Gold cache',opened:false};
wild.chests=[wildChest];wild.goal={kind:'chest',target:wildChest};
tick(wild,1/60,()=>.5);
assert(wildChest.opened);
assert.equal(wild.potionInventory.ward,2);
assert.equal(wild.unsecuredPotions.ward,1);
assert.equal(wild.potionFind.id,'ward');
assert.equal(wild.ingredients.earned.moonmint,1);
wild.goal={kind:'chest',target:wildChest};
tick(wild,1/60,()=>.5);
assert.equal(wild.potionInventory.ward,2,'opened chest cannot pay twice');
wild=restore(JSON.parse(JSON.stringify(snapshot(wild))));
assert.equal(wild.unsecuredPotions.ward,1);
assert.equal(wild.potionInventory.ward,2);
const abandoned=readProfile({});
assert(forfeitRun(abandoned,structuredClone(wild)));
assert.equal(abandoned.potions.ward,1,'forfeit refunds crafted but not unsecured finds');
const consumed=structuredClone(wild);
assert(consumePotion(consumed,'ward'));
assert.equal(consumed.unsecuredPotions.ward,0,'wild stock consumed first');
const afterBoss=structuredClone(wild);
afterBoss.floor=6;afterBoss.phase='shop';
const secured=leaveShop(afterBoss);
assert.equal(secured.floor,7);
assert.equal(secured.unsecuredPotions.ward??0,0);
const wallet2=readProfile({});
assert(forfeitRun(wallet2,secured));
assert.equal(wallet2.potions.ward,2,'after boss both bottles are secured');
const defeatedWild=structuredClone(wild);
defeatedWild.phase='lost';
const wallet3=readProfile({});
finishRun(wallet3,defeatedWild);finishRun(wallet3,defeatedWild);
assert.equal(wallet3.potions.ward,2,'defeat returns unused bottles exactly once');
console.log('Wild potion drop rarity, three recipes, seeded pick-up, no duplicate, reload, checkpoint, forfeit and defeat refunds passed',distribution);

for(const [id,recipe] of Object.entries(POTION_RECIPES)){
  for(const qty of [10,100]){
    const ingredients=Object.fromEntries(Object.entries(recipe.ingredients).map(([k,n])=>[k,n*qty]));
    const p=readProfile({gold:recipe.cost*qty,ingredients,potions:{[id]:2}});
    for(const key of ['gold',...Object.keys(ingredients)]){
      const short=structuredClone(p);
      (key==='gold'?short:short.ingredients)[key]--;
      const before=structuredClone(short);
      assert.equal(craftPotion(short,id,qty),false);
      assert.deepEqual(short,before);
    }
    assert(craftPotion(p,id,qty));
    assert.equal(p.gold,0);
    assert.deepEqual(p.ingredients,{moonmint:0,emberroot:0});
    assert.equal(p.potions[id],qty+2);
    const r=startRun(98,'amazon',p,1,preparePotions(p));
    assert.equal(r.potionInventory[id],qty+2);
    r.phase='lost';
    finishRun(p,r);
    assert.equal(p.potions[id],qty+2);
  }
}
for(const qty of [0,2,1.5,-10,'100',Infinity,NaN]){
  assert.equal(craftPotion(readProfile({gold:9000,ingredients:{moonmint:500,emberroot:500}}),'ward',qty),false);
}
console.log('Exact batch costs, shortfalls, stock returns and invalid quantities passed');
