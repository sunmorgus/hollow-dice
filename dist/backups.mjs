import {books} from './mastery-books.mjs?v=214';
import {classBonuses,fitsSlot,migrateGear,catalog,readProfile,petProgress,petSkills,equipmentProcs,advancedUnlocked} from './armory.mjs?v=214';
import {enemyType,HERO_CLASSES,BOSS_INTERVAL,BEAR_SECONDS,validAdvancedState,floorRecord,restore,snapshot} from './game.mjs?v=214';

export const sizeLimit=2*1024*1024;
const format='hollow-dice', version=1;
const count=n=>Number.isSafeInteger(n) && n>=0;
const hero=id=>typeof id==='string' && Object.hasOwn(HERO_CLASSES,id);
const item=id=>typeof id==='string' && Object.hasOwn(catalog,id);
const position=o=>Number.isFinite(o?.x) && Number.isFinite(o?.y);
function check(ok) {
  if (!ok) throw Error('Invalid save');
}
function inspect(o,depth=0) {
  check(depth<24);
  if (typeof o==='number') check(Number.isFinite(o));
  if (!o || typeof o!=='object') return;
  for (const k of Object.keys(o)) {
    check(!['__proto__','prototype','constructor'].includes(k));
    inspect(o[k],depth+1);
  }
}
function same(a,b) {
  if (a===b) return true;
  if (!a || !b || typeof a!=='object' || typeof b!=='object' || Array.isArray(a)!==Array.isArray(b)) return false;
  return Object.keys(a).length===Object.keys(b).length &&
    Object.keys(a).every(k=>Object.hasOwn(b,k) && same(a[k],b[k]));
}
function validateRecord(o) {
  const {best,bestClass,classBests}=o;
  check(same({best,bestClass,classBests},floorRecord(o)));
}
function validate(data) {
  inspect(data);
  validateRecord(data);
  const p=data.profile=migrateGear(data.profile);
  // Backups exported before kennel training have no pet XP.
  if (p.training===undefined) p.training=petProgress();
  const normalized=readProfile(p);
  const oldBook=p.mastery?.necromancer?.book;
  if(oldBook&&oldBook.unlocks===undefined)oldBook.unlocks=normalized.mastery.necromancer.book.unlocks;
  p.locked??=[];p.tempered??=[];
  // The Gambler's Tent was added after version-3 backups shipped.
  if (p.gambler===undefined) p.gambler=normalized.gambler;
  else if (p.gambler?.phase==='active') {
    if (p.gambler.outcome===undefined) p.gambler.outcome='';
    if (p.gambler.payout===undefined) p.gambler.payout=0;
  }
  if (p.gambler?.rules===2 && p.gambler.losses===undefined) p.gambler.losses=0;
  if (p.gambler?.playerDice===undefined) p.gambler.playerDice=normalized.gambler.playerDice;
  if (p.gambler?.dealerDice===undefined) p.gambler.dealerDice=normalized.gambler.dealerDice;
  if(p.mercenary===undefined)p.mercenary=normalized.mercenary;
  if (p.ingredients===undefined) p.ingredients=normalized.ingredients;
  if (p.potions===undefined) p.potions=normalized.potions;
  if (p.loadouts && p.mastery && p.loadouts.druid===undefined && p.mastery.druid===undefined) {
    p.loadouts.druid=normalized.loadouts.druid;
    p.mastery.druid=normalized.mastery.druid;
  }
  // Older backups automatically unlocked the capstone when both paths were maxed.
  for (const [owner,skill] of Object.entries(p.mastery??{})) {
    if (skill && skill.masterSkill===undefined && normalized.mastery[owner]) skill.masterSkill=normalized.mastery[owner].masterSkill;
  }
  if ([20,28].includes(p.stock?.length) && same(p.stock,normalized.stock.slice(0,p.stock.length))) p.stock=normalized.stock;
  check(p.version===3 && same(p,normalized));
  check([data.camp,data.autoRoll,data.autoShop,data.autoReplay,data.autoSalvage].every(v=>typeof v==='boolean'));
  check(data.autoPotion===undefined || typeof data.autoPotion==='boolean');
  check(data.stopAtPuzzle===undefined || typeof data.stopAtPuzzle==='boolean');
  check([1,1.5,2].includes(data.speed) && count(data.autoRuns) && [0,1,2,3].includes(data.autoSalvageTier));
  check(data.lastRunFloor==null || (count(data.lastRunFloor) && data.lastRunFloor>0));
  const r=data.run=migrateGear(data.run);
  if (r===null) return;
  if (r.petSkill) {
    const {id,rank,used,cooldown}=r.petSkill;
    check(id===p.pet && rank===p.training[id].rank && typeof used==='boolean');
    if (cooldown!==undefined) check(Number.isFinite(cooldown) && cooldown>=0 && cooldown<=petSkills[id].cooldown);
  }
  check(!data.camp && hero(r.classId) && count(r.floor) && r.floor>0 && r.floor<=10000);
  check(r.masterSkill===undefined || (typeof r.masterSkill==='boolean' && (!r.masterSkill || advancedUnlocked(r.classId,r.ranks,true))));
  if(r.classId==='necromancer'&&r.book&&r.book.unlocks===undefined)r.book.unlocks=books.necromancer.cleanBook(r.book,p.mastery.necromancer.xp).unlocks;
  if(r.book!==undefined)check(books[r.classId]&&same(r.book,books[r.classId].cleanBook(r.book,p.mastery[r.classId].xp)));
  if(r.retinue!==undefined)check(r.classId==='necromancer'&&r.book&&Array.isArray(r.retinue)&&r.retinue.length<=5&&r.retinue.every(a=>position(a)&&a.hp>0&&a.hp<=a.maxHp&&Number.isFinite(a.cooldown)&&['mage','army','golem'].includes(a.role)&&(a.role!=='army'||Number.isFinite(a.life))));
  const perks=classBonuses(r.classId,r.loadout,r.enhancements,r.ranks,r.masterSkill,r.book);
  check(r.bearTime===undefined || (r.classId==='druid' && advancedUnlocked(r.classId,r.ranks,r.masterSkill) && Number.isFinite(r.bearTime) && r.bearTime>=0 && r.bearTime<=BEAR_SECONDS*(1+(perks.master??0)/100)));
  check(validAdvancedState({...r,perks}));
  check(r.weaponSurgeTime===undefined || (Number.isFinite(r.weaponSurgeTime) && r.weaponSurgeTime>=0 && r.weaponSurgeTime<=equipmentProcs.Weapon.duration));
  check(['running','lost','shop','encounter','skill'].includes(r.phase));
  check(Number.isSafeInteger(r.seed) && position(r.hero) && typeof r.message==='string');
  check([r.hp,r.maxHp,r.power,r.defense,r.baseAccuracy,r.cooldown].every(Number.isFinite) && r.maxHp>0);
  check([r.gold,r.kills,r.mats,r.loot].every(count) && (r.banked??0)===r.gold);
  check(['health','accuracy','attack','defense'].every(k=>count(r.gear[k])));
  check(r.enemies.every(e=>position(e) && Number.isFinite(e.hp) && Number.isInteger(e.index) && enemyType(e.index,e.kind)));
  check(r.enemies.every(e=>e.novaPoison===undefined || (r.classId==='necromancer' && (r.book?.active==='poison'||advancedUnlocked(r.classId,r.ranks,r.masterSkill)) && count(e.novaPoison.ticks) && e.novaPoison.ticks>0 && e.novaPoison.ticks<=3 && Number.isFinite(e.novaPoison.time) && e.novaPoison.time>0 && e.novaPoison.time<=1 && count(e.novaPoison.damage) && e.novaPoison.damage>0)));
  check(r.chests.every(position) && [r.arrows,r.shots,r.corpses].every(Array.isArray));
  const drops=r.drops??[];
  check(drops.every(item) && Object.entries(r.loadout).every(([slot,id])=>
    item(id) && fitsSlot(r.classId,catalog[id],slot)));
  const lost=r.phase==='lost';
  check(!r.forfeitSettled && !!r.shopRefreshed===lost && (r.claimed??0)===(lost?drops.length:0));
  if (!lost) validateRecord(data.recordBeforeRun);
  const c=r.checkpoint;
  check(r.bossTokenFloor===undefined||(count(r.bossTokenFloor)&&r.bossTokenFloor>0&&r.bossTokenFloor<=r.floor&&r.bossTokenFloor%BOSS_INTERVAL===0));
  check(r.tokenFind==null||(Number.isFinite(r.tokenFind.time)&&r.tokenFind.time>0&&r.tokenFind.time<=4));
  check(r.autoPotion===undefined || typeof r.autoPotion==='boolean');
  if (r.unsecuredPotions!==undefined) check(Object.entries(r.unsecuredPotions).every(([id,n])=>['mend','ward','munchie'].includes(id)&&count(n)&&n<=(r.potionInventory?.[id]??0)));
  check(r.stopAfterBoss===undefined || (count(r.stopAfterBoss) && r.stopAfterBoss>0 && r.stopAfterBoss%BOSS_INTERVAL===0 && r.stopAfterBoss>=r.floor-1 && r.stopAfterBoss<r.floor+BOSS_INTERVAL));
  if (c?.ingredients) check(['moonmint','emberroot'].every(id=>count(c.ingredients[id]) && c.ingredients[id]<=(r.ingredients?.earned?.[id]??0)));
  if (c) check(count(c.floor) && c.floor<=r.floor && c.floor%BOSS_INTERVAL===0 &&
    count(c.gold) && c.gold<=r.gold && count(c.drops) && c.drops<=drops.length);
  // Only accept serialized game fields. Geometry is rebuilt by the engine.
  const restored=restore(r);
  check(same(r,JSON.parse(JSON.stringify(snapshot(r)))) && restored?.phase===r.phase);
  if(r.puzzle!==undefined)check(same(r.puzzle,restored.puzzle));
}
async function digest(payload) {
  const bytes=new TextEncoder().encode(JSON.stringify(payload));
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
}
export async function encodeBackup(save) {
  const data=JSON.parse(save);
  delete data.importId;
  validate(data);
  const payload={format,version,savedAt:new Date().toISOString(),data};
  const file=JSON.stringify({...payload,checksum:await digest(payload)});
  check(new Blob([file]).size<=sizeLimit);
  return file;
}
export async function decodeBackup(file) {
  if (typeof file!=='string' || file.length>sizeLimit) throw Error('Choose a Hollow Dice backup under 2 MB.');
  let payload;
  try { payload=JSON.parse(file); } catch {}
  if (payload?.format!==format) throw Error('Choose a Hollow Dice backup file.');
  if (payload.version!==version) throw Error('This backup version is unsupported.');
  try {
    const {checksum,...body}=payload;
    check(Number.isFinite(Date.parse(body.savedAt)) && checksum===await digest(body));
    validate(body.data);
    return body;
  } catch { throw Error('This backup is damaged or incomplete.'); }
}
export async function replaceSave(storage,key,source,expected) {
  const {data}=await decodeBackup(source);
  const recovery=await encodeBackup(expected);
  if (storage.getItem(key)!==expected) throw Error('Save changed. Reopen Save backups.');
  const next=JSON.stringify({...data,importId:crypto.randomUUID()});
  // The active slot stays intact if either write fails.
  const slot=key+'-recovery';
  const previous=storage.getItem(slot);
  storage.setItem(slot,recovery);
  try {
    storage.setItem(key,next);
  } catch (error) {
    if (previous==null) storage.removeItem(slot);
    else storage.setItem(slot,previous);
    throw error;
  }
}
