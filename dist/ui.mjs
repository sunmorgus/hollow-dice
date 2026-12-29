import {quickQuote,applyQuickForge} from './quick-forge.mjs?v=210';
import {inventoryUpgrade,readSession,groupRolls,equipUpgrades,readLedger,recordRun,reviewRows,duplicatePreview,recordCleanup,consolidate} from './loot-review.mjs?v=213';
import {createScreenLock} from './keep-awake.mjs';
import {books} from './mastery-books.mjs?v=214';
import {weightText,mods,capacity,gems,modText,prices,smith} from './rolls.mjs?v=201';
import {mercenaryConfig,mercenaryStats,reserveMercenaryFavors,MERC_AURAS,MERC_HIRE_COST,mercenaryAuraDescription} from './mercenary.mjs';
import {puzzleActive,puzzleSymbols,puzzleClue,puzzleReward,tapPuzzle,puzzleHint} from './puzzles.mjs';
import {activitySync} from './live-activity.mjs';
import {regions,bosses,regionName,bossType,creatures} from './depths.mjs';
import {secondaryTypes} from './equipment.mjs';
import {setupBackups} from './backup-ui.mjs?v=214';
import { drawItem } from './item-art.mjs';
import { bonuses,canForge, petGoals, petSkills, trainPet, returnKarl, enhance, enhancementOffer, enhancementLevel, gearDeltas, gearDetails, scrapValue, canSalvage, companions, forgeRank, forgeOffer, forge, passiveBonuses, commonSalvage, salvagePreview, salvageThroughTier, inventoryItems, tiers, salvage, salvageValue, finishRun, forfeitSummary, forfeitRun, bank, bankIngredients, craftPotion, potionQuote, potionBatches, preparePotions, POTION_RECIPES, ingredients as ingredientInfo, classBonuses, advancedSkills, advancedUnlocked, masteryComplete, masterSkillCost, trainMasterSkill, masteryCosts, masteryPaths, runXp, train, catalog, shopOffers, equip, readProfile, slots } from './armory.mjs?v=214';
import { mercHiring,mercenaryAction,mercenaryShopEligible,beginMercenaryShopHire,mercenaryGold,floorRecord, autoResolveBoss, ACTIONS, startingStats, skillStats, rollSkill, finishSkill, BOSS_INTERVAL, ENCOUNTER_DICE, HERO_CLASSES, UPGRADES, encounterOutcome, enemiesLeft, enemyType, heroClass, heroStats, leaveShop, restore, snapshot, startRun, tick,
  resolveEncounterDie, rollEncounterDie, selectEncounterTactic, upgradeCost, upgradeGear, workshopPlan, workshopType, simulateOffline, canConsumePotion, consumePotion, regionUnlocked, unlockedRegion, safeStopReached, bearActive, combatClass, BEAR_SECONDS, BEAR_ATTACK } from './game.mjs?v=214';
import {drawCampAmbient,CAMP_HEROES} from './camp.mjs?v=201';
import { drawCampsite, drawCampStaffs, drawCamp, advanceGaryPose, advanceAllyPose, drawClassPortrait, drawEnemyPortrait, drawScene, drawPotionIcon, drawPuzzleIcon, drawPuzzlePortrait } from './art.mjs?v=214';
import {startGamble,gamblerRoll,gamblerStand,gamblerDealerRoll,continueGamble,claimGamble,GAMBLER_PRIZES,MAX_STREAK,MERC_STREAK} from './gambler.mjs?v=201';

// Browser persistence, offline progress, and top-level UI state.
const elements = new Map();
const byId = id => {
  if (!elements.has(id)) elements.set(id,document.getElementById(id));
  return elements.get(id);
};
const key = 'hollow-dice-auto-v1';
const canvas = byId('scene');
const menu = byId('game-menu');
const speedButtons = [...menu.querySelectorAll('[data-speed]')];
const guide = byId('guide');
const news = byId('whats-new');
const bossIntro = byId('boss-intro');
const introKey = 'hollow-dice-boss-intro-v1';
const druidIntro = byId('druid-intro');
const druidIntroKey = 'hollow-dice-druid-intro-v1';
const gearIntro=byId('gear-intro');
const gearIntroKey='hollow-dice-rolled-gear-v1';
const nathanIntro = byId('nathan-intro');
const nathanIntroKey = 'hollow-dice-nathan-intro-v1';
const reset = byId('reset');
const fullReset=byId('full-reset');
const classPicker = byId('class-picker');
const itemDialog = byId('item-detail');
const campMenu = byId('camp-menu');
const returnDialog=byId('return-karl-dialog');
const salvageDialog = byId('salvage-dialog');
const resetBest = byId('reset-best');
const fullResetStatus=byId('full-reset-status');
const fullResetKeys=[key,key+'-recovery',introKey,druidIntroKey,nathanIntroKey,gearIntroKey];
const equipment = byId('equipment');
const shop = byId('shop');
const encounter = byId('encounter');
const puzzleDialog=byId('puzzle-dialog');
const dieButtons = [...byId('encounter-dice').querySelectorAll('button')];
const rollStage = byId('roll-stage');
const rolledDie = byId('rolled-die');
const rollAction = byId('roll-action');
const pipLayouts = [[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
const pips = Array.from({length:9},() => document.createElement('span'));
rolledDie.append(...pips);
const bannerPips = pips.map(() => document.createElement('span'));
byId('skill-die').append(...bannerPips);
let rolling = false, lastBannerRoll=null;
const DICE_TUMBLE_MS=900;
function showBannerRoll(notice){
  if(!notice?.roll)return;
  showPips(notice.roll,bannerPips);
  if(lastBannerRoll===notice)return;
  lastBannerRoll=notice;
  const die=byId('skill-die');
  die.classList.toggle('dice-tumble',false);
  void die.offsetWidth;
  die.classList.toggle('dice-tumble',true);
}

function showPips(value,dots = pips) {
  dots.forEach((pip,index) => pip.classList.toggle('lit',pipLayouts[value-1].includes(index)));
}
let stored;
try {
  stored = JSON.parse(localStorage.getItem(key));
} catch {
  stored = null;
}
let run = restore(stored?.run) ?? startRun();
if(stored?.run && stored.sessionStats) run.sessionStats=readSession(stored.sessionStats);
const profile = readProfile(stored?.profile,Math.random,floorRecord(stored ?? {}).best);
const ledger=readLedger(stored?.ledger,profile);
const refunds=Object.fromEntries(Object.entries(books).map(([owner,tree])=>
  [owner,tree.enroll(profile.mastery[owner])]));
// Pre-drop saves could hold a camp token during a run with mercenaries disabled.
if(stored?.run&&run.phase!=='lost'&&!run.mercenary&&profile.mercenary.favors){
  run.mercenary={enabled:false,aura:'attack',loadout:{},favors:0,actor:null,hire:null};
  reserveMercenaryFavors(profile,run);
}
// Existing runs did not track gold spent on hiring. Preserve already-started hands.
if(run.mercenary&&run.mercenary.hireBudget===undefined){
  run.mercenary.hireBudget=profile.gold-(run.banked??0);
  run.mercenary.hireSpent=run.mercenary.hireBanked=0;
  if(run.mercenary.hire?.playerDice?.length)run.mercenary.hire.paid=true;
}
if (!profile.lastClass && stored?.run && Object.hasOwn(HERO_CLASSES,stored.run.classId)) {
  profile.lastClass = stored.run.classId;
}
// Runs saved before kennel training keep their companion without gaining a free cast.
run.petSkill ??= {id:profile.pet,rank:0,used:false,cooldown:0};
let storageFailed = false;
bank(profile,run);
// Preserve existing players’ coupled automation choices when migrating older saves.
const legacyAuto = stored?.autoRoll ?? stored?.run?.autoRoll ?? false;
const automation = {
  roll: stored?.autoRoll ?? run.autoRoll ?? true,
  shop: stored?.autoShop ?? legacyAuto,
  replay: stored?.autoReplay ?? legacyAuto,
  equip: stored?.autoEquip===true,
  salvage: stored?.autoSalvage ?? false,
  puzzle: stored?.stopAtPuzzle === true,
  potion: stored?.autoPotion ?? stored?.run?.autoPotion ?? true,
  salvageTier: Number.isInteger(stored?.autoSalvageTier) && stored.autoSalvageTier>=0 && stored.autoSalvageTier<=3 ? stored.autoSalvageTier : 0,
};
run.autoRoll = automation.roll;
run.autoPotion = automation.potion;
const puzzleAuto = () => automation.roll && !automation.puzzle;
const backgroundPlay = () => automation.roll || automation.shop || automation.replay;
let screen = run.phase === 'lost' ? 'lost' : stored?.run ? 'play' : 'ready';
let offlineAt = Number.isSafeInteger(stored?.offlineAt) ? stored.offlineAt : null;
let autoRuns = automation.replay && stored?.run && Number.isSafeInteger(stored.autoRuns)
  ? Math.max(0,stored.autoRuns) : 0;
let lastRunFloor = automation.replay && stored?.run && Number.isSafeInteger(stored.lastRunFloor) && stored.lastRunFloor>0 ? stored.lastRunFloor : null;
let record = floorRecord(stored ?? {});
if (!stored?.classBests && stored?.run && Object.hasOwn(HERO_CLASSES,stored.run.classId)) {
  record = floorRecord(record,stored.run);
}
// Older active saves have no earlier record to restore.
let recordBeforeRun = stored?.recordBeforeRun ? floorRecord(stored.recordBeforeRun) : record;
const speeds = speedButtons.map(button=>Number(button.dataset.speed));
let speed = speeds.includes(stored?.speed) ? stored.speed : 1.5;
let simulationTime = 0;
const step = 1/60;
let last = 0;
let lastSave = 0;
let shown = '';
const camera = {x:run.hero.x*25,y:run.hero.y*25};
let floor = run.floor;
let frameRequest = 0, backgroundTimer=null;
let lastPaint = -Infinity;
let needsPaint = true;
let narrowCanvas = false;
const paintInterval = 1000/30;

function requestFrame() {
  if (!document.hidden) {
    if (!frameRequest) frameRequest=requestAnimationFrame(frame);
  } else if (backgroundPlay() && playingDungeon() && backgroundTimer===null) {
    // Hidden tabs stop animation frames. Run fixed simulation steps without painting.
    last ||= performance.now();
    backgroundTimer=setTimeout(()=>{
      backgroundTimer=null;
      if (document.hidden && backgroundPlay() && playingDungeon()) frame(performance.now());
    },1000);
  }
}

function invalidateScene() {
  needsPaint = true;
  requestFrame();
}

let importing=false;
window.addEventListener('storage',event=>{
  if (event.key===key && event.newValue && JSON.parse(event.newValue).importId!==stored?.importId) {
    importing=true;
    location.reload();
  }
});
function persist(checkpoint) {
  if (importing) return;
  bank(profile,run);
  bankIngredients(profile,run);
  if (run.phase === 'lost') {
    const fresh = !run.shopRefreshed;
    finishRun(profile,run);
    if (fresh && !run.forfeitSettled) {
      const sale = recordRun(ledger,profile,run.drops??[],run.floor,automation.salvage?automation.salvageTier:null,automation.equip?run.classId:null,run);
      if (sale.count) run.autoSalvaged = sale;
    }
  }
  try {
    const camp = screen==='ready' && classPicker.open && !byId('camp').hidden;
    // A waiting workshop/replay has not simulated anything since its countdown
    // began. Preserve that start time so suspended timers cannot erase elapsed time.
    const waitStart=pendingAuto?.run===run && pendingAuto.phase===run.phase ? pendingAuto.startedAt : null;
    offlineAt = offlineEligible() ? Math.trunc(checkpoint ?? waitStart ?? Date.now()) : null;
    localStorage.setItem(key,JSON.stringify({
      importId:stored?.importId,ledger,sessionStats:screen==='ready'?undefined:run.sessionStats,run:screen==='ready' ? null : snapshot(run),camp,profile,...record,speed,autoRoll:automation.roll,
      autoPotion:automation.potion,stopAtPuzzle:automation.puzzle,autoShop:automation.shop,autoReplay:automation.replay,autoRuns,lastRunFloor,autoEquip:automation.equip,autoSalvage:automation.salvage,autoSalvageTier:automation.salvageTier,
      offlineAt,
      recordBeforeRun:screen==='play' ? recordBeforeRun : undefined
    }));
    storageFailed = false;
  } catch {
    storageFailed = true;
  }
  syncLiveActivity();
}

setupBackups(byId,key,()=>{
  persist();
  if (storageFailed) throw Error('Local save unavailable.');
  return localStorage.getItem(key);
},()=>{ importing=true; });

// Optional native integrations; the browser build safely runs without them.
function liveActivityState() {
  const heroName=heroClass(run.classId).name;
  const enemy=run.enemies?.find(candidate=>candidate.hp>0 && (candidate.kind==='boss')) ??
    run.enemies?.find(candidate=>candidate.hp>0);
  const enemyName=enemy ? enemyType(enemy.index,enemy.kind).name : puzzleActive(run)?'Puzzle Master':'Dungeon';
  const legendary=catalog[run.dropNotice?.id]?.tier>=4;
  let phase='running';
  if (screen==='lost' || run.phase==='lost') phase='defeat';
  else if (screen==='ready') phase='ready';
  else if (menu.open || (puzzleActive(run)&&!puzzleAuto())) phase='paused';
  else if (run.phase==='shop') phase='shop';
  else if (run.phase==='skill' || run.phase==='encounter') phase='dice';
  else if (legendary) phase='legendary';
  else if (enemy?.kind==='boss') phase='boss';
  else if (enemy) phase='combat';
  return {
    heroClass:heroName,
    petID:run.petSkill?.id ?? profile.pet,
    isBoss:enemy?.kind==='boss',
    heroHp:Math.max(0,Math.round(run.hp ?? 0)),
    heroMaxHp:Math.max(1,Math.round(run.maxHp ?? 1)),
    enemyName,
    enemyHp:Math.max(0,Math.round(enemy?.hp ?? 0)),
    enemyMaxHp:Math.max(1,Math.round(enemy?.maxHp ?? 1)),
    floor:Math.max(1,Math.round(run.floor ?? 1)),
    phase,
    walkFrame:Math.floor(Date.now()/5000)%4,
    paused:phase==='paused',
    potionAvailable:!!(run.potionInventory?.mend || run.potionInventory?.ward || run.potionInventory?.munchie),
  };
}
const capacitor=globalThis.Capacitor;
const nativeIOS=capacitor?.getPlatform?.()==='ios' && capacitor.isNativePlatform?.()===true;
if (nativeIOS) byId('game-logo').src='icon-ios.png';
const liveActivityPlugin=nativeIOS ? capacitor.Plugins?.HollowDiceActivity : null;
const setScreenLock = createScreenLock(
  globalThis.HollowDiceScreen ? active=>globalThis.HollowDiceScreen.setActive(active)
    : liveActivityPlugin ? active=>liveActivityPlugin.setScreenAwake({active}) : null
);
function syncScreenLock(retry=false) {
  const playing = screen==='play' && run.phase!=='lost' && !classPicker.open && !menu.open;
  setScreenLock(!document.hidden && (playing || autoPhase()==='lost'),retry);
}
window.addEventListener('pagehide',()=>setScreenLock(false));
window.addEventListener('pageshow',()=>syncScreenLock(true));
document.addEventListener('pointerdown',()=>syncScreenLock(true),{passive:true});

function showAppVersion(version) {
  for (const label of document.querySelectorAll('.build-version')) {
    label.textContent=version ? 'v'+version : 'iOS';
  }
}
if (nativeIOS) showAppVersion();
const syncLiveActivity=activitySync(liveActivityPlugin,
  ()=>screen==='play' && run.phase!=='lost' ? liveActivityState() : null,
  ()=>!document.hidden,
  message=>byId('menu-status').textContent=message);
const restartActivity=document.createElement('button');
restartActivity.type='button';
restartActivity.className='quiet';
restartActivity.textContent='Restart Live Activity';
restartActivity.addEventListener('click',()=>syncLiveActivity(true,true));
if (liveActivityPlugin) {
  restartActivity.hidden=true;
  byId('menu-status').after(restartActivity);
}
if (liveActivityPlugin?.addListener) {
  liveActivityPlugin.addListener('activityAction',action=>{
    if (action?.action==='pause' && !menu.open) openMenu();
    if (action?.action==='resume' && menu.open) menu.close();
    if (action?.action==='potion') {
      openMenu();
      const available=!!(run.potionInventory?.mend || run.potionInventory?.ward || run.potionInventory?.munchie);
      byId('menu-status')?.replaceChildren(document.createTextNode(available
        ? 'Tap a potion in the bottom belt to use it, or enable Auto Potions.'
        : 'No crafted potion carried.'));
    }
  });
  liveActivityPlugin.status().then(result=>{
    showAppVersion(result?.version);
    if (result?.supported===false) {
      byId('menu-status')?.replaceChildren(document.createTextNode('Live Activities unavailable.'));
    } else if (result?.enabled===false) {
      byId('menu-status')?.replaceChildren(document.createTextNode('Enable Live Activities in iPhone Settings.'));
    }
  }).catch(error=>console.error('Live Activity status unavailable:',error));
}

const nativeHaptics=globalThis.Capacitor?.Plugins?.HollowDiceHaptics ?? null;
let lastAttackHaptic=-Infinity;
function playHaptic(kind) {
  if (!nativeHaptics) return;
  if (kind==='attack') {
    const now=performance.now();
    if (now-lastAttackHaptic<350) return;
    lastAttackHaptic=now;
  }
  const request=kind==='legendary'
    ? nativeHaptics.notification({type:'success'})
    : nativeHaptics.impact({style:kind==='dice' ? 'medium' : 'light'});
  request?.catch(error=>console.error('Native haptic feedback failed:',error));
}
window.addEventListener('hollowdice:haptic',event=>playHaptic(event.detail));

// Shared companion dialogue and interface helpers.
const companionLines = {
  ready: ["I'm Thteve. Like Steve with a lisp. I also answer to cheese."],
  resume: [
    "You paused. I sat. Who gets a treat?",
    "I can hear a snack bag from three floors down.",
    "I'm guarding the menu. So far, no casualties.",
    "One of us should check the kitchen. I volunteer.",
  ],
  choose: [
    "Pick whoever throws the stick the farthest.",
    "Still no Husky class? I'll speak to Aiden.",
    "You pick the hero. I call dibs on the bones.",
  ],
  lost: [
    "I dug a hole for the loot. Forgot where.",
    "We can try again. I saved your spot.",
    "Good news. I found the way back up.",
  ],
};
const petLines = {
  husky:companionLines,
  beagle:{
    ready:[
      "Mommy said leave it. I left the box.",
      "Is Mommy coming? I saved her a spot. On me.",
    ],
    resume:[
      "Shhh. I heard Mommy blow her nose.",
      "Booooo! It’s me. I got stuck in a tissue.",
      "A whole box of tissues? No thanks. I like ’em used.",
      "Did Mommy ask about me? What exactly did she say?",
      "I haunt the hallway till Mommy comes out of the bathroom.",
    ],
    choose:[
      "I choose Mommy. What do you mean she’s not on the list?",
      "Who’s got a used tissue in their pocket? Be honest.",
    ],
    lost:[
      "Can we go home now? I miss Mommy.",
      "I saw a light. Then I heard Mommy sneeze. Came right back.",
      "Need a tissue? I’ll wait till you’re done.",
    ],
  },
  demon:{
    ready:["By royal decree, the warmest rock by the fire is mine."],
    resume:[
      "We shall adjourn until the crickets are served.",
      "Kneel, good knight. Thou art blocking my sun.",
      "My beard requires no trimming. Dismiss the barber.",
      "Let the record show that I was awake throughout.",
    ],
    choose:[
      "Which of you shall bear my royal heat lamp?",
      "Choose thy champion. I have already chosen my perch.",
    ],
    lost:[
      "Strike this battle from the royal archives.",
      "Arise, my champion. That was a rehearsal.",
      "I hereby banish that floor from my kingdom.",
    ],
  },
};
const nameJokes = [
  "It's Thteve. Like Steve with a lisp. The H is doing a lot of work.",
  "Thteve. Steve with a lisp. Try it with a tennis ball.",
  "Steve? No, Thteve. Say it like you're holding a sock.",
];
let visits = 0;
let jokeIndex = 0;
const lineIndex = {};
let lastScreen;

function greet(id,context) {
  const panel = byId(id);
  const pet = companions[profile.pet];
  if (panel.dataset.pet !== profile.pet) {
    panel.dataset.pet = profile.pet;
    const face = document.createElement('canvas');
    face.width = face.height = 112;
    face.setAttribute('aria-hidden','true');
    drawClassPortrait(face,pet.portrait);
    const words = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = pet.name;
    words.append(name,document.createElement('span'));
    panel.replaceChildren(face,words);
  }
  const lines = petLines[profile.pet][context];
  const index = lineIndex[context] ?? 0;
  const reminder = profile.pet === 'husky' && context !== 'ready' && ++visits % 5 === 0;
  panel.lastChild.lastChild.textContent = reminder
    ? nameJokes[jokeIndex++ % nameJokes.length] : lines[index % lines.length];
  if (!reminder) lineIndex[context] = index+1;
}

const formatStat = (stat,value) => stat === 'accuracy' ? `${value}%`
  : stat === 'attack' ? String(Math.round(value)) : String(value);

const gearGlyphs = {attack:'⚔',health:'\ue005',accuracy:'\ue006',defense:'⛨'};

function gearIcon(stat) {
  const icon = document.createElement('span');
  icon.className = 'gear-icon';
  icon.dataset.stat = stat;
  icon.setAttribute('aria-hidden','true');
  icon.textContent = gearGlyphs[stat];
  return icon;
}

const shopRows = Object.entries(UPGRADES).map(([stat,upgrade]) => {
  const row = document.createElement('div');
  const copy = document.createElement('div');
  const name = document.createElement('strong');
  const detail = document.createElement('div');
  const purchase = document.createElement('button');
  row.className = 'shop-row';
  detail.className = 'shop-effect';
  purchase.className = 'quiet shop-buy';
  purchase.type = 'button';
  detail.textContent = upgrade.effect;
  copy.append(name,detail);
  row.append(gearIcon(stat),copy,purchase);
  byId('shop-upgrades').append(row);
  purchase.addEventListener('click',() => {
    if (!upgradeGear(run,stat)) return;
    if (automation.shop) setAutomation('shop',false);
    byId('shop-status').textContent = `${upgrade.label} upgraded to ${formatStat(stat,heroStats(run)[stat])}.`;
    persist();
    render();
    if (purchase.disabled) byId('leave-shop').focus({preventScroll:true});
  });
  return {stat,upgrade,name,purchase};
});

// Keep the original Armor key in saved loadouts.
const slotLabel = (slot,owner=selectedClass) => slot==='Secondary' ? secondaryTypes[owner] : slot==='Armor' ? 'Chest' : slot;
const secondaryGhost={knight:'shield-rime',amazon:'quiver-venom',barbarian:'hatchet-rime',necromancer:'tome-venom',druid:'focus-venom'};

function renderLoadout(id) {
  byId(id).replaceChildren(...slots.flatMap(slot => {
    const item = gearDetails(catalog[run.loadout?.[slot]],run.enhancements,slot);
    const fallback = slot === 'Weapon' ? heroClass(run.classId).weapon : 'Empty';
    const value = node('dd',item?.name ?? fallback);
    if (item) {
      paintTier(value,item);
      value.prepend(icon(item));
      value.append(node('small',tiers[item.tier].name),node('span',item.description));
    }
    return [node('dt',slotLabel(slot,run.classId)),value];
  }));
}

function renderShop() {
  const stats = heroStats(run);
  const type=workshopType(run.floor);
  byId('shop-title').textContent = type==='boss' ? 'Pre-boss workshop' : type==='midway' ? 'Midway workshop' : 'Workshop';
  byId('shop-mats').textContent = `${run.mats} mats`;
  byId('leave-shop').textContent = type==='boss' ? `Face floor ${run.floor+1} boss` : `Continue to floor ${run.floor+1}`;
  for (const {stat,upgrade,name,purchase} of shopRows) {
    const cost = upgradeCost(run,stat);
    const capped = stat === 'accuracy' && stats.accuracy === 100;
    name.textContent = `${upgrade.label} · ${formatStat(stat,stats[stat])}`;
    purchase.textContent = capped ? 'Maxed' : `Buy · ${cost} mats`;
    purchase.setAttribute('aria-label',capped ? 'Accuracy is maxed'
      : `Upgrade ${upgrade.label.toLowerCase()} for ${cost} materials`);
    purchase.disabled = capped || run.mats < cost;
  }
  const m=run.mercenary, eligible=mercenaryShopEligible(run);
  byId('shop-merc-panel').hidden=!m?.enabled;
  byId('shop-merc-hire').hidden=!eligible;
  byId('shop-merc-status').textContent=m?.actor?('Hired · '+m.actor.hp+'/'+m.actor.maxHp+' HP'):eligible?'Play 21 Dice · 10 gold to hire or rehire.':mercHiring(run)?'Contract in progress.':mercenaryGold(run)<MERC_HIRE_COST?'Need 10 gold to hire.':'Try again at the next shop.';
  if (!shop.open) {
    renderLoadout('shop-loadout');
    byId('shop-hero').dataset.hero = run.classId;
    byId('shop-class').textContent = heroClass(run.classId).name;
    const hurt=run.hp<=run.maxHp/2;
    const canHeal=run.mats>=upgradeCost(run,'health');
    const greeting=hurt ? (canHeal ? 'Hey, take a breath. Health will heal you right now.' :
      'Rough floor, huh? Sit by the fire a minute. I’ve got you.') :
      ['Dude, look at that flame. I could watch it all night.',
       'Made a knife so sharp I cut my sandwich and the plate.',
       'Glad you made it back. How’s that gear holding up?'][Math.floor(run.floor/4+2)%3];
    byId('shop-status').textContent=greeting+' Unspent mats carry over.';
    shop.showModal();
    byId('shop-title').focus({preventScroll:true});
  }
}

function renderSkillRoll() {
  const {name,reward} = skillStats(run.classId,run.perks);
  const value = run.corpses.at(-1).roll;
  byId('encounter-title').textContent = heroClass(run.classId).name+' · '+name;
  byId('encounter-threat').textContent = run.classId==='necromancer' && run.book ? 'Raise or heal summons'+(run.perks.ultimate?' · Charge '+run.perks.ultimate:'') : run.classId === 'necromancer' && run.ally
    ? 'Restore your minion to full HP'+(run.perks.special?' · Poison Nova ready':'') : reward;
  byId('encounter-instruction').textContent = '1–3 · No effect     4–6 · Success';
  byId('encounter-dice').hidden = true;
  rollStage.hidden = !rolling && !value;
  rollAction.disabled = rolling;
  rollAction.textContent = rolling ? 'Rolling…' : value ? 'Continue' : 'Roll d6';
  byId('roll-result').dataset.risk = value && value < 4 ? 'fizzle' : '';
  byId('roll-result').textContent = rolling ? 'Rolling…' : value ? run.corpseNotice.text : '';
  if (value && !rolling) showPips(value);
  if (!encounter.open) {
    encounter.showModal();
    rollAction.focus({preventScroll:true});
  }
}

function renderEncounter() {
  if (run.phase === 'skill') return renderSkillRoll();
  const roll = run.pendingRoll;
  const caster = run.enemies[roll.caster];
  byId('encounter-title').textContent = enemyType(caster.index,caster.kind).name;
  const phase=roll.kind==='phase';
  const move=bossType(caster)?.moves[caster.stage??0];
  byId('encounter-threat').textContent = phase ? move+' · Roll to react' : roll.kind==='opening' ? 'Opening move · '+move : roll.kind === 'revive' ? 'Next move: Raise a minion' : 'Next move: Summon a minion';
  dieButtons.forEach((button,slot) => {
    const face = roll.faces[slot];
    const die = ENCOUNTER_DICE[face];
    button.dataset.face = face;
    button.setAttribute('aria-pressed',String(slot === roll.slot));
    button.querySelector('.die-face').textContent = die.glyph;
    button.querySelector('strong').textContent = die.name;
    button.querySelector('.die-effect').textContent = die.text;
  });
  const outcome = encounterOutcome(run);
  const showRoll = rolling || Boolean(outcome);
  byId('encounter-dice').hidden = phase || showRoll;
  rollStage.hidden = !showRoll;
  rollAction.disabled = rolling || roll.slot == null;
  rollAction.textContent = rolling ? 'Rolling…' : outcome ? 'Continue' : 'Roll d6';
  byId('encounter-instruction').textContent = phase ? '1 Hit + stun · 2 Hit · 3 Block 25% · 4 Block 50% · 5 Dodge · 6 Counter' : showRoll ? ENCOUNTER_DICE[roll.faces[roll.slot]].name
    : '1: Backlash · 2: No effect · 3–6: Success';
  byId('roll-result').dataset.risk = rolling ? '' : outcome?.risk ?? '';
  if (rolling) {
    byId('roll-result').textContent = 'Rolling…';
  } else if (outcome) {
    showPips(outcome.value);
    byId('roll-result').textContent = `Rolled ${outcome.value}. ${outcome.text}`;
  }
  if (!encounter.open) {
    encounter.showModal();
    byId('encounter-title').focus({preventScroll:true});
  }
}

function activeSkill() {
  const surge=run.weaponSurgeTime>0?'ATK +15% ('+Math.ceil(run.weaponSurgeTime)+'s)':'';
  return [primarySkill(),surge].filter(Boolean).join(' · ');
}
function primarySkill() {
  if(run.special?.phase==='armed')return (run.perks.ultimate??advancedSkills[run.classId].name)+' · Ready';
  if(run.special?.phase==='active')return (run.perks.ultimate??advancedSkills[run.classId].name)+(run.special.kind==='amazon'?' · '+run.special.hits+' hits left':'');
  if (bearActive(run)) return `Bear Form · ${Math.ceil(run.bearTime)}s`;
  if(run.retinue?.length)return 'Summons · '+(Number(!!run.ally)+run.retinue.length);
  if (run.ally) return `Minion · ${run.ally.hp}/${run.ally.maxHp} HP`;
  return run.shoutAttacks > 0 ? `+${skillStats(run.classId,run.perks).shout} ATK · ${run.shoutAttacks} swing${run.shoutAttacks === 1 ? '' : 's'}` : '';
}

function renderSkillBanner() {
  if (run.bossNotice && screen === 'play' && run.phase === 'running') {
    const {name,roll,result} = run.bossNotice;
    const banner = byId('skill-banner');
    banner.hidden = false;
    banner.style.setProperty('--skill',roll === 1 ? '#ff9276' : roll === 2 ? '#ccbdba' : '#ffda78');
    byId('skill-die').hidden = false;
    showBannerRoll(run.bossNotice);
    byId('skill-name').textContent = name+' · Rolled '+roll;
    byId('skill-detail').textContent = result;
    return;
  }
  const notice = run.corpseNotice;
  const active = activeSkill();
  const spent = (run.classId === 'amazon' || run.classId === 'barbarian') && notice?.roll >= 4 && !active;
  const banner = byId('skill-banner');
  banner.hidden = spent || screen !== 'play' || run.phase !== 'running' || (!notice?.roll && !active);
  if (banner.hidden) return;
  const [name,,color] = ACTIONS[run.classId];
  const missed = notice?.roll < 4;
  banner.style.setProperty('--skill',missed ? '#ccbdba' : color);
  byId('skill-die').hidden = !notice?.roll;
  if (notice?.roll) showBannerRoll(notice);
  byId('skill-name').textContent = !notice?.roll && !primarySkill() && run.weaponSurgeTime>0 ? 'Attack surge' : name+(notice?.roll ? ' · Rolled '+notice.roll : '');
  byId('skill-detail').textContent = missed ? 'No effect'+(active ? ' · '+active : '') : active || notice.result;
}

const automationLabels = {roll:'Auto Roll',shop:'Auto Shop',replay:'Auto Replay',salvage:'Auto Salvage',equip:'Auto Equip',potion:'Auto Potions',puzzle:'Stop at Puzzle Room'};
const automationHelp = {
  puzzle:'Pause at puzzle rooms even during offline Auto Play. Solve manually to resume.',
  roll:'Automatically roll hero skill and boss tactic dice',
  shop:'Automatically buy dungeon workshop boosts and continue',
  replay:'Automatically restart the same class, difficulty and region after defeat',
  potion:'Automatically consume crafted potions when needed; manual use remains available',
  equip:'Equip direct upgrades for the active hero before salvage. Lock an item to keep it in place.',
  salvage:'Salvage gear up to the selected rarity when a run ends; equipped and enhanced gear is protected',
};
const automationButtons = Object.fromEntries(Object.keys(automationLabels).map(mode=>[
  mode, [byId('menu-auto-'+mode),byId('camp-auto-'+mode)],
]));
const salvageSelectors=[byId('menu-salvage-tier'),byId('camp-salvage-tier')];
byId('camp-menu-button').addEventListener('click',()=>{
  if (screen==='ready' && classPicker.open && campRoom==='hub') campMenu.showModal();
});
byId('camp-menu-close').addEventListener('click',()=>campMenu.close());
function showAutomation() {
  for (const select of salvageSelectors) select.value=String(automation.salvageTier);
  for (const [mode,buttons] of Object.entries(automationButtons)) {
    for (const button of buttons) {
      button.setAttribute('aria-pressed',String(automation[mode]));
      button.textContent = automationLabels[mode]+' '+(automation[mode] ? 'ON' : 'OFF');
      button.title = automationHelp[mode];
    }
  }
}
let pendingAuto=null;
let catchingUp=false;
function cancelAuto() {
  if (!pendingAuto) return;
  clearTimeout(pendingAuto.timer);
  pendingAuto=null;
  byId('auto-shop').hidden=byId('auto-retry').hidden=true;
}
function setAutomation(mode,enabled) {
  automation[mode]=enabled;
  if(mode==='equip' && screen==='ready' && selectedClass){
    const count=enabled?equipUpgrades(ledger,profile,selectedClass,profile.owned):0;
    byId('camp-equip-help').textContent=enabled
      ? (count?count+' slot'+(count===1?'':'s')+' improved':'No direct upgrades')+' · '+heroClass(selectedClass).name+'. New drops checked before salvage. Lock gear to keep it in place.'
      : 'Checks your inventory now and new drops after each run. Only equips gains with no stat loss. Skips locked gear.';
    if(count) updateCampHeroSelection();
  }
  if (mode==='replay' && !enabled) {
    autoRuns=0;
    lastRunFloor=null;
  }
  run.autoRoll=automation.roll;
  run.autoPotion=automation.potion;
  showAutomation();
  renderAutoHud();
  persist();
  syncAuto();
  if (!backgroundPlay() && backgroundTimer!==null) {
    clearTimeout(backgroundTimer);
    backgroundTimer=null;
  }
  renderPotionBelt();
  renderMercenaryRun();
  if(puzzleActive(run)) renderPuzzle();
  invalidateScene();
}
for (const [mode,buttons] of Object.entries(automationButtons)) {
  for (const button of buttons) button.addEventListener('click',()=>setAutomation(mode,!automation[mode]));
}
for (const select of salvageSelectors) select.addEventListener('change',()=>{
  const tier=Number(select.value);
  if (!Number.isInteger(tier) || tier<0 || tier>3) return showAutomation();
  automation.salvageTier=tier;
  showAutomation();
  persist();
});
byId('auto-shop').addEventListener('click',()=>setAutomation('shop',false));
byId('auto-retry').addEventListener('click',()=>setAutomation('replay',false));

function autoPhase() {
  if (news.open || bossIntro.open || druidIntro.open || nathanIntro.open || gearIntro.open || menu.open || equipment.open || guide.open ||
      classPicker.open || reset.open || resetBest.open || encounter.open) return null;
  if (automation.replay && !run.stopAfterBoss && screen==='lost' && run.phase==='lost') return 'lost';
  if (automation.shop && screen==='play' && run.phase==='shop' && shop.open && !byId('merc-hire-dialog').open && !mercHiring(run) && (automation.roll||!mercenaryShopEligible(run))) return 'shop';
  return null;
}

// Use real seconds while the simulation is stopped. Never reuse a timer across runs.
function syncAuto() {
  if (catchingUp) return;
  const phase=autoPhase();
  syncScreenLock();
  if (phase && pendingAuto?.run===run && pendingAuto.phase===phase) return;
  cancelAuto();
  if (!phase) return;
  const buying=phase==='shop';
  const plan=buying ? workshopPlan(run) : [];
  const action=buying ? (plan.length ? plan.map(stat=>UPGRADES[stat].label).join(' + ') : 'Continue')
    : 'Restart as '+heroClass(run.classId).name;
  const stop=byId(buying ? 'auto-shop' : 'auto-retry');
  stop.hidden=false;
  const duration=buying ? 2 : 5;
  const clock=node('strong');
  const label=node('span',action);
  const stopLabel = buying ? 'Stop Auto Shop' : 'Stop Auto Replay';
  stop.replaceChildren(clock,label,node('small',stopLabel));
  const startedAt=Number.isSafeInteger(offlineAt) ? Math.min(Date.now(),offlineAt) : Date.now();
  const job={run,phase,startedAt,deadline:startedAt+duration*1000};
  pendingAuto=job;
  if (offlineEligible() && !Number.isSafeInteger(offlineAt)) persist(startedAt);
  function countdown() {
    if (pendingAuto!==job) return;
    if (job.run!==run || autoPhase()!==phase) return cancelAuto();
    const remaining=job.deadline-Date.now();
    const seconds=Math.ceil(remaining/1000);
    if (seconds>0) {
      clock.textContent=seconds+'s';
      stop.setAttribute('aria-label',action+' in '+seconds+' seconds. '+stopLabel);
      stop.style.setProperty('--remaining',100*seconds/duration+'%');
      job.timer=setTimeout(countdown,remaining-(seconds-1)*1000);
      return;
    }
    // A throttled timeout may wake hours late. Process the entire interval,
    // including any subsequent shops and defeats, not just this one action.
    if (offlineEligible() && Number.isSafeInteger(offlineAt)) {
      catchUpOffline(Date.now());
      render();
      return;
    }
    cancelAuto();
    if (buying) {
      for (const stat of plan) upgradeGear(run,stat);
      continueFromShop();
    } else {
      // Restored defeats may not have been settled yet. finishRun is idempotent.
      persist();
      start(run.classId,true);
      invalidateScene();
    }
  }
  countdown();
}
showAutomation();

function listGear(panel,ids,heading,inventory = false) {
  panel.hidden = !ids?.length && !inventory;
  if (panel.hidden) return;
  const rows = [...new Set(ids)].map(id=>catalog[id]).filter(Boolean).sort((a,b)=>b.tier-a.tier).map(base=>{
    const item=gearDetails(base,profile.enhancements);
    const row = node('div');
    paintTier(row,item);
    const count = inventory ? profile.copies[item.id] : ids.filter(id=>id===item.id).length;
    const label = node('div');
    label.append(node('strong',item.name+(count>1?' ×'+count:'')),
      node('small',tiers[item.tier].name+' · '+(item.owner ? heroClass(item.owner).name : 'All classes')));
    if (inventory) {
      label.append(node('span',item.description));
      if (item.owner && item.owner!==run.classId) row.dataset.restricted='true';
    }
    row.append(icon(item),label);
    return row;
  });
  panel.replaceChildren(node('strong',heading),...rows);
}

function updatePetTimer() {
  const timer=byId('pet-timer'),skill=run.petSkill,pet=companions[skill?.id],ability=petSkills[skill?.id];
  timer.hidden=screen!=='play'||!pet;
  if(timer.hidden)return;
  if(timer.dataset.pet!==skill.id){
    timer.dataset.pet=skill.id;
    drawClassPortrait(byId('pet-hud-art'),pet.portrait);
  }
  const trained=!!skill.rank,seconds=Math.max(0,Math.ceil(skill.cooldown??0));
  const key=[skill.id,skill.rank,seconds].join('/');
  if(timer.dataset.key!==key){
    timer.dataset.key=key;
    timer.dataset.waiting=String(trained&&seconds>0);
    timer.dataset.trained=String(trained);
    byId('pet-hud-status').textContent=!trained?'—':seconds?seconds+'s':'Ready';
    timer.title=pet.name+' · '+(trained?ability.name+' · '+(seconds?seconds+'s remaining':'Ready'):'Untrained');
    timer.setAttribute('aria-label',timer.title);
  }
  byId('pet-hud-progress').style.width=trained?(Math.max(0,Math.min(1,1-(skill.cooldown??0)/ability.cooldown))*100)+'%':'0%';
}

// Potions are always manual-accessible during active play, independently of auto-use.
const potionIds=Object.keys(POTION_RECIPES);
for (const id of potionIds) {
  drawPotionIcon(byId('potion-art-'+id),id);
  byId('potion-'+id).addEventListener('click',()=>{
    if (!playingDungeon() || !consumePotion(run,id)) return;
    persist();
    render();
    syncLiveActivity();
  });
}
function renderPotionBelt() {
  byId('potion-belt').hidden=screen!=='play';
  const found=run.potionFind?.id;
  const notice=byId('potion-find');
  notice.hidden=screen!=='play'||!POTION_RECIPES[found];
  if (!notice.hidden && notice.dataset.id!==found) {
    notice.dataset.id=found;
    drawPotionIcon(byId('potion-find-art'),found);
    byId('potion-find-name').textContent=POTION_RECIPES[found].name+' · +1';
  }
  for (const id of potionIds) {
    const count=run.potionInventory?.[id]??0;
    const button=byId('potion-'+id);
    byId('potion-count-'+id).textContent=String(count);
    button.disabled=screen!=='play' || !canConsumePotion(run,id);
    button.title=POTION_RECIPES[id].effect+' · '+count+' remaining';
    button.setAttribute('aria-label','Use '+POTION_RECIPES[id].name+' · '+count+' remaining');
  }
}

function renderAutoHud() {
  byId('auto-runs').textContent=String(autoRuns);
  byId('last-run-stat').hidden=screen==='ready' || !automation.replay;
  byId('last-run-floor').textContent=lastRunFloor===null?'—':String(lastRunFloor);
}

function renderPuzzle() {
  if(screen!=='play'||!puzzleActive(run)){
    if(puzzleDialog.open)puzzleDialog.close();
    return;
  }
  const p=run.puzzle;
  const lanterns=p.kind==='lanterns';
  byId('puzzle-intro').textContent=lanterns?'Light the rune lanterns to break my seal.':'Find the hidden key to break my seal.';
  byId('puzzle-clue').textContent=puzzleClue(p);
  byId('puzzle-progress').textContent=(lanterns?'Lanterns lit: '+p.progress+'/'+p.solution.length:'Find the key beneath a carving')+(puzzleAuto()?' · Auto-solving':automation.puzzle?' · Paused for puzzle':'');
  byId('puzzle-feedback').textContent=run.message;
  const reward=puzzleReward(run.floor);
  byId('puzzle-reward').textContent='On escape · +'+reward.gold+' gold · +'+reward.mats+' mats';
  for(let i=0;i<p.layout.length;i++){
    const symbol=p.layout[i];
    const lit=p.solution.slice(0,p.progress).includes(symbol);
    const button=byId('puzzle-option-'+i);
    button.dataset.lit=String(lit);
    button.dataset.hint=String(p.hint===symbol);
    button.setAttribute('aria-pressed',String(lit));
    button.setAttribute('aria-label',puzzleSymbols[symbol].name+(lanterns?' lantern':' carving')+(lit?', lit':'')+(p.hint===symbol?', companion hint':''));
    byId('puzzle-label-'+i).textContent=puzzleSymbols[symbol].name;
    drawPuzzleIcon(byId('puzzle-art-'+i),p.kind,symbol,lit);
  }
  const hint=byId('puzzle-hint');
  hint.hidden=!(run.petSkill?.rank>0);
  hint.disabled=!!p.hintUsed;
  hint.textContent=p.hintUsed?'Hint used':'Ask '+companions[profile.pet].name;
  const auto=byId('puzzle-auto');
  auto.textContent=automation.puzzle?'Auto-solve this room':'Auto Roll '+(automation.roll?'ON':'OFF');
  auto.setAttribute('aria-pressed',String(puzzleAuto()));
  auto.title=automation.puzzle?'Solve this puzzle only; keep stopping at future puzzles.':automation.roll?'Auto Roll will solve this puzzle. Tap to solve manually.':'Turn on Auto Roll to solve automatically.';
  if(!puzzleDialog.open){
    drawPuzzlePortrait(byId('puzzle-master-portrait'));
    puzzleDialog.showModal();
  }
}
for(let i=0;i<4;i++)byId('puzzle-option-'+i).addEventListener('click',()=>{
  if(!puzzleDialog.open||!tapPuzzle(run,run.puzzle?.layout[i])) return;
  persist();
  render();
});
byId('puzzle-hint').addEventListener('click',()=>{
  if(!puzzleDialog.open||!puzzleHint(run))return;
  persist();
  renderPuzzle();
});
byId('puzzle-auto').addEventListener('click',()=>{
  if(automation.puzzle&&puzzleActive(run)){while(puzzleActive(run))tapPuzzle(run,run.puzzle.solution[run.puzzle.progress]);persist();render();}
  else setAutomation('roll',!automation.roll);
});
byId('puzzle-menu').addEventListener('click',openMenu);
puzzleDialog.addEventListener('cancel',event=>event.preventDefault());

function renderMasteryHud(id){
  const s=profile.mastery[id];
  const pending=screen==='play'&&!run.shopRefreshed&&!run.forfeitSettled?runXp(run).mastery:0;
  const xp=s.xp+pending;
  let current=xp,goal=0,caption='Next training';
  if(s.book){
    const {progress:pointProgress,legacyBuild,earned}=books[id];
    const projected={...s,xp};
    const step=pointProgress(projected);
    if(step){
      caption='Skill point '+step.next;
      // An older build can be ahead of today's curve. Show lifetime XP
      // until the new schedule catches up to those existing ranks.
      current=legacyBuild(projected)?earned(projected):step.current;
      goal=current+step.remaining;
    }
  }else if(!s.masterSkill){
    const costs=s.ranks.map(rank=>masteryCosts[rank]).filter(Boolean);
    goal=costs.length?Math.min(...costs):masterSkillCost;
  }
  const meter=byId('xp-progress');
  const text=!goal?'MAX':current>=goal?'READY':current+'/'+goal;
  const hint=(goal?caption+' · '+current+'/'+goal+' XP':'Mastery complete')+(pending?' · +'+pending+' XP this run':'');
  if(meter.title===hint)return;
  meter.title=hint;
  byId('xp-count').textContent=text;
  byId('xp-count').dataset.long=String(text.length>7);
  byId('xp-bar').style.width=(goal?Math.min(100,current/goal*100):100)+'%';
  meter.setAttribute('aria-valuemax',goal||1);
  meter.setAttribute('aria-valuenow',goal?Math.min(goal,current):1);
  meter.setAttribute('aria-valuetext',hint);
}

// Shops open at the exit, on the boundary below the floor just cleared.
function renderShopStops(floor,step) {
  const stops=byId('shop-stops');
  if (stops.dataset.floor!==String(floor)) {
    stops.dataset.floor=String(floor);
    const start=floor-step, markers=[], upcoming=[];
    for (let i=1; i<=BOSS_INTERVAL; i++) {
      const stop=start+i;
      if (!workshopType(stop)) continue;
      const marker=node('i');
      marker.className='shop-stop';
      marker.style.top=(i/BOSS_INTERVAL*100)+'%';
      marker.dataset.passed=String(stop<floor);
      markers.push(marker);
      if (stop>=floor) upcoming.push(stop);
    }
    stops.replaceChildren(...markers);
    stops.dataset.hint=upcoming.length ? '. Shops after floor'+(upcoming.length>1?'s ':' ')+upcoming.join(' and ') : '';
  }
  return stops.dataset.hint;
}

function render(remaining = enemiesLeft(run)) {
  updatePetTimer();
  const depth=byId('depth-label');
  depth.hidden=screen!=='play';
  if(!depth.hidden){
    const boss=run.enemies.find(e=>e.kind==='boss' && e.hp);
    const type=bossType(boss);
    const nearby=run.enemies.find(e=>e.hp && (e.mod || creatures[e.kind] || e.kind==='champion') && Math.hypot(e.x-run.hero.x,e.y-run.hero.y)<5);
    const hero=run.hero;
    const status=hero.stun>0?'Stunned':hero.sick>0?'Infected':hero.chill>0?'Chilled':'';
    depth.dataset.danger=String(!!boss?.nextMove);
    byId('depth-name').textContent=type?.name??regionName(run.floor);
    byId('depth-state').textContent=puzzleActive(run)?'Puzzle Master · Exit sealed':run.puzzle?.state==='solved'?'Puzzle solved · Exit unlocked':boss?.nextMove?'⚠ '+boss.nextMove:status || (type ?
      (boss.seated?'Clear the guards':('Phase '+(boss.stage+1)+' · '+(boss.open>0?'Exposed':boss.reflect>0?'Reflect':boss.plating>0?'Plated':boss.hp+' HP'))) :
      nearby ? [nearby.mod,enemyType(nearby.index,nearby.kind).name].filter(Boolean).join(' '):'');
  }
  const found = catalog[run.dropNotice?.id];
  const toast = byId('loot-toast');
  const cue = run.gearNotice;
  const gear = !found && cue && catalog[cue.ids[0]];
  toast.hidden = (!found && !gear) || screen!=='play';
  if (!toast.hidden && gear) {
    const key = 'effect/'+cue.ids.join('/')+cue.text;
    if (toast.dataset.id!==key) {
      toast.dataset.id = key;
      paintTier(toast,gear);
      toast.dataset.kind = 'effect';
      const label = node('span','Gear effect · '+cue.ids.map(id=>gearDetails(catalog[id],run.enhancements).name).join(' + '));
      label.append(node('strong',cue.text));
      toast.replaceChildren(...cue.ids.map(id=>icon(catalog[id])),label);
    }
  } else if (!toast.hidden) {
    const key = 'loot/'+found.id+'/'+run.drops.length;
    if (toast.dataset.id!==key) {
      toast.dataset.id = key;
      toast.dataset.kind = 'loot';
      paintTier(toast,found);
      const count = run.drops.filter(id=>id===found.id).length;
      const label = node('span','Picked up · '+tiers[found.tier].name);
      label.append(node('strong',found.name+(count>1 ? ' ×'+count+' this run' : '')));
      toast.replaceChildren(icon(found),label);
    }
  }
  renderSkillBanner();
  renderPotionBelt();
  const tokenNotice=byId('token-find');
  tokenNotice.hidden=screen!=='play'||!run.tokenFind;
  if(!tokenNotice.hidden)prizeArt(byId('token-find-art'),'mercenary');
  invalidateScene();
  byId('floor').textContent = String(run.floor).padStart(2,'0');
  byId('health').textContent = `${run.hp} / ${run.maxHp}`;
  byId('health-bar').style.width = `${run.hp / run.maxHp * 100}%`;
  const {defense,maxDefense} = heroStats(run);
  byId('defense').textContent = `${defense} / ${maxDefense}`;
  byId('defense-bar').style.width = `${maxDefense ? defense / maxDefense * 100 : 0}%`;
  const bossStep = (run.floor-1)%BOSS_INTERVAL+1;
  const floorsToBoss = BOSS_INTERVAL-bossStep;
  const bossHud = byId('boss-progress');
  byId('boss-distance').textContent = floorsToBoss ? `IN ${floorsToBoss}` : 'HERE';
  bossHud.style.setProperty('--floors',BOSS_INTERVAL);
  byId('boss-bar').style.height = `${bossStep / BOSS_INTERVAL * 100}%`;
  bossHud.parentElement.dataset.arena = String(floorsToBoss === 0);
  bossHud.setAttribute('aria-valuemax',BOSS_INTERVAL);
  bossHud.setAttribute('aria-valuenow',bossStep);
  bossHud.setAttribute('aria-valuetext',(floorsToBoss
    ? `Boss on floor ${run.floor+floorsToBoss}, ${floorsToBoss} ${floorsToBoss === 1 ? 'floor' : 'floors'} away`
    : 'Boss on this floor') + renderShopStops(run.floor,bossStep));
  byId('gold').textContent = profile.gold + run.gold - (run.banked ?? 0);
  byId('hud-tokens').textContent=(screen==='play'?(run.mercenary?.favors??0):profile.mercenary.favors)+'/1';
  byId('mats').textContent = run.mats;
  byId('chests').textContent = `${run.chests.filter(chest => chest.opened).length} / ${run.chests.length}`;
  byId('enemies-left').textContent = remaining;
  const activeClass = screen==='ready' ? profile.lastClass ?? run.classId : run.classId;
  renderMasteryHud(activeClass);
  byId('best').textContent = String(record.classBests[activeClass] ?? '—');
  byId('best').title = HERO_CLASSES[activeClass].name+' · Deepest floor';
  renderAutoHud();
  byId('reset-best-button').disabled = record.best === 0;
  byId('activity').textContent = screen === 'play' ? (run.stopAfterBoss?'Safe stop: floor '+run.stopAfterBoss+' · ':'')+(run.revival?.text ?? run.message)
    : screen === 'ready' ? 'Ready to descend' : screen === 'lost' ? run.message : 'Run paused';
  const overlay = byId('overlay');
  overlay.hidden = screen === 'play';
  if (!overlay.hidden && screen !== lastScreen) greet('run-companion',screen);
  lastScreen = screen;
  byId('restart').disabled = screen !== 'play';
  const safeStop=byId('safe-stop');
  safeStop.hidden=screen!=='play';
  safeStop.setAttribute('aria-pressed',String(!!run.stopAfterBoss));
  safeStop.textContent=run.stopAfterBoss?'Cancel safe stop · Floor '+run.stopAfterBoss:'End Auto Run Safely';
  safeStop.title='Finish the next boss floor and return to camp with all earned rewards';
  for (const button of speedButtons) button.setAttribute('aria-pressed',String(Number(button.dataset.speed)===speed));
  if (run.phase === 'shop') renderShop();
  else if (shop.open) shop.close();
  renderMercenaryRun();
  if (run.phase === 'encounter' || run.phase === 'skill') renderEncounter();
  renderPuzzle();
  const portrait = byId('killer-portrait');
  const killer = screen === 'lost' ? run.defeatedBy : null;
  portrait.hidden = !killer;
  if (killer) drawEnemyPortrait(portrait,enemyType(killer.index,killer.kind),killer.kind === 'boss');
  byId('earnings').hidden = true;
  if (screen === 'lost') {
    listGear(byId('earnings'),run.drops,run.autoSalvaged ? 'Loot found this run' : 'Added to inventory');
    byId('overlay-title').textContent = run.message || `Fell on floor ${run.floor}`;
    byId('overlay-copy').textContent = `${run.kills} defeated · ${run.loot} chests · +${run.gold} gold · ${profile.gold} in wallet`;
    const rank=forgeRank(profile);
    byId('overlay-copy').append(node('br'),`Forge ${rank.level} · +${runXp(run).cleared} XP`+(rank.goal ? ` · ${profile.forgeXp}/${rank.goal}` : ' · Max rank'));
    const petEarned=runXp(run).cleared;
    if (petEarned && run.petSkill) {
      const pet=profile.training[profile.pet];
      byId('overlay-copy').append(node('br'),companions[profile.pet].name+' +'+petEarned+' XP'+(pet.xp>=petGoals[pet.rank]?' · Train at kennel':''));
    }
    if(run.masteryEarned) {
      byId('overlay-copy').append(node('br'),'+'+run.masteryEarned+' '+heroClass(run.classId).name+' mastery XP');
      if(books[run.classId]){
        const {available,points,earned,total}=books[run.classId];
        const s=profile.mastery[run.classId];
        const gained=available(s)-Math.max(0,points(earned(s)-run.masteryEarned)-total(s.book));
        if(gained>0)byId('overlay-copy').append(node('br'),'+'+gained+' skill point'+(gained>1?'s':'')+' at Riley’s');
      }
    }
    if (run.autoSalvaged?.count) {
      const {count,gold,scrap}=run.autoSalvaged;
      byId('overlay-copy').append(node('br'),'Auto Salvage: '+count+' item'+(count===1?'':'s')+' · +'+gold+'g · +'+scrap+' scrap');
    }
    byId('enter').textContent = 'Return to camp';
  } else {
    byId('overlay-title').textContent = 'The descent';
    byId('overlay-copy').textContent = 'Your hero explores, fights, and opens chests automatically.';
    byId('enter').textContent = 'Go to camp';
  }
  syncAuto();
}

function nightmareUnlocked(classId) {
  return (record.classBests[classId] ?? 0)>60;
}

function start(classId,automatic=false,startFloor=run.startFloor ?? 1,checkpoint) {
  stopCampAnimation();
  // Also guard automatic retries from saves made before the class lock.
  startFloor=unlockedRegion(startFloor,record.classBests[classId]??0);
  lastRunFloor = automatic ? run.floor : null;
  autoRuns = automatic ? autoRuns+1 : 0;
  simulationTime=last=0;
  recordBeforeRun = record;
  const preparedPotions=preparePotions(profile);
  run = startRun(undefined,classId,profile,startFloor,preparedPotions,automatic);
  run.sessionStats=readSession();
  reserveMercenaryFavors(profile,run);
  run.autoRoll = automation.roll;
  run.autoPotion = automation.potion;
  record = floorRecord(record,run);
  screen = 'play';
  camera.x = run.hero.x*25;
  camera.y = run.hero.y*25;
  persist(checkpoint);
  if (!catchingUp) render();
}

const campHeroButtons = {};
for (const {id,x,y} of CAMP_HEROES) {
  const info=heroClass(id),button=document.createElement('button');
  button.type='button';
  button.className='camp-hero-choice';
  button.style.setProperty('--hero-x',(x/240*100)+'%');
  button.style.setProperty('--hero-y',(y/352*100)+'%');
  button.setAttribute('aria-label','Select '+info.name);
  button.setAttribute('aria-pressed','false');
  button.addEventListener('click',()=>{
    if (screen==='ready' && campRoom==='hub' && selectedClass!==id) {
      selectedClass=profile.lastClass=id;
      recentDrop=null;
      updateCampHeroSelection();
      syncCampAnimation();
      persist();
      button.focus({preventScroll:true});
    }
  });
  campHeroButtons[id]=button;
  byId('camp-heroes').append(button);
}

function updateCampHeroSelection() {
  for (const [id,button] of Object.entries(campHeroButtons)) {
    const active=id===selectedClass;
    button.dataset.selected=String(active);
    button.setAttribute('aria-pressed',String(active));
  }
  const id=selectedClass,info=heroClass(id);
  byId('party').textContent=info.name;
  byId('camp-class-record').textContent='Deepest floor · '+(record.classBests[id]??0);
  const {ranks,xp,masterSkill}=profile.mastery[id];
  const {available,paths,ultimateCost,unlocked:hasUltimate,missing}=books[id]??{};
  byId('training-ready').textContent=books[id]?(available(profile.mastery[id])||paths.some(k=>xp>=ultimateCost&&!hasUltimate(profile.mastery[id].book,k)&&!missing(profile.mastery[id].book,k).length)?'Train now':''):(ranks.some(n=>xp>=masteryCosts[n]) || (masteryComplete(id,ranks) && !masterSkill && xp>=masterSkillCost)) ? 'Train now' : '';
  const perks=classBonuses(id,profile.loadouts[id],profile.enhancements,profile.mastery[id].ranks,profile.mastery[id].masterSkill,profile.mastery[id].book);
  const base=startingStats(id,perks),skill=skillStats(id,perks);
  byId('camp-class-detail').textContent=info.weapon+' · '+(info.range?'Ranged':'Melee')+'\n'+formatStat('attack',base.attack)+' ATK · '+base.health+' HP · '+base.accuracy+'% ACC';
  byId('camp-class-skill').textContent=skill.name+' · '+skill.reward;
  byId('camp-class-skill').style.color=skill.color;
}

// Camp, greenhouse, and class progression.
let selectedClass, selectedSlot, selectedItem, tab, campRoom, recentDrop;
let campFrame=0,campEnteredAt=0,campLastPaint=-Infinity;
function campVisible() {
  return screen==='ready' && classPicker.open && !byId('camp').hidden && campRoom==='hub' && !document.hidden;
}
function stopCampAnimation() {
  if (campFrame) globalThis.cancelAnimationFrame?.(campFrame);
  campFrame=0;
}
function campAnimationFrame(time) {
  campFrame=0;
  if (!campVisible() || reducedMotion.matches) return;
  if (time-campLastPaint>=100) {
    const ctx=byId('camp-ambient').getContext('2d'),elapsed=Math.max(0,time-campEnteredAt)/1000;
    drawCampAmbient(ctx,elapsed);
    drawCampStaffs(ctx,selectedClass,elapsed);
    campLastPaint=time;
  }
  campFrame=requestAnimationFrame(campAnimationFrame);
}
function syncCampAnimation(reset=false) {
  stopCampAnimation();
  if (!campVisible()) return;
  if (reset) campEnteredAt=performance.now();
  const time=performance.now();
  const ctx=byId('camp-ambient').getContext('2d'),elapsed=reducedMotion.matches?0:Math.max(0,time-campEnteredAt)/1000;
  drawCampAmbient(ctx,elapsed);
  drawCampStaffs(ctx,selectedClass,elapsed);
  campLastPaint=time;
  if (!reducedMotion.matches) campFrame=requestAnimationFrame(campAnimationFrame);
}
const nataliaGreeting='¡Hola! Soy Natalia. ¿Vienes por una poción o a pisarme la albahaca otra vez?';
const herbalistLines=[
  'Yes, that’s my step stool. Go on. Make the joke. I grow the antidote, too.',
  'You’re bleeding on my basil. Sit down, sweetheart. Let me see.',
  nataliaGreeting,
  'I asked for a pinch of mint. Who gave the Barbarian a shovel?',
  'Hummer, honey, drop it. That’s Mommy’s recipe, not a tissue!',
  'Aiden said this squash would never grow. Now he’s forging me a bigger pot.',
  'I told the Gravecaller to leave my compost alone. Twice.',
  'Moonleaf is an old garden remedy. Makes everyone mellow—and very interested in my squash pie.',
  'Aiden says something smells skunky. I told him it’s the compost; he’s a blacksmith, not a botanist.',
  'Mellow Haze is strictly botanical. If anyone gets snacky, there’s bread by the door.',
];
let nextHerbLine=0;
function showHerbalistLine(line) {
  const spanish=line===nataliaGreeting;
  byId('herbalist-name').textContent=spanish ? 'Natalia · Herbolaria' : 'Natalie · Herbalist';
  byId('herbalist-name').lang=byId('herbalist-line').lang=spanish ? 'es' : 'en';
  byId('herbalist-line').textContent=line;
}
function talkToHerbalist() {
  showHerbalistLine(herbalistLines[nextHerbLine]);
  nextHerbLine=(nextHerbLine+1)%herbalistLines.length;
}
byId('talk-herbalist').addEventListener('click',talkToHerbalist);
function renderGarden(crafted=null) {
  const stock=profile.ingredients;
  byId('wallet').textContent=profile.gold+' gold';
  byId('garden-stock').replaceChildren(...Object.entries(ingredientInfo).map(([key,info])=>
    node('span',info.name+' · '+stock[key].toLocaleString())));
  const recipes=Object.entries(POTION_RECIPES).map(([id,recipe])=>{
    const card=node('section');
    card.className='garden-recipe';
    const heading=node('div');
    heading.className='garden-heading';
    heading.append(node('strong',recipe.name),node('span',profile.potions[id].toLocaleString()+' ready'));
    const ingredients=Object.entries(recipe.ingredients).map(([key,n])=>n+' '+ingredientInfo[key].name);
    card.append(heading,node('small',recipe.effect),node('small','Each · '+ingredients.join(' + ')));
    const actions=node('div');
    actions.className='garden-batches';
    for(const quantity of potionBatches){
      const {gold,materials,ready}=potionQuote(profile,id,quantity);
      const action=node('button','Craft ×'+quantity);
      action.type='button';
      action.className='primary';
      action.disabled=!ready;
      const price=gold.toLocaleString()+' gold';
      const cost=materials.map(([key,n])=>n+' '+ingredientInfo[key].name).join(' + ');
      action.append(node('small',price));
      action.title=price+' + '+cost;
      action.setAttribute('aria-label','Craft '+quantity+' '+recipe.name+' · '+action.title);
      action.addEventListener('click',()=>{
        if(campRoom!=='garden' || !craftPotion(profile,id,quantity)) return;
        persist();
        renderGarden({id,quantity});
      });
      actions.append(action);
    }
    card.append(actions);
    if(crafted?.id===id) heading.lastChild.textContent='+'+crafted.quantity+' · '+profile.potions[id].toLocaleString()+' ready';
    return card;
  });
  byId('garden-recipes').replaceChildren(...recipes);
  byId('garden-note').textContent=crafted
    ? 'Crafted '+crafted.quantity+' × '+POTION_RECIPES[crafted.id].name+'. Unused potions return to camp.'
    : 'Chests yield Moonmint. Boss-floor chests also yield Emberroot. You carry your full stock each run. Unused potions return to camp.';
}
let school='poison',focusSkill=0,confirmReset=false;
function renderBook(s){
  const {ultimateCost,missing,unlocked:hasUltimate,unlock,earned,trees,paths,budget,legacyBuild,
    progress:pointProgress,spent,total,parent,learn,respec,available,triggers,resetCost}=books[selectedClass];
  const refunded=refunds[selectedClass];
  byId('wallet').textContent=profile.gold+' gold';
  const b=s.book,t=trees[school],left=available(s),owned=hasUltimate(b,school),needs=missing(b,school);
  const root=byId('skill-paths'),gear=bonuses(profile.loadouts[selectedClass],profile.enhancements);
  const master=gear.master??0;
  root.style.setProperty('--school',t.color);
  root.replaceChildren();
  const old=legacyBuild(s),progress=pointProgress(s);
  const head=byId('skill-xp');
  head.textContent=left+' free · '+total(b)+' spent · '+s.xp+' XP';
  head.append(node('small',progress?progress.remaining+' XP to point '+progress.next:'Point cap reached'));
  if(progress&&!old){
    const bar=node('progress');
    bar.max=progress.cost;bar.value=progress.current;
    bar.setAttribute('aria-label','Progress toward point '+progress.next);
    head.append(bar);
  }
  if(old)root.append(node('small','Your previous build stays active. A free respec gives you '+budget(s)+' points under the new rules.'));
  const tabs=node('div');tabs.className='schools';
  for(const key of paths){
    const button=node('button',trees[key].name);
    button.style.setProperty('--school',trees[key].color);
    button.setAttribute('aria-pressed',String(key===school));
    button.append(node('small',(key===b.active?'★ ':'')+spent(b,key)+'/25'));
    button.onclick=()=>{school=key;focusSkill=0;confirmReset=false;renderBook(s);};
    tabs.append(button);
  }
  const tree=node('div');tree.className='branches';
  const bonus=i=>i===1?gear.first??0:i===2?gear.second??0:0;
  t.skills.forEach(([id,name],i)=>{
    const rank=b.levels[id]??0,extra=rank&&bonus(i);
    const btn=node('button',name),need=parent(school,i);
    btn.dataset.locked=String(!!need&&!b.levels[need[0]]);
    btn.setAttribute('aria-pressed',String(i===focusSkill));
    btn.append(node('small',rank+'/5'+(extra?' +'+extra+' gear':'')));
    btn.onclick=()=>{focusSkill=i;confirmReset=false;renderBook(s);};
    tree.append(btn);
  });
  const ultimate=node('button',t.ultimate);
  ultimate.dataset.locked=String(!owned&&!!needs.length);
  ultimate.append(node('small',owned?(b.active===school?'★ Equipped':'Unlocked'):ultimateCost+' XP'+(needs.length?' · Locked':'')));
  ultimate.setAttribute('aria-pressed',String(focusSkill===5));
  ultimate.onclick=()=>{focusSkill=5;confirmReset=false;renderBook(s);};
  tree.append(ultimate);
  const detail=node('section');
  if(focusSkill===5){
    detail.append(node('strong',t.ultimate),node('span',t.effect));
    if(master)detail.append(node('small','Gear · +'+master+'% '+(school==='summon'?'duration':'radius')));
    if(!owned&&needs.length)detail.append(node('small','Train to rank 1 · '+needs.map(([,name])=>name).join(' and ')));
    else if(!owned&&s.xp<ultimateCost)detail.append(node('small','Need '+(ultimateCost-s.xp)+' more XP'));
    const equip=node('button',owned?(b.active===school?'★ Equipped':'Equip ultimate'):'Unlock & equip · '+ultimateCost+' XP');
    equip.className='primary';
    equip.disabled=owned?b.active===school:!!needs.length||s.xp<ultimateCost;
    equip.onclick=()=>{
      if(hasUltimate(b,school))b.active=school;
      else if(!unlock(s,school))return;
      saveBook();
    };
    detail.append(equip);
  }else{
    const [id,name,text]=t.skills[focusSkill],rank=b.levels[id]??0,need=parent(school,focusSkill);
    const locked=need&&!b.levels[need[0]];
    detail.append(node('strong',name+' · '+rank+'/5'),node('span',text));
    if(bonus(focusSkill))detail.append(node('small','Gear · +'+bonus(focusSkill)+(rank?' bonus ranks':' once learned')));
    const learnBtn=node('button',locked?'Learn '+need[1]+' first':rank===5?'Max rank':!left?'No points left':'Train to '+(rank+1)+' · 1 point');
    learnBtn.className='primary';
    learnBtn.disabled=!!locked||rank===5||!left;
    learnBtn.onclick=()=>{if(learn(s,school,focusSkill))saveBook();};
    detail.append(learnBtn);
  }
  root.append(tabs,tree,detail);
  if(b.active){
    const label=node('label','Cast '+trees[b.active].ultimate);
    const select=node('select');
    for(const [id,name] of Object.entries(triggers)){
      const option=node('option',name);option.value=id;select.append(option);
    }
    select.value=b.trigger;
    select.onchange=()=>{b.trigger=select.value;saveBook();};
    label.append(select);root.append(label,node('small','A successful corpse roll charges one ultimate. The charge carries across floors.'));
  }
  const reset=node('button',old?(confirmReset?'Confirm · Replace '+total(b)+' ranks with '+budget(s)+' points':'Free respec · Rebuild with '+budget(s)+' points'):confirmReset?'Confirm · Refund all '+total(b)+' points'+(earned(s)>s.xp?' + '+(earned(s)-s.xp)+' XP':'')+' for '+resetCost+'g':'Respec all trees · '+resetCost+'g');
  reset.disabled=!total(b)||(!old&&profile.gold<resetCost);
  reset.onclick=()=>{if(!confirmReset){confirmReset=true;renderBook(s);}else if(respec(profile)){focusSkill=0;saveBook();}};
  root.append(reset);
  if(confirmReset){
    const cancel=node('button','Cancel');cancel.onclick=()=>{confirmReset=false;renderBook(s);};root.append(cancel);
  }
  root.append(node('small','Wallet · '+profile.gold+'g. Earn 1 XP per cleared floor from floor 10. The first point is free. Each next point costs 10 XP more than the last, up to 45 points. Rank 1 opens the next skill. Train both branches to the bottom, then spend 10 XP on the ultimate. Equip one at a time.'));
  if(refunded)root.append(node('small','Riley restored '+refunded+' lifetime XP from your old '+heroClass(selectedClass).name+' skills.'));
  function saveBook(){
    confirmReset=false;persist();renderBook(s);
    if(storageFailed)byId('camp-status').textContent='Storage unavailable. Changes last only this session.';
  }
}

function masterySummary() {
  if(books[selectedClass])return books[selectedClass].available(profile.mastery[selectedClass])+' points free';
  const {xp,ranks,masterSkill}=profile.mastery[selectedClass];
  return xp+' XP · '+masteryPaths[selectedClass].map(([name],i)=>{
    const cost=masteryCosts[ranks[i]];
    return name+' '+ranks[i]+(cost ? ' → '+cost+' XP' : ' MAX');
  }).join(' · ')+(masteryComplete(selectedClass,ranks)?(masterSkill?' · Master skill unlocked':' · Master skill → '+masterSkillCost+' XP'):'');
}
function pathsByInvestment(book){const {paths,spent}=books[selectedClass];return [...paths].sort((a,b)=>spent(book,b)-spent(book,a))[0];}
function renderSkills() {
  const {xp,ranks,masterSkill}=profile.mastery[selectedClass];
  byId('skill-owner').textContent=heroClass(selectedClass).name;
  byId('skill-xp').textContent=xp+' mastery XP';
  drawClassPortrait(byId('skill-portrait'),selectedClass);
  byId('skill-paths').className=books[selectedClass]?'grimoire':'';
  byId('skill-help').hidden=!!books[selectedClass];
  if(books[selectedClass]){
    const s=profile.mastery[selectedClass];
    school=s.book.active??pathsByInvestment(s.book);
    focusSkill=0;confirmReset=false;return renderBook(s);
  }
  const paths=masteryPaths[selectedClass].map(([name,,amount,unit],i)=>{
    const rank=ranks[i],cost=masteryCosts[rank];
    const card=node('section');card.className='mastery-branch';card.dataset.maxed=String(rank===masteryCosts.length);
    const value=n=>'+'+(n*amount)+(unit.startsWith('%')?'':' ')+unit;
    const action=node('button',cost ? 'Train · '+cost+' XP' : 'Max rank');
    action.disabled=!cost || xp<cost;
    action.className=action.disabled?'quiet':'primary';
    action.setAttribute('aria-label',name+' · '+action.textContent);
    action.addEventListener('click',()=>{
      if(campRoom!=='skills' || !train(profile,selectedClass,i)) return;
      persist();
      renderSkills();
      byId('camp-status').textContent=storageFailed ? 'Storage unavailable. Changes last only this session.' : name+' trained · '+value(rank+1);
    });
    card.append(node('strong',name+' · '+rank+'/'+masteryCosts.length),
      node('div',rank ? value(rank) : 'Untrained'));
    if(cost) card.append(node('small','Next · '+value(rank+1)+(xp<cost?' · Need '+(cost-xp)+' XP':'')));
    card.append(action);
    return card;
  });
  const special=advancedSkills[selectedClass];
  const complete=masteryComplete(selectedClass,ranks);
  const unlocked=advancedUnlocked(selectedClass,ranks,masterSkill);
  const ready=complete && !unlocked && xp>=masterSkillCost;
  const card=node('section');card.className='mastery-capstone';card.dataset.unlocked=String(unlocked);
  card.append(node('strong',special.name+' · '+(unlocked?'Unlocked':'Locked')),
    node('div',masteryPaths[selectedClass].map(([name],i)=>name+' '+ranks[i]+'/3').join(' · ')),
    node('small',unlocked?(selectedClass==='druid'?'Successful Howl transforms the Druid.':'Successful corpse rolls charge the skill; it activates automatically in range of enemies.'):complete?(ready?'Ready to unlock.':'Need '+(masterSkillCost-xp)+' more XP.'):'Max both mastery paths first.'),
    node('small',special.description));
  if (!unlocked) {
    const action=node('button','Unlock · '+masterSkillCost+' XP');
    action.disabled=!ready;
    action.className=ready?'primary':'quiet';
    action.setAttribute('aria-label',special.name+' · '+action.textContent);
    action.addEventListener('click',()=>{
      if(campRoom!=='skills' || !trainMasterSkill(profile,selectedClass)) return;
      persist();
      renderSkills();
      byId('camp-status').textContent=storageFailed ? 'Storage unavailable. Changes last only this session.' : special.name+' unlocked!';
    });
    card.append(action);
  }
  paths.push(card);
  byId('skill-paths').replaceChildren(...paths);
}
byId('open-skills').addEventListener('click',()=>visitCamp('skills'));

function closeItemDetail(restoreFocus=true) {
  if (!itemDialog.open) return;
  itemDialog.close();
  if(reportPosition!==null){
    const position=reportPosition;
    reportPosition=null;
    byId('item-detail-close').textContent='Back to gear';
    if(restoreFocus){
      visitCamp('hub');
      showLoot();
      lootDialog.scrollTop=position;
      return;
    }
  }
  if (restoreFocus) {
    const tile=Array.from(byId('stock').children).find(el=>el.dataset.itemId===selectedItem);
    (tile ?? byId('camp-back')).focus({preventScroll:true});
  }
}
function openItemDetail() {
  if (!selectedItem || byId('compare').hidden || itemDialog.open) return;
  byId('item-detail-status').textContent='';
  itemDialog.showModal();
  itemDialog.scrollTop=0;
  byId('item-detail-title').focus({preventScroll:true});
}
byId('item-detail-close').addEventListener('click',()=>closeItemDetail());
itemDialog.addEventListener('cancel',event=>{
  event.preventDefault();
  closeItemDetail();
});
const diePips={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
function renderGamblerDice(side,state,animate=false) {
  const target=byId('gambler-'+side+'-dice');
  const pair=state[side+'Dice']?.at(-1);
  const sum=state[side+'Rolls']?.at(-1);
  target.replaceChildren();
  if (pair && pair.every(n=>diePips[n])) {
    for (const n of pair) {
      const die=document.createElement('div');
      die.className='gambler-die'+(animate?' tumble':'');die.setAttribute('role','img');die.setAttribute('aria-label',String(n));
      for (let j=0;j<9;j++) {
        const pip=document.createElement('i');
        if(diePips[n].includes(j)) pip.className='pip';
        die.append(pip);
      }
      target.append(die);
    }
  } else {
    const tile=document.createElement('span');
    tile.className='gambler-dice-placeholder';
    tile.textContent=sum===undefined?'—':'Roll: '+sum;
    target.append(tile);
  }
  const total=byId('gambler-'+side+'-total');
  total.dataset.score=(state[side+'Total']>21?'bust':state[side+'Total']===21?'perfect':'normal');
}
let pendingDealer=null, gamblerRolling=null, nathanVisit=-1;
const nathanGreetings=[
  'Built this damn cabin with my own fucking hands. The roof still leaks like a bastard.',
  'Mum’s got the green thumb. Mine’s got splinters, dirt, and a fucking hairline that quit early.',
  'Hairline’s got two arches. That’s craftsmanship, if I say so myself, you cheeky bastard.',
  'Been planting all morning; now I’m ready to lose money on these shitty dice. Beautiful.',
  'If Natalie asks, these herbs are for the garden. This fucking wager is none of her business.',
  'I built the table from salvaged oak. One leg’s crooked as shit, and the dice are worse.',
  'This cabin’s my pride and joy. That roof took three tries and enough swearing to wake the fucking dead.',
  'A good planter needs straight boards. A good gambler needs a lucky bastard of a roll. Fuck me, I’m overdue.',
  'Dirt under my nails, mud on my boots, and a fucking terrible betting strategy. Welcome.',
  'Don’t tell Mum I’m gambling. She’ll make me weed the greenhouse till fucking winter.',
  'The dice aren’t loaded. They’re just little plastic bastards with no fucking respect.',
  'Rain ruined my seedlings. If these dice screw me too, I’m setting the damn table on fire. Probably.',
  'Natalie’s herbs cure everything, they say. Nothing cures a shit roll, though. I fucking checked.',
  'I can build a bench, a greenhouse, a whole damn cabin. Can’t build a winning streak for shit.',
  'Grab a chair. It’s sturdy-ish; built it after three ciders and one hell of a fucking splinter.',
  'Every board in here has a story. Most involve me swearing at a saw and calling it a useless bastard.'
];
const nathanDialogue={
  player:[
    'Your roll. Don’t fuck it up; that contract’s getting closer.',
    'Come on, the dice won’t roll themselves, and I’ve got damn weeds to pull.',
    'Roll, stand, pray. Same shit as building a greenhouse in a storm.',
    'You’re up. Let’s see if fortune’s finally done being a bastard.',
    'No pressure, but that wager’s sitting there looking vulnerable as hell.',
    'Go on then. Make a choice before my fucking coffee goes cold.'
  ],
  close:[
    'Damn, that’s close to 21. What’ll it be: brave or busted?',
    'One bad roll and this whole hand goes straight to shit.',
    'That’s a dangerous total. I’d say stand, but I’m a terrible fucking influence.',
    'You sure? Those dice are vicious little bastards.',
    'Hold steady. Next roll could make you a legend or a cautionary fucking tale.'
  ],
  dealer:[
    'My turn. Let’s see whether these dice are rotten little bastards.',
    'All right, let’s see if fortune’s less of a bastard to me this fucking time.',
    'I built that dice tray; let’s make it earn its damn keep.',
    'Hold your breath. I hate giving these fucking dice control.',
    'Come on, Nathan. Don’t make a complete ass of yourself in front of the guests.'
  ],
  win:[
    'Damn, well played. Your contract’s getting closer.',
    'You got me this time, you lucky bastard. Keep that streak going.',
    'Well, shit. That’s a clean win. Respect, you smug bastard.',
    'You earned that one. Try not to spend it all on questionable fucking dice.',
    'Look at that, you’re better at this than my lousy luck. Take your fucking winnings.',
    'Fine hand. I’m not even mad—well, maybe a little. Shit, maybe a lot.'
  ],
  perfect:[
    'Perfect 21? Well, shit. You couldn’t have built a better fucking hand.',
    'Twenty-one on the nose. That’s damn fine rolling, you lucky bastard.',
    'A perfect 21! You lucky, magnificent bastard. Take the fucking prize.'
  ],
  tie:[
    'A tie? These damn dice won’t even pick a side. Your prize stays, at least.',
    'Even again. This game’s got the guts to bore us both. What the hell.',
    'Push. No winner, no loser, and no damn reason to gloat.',
    'Tied. At least the dice couldn’t screw either of us this time, the little shits.',
    'A draw. Let’s call it a strategic pause, not a fucking curse upon our luck.'
  ],
  bust:[
    'Shit, over 21. That’s the round.',
    'Over 21. Those dice are ruthless little bastards. Fucking hell.',
    'Ah, busted. The table wins again, the smug wooden bastard.',
    'Too many pips. Happens to the best of us—and to me twice a damn day.'
  ],
  loss:[
    'Ah, hell. The dice took your stake. They’re cruel little bastards.',
    'That’s the round. The house wins; the house is a man in a shed, so… sorry as shit.',
    'Bad luck. I’d blame the dice, but I built this table and they’re innocent for once. Damn it.',
    'Lost this one. Shit happens; I’ll put the fucking kettle on.'
  ],
  claimed:[
    'Enjoy the spoils. I’ve got some damn planters to finish.',
    'Good. Get that prize out of my sight before I try to win it back, you lucky bastard.',
    'All claimed? Great. Now I can stop pretending this fucking table likes me.',
    'Take your winnings. I’ll be swearing at the fence if you need me. Damn fence.'
  ]
};
function nathanLine(lines,state){
  const score=(state?.playerTotal??0)+(state?.dealerTotal??0);
  const seed=Math.max(0,nathanVisit)*11+(state?.roundId??0)+(state?.streak??0)+score;
  return lines[seed%lines.length];
}
function prizeArt(canvas,prize){
  const id=({gold:'tithe',forge:'iron',potion:'brew',gear:'knight-iron',treasure:'high-roller-3'})[prize];
  canvas.width=canvas.height=prize==='potion'?16:24;
  if(prize==='mercenary'){
    const ctx=canvas.getContext('2d'),r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
    r(4,2,16,20,'#402a22');r(6,3,12,17,'#d3b67b');r(8,6,8,2,'#74553a');r(8,10,8,1,'#74553a');r(8,13,5,1,'#74553a');r(13,15,6,6,'#9c4536');r(14,16,4,4,'#e5a65b');return;
  }
  if(prize==='potion')drawPotionIcon(canvas,'mend');
  else if(prize==='gold'||prize==='forge'||prize==='herb'){
    const ctx=canvas.getContext('2d');
    const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
    if(prize==='gold'){
      rect(5,5,12,3,'#38201d');rect(7,3,8,4,'#e3ae54');rect(4,8,16,12,'#39241e');
      rect(6,9,12,10,'#a56837');rect(7,10,3,7,'#deaa5f');rect(7,7,10,2,'#edc378');
      rect(12,15,8,7,'#53351d');rect(13,16,6,5,'#efbb47');rect(14,17,2,3,'#fff1a2');
    }else if(prize==='forge'){
      rect(3,4,18,6,'#191b28');rect(5,5,14,4,'#aab7c3');rect(8,9,8,7,'#6f7a8b');
      rect(5,16,14,5,'#202437');rect(6,17,12,3,'#b3bdc4');rect(8,9,2,6,'#c2c8cf');
    }else{
      rect(11,5,2,16,'#567850');rect(5,6,6,5,'#8ed6a0');rect(13,3,6,6,'#a0e3a8');
      rect(4,13,7,5,'#80b77f');rect(13,11,7,5,'#6dc084');rect(10,20,4,2,'#a8d5a0');
    }
  }else drawItem(canvas,catalog[id]?.base||id,catalog[id]?.art);
}
const rewardDialog=byId('gambler-reward-dialog');
function rewardRow(name,detail,draw,color='#eecb90'){
  const row=node('div');row.className='reward-item';row.style.setProperty('--reward-color',color);
  const art=node('canvas');art.width=art.height=24;art.setAttribute('aria-hidden','true');draw(art);
  const captions=node('div');captions.append(node('strong',name),node('small',detail));row.append(art,captions);return row;
}
function showRewardDialog(state,rows=null){
  const claimed=Array.isArray(rows),contract=state.prize==='mercenary',limit=contract?MERC_STREAK:MAX_STREAK,ready=state.streak>=limit;
  byId('gambler-reward-title').textContent=claimed?'Rewards claimed!':ready?(contract?'Hiring token earned!':'Five-win streak!'):contract&&['Bust','Dealer wins'].includes(state.outcome)?'Round lost · Keep playing':state.playerTotal===21?'Perfect 21!':'Victory!';
  byId('gambler-reward-subtitle').textContent=GAMBLER_PRIZES[state.prize].name+' · '+state.streak+' / '+limit+' wins'+(contract?' · '+(state.losses??0)+' losses':'');
  prizeArt(byId('gambler-reward-art'),state.prize);
  byId('gambler-reward-items').replaceChildren(...(claimed?rows:[rewardRow(prizePreview(state,state.prize),(contract?'Contract progress':'Prize on the table'),art=>prizeArt(art,state.prize))]));
  byId('gambler-reward-note').textContent=claimed?'Added to your camp inventory.':contract?(ready?'Claim the token to guarantee a failed dungeon contract.':'Win '+(limit-state.streak)+' more round(s) before your second loss.') :ready?'You cleared the whole streak. Claim your prize!':'Claim your prize now or risk it in another round.';
  byId('gambler-reward-claim').hidden=claimed||(contract&&!ready);
  byId('gambler-reward-continue').hidden=claimed||ready;
  byId('gambler-reward-close').hidden=!claimed&&(!contract||ready);
  if(!rewardDialog.open)rewardDialog.showModal();
}
function claimNathan(){
  if(campRoom!=='gambler'||gamblerRolling===profile.gambler||profile.gambler?.phase!=='claim')return;
  const previous={favors:profile.mercenary.favors,gold:profile.gold,scrap:profile.scrap,copies:{...profile.copies},potions:{...profile.potions},ingredients:{...profile.ingredients}};
  const state=claimGamble(profile,catalog);if(state.phase!=='settled')return;persist();renderGambler();
  const rows=[];
  if(profile.mercenary.favors>previous.favors)rows.push(rewardRow('Mercenary hiring token','Guarantees the next failed contract',art=>prizeArt(art,'mercenary')));
  for(const [key,label,prize] of [['gold','Gold','gold'],['scrap','Scrap','forge']]){
    const n=profile[key]-previous[key];if(n>0)rows.push(rewardRow('+'+n+' '+label,'Camp resources',art=>prizeArt(art,prize)));
  }
  for(const [id,count] of Object.entries(profile.potions)){const n=count-(previous.potions[id]||0);if(n>0)rows.push(rewardRow(POTION_RECIPES[id].name+' ×'+n,'Potion',art=>{art.width=art.height=16;drawPotionIcon(art,id)},'#cda4ef'))}
  for(const [id,count] of Object.entries(profile.ingredients)){const n=count-(previous.ingredients[id]||0);if(n>0)rows.push(rewardRow(ingredientInfo[id].name+' ×'+n,'Ingredient',art=>prizeArt(art,'herb'),'#9de9a9'))}
  for(const [id,count] of Object.entries(profile.copies)){
    const n=count-(previous.copies[id]||0),gear=catalog[id];
    if(n>0&&gear)rows.push(rewardRow(gear.name+' ×'+n,tiers[gear.tier].name+' · '+(gear.gamblerExclusive?'Nathan’s exclusive':gear.slot),art=>drawItem(art,gear.base,gear.art),tiers[gear.tier].color));
  }
  showRewardDialog(state,rows);
}
function challengeNathan(){
  if(campRoom!=='gambler'||gamblerRolling===profile.gambler||profile.gambler?.phase!=='claim'||profile.gambler.streak>=(profile.gambler.prize==='mercenary'?MERC_STREAK:MAX_STREAK))return;
  if(rewardDialog.open)rewardDialog.close();
  continueGamble(profile);persist();renderGambler();
}
byId('gambler-reward-claim').addEventListener('click',claimNathan);
byId('gambler-reward-continue').addEventListener('click',challengeNathan);
byId('gambler-reward-close').addEventListener('click',()=>rewardDialog.close());

function prizePreview(state,prize){
  const n=state.streak||0;
  if(prize==='mercenary')return n>=MERC_STREAK?'1 hiring token':n+' wins · '+(state.losses??0)+' losses';
  const bonus=state.perfect?' · '+state.perfect+' bonus scrap':'';
  if(prize==='gold')return (state.wager*(n+1))+' gold'+bonus;
  if(prize==='forge')return (3*n)+' scrap'+bonus;
  if(prize==='potion')return n+' random potion'+(n===1?'':'s')+' + '+n+' Moonmint'+bonus;
  return n+' '+(prize==='gear'?'Uncommon/Rare':'Rare/Epic')+' gear'+(prize==='treasure'&&n===MAX_STREAK?' + exclusive Epic gear':'')+bonus;
}
function renderMercenaryCamp(){
  const m=profile.mercenary;
  byId('merc-enabled').checked=m.enabled;
  byId('merc-aura').value=m.aura;
  byId('merc-aura-description').textContent=mercenaryAuraDescription(m.aura,1)+' · Floor 61: '+mercenaryAuraDescription(m.aura,61).split(' · ')[1]+' · Floor 121: '+mercenaryAuraDescription(m.aura,121).split(' · ')[1];
  const stats=mercenaryStats(1,bonuses(m.loadout,profile.enhancements));
  const late=mercenaryStats(61,bonuses(m.loadout,profile.enhancements));
  byId('merc-stats').textContent=`Floor 1 · ${stats.hp} HP · ${stats.attack} ATK · ${Math.round(stats.armor*100)}% armor | Floor 61 · ${late.hp} HP · ${late.attack} ATK · ${Math.round(late.armor*100)}% armor`;
  byId('merc-token-badge').textContent='Tokens '+m.favors+'/1';
  byId('merc-token-badge').setAttribute('aria-label',m.favors+' of 1 hiring tokens');
  byId('merc-token-badge').dataset.ready=String(m.favors>0);
  byId('merc-token').textContent='Earn a token by winning two of three camp rounds or a rare boss drop (5%). It guarantees your next failed contract.';
  byId('merc-open-gear').textContent='Nathan & Gear · '+Object.keys(m.loadout).length+'/5 equipped';
  if(byId('merc-gear-dialog').open)renderMercGear();

}
byId('merc-aura').addEventListener('change',e=>{if(Object.hasOwn(MERC_AURAS,e.target.value)){profile.mercenary.aura=e.target.value;persist();renderMercenaryCamp();}});
byId('merc-enabled').addEventListener('change',e=>{profile.mercenary.enabled=e.target.checked;persist();renderMercenaryCamp();});
// Mirror the hero's rarity-colored equipment slots and paged inventory.
let mercSlot=null,mercSelected=null,mercPage=0,mercCommonFirst=false;
const mercGearDialog=byId('merc-gear-dialog');
function renderMercGear(){
  const m=profile.mercenary,stats=mercenaryStats(1,bonuses(m.loadout,profile.enhancements));
  byId('merc-gear-stats').textContent=stats.hp+' HP · '+stats.attack+' ATK · '+Math.round(stats.armor*100)+'% armor';
  byId('merc-slots').replaceChildren(...slots.map(slot=>{
    const b=node('button'),item=catalog[m.loadout[slot]];
    b.append(node('strong',slot==='Armor'?'Chest':slot));
    if(item){paintTier(b,item);b.append(icon(item),node('small',tiers[item.tier].name));}
    else{const ghost=icon(catalog[({Weapon:'knight-iron',Armor:'iron',Helm:'steel',Ring:'precision',Secondary:'oath'})[slot]]);ghost.className='ghost';b.append(ghost);}
    b.setAttribute('aria-label',slot+' · '+(item?.name??'Empty'));b.setAttribute('aria-pressed',String(mercSlot===slot));
    b.addEventListener('click',()=>{mercSlot=mercSlot===slot?null:slot;mercSelected=mercSlot?m.loadout[slot]??null:null;mercPage=0;renderMercGear()});
    return b;
  }));
  const items=inventoryItems(profile,mercSlot).filter(i=>i.tier<=3).sort((a,b)=>(mercCommonFirst?a.tier-b.tier:b.tier-a.tier)||a.name.localeCompare(b.name));
  const pages=Math.max(1,Math.ceil(items.length/20));mercPage=Math.min(mercPage,pages-1);
  byId('merc-filter-title').textContent=mercSlot?(mercSlot==='Armor'?'Chest':mercSlot)+' inventory':'Shared inventory';
  byId('merc-filter-all').hidden=!mercSlot;
  byId('merc-sort').textContent='Sort: '+(mercCommonFirst?'Common first':'Rarest first');
  byId('merc-stock').replaceChildren(...items.slice(mercPage*20,mercPage*20+20).map(item=>{
    const b=node('button');b.className='item-tile';paintTier(b,item);b.append(icon(item));
    b.setAttribute('aria-label',tiers[item.tier].name+' '+item.name);b.setAttribute('aria-pressed',String(mercSelected===item.id));b.dataset.itemId=item.id;
    if(m.loadout[item.slot]===item.id)b.append(node('small','✓'));
    b.addEventListener('click',()=>{mercSelected=item.id;renderMercGear()});return b;
  }));
  byId('merc-empty').hidden=!!items.length;byId('merc-pages').hidden=pages===1;
  byId('merc-page-count').textContent=(mercPage+1)+' / '+pages;
  byId('merc-prev').disabled=mercPage===0;byId('merc-next').disabled=mercPage+1>=pages;
  const detail=byId('merc-item-detail'),item=catalog[mercSelected];
  detail.hidden=!item||!items.some(i=>i.id===mercSelected);detail.replaceChildren();
  if(!detail.hidden){
    const gear=gearDetails(item,profile.enhancements,item.slot),current=m.loadout[item.slot],equipped=current===item.id;
    const next={...m.loadout};if(equipped)delete next[item.slot];else next[item.slot]=item.id;
    const after=mercenaryStats(1,bonuses(next,profile.enhancements));
    const title=node('div');title.className='merc-item-title';title.append(icon(item),node('strong',gear.name+' · '+tiers[item.tier].name));
    const delta=(n,v)=>n===v?'—':(v>n?'+':'')+(v-n);
    const comparison='HP '+delta(stats.hp,after.hp)+' · ATK '+delta(stats.attack,after.attack)+' · Armor '+delta(Math.round(stats.armor*100),Math.round(after.armor*100))+'%';
    const action=node('button',equipped?'Unequip':'Equip on Nathan');action.className='primary';
    action.addEventListener('click',()=>{if(!profile.owned.includes(item.id)||item.tier>3)return;profile.mercenary=mercenaryConfig({...m,loadout:next},catalog,profile.owned,profile.copies);persist();renderMercenaryCamp();});
    detail.append(title,node('p',gear.description),node('small',comparison),action);
  }
}
byId('merc-open-gear').addEventListener('click',()=>{mercSlot=mercSelected=null;mercPage=0;mercGearDialog.showModal();renderMercGear()});
byId('merc-gear-close').addEventListener('click',()=>mercGearDialog.close());
byId('merc-filter-all').addEventListener('click',()=>{mercSlot=mercSelected=null;mercPage=0;renderMercGear()});
byId('merc-sort').addEventListener('click',()=>{mercCommonFirst=!mercCommonFirst;mercPage=0;renderMercGear()});
byId('merc-prev').addEventListener('click',()=>{mercPage=Math.max(0,mercPage-1);renderMercGear()});
byId('merc-next').addEventListener('click',()=>{mercPage++;renderMercGear()});

let mercHandKey='',mercAnimating=false,mercDealerTimer=null;
function renderMercenaryRun(){
  const m=run.mercenary,actor=m?.actor,dialog=byId('merc-hire-dialog'),hud=byId('merc-hud');
  hud.hidden=screen!=='play'||!m?.enabled;
  if(!hud.hidden){
    drawClassPortrait(byId('merc-hud-art'),'nathan');
    const status=actor?actor.hp+'/'+actor.maxHp:mercHiring(run)?'21':'OFF';
    byId('merc-hud-status').textContent=status;
    byId('merc-hud-health').style.width=actor?(actor.hp/actor.maxHp*100)+'%':'0%';
    hud.dataset.alive=String(!!actor);
    hud.title=actor?'Nathan · '+status+' HP · '+mercenaryAuraDescription(m.aura,run.floor):mercHiring(run)?'Nathan · Contract pending':'Nathan · Rehire at next shop';
    hud.setAttribute('aria-label',hud.title);
  }
  const active=screen==='play'&&(run.phase==='shop'||(run.phase==='running'&&run.autoRoll===false))&&mercHiring(run)&&!news.open&&!bossIntro.open&&!druidIntro.open&&!nathanIntro.open&&!gearIntro.open;
  if(!active){if(dialog.open&&!mercAnimating)dialog.close();return;}
  const hand=m.hire;
  if(!dialog.open)dialog.showModal();
  if(mercAnimating)return;
  const key=JSON.stringify([hand.playerDice,hand.dealerDice]);
  if(mercHandKey!==key){
    mercHandKey=key;
    for(const side of ['player','dealer']){
      byId('merc-'+side+'-total').textContent=hand[side+'Total']+' / 21';
      byId('merc-'+side+'-rolls').textContent=hand[side+'Dice'].length?hand[side+'Dice'].map(d=>d[0]+d[1]).join(' · '):'No rolls';
      const target=byId('merc-'+side+'-dice');target.replaceChildren();
      for(const n of hand[side+'Dice'].at(-1)??[]){
        const die=node('div');die.className='gambler-die tumble';die.setAttribute('aria-label',String(n));
        for(let i=0;i<9;i++){const pip=node('i');if(diePips[n].includes(i))pip.className='pip';die.append(pip);}
        target.append(die);
      }
    }
  }
  byId('merc-hire-aura').textContent=mercenaryAuraDescription(m.aura,run.floor);
  byId('merc-hire-wallet').textContent=mercenaryGold(run)+' gold';
  byId('merc-hire-token').textContent=(hand.paid?'10 gold paid': 'Entry: 10 gold')+(m.favors?' · Token covers a loss.':' · Win to hire.');
  byId('merc-hire-result').textContent=hand.turn==='dealer'?'Nathan’s turn':hand.paid?'Your turn':'Roll to pay 10 gold and start';
  byId('merc-roll').disabled=hand.turn==='dealer'||(!hand.paid&&mercenaryGold(run)<MERC_HIRE_COST);
  byId('merc-stand').disabled=!hand.playerTotal||hand.turn==='dealer';
  if(hand.turn==='dealer'&&mercDealerTimer!==hand){
    mercDealerTimer=hand;setTimeout(()=>{if(mercDealerTimer===hand)mercDealerTimer=null;
      if(run.mercenary?.hire===hand&&hand.active&&byId('merc-hire-dialog').open)mercAction('dealer');
    },matchMedia('(prefers-reduced-motion: reduce)').matches?80:DICE_TUMBLE_MS+300);
  }
}
function mercAction(action){
  if(mercAnimating||!mercHiring(run))return;
  mercenaryAction(run,action,undefined,true);persist();
  const hand=run.mercenary.hire;
  if(!hand.active&&action!=='skip'){
    mercAnimating=true;
    for(const side of ['player','dealer']){
      byId('merc-'+side+'-total').textContent=hand[side+'Total']+' / 21';
      byId('merc-'+side+'-rolls').textContent=hand[side+'Dice'].length?hand[side+'Dice'].map(d=>d[0]+d[1]).join(' · '):'No rolls';
      const target=byId('merc-'+side+'-dice');target.replaceChildren();
      for(const n of hand[side+'Dice'].at(-1)??[]){
        const die=node('div');die.className='gambler-die tumble';
        for(let i=0;i<9;i++){const pip=node('i');if(diePips[n].includes(i))pip.className='pip';die.append(pip);}
        target.append(die);
      }
    }
    byId('merc-hire-result').textContent=run.mercenary.actor?(hand.playerTotal===21?'Perfect 21! Nathan hired!':'Nathan hired!'):'Contract not won. Try at the next shop.';
    for(const id of ['merc-roll','merc-stand','merc-skip'])byId(id).disabled=true;
    setTimeout(()=>{mercAnimating=false;for(const id of ['merc-roll','merc-stand','merc-skip'])byId(id).disabled=false;render();},DICE_TUMBLE_MS+300);
  }else{
    render();
    // Like the cabin, let the player's dice finish tumbling before another roll.
    if(action==='roll'&&hand.active&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      mercAnimating=true;
      byId('merc-roll').disabled=true;byId('merc-stand').disabled=true;
      setTimeout(()=>{mercAnimating=false;render();},DICE_TUMBLE_MS+100);
    }
  }
}
for(const [id,action] of [['merc-roll','roll'],['merc-stand','stand'],['merc-skip','skip']])byId(id).addEventListener('click',()=>mercAction(action));
byId('merc-hire-dialog').addEventListener('cancel',e=>{e.preventDefault();mercAction('skip');});

function renderGambler(animatedSide=null) {
  renderMercenaryCamp();
  const state=profile.gambler, active=state.phase==='active', pending=state.phase==='claim';
  const locked=active||pending, prize=locked?(state.prize||'gold'):'mercenary', contract=prize==='mercenary', limit=contract?MERC_STREAK:MAX_STREAK, ready=(state.streak??0)>=limit;
  const offer=GAMBLER_PRIZES[prize];
  byId('wallet').textContent=profile.gold+' gold';
  byId('gambler-preview').textContent=offer.description+(!contract&&pending&&state.streak<limit?' Next win: '+prizePreview({...state,streak:Math.min(limit,state.streak+1)},prize):'');
  byId('gambler-streak').textContent=contract?'Best of 3 · '+(locked||state.prize==='mercenary'?state.streak||0:0)+'–'+(locked||state.prize==='mercenary'?state.losses||0:0):'Streak '+(locked?state.streak||0:0)+' / '+limit;
  prizeArt(byId('gambler-prize-icon'),prize);
  for(const side of ['player','dealer']){
    byId('gambler-'+side+'-total').textContent=String(state[side+'Total']||0);
    byId('gambler-'+side+'-rolls').textContent=state[side+'Rolls']?.length ? state[side+'Rolls'].join(' · ') : 'No rolls';
    renderGamblerDice(side,state,animatedSide===side);
  }
  const dealer=active&&state.turn==='dealer';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(animatedSide&&!reduced){
    gamblerRolling=state;
    setTimeout(()=>{
      if(gamblerRolling===state)gamblerRolling=null;
      if(campRoom!=='gambler'||profile.gambler!==state)return;
      renderGambler();
      if(pending&&state.outcome!=='Push')showRewardDialog(state);
    },DICE_TUMBLE_MS+100);
  }
  const animating=gamblerRolling===state;
  byId('gambler-roll').disabled=!active||dealer||animating;
  byId('gambler-stand').disabled=!active||dealer||animating||(state.rules===2&&!state.playerTotal);
  byId('gambler-actions').hidden=!active;
  byId('gambler-wagers').hidden=locked;
  const start=byId('gambler-prize-start');
  start.disabled=locked||animating||profile.gold<10||profile.mercenary.favors>=1;
  start.textContent=profile.mercenary.favors>=1?'Hiring token already held':'Play for 10g';
  byId('gambler-claim-actions').hidden=!pending;
  byId('gambler-claim').disabled=!pending||animating||(contract&&!ready);
  byId('gambler-claim').hidden=contract&&!ready;
  byId('gambler-continue').disabled=!pending||animating||ready;
  byId('gambler-continue').hidden=ready;
  byId('gambler-risk').hidden=ready;
  byId('gambler-pending').textContent=pending?(contract&&!ready?'Contract progress: ':'Claim now: ')+prizePreview(state,prize):'';
  let message=profile.mercenary.favors>=1?'Your hiring token is ready.':'Win two of three rounds to earn a hiring token.', line=nathanLine(nathanGreetings,state);
  if(active){
    if(dealer){message=state.dealerTotal>0&&state.dealerTotal===state.playerTotal?'Matched score · Nathan rolls again':'Nathan’s turn';line=nathanLine(nathanDialogue.dealer,state)}
    else {const safe=Array.from({length:6},(_,i)=>Array.from({length:6},(_,j)=>i+j+2)).flat().filter(sum=>state.playerTotal+sum<=21).length;message=state.wager+'g entry · Your turn · '+Math.round(safe/36*100)+'% safe roll';line=nathanLine(state.playerTotal>=18?nathanDialogue.close:nathanDialogue.player,state)}
  }else if(pending){
    message=contract&&['Bust','Dealer wins'].includes(state.outcome)?'Round lost · Match continues':state.outcome==='Push'?'Tie · Prize preserved':'Victory!'+(state.playerTotal===21?' Perfect 21!':'');
    line=contract&&['Bust','Dealer wins'].includes(state.outcome)?nathanLine(nathanDialogue.loss,state):state.outcome==='Push'?nathanLine(nathanDialogue.tie,state):nathanLine(state.playerTotal===21?nathanDialogue.perfect:nathanDialogue.win,state);
  }else if(state.phase==='settled'){
    message=state.outcome==='Claimed'?'Claimed: '+state.rewardText:state.outcome==='Push'?'Tie · Entry returned':state.payout>0?state.outcome+' · '+state.payout+'g returned':state.outcome+' · '+(contract?'Match lost':'Entry lost');
    line=state.outcome==='Claimed'?nathanLine(nathanDialogue.claimed,state):state.outcome==='Push'?nathanLine(nathanDialogue.tie,state):state.outcome==='Bust'?nathanLine(nathanDialogue.bust,state):nathanLine(nathanDialogue.loss,state);
  }
  byId('gambler-result').textContent=message;
  byId('gambler-dialogue').textContent=line;
  if(animatedSide&&reduced&&pending&&state.outcome!=='Push')showRewardDialog(state);
  if(dealer&&campRoom==='gambler'&&pendingDealer!==state){
    pendingDealer=state;
    setTimeout(()=>{
      if(pendingDealer===state)pendingDealer=null;
      if(campRoom!=='gambler'||profile.gambler!==state)return;
      gamblerDealerRoll(profile);persist();renderGambler('dealer');
    },reduced?80:DICE_TUMBLE_MS+300);
  }
}
byId('gambler-prize-start').addEventListener('click',()=>{
  if(campRoom!=='gambler'||gamblerRolling===profile.gambler)return;
  startGamble(profile,10,Math.random,'mercenary',selectedClass);persist();renderGambler();
});
byId('gambler-roll').addEventListener('click',()=>{if(campRoom!=='gambler'||gamblerRolling===profile.gambler)return;gamblerRoll(profile);persist();renderGambler('player')});
byId('gambler-stand').addEventListener('click',()=>{if(campRoom!=='gambler'||gamblerRolling===profile.gambler)return;gamblerStand(profile);persist();renderGambler()});
byId('gambler-claim').addEventListener('click',claimNathan);
byId('gambler-continue').addEventListener('click',challengeNathan);
function visitCamp(room,itemId=null) {
  closeItemDetail(false);
  stopCampAnimation();
  if(rewardDialog.open)rewardDialog.close();
  if(room==='gambler'&&campRoom!=='gambler')nathanVisit++;
  campRoom=room;
  forgeProject=null;
  byId('forge').open=false;
  classPicker.classList.toggle('at-forge',room==='smith');
  classPicker.classList.toggle('in-tent',room==='hero');
  const hub=room==='hub', hero=room==='hero', smith=room==='smith';
  const name=heroClass(selectedClass).name;
  byId('camp-title').textContent=hub ? 'Camp' : room==='skills' ? "Riley's Skill Mastery" : hero ? 'Hero & Gear' : smith ? 'Aiden’s forge' : room==='garden' ? "Natalie's Greenhouse" : room==='gambler' ? "Nathan’s Mercenary Hall" : "Cole's Kennel";
  byId('wallet').textContent=profile.gold+' gold';
  byId('camp-hub').hidden=!hub;
  byId('camp-menu-button').hidden=!hub;
  byId('camp-back').hidden=hub;
  byId('descend').hidden=!hub;
  byId('camp-content').scrollTop=0;
  byId('camp-back').textContent='Back to camp';
  byId('skills-room').hidden=room!=='skills';
  byId('garden-room').hidden=room!=='garden';
  byId('gambler-room').hidden=room!=='gambler';
  byId('kennel-room').hidden=room!=='kennel';
  byId('equipment-room').hidden=!hero && !smith;
  byId('pack-pages').hidden=true;
  byId('hero-room').hidden=!hero;
  byId('smith-room').hidden=!smith;
  byId('camp-status').textContent=storageFailed ? 'Storage unavailable. Changes last only this session.' : '';
  if (hub) {
    const training=profile.training[profile.pet];
    const kennelName="Cole's Kennel · "+companions[profile.pet].name;
    byId('visit-kennel').title=kennelName;
    byId('visit-kennel').setAttribute('aria-label',kennelName);
    byId('pet-ready').textContent=training.xp>=petGoals[training.rank] ? 'Train now' : '';
    drawCampsite(byId('clearing'),selectedClass,profile.pet);
    syncCampAnimation(true);
    updateCampHeroSelection();
  } else if (room==='skills') {
    renderSkills();
  } else if (room==='garden') {
    if (profile.pet==='beagle') {
      showHerbalistLine('There’s my sweet Hummer! You get a kiss. Your hero gets to explain the boot prints in my thyme.');
    } else talkToHerbalist();
    renderGarden();
  } else if (room==='kennel') {
    byId('cole-line').textContent='Hey! How was your day? Scoot over, Dozer. Let’s hear it.';
    renderPet();
    greet('pet-greeting','resume');
  } else if (room==='gambler') {
    renderGambler();
  } else {
    selectedSlot=null;
    selectedItem=itemId ?? (hero ? recentDrop : null);
    tab=hero ? 'inventory' : itemId ? suggestedWork(itemId) : 'shop';
    if (hero) {
      byId('tent-class').textContent=name;
      drawClassPortrait(byId('tent-portrait'),selectedClass);
      byId('tent-stats').open=false;
    }
    renderArmory();
  }
  classPicker.scrollTop=0;
  byId('camp-title').focus({preventScroll:true});
  if (itemId && selectedItem===itemId) openItemDetail();
}
for (const room of ['hero','kennel','smith','garden','skills','gambler']) {
  byId('visit-'+room).addEventListener('click',()=>visitCamp(room));
}
function campBack() {
  visitCamp('hub');
}
byId('camp-back').addEventListener('click',campBack);
const bagFilters={all:null,weapon:'Weapon',secondary:'Secondary',arm:'Arm',ring:'Ring'};
for (const [key,slot] of Object.entries(bagFilters)) {
  byId('filter-'+key).addEventListener('click',()=>{
    selectedSlot=slot;
    selectedItem=null;
    byId('stock').scrollTop=0;
    renderArmory();
  });
}
classPicker.addEventListener('cancel',event=>{
  if (!byId('camp').hidden && campRoom!=='hub') {
    event.preventDefault();
    campBack();
  }
});

function returnToCamp(securedDrops=null) {
  autoRuns=0;
  lastRunFloor=null;
  const drops = run.phase==='lost' ? run.drops : Array.isArray(securedDrops) ? securedDrops : null;
  if (screen==='lost') persist();
  if (screen!=='ready') {
    // Detach the finished run before any camp edits or background saves.
    run = startRun(undefined,profile.lastClass ?? run.classId,profile);
    run.autoRoll = automation.roll;
    run.autoPotion = automation.potion;
    screen = 'ready';
    simulationTime = 0;
    render();
  }
  openCamp(profile.lastClass ?? 'knight',drops);
}

function settleSafeStop() {
  if (!safeStopReached(run)) return false;
  const defeated=run.phase==='lost';
  const checkpoint=run.stopAfterBoss;
  automation.replay=false;
  showAutomation();
  cancelAuto();
  record=floorRecord(record,run);
  if (defeated) {
    screen='lost'; // Normal defeat settlement, including unused potions.
    returnToCamp();
  } else {
    // The entire boss floor has been looted and the stairs reached. No
    // forfeiture, no lost rewards: use normal end-of-run settlement.
    bank(profile,run);
    const fresh=!run.shopRefreshed;
    finishRun(profile,run,Math.random,true);
    if (fresh) recordRun(ledger,profile,run.drops??[],checkpoint,automation.salvage?automation.salvageTier:null,automation.equip?run.classId:null,run);
    returnToCamp(run.drops??[]);
  }
  byId('camp-status').textContent=defeated
    ? 'Auto run ended on defeat. All earned rewards kept.'
    : 'Returned safely after floor '+checkpoint+'. All earned rewards kept.';
  return true;
}

const coleReplies={
  good:[
    'Yes! What was the best part? Dozer’s already wagging and we haven’t even heard it yet.',
    'I love seeing you smile like that. Tell me the whole story. I’ve got time.',
  ],
  rough:[
    'Aw, man. Want to sit with me? Dozer’s got his chin on your knee already.',
    'You can tell me the messy parts, too. Link and I are good listeners.',
  ],
  story:[
    'It all started with dinosaurs. I wanted a T. rex. Now I’ve got Link, a snake with even shorter arms.',
    'My beagle Dozer dug up a bone. For about ten seconds I was a paleontologist.',
    'Link shed his skin today. Dozer barked at it. He thinks I got a second snake.',
    'Lord Gary caught me sketching him as a dinosaur. He asked for a bigger crown.',
  ],
};
for (const [choice,lines] of Object.entries(coleReplies)) {
  let next=0;
  byId('cole-'+choice).addEventListener('click',()=>{
    byId('cole-line').textContent=lines[next];
    next=(next+1)%lines.length;
  });
}

byId('pet-train').addEventListener('click',()=>{
  if (!trainPet(profile)) return;
  persist();
  renderPet();
  byId('camp-status').textContent=storageFailed ? 'Storage unavailable. Changes last only this session.' :
    companions[profile.pet].name+' learned '+petSkills[profile.pet].name+' '+profile.training[profile.pet].rank+'!';
});

function renderPet() {
  const {xp,rank}=profile.training[profile.pet];
  const skill=petSkills[profile.pet];
  const goal=petGoals[rank];
  const max=rank===petGoals.length;
  byId('pet-skill').textContent=skill.name;
  byId('pet-interval').textContent=skill.cooldown+'s cooldown';
  byId('pet-rank').textContent=rank ? 'Rank '+rank+' / 3' : 'Untrained';
  byId('pet-effect').textContent=skill.effect(rank || 1);
  byId('pet-fill').style.width=(goal ? Math.min(100,100*xp/goal) : 100)+'%';
  byId('pet-xp').textContent=xp+(goal?' / '+goal:'')+' XP'+(max?' · Max rank':'');
  byId('pet-next').textContent=rank && !max ? 'Next rank · '+skill.effect(rank+1) : '';
  const train=byId('pet-train');
  train.hidden=max;
  train.disabled=xp<goal;
  train.textContent=!rank ? 'Teach for free' : xp<goal ? (goal-xp)+' XP to rank '+(rank+1) : 'Train rank '+(rank+1);

  const scene = byId('camp-view');
  drawCamp(scene,selectedClass,profile.pet);
  scene.setAttribute('aria-label','Your hero and '+companions[profile.pet].name+' by the campfire');
  for (const button of byId('pets').children) {
    const pet=profile.training[button.dataset.pet];
    button.lastChild.textContent='Rank '+pet.rank+(pet.xp>=petGoals[pet.rank]?' · Ready':'');
    button.setAttribute('aria-pressed',String(button.dataset.pet===profile.pet));
  }
}

for (const [id,pet] of Object.entries(companions)) {
  const button = node('button');
  button.dataset.pet = id;
  const face = node('canvas');
  face.width = face.height = 112;
  face.setAttribute('aria-hidden','true');
  drawClassPortrait(face,pet.portrait);
  button.append(face,node('span',pet.name),node('small'));
  button.addEventListener('click',()=>{
    if (profile.pet===id) return;
    profile.pet = id;
    persist();
    renderPet();
    greet('pet-greeting','resume');
    if (screen!=='play') greet('run-companion',screen);
    byId('camp-status').textContent = storageFailed ? 'Storage unavailable. Changes last only this session.' : pet.name+' joined you.';
    invalidateScene();
  });
  byId('pets').append(button);
}

const lootDialog=byId('loot-report');
const expandedGear=new Set();
let upgradeOnly=false,reportPosition=null;
function showAnalytics(){
  const s=ledger.stats;
  byId('run-stats').hidden=!s.runs;
  if(!s.runs) return;
  const rate=n=>s.seconds>0?Math.round(n*3600/s.seconds).toLocaleString():'—';
  const potions=s.mend+s.ward+s.munchie;
  const percent=s.attempts?Math.round(100*s.wins/s.attempts)+'%':'—';
  const metrics=[
    [rate(s.gold),'Gold / hr'],[rate(s.xp),'Mastery XP / hr'],
    [(s.floors/s.runs).toFixed(1),'Avg. floor'],[percent,'Boss wins'],
    [potions.toLocaleString(),'Potions used'],[(potions/s.runs).toFixed(1),'Potions / run']
  ];
  byId('run-rates').replaceChildren(...metrics.map(([value,label])=>{
    const cell=node('div');
    cell.append(node('strong',value),node('small',label));
    return cell;
  }));
  const seconds=Math.round(s.seconds);
  const time=seconds<60?seconds+'s':(seconds>=3600?Math.floor(seconds/3600)+'h ':'')+Math.floor(seconds%3600/60)+'m';
  byId('run-sample').textContent=s.runs+' tracked run'+(s.runs===1?'':'s')+' · '+time+' active · Details';
  byId('run-metrics').replaceChildren(
    node('small',s.gold.toLocaleString()+' dungeon gold · '+s.xp.toLocaleString()+' mastery XP secured'),
    node('small',s.wins+' bosses defeated in '+s.attempts+' boss floors reached'),
    ...potionIds.map(id=>node('small',POTION_RECIPES[id].name+' · '+s[id].toLocaleString()+' used')),
    node('small','Rates include active dungeon time and offline play. Pauses, countdowns and salvage gold are excluded.'));
}

function rollButton({item,upgrade,changes,fits}){
  const button=node('button'),label=node('span');
  button.className='quiet';
  paintTier(button,item);
  const detail=upgrade?'↑ '+changes.slice(0,2).map(d=>d.text).join(' · '):
    !fits?heroClass(item.owner).name:changes.length?'Compare stats':'Same stats';
  label.append(node('strong',item.name),node('small',tiers[item.tier].name+' · '+detail));
  if(item.rolls?.length) label.append(node('small',item.rolls.map(modText).join(' · ')));
  button.append(icon(item),label,node('span','›'));
  button.addEventListener('click',()=>{
    const position=lootDialog.scrollTop;
    lootDialog.close();
    visitCamp('hero',item.id);
    if(itemDialog.open){
      reportPosition=position;
      byId('item-detail-close').textContent='Back to loot report';
    }
  });
  return button;
}

function gearGroup(rows){
  if(rows.length===1) return rollButton(rows[0]);
  const {item}=rows[0],key=item.base;
  const group=node('section'),button=node('button'),label=node('span'),body=node('div'),arrow=node('span');
  group.className='loot-group';
  button.className='quiet';
  const top=rows.reduce((a,b)=>a.tier>=b.item.tier?a:b.item,item);
  paintTier(button,top);
  const better=rows.filter(r=>r.upgrade).length;
  label.append(node('strong',catalog[key]?.name??catalog[item.design??item.id].name),
    node('small',rows.length+' rolls · '+tiers[top.tier].name+' best'+(better?' · ↑ '+better+' upgrade'+(better===1?'':'s'):'')));
  button.append(icon(item),label,arrow);
  function expand(open){
    if(open) expandedGear.add(key); else expandedGear.delete(key);
    arrow.textContent=open?'−':'+';
    button.setAttribute('aria-expanded',String(open));
    body.hidden=!open;
    if(open && !body.children.length) body.replaceChildren(...rows.map(rollButton));
  }
  button.addEventListener('click',()=>expand(body.hidden));
  expand(expandedGear.has(key));
  group.append(button,body);
  return group;
}

function showLoot(){
  showAnalytics();
  const rows=reviewRows(ledger,profile,selectedClass);
  const upgrades=rows.filter(row=>row.upgrade);
  byId('loot-totals').replaceChildren(...[
    [ledger.runs,'Runs'],[ledger.floor,'Best floor'],[ledger.found,'Gear secured'],
    [ledger.auto,'Tier salvage'],[ledger.duplicates,'Duplicates'],[upgrades.length,'Upgrades']
  ].map(([value,label])=>{
    const tile=node('div');
    tile.append(node('strong',value.toLocaleString()),node('small',label));
    return tile;
  }));
  byId('loot-yield').textContent='Salvage earned · +'+ledger.gold.toLocaleString()+' gold · +'+ledger.scrap.toLocaleString()+' scrap';
  const equipped=byId('loot-equipped');
  equipped.hidden=!ledger.equipped;
  equipped.replaceChildren(node('strong','Auto-equipped · '+ledger.equipped));
  for(const {owner,slot,id} of ledger.worn){
    if(owner!==selectedClass || profile.loadouts[owner][slot]!==id) continue;
    const line=node('small',slotLabel(slot,owner)+' · '+catalog[id].name);
    line.style.color=tiers[catalog[id].tier].color;
    equipped.append(line);
  }
  byId('loot-caption').textContent=ledger.runs?'Since your last camp visit':'Your next run starts a new report';
  if(!upgrades.length) upgradeOnly=false;
  const choices=upgradeOnly?upgrades:rows;
  byId('loot-upgrades').disabled=!upgrades.length;
  for(const [id,on] of [['loot-upgrades',upgradeOnly],['loot-all',!upgradeOnly]])
    byId(id).setAttribute('aria-pressed',String(on));
  const groups=groupRolls(rows);
  byId('loot-all').textContent='All gear · '+groups.length;
  byId('loot-upgrades').textContent='Upgrades · '+upgrades.length;
  const list=byId('loot-list');
  list.replaceChildren(...(upgradeOnly?groupRolls(choices):groups).map(gearGroup));
  if(!choices.length) list.append(node('small','No gear retained from these runs.'));
  byId('loot-help').textContent='Upgrades improve at least one '+heroClass(selectedClass).name+' stat with no stat loss in the main slot.';
  byId('loot-toggle').textContent=ledger.enabled?'Duplicate cleanup ON · Turn off':'Preview duplicate cleanup';
  byId('loot-confirm').hidden=true;
  byId('loot-toggle').hidden=false;
  if(!lootDialog.open) lootDialog.showModal();
  lootDialog.scrollTop=0;
}
function openLoot(){
  ledger.reviewed=true;
  expandedGear.clear();
  upgradeOnly=false;
  persist();
  showLoot();
}
byId('camp-loot').addEventListener('click',()=>{campMenu.close();openLoot()});
byId('loot-close').addEventListener('click',()=>lootDialog.close());
for(const id of ['loot-all','loot-upgrades']) byId(id).addEventListener('click',()=>{
  expandedGear.clear();upgradeOnly=id==='loot-upgrades';showLoot();
});
byId('loot-toggle').addEventListener('click',()=>{
  if(ledger.enabled){ledger.enabled=false;persist();showLoot();return}
  const sale=duplicatePreview(profile);
  byId('loot-preview').textContent='Entire inventory · '+sale.count+' duplicates → +'+sale.gold+' gold · +'+sale.scrap+' scrap';
  byId('loot-toggle').hidden=true;
  byId('loot-confirm').hidden=false;
  byId('loot-confirm').scrollIntoView({block:'nearest'});
});
byId('loot-cancel').addEventListener('click',()=>showLoot());
byId('loot-enable').addEventListener('click',()=>{
  if(ledger.enabled || byId('loot-confirm').hidden) return;
  ledger.enabled=true;
  recordCleanup(ledger,profile,consolidate(profile));
  byId('wallet').textContent=profile.gold+' gold';
  persist();showLoot();
});

function openCamp(id,drops=null) {
  profile.lastClass = id;
  selectedClass = id;
  recentDrop = drops?.filter(id=>profile.owned.includes(id)).sort((a,b)=>catalog[b].tier-catalog[a].tier)[0] ?? null;
  byId('camp').hidden = false;
  classPicker.setAttribute('aria-labelledby','camp-title');
  if (!classPicker.open) classPicker.showModal();
  setScreenLock(false);
  persist();
  visitCamp('hub');
  if(ledger.runs && !ledger.reviewed) openLoot();
}

// Inventory, forge, and salvage views.
function node(tag,text = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}

function icon(item) {
  const canvas = node('canvas');
  canvas.width = canvas.height = 24;
  canvas.setAttribute('aria-hidden','true');
  drawItem(canvas,item.base,item.art);
  return canvas;
}

function paintTier(el,item) {
  el.style.setProperty('--tier',tiers[item.tier].color);
  el.dataset.tier=String(item.tier);
}

const aidenLines=[
  'Ever think about how a knife is just a really, really thin hammer? Yeah, me neither.',
  'Rough run? Pull up a stool. You can tell me about it or we can just watch the fire.',
  'Natalie said to dry her herbs. I may have misunderstood the assignment.',
  'I made a tiny knife for cutting the wax off my other knives. Wanna see?',
  'Thteve fell asleep on my apron. So, uh… I work sitting down now.',
  'You came back. That’s the part I care about. We can fix the gear.'
];
let aidenLine=0;
byId('talk-aiden').addEventListener('click',()=>{
  byId('forge-guide').textContent=aidenLines[aidenLine];
  aidenLine=(aidenLine+1)%aidenLines.length;
});

let forgeProject=null;
const forgeTabs={shop:'shop-tab',enhance:'enhance-gear',upgrade:'upgrade-gear',salvage:'salvage-gear'};
function suggestedWork(id) {
  const temper=enhancementOffer(profile,id), offer=forgeOffer(profile,id);
  if (profile.owned.includes(id)) return 'enhance';
  if (offer && (!temper || (canForge(profile,offer)))) return 'upgrade';
  return 'enhance';
}
function changeTab(next) {
  if (next==='salvage' || next==='shop') closeItemDetail(false);
  if (next==='salvage' && ['enhance','upgrade'].includes(tab) && selectedItem) {
    forgeProject={id:selectedItem,tab};
  }
  if (next!=='salvage') {
    if (forgeProject?.tab===next) selectedItem=forgeProject.id;
    else if (next==='shop' || tab==='shop' || tab==='salvage') selectedItem=null;
    forgeProject=null;
  } else selectedItem=null;
  tab=next;
  selectedSlot=null;
  byId('camp-content').scrollTop=classPicker.scrollTop=0;
  renderArmory();
}
for (const [mode,id] of Object.entries(forgeTabs)) {
  byId(id).addEventListener('click',()=>changeTab(mode));
}
byId('return-project').addEventListener('click',()=>{changeTab(forgeProject.tab);openItemDetail()});
byId('all-slots').addEventListener('click',()=>{
  selectedSlot=selectedItem=null;
  renderArmory();
});

byId('sort-rarity').addEventListener('click',()=>{
  profile.commonsFirst=!profile.commonsFirst;
  selectedItem=null;
  byId('stock').scrollTop=0;
  persist();
  renderArmory();
});

let salvageId=null, salvageBulk=null, forgeSalvageTier=0;
function showSalvage(id=null,bulkTier=0) {
  salvageId=id;
  const item=catalog[id];
  salvageBulk=item ? null : {tier:bulkTier,slot:gearFilter(),project:forgeProject?.id ?? null};
  const sale=item ? {items:[{id,quantity:1}],count:1,gold:salvageValue(item),scrap:scrapValue(item)}
    : salvagePreview(profile,bulkTier,salvageBulk.slot,salvageBulk.project);
  const {items,count,gold,scrap}=sale;
  if (!count) return;
  byId('salvage-title').textContent=item ? (profile.copies[id]>1 ? 'Salvage one extra?' : 'Salvage last copy?')
    : bulkTier===0 ? 'Salvage Commons?' : 'Salvage up to '+tiers[bulkTier].name+'?';
  byId('salvage-summary').textContent=(item ? tiers[item.tier].name : count+' item'+(count===1?'':'s'))+' · +'+gold+' gold · +'+scrap+' scrap';

  byId('salvage-list').replaceChildren(...items.map(({id,quantity})=>{
    const row=node('li',tiers[catalog[id].tier].name+' '+gearDetails(catalog[id],profile.enhancements).name);
    row.append(node('span','×'+quantity));
    return row;
  }));
  byId('salvage-list').scrollTop=0;
  byId('confirm-salvage').textContent='Salvage · +'+gold+'g';
  salvageDialog.showModal();
}
byId('sell-commons').addEventListener('click',()=>showSalvage());
function renderQuickSalvage() {
  const button=byId('forge-bulk-salvage');
  const {count,gold,scrap}=salvagePreview(profile,forgeSalvageTier,gearFilter(),forgeProject?.id);
  button.disabled=!count;
  button.textContent='Salvage '+count+' item'+(count===1?'':'s');
  byId('forge-bulk-yield').textContent=count ? '+'+gold+' gold · +'+scrap+' scrap' : 'No eligible gear';
}
byId('forge-bulk-tier').addEventListener('change',()=>{
  const tier=Number(byId('forge-bulk-tier').value);
  if (!Number.isInteger(tier) || tier<0 || tier>3) return;
  forgeSalvageTier=tier;
  renderQuickSalvage();
});
byId('forge-bulk-salvage').addEventListener('click',()=>{
  if (tab==='salvage') showSalvage(null,forgeSalvageTier);
});

byId('confirm-salvage').addEventListener('click',()=>{
  if (!salvageDialog.open) return;
  const item=catalog[salvageId];
  const sale=item ? {count:1,gold:salvageValue(item),scrap:scrapValue(item)}
    : salvageThroughTier(profile,salvageBulk.tier,salvageBulk.slot,salvageBulk.project);
  if (item && !salvage(profile,item.id,true)) return;
  const {count,gold,scrap}=sale;
  salvageDialog.close();
  persist();
  renderArmory('Salvaged '+count+' · +'+gold+' gold · +'+scrap+' scrap');
});

byId('confirm-return-karl').addEventListener('click',()=>{
  if (!returnDialog.open) return;
  returnDialog.close();
  if (!returnKarl(profile)) {
    renderArmory('Could not return this copy. Equipped or enhanced gear is protected.');
    return;
  }
  persist();
  renderArmory('Returned one Legendary Wayfarer’s Edge');
});

function gearFilter() {
  return selectedSlot==='Secondary' && selectedClass==='barbarian' ? 'Weapon' : selectedSlot;
}
function renderArmory(message = '',keepQuickForge=false) {
  const loadout = profile.loadouts[selectedClass];
  const perks = classBonuses(selectedClass,loadout,profile.enhancements,profile.mastery[selectedClass].ranks,profile.mastery[selectedClass].masterSkill,profile.mastery[selectedClass].book);
  const stats = startingStats(selectedClass,perks);
  const skill = skillStats(selectedClass,perks);
  byId('scrap').textContent=profile.scrap+' scrap';
  byId('wallet').textContent = profile.gold+' gold';
  byId('camp-stats').textContent = `${formatStat('attack',stats.attack)} ATK · ${stats.health} HP · ${stats.defense} DEF · ${stats.accuracy}% ACC`;
  byId('camp-skill').textContent = skill.name+' · '+skill.reward;
  byId('camp-skill').style.color = skill.color;
  const inventory=tab==='inventory';
  if (inventory) {
    byId('wallet').classList.toggle('large-gold',profile.gold>=100000);
    byId('open-skills').textContent="Riley's Skill Mastery · "+masterySummary();
    byId('tent-hp').textContent='HP '+stats.health+'/'+stats.health;
    byId('tent-def').textContent='DEF '+stats.defense;
    const group=['Armor','Helm'].includes(selectedSlot) ? 'Arm' : selectedSlot;
    for (const [key,slot] of Object.entries(bagFilters)) {
      byId('filter-'+key).setAttribute('aria-pressed',String(slot===group));
    }
  }
  const improving=tab==='upgrade' || tab==='enhance';
  const recycling=tab==='salvage';
  const stash=tab!=='shop';
  byId('slots').hidden=recycling;
  byId('forge-quick-salvage').hidden=!recycling;
  if (recycling) {
    byId('forge-bulk-tier').value=String(forgeSalvageTier);
    renderQuickSalvage();
  }
  for (const [mode,id] of Object.entries(forgeTabs)) {
    byId(id).setAttribute('aria-pressed',String(tab===mode));
  }
  byId('return-project').hidden=!forgeProject;
  if (forgeProject) byId('return-project').textContent='Back to '+catalog[forgeProject.id].name;
  byId('forge-guide').textContent=({
    shop:'Hey, glad you’re here. Gold buys gear and equips it right away. Fresh stock after every run.',
    enhance:'Pick a piece to temper, enchant, reforge or socket. Its +level stays with the design.',
    upgrade:'I’ll use gold to raise one copy’s rarity. It keeps its +level and stays equipped if you’re wearing it.',
    salvage:'Spare gear gets you gold and scrap. I’ll protect the last copy of anything equipped or enhanced.'
  })[tab] ?? '';
  byId('forge-result').textContent=inventory ? '' : message;
  byId('all-slots').hidden = campRoom!=='smith' || !selectedSlot;
  const rank=forgeRank(profile);
  const offers=new Map(), tempers=new Map();
  for (const id of profile.owned) {
    const item=catalog[id];
    if (item.owner && item.owner!==selectedClass) continue;
    const temper=enhancementOffer(profile,id);
    if (temper) tempers.set(id,temper);
    const offer=forgeOffer(profile,id);
    if (offer) offers.set(id,offer);
  }
  function markUpgrade(button,item,label) {
    const offer=offers.get(item.id);
    const ready=canForge(profile,offer);
    if (!stash || recycling || !(tab!=='upgrade' && tempers.get(item.id)?.ready || tab!=='enhance' && ready)) return;
    button.classList.add('upgrade-ready');
    button.title=label+' · Forge upgrade available';
    button.setAttribute('aria-label',button.title);
  }
  byId('forge-level').textContent='Forge rank '+rank.level;
  byId('forge-xp').textContent=rank.goal ? profile.forgeXp+' / '+rank.goal+' XP · Clear floors to gain XP' : 'Max rank';
  const progress=rank.goal ? (profile.forgeXp-rank.xp)/(rank.goal-rank.xp) : 1;
  byId('forge-fill').style.width=progress*100+'%';
  byId('forge-next').textContent=rank.goal ? 'Next · '+rank.next : 'Epic guaranteed in every slot';
  byId('stock-info').hidden = stash;
  byId('stock-info').textContent='Per slot · '+tiers[rank.low].name+'+ and '+tiers[rank.high].name+'+';
  byId('pack-tools').hidden = !inventory;
  if (stash) {
    byId('sort-rarity').dataset.ascending=String(!!profile.commonsFirst);
    byId('sort-rarity').title=profile.commonsFirst ? 'Common first' : 'Rarest first';
    byId('sort-rarity').setAttribute('aria-label','Sort by rarity · '+byId('sort-rarity').title);
    byId('sell-commons').disabled=!commonSalvage(profile,gearFilter()).count;
  }
  byId('filter-title').textContent = recycling ? 'Available to salvage' : improving ? 'Your gear · '+(selectedSlot ? slotLabel(selectedSlot) : heroClass(selectedClass).name) : selectedSlot ? slotLabel(selectedSlot) : stash ? 'Shared inventory' : 'Stock #'+(profile.rotation+1);
  byId('camp-status').textContent = storageFailed ? 'Storage unavailable. Changes last only this session.' : inventory ? message : '';
  byId('slots').replaceChildren(...slots.map(slot => {
    const button = node('button');
    const item = gearDetails(catalog[loadout[slot]],profile.enhancements,slot);
    const fallback = slot === 'Weapon' ? heroClass(selectedClass).weapon : 'Empty';
    button.append(node('strong',slotLabel(slot)));
    if (item) {
      paintTier(button,item);
      button.append(icon(item));
      button.append(node('small',tiers[item.tier].name));
      markUpgrade(button,item,slotLabel(slot)+' · '+tiers[item.tier].name+' '+item.name);
    } else {
      const ghost = icon(catalog[slot === 'Weapon' ? selectedClass+'-iron' : {Armor:'iron',Helm:'steel',Ring:'precision',Secondary:secondaryGhost[selectedClass]}[slot]]);
      ghost.className = 'ghost';
      button.append(ghost);
    }
    button.append(node('span',item?.name ?? fallback));
    if (!button.title) button.setAttribute('aria-label',slotLabel(slot)+' · '+(item ? tiers[item.tier].name+' '+item.name : fallback));
    button.setAttribute('aria-pressed',String(slot === selectedSlot));
    button.addEventListener('click',() => {
      byId('stock').scrollTop=0;
      selectedSlot = slot === selectedSlot ? null : slot;
      selectedItem = selectedSlot && tab!=='shop' ? item?.id : null;
      renderArmory();
      byId('slots').children[slots.indexOf(slot)].focus({preventScroll:true});
      if(item && selectedSlot && (inventory || improving) && selectedItem===item.id) openItemDetail();
    });
    return button;
  }));
  let items = stash ? inventoryItems(profile,gearFilter())
    : shopOffers(profile,selectedClass).filter(i=>!selectedSlot || i.slot===gearFilter());
  if (recycling) {
    items=items.filter(i=>canSalvage(profile,i.id) && (i.id!==forgeProject?.id || profile.copies[i.id]>1));
    const spare=i=>Number(profile.copies[i.id]>1);
    items.sort((a,b)=>spare(b)-spare(a) || a.tier-b.tier);
  }
  if (improving) {
    const priority=i=>{
      const offer=offers.get(i.id);
      const ready=tab==='enhance' ? tempers.get(i.id)?.ready :
        canForge(profile,offer);
      return (ready ? 0 : 2)+Number(!Object.values(loadout).includes(i.id));
    };
    items=items.filter(i=>!i.owner || i.owner===selectedClass).sort((a,b)=>priority(a)-priority(b));
  }
  const stock = byId('stock');
  const compare = byId('compare');
  compare.hidden = !items.length;
  if (itemDialog.open && !items.some(i=>i.id===selectedItem)) closeItemDetail();
  byId('item-detail-status').textContent=message;
  stock.hidden = !items.length;
  byId('empty-stash').hidden = !!items.length;
  byId('pack-pages').hidden=items.length<=30;
  if (!items.length) {
    stock.replaceChildren();
    compare.replaceChildren();
    selectedItem=null;
    byId('empty-stash').textContent = recycling
      ? 'Nothing safe to salvage. Find spare gear in the dungeon.'
      : selectedSlot ? 'No gear for this slot. Try Aiden’s shop.' : 'Your pack is empty. Find gear in the dungeon or buy it from Aiden.';
    return;
  }
  if (!items.some(i=>i.id===selectedItem)) selectedItem = items[0].id;
  // Render at most 30 tiles; selection remains stable across tabs, sorting and upgrades.
  const pageSize=30;
  const page=Math.floor(items.findIndex(i=>i.id===selectedItem)/pageSize);
  const pageStart=page*pageSize;
  const visibleItems=items.slice(pageStart,pageStart+pageSize);
  byId('pack-count').textContent=(pageStart+1)+'–'+(pageStart+visibleItems.length)+' / '+items.length;
  byId('pack-prev').disabled=page===0;
  byId('pack-next').disabled=pageStart+pageSize>=items.length;
  const turnPage=delta=>{
    selectedItem=items[(page+delta)*pageSize]?.id ?? selectedItem;
    renderArmory();
    stock.scrollIntoView({block:'start',behavior:'instant'});
  };
  byId('pack-prev').onclick=()=>turnPage(-1);
  byId('pack-next').onclick=()=>turnPage(1);
  stock.replaceChildren(...visibleItems.map((base,index)=>{
    const item=gearDetails(base,profile.enhancements);
    const button = node('button');
    button.className = 'item-tile';
    button.dataset.itemId=item.id;
    button.setAttribute('aria-haspopup','dialog');
    const restricted=item.owner && item.owner!==selectedClass;
    if (restricted) button.dataset.restricted='true';
    paintTier(button,item);
    button.append(icon(item));
    if(item.rolls?.length||item.gem)button.append(node('i',(item.gem?'♦':'')+(item.rolls.length||'')));
    const count = profile.copies[item.id] ?? 1;
    const worn = Object.values(loadout).includes(item.id);
    const mark = profile.locked.includes(item.id) ? (worn?'★ E':'★') : worn ? 'E' : !stash && profile.owned.includes(item.id) ? 'Owned' : '';
    const better=inventory && inventoryUpgrade(profile,selectedClass,base,selectedSlot);
    if (mark || better) {
      const badge=node('b',mark);
      if(better){
        badge.className='gear-gain';
        button.dataset.upgrade='true';
      }
      button.append(badge);
    }
    const plus=enhancementLevel(item,profile.enhancements);
    if (plus) button.append(node('em','+'+plus));
    if (stash && count>1) button.append(node('small','×'+count));
    if (!stash && !profile.owned.includes(item.id)) button.append(node('small',item.cost+'g'));
    button.title = tiers[item.tier].name+' '+item.name+(worn?' · Equipped':'')+(restricted?' · '+heroClass(item.owner).name+' only':'');
    if(better) button.title+=' · Direct upgrade · No stat losses';
    button.setAttribute('aria-label',button.title);
    markUpgrade(button,item,button.title);
    button.setAttribute('aria-pressed',String(item.id===selectedItem));
    button.addEventListener('click',()=>{
      selectedItem = item.id;
      renderArmory();
      stock.children[index].focus({preventScroll:true});
      openItemDetail();
    });
    return button;
  }));
  const item = gearDetails(catalog[selectedItem],profile.enhancements,selectedSlot);
  const dual=selectedClass==='barbarian' && item.slot==='Weapon' && (!item.owner || item.owner===selectedClass);
  const target=dual && selectedSlot==='Secondary' ? 'Secondary' : item.slot;
  const current = gearDetails(catalog[loadout[target]],profile.enhancements,target);
  const needsCopy=id=>dual && loadout[target==='Secondary'?'Weapon':'Secondary']===id && profile.copies[id]<2;
  const owned = profile.owned.includes(item.id);
  const usable = !item.owner || item.owner===selectedClass;
  const worn = current?.id===item.id;
  const title = node('div');
  title.className = 'item-title';
  paintTier(title,item);
  const copy = node('div');
  const who = item.owner ? heroClass(item.owner).name : 'All classes';
  copy.append(node('strong',item.name),node('small',tiers[item.tier].name+' · '+slotLabel(target,item.owner??selectedClass)+' · '+who+(worn?' · Equipped':'')));
  title.append(icon(item),copy);
  paintTier(compare,item);
  const info=inventory ? node('div') : compare;
  if (inventory) {
    info.className='tent-info';
    compare.replaceChildren(info);
  }
  if(inventory && inventoryUpgrade(profile,selectedClass,item,selectedSlot)){
    const gain=node('small','Direct upgrade · No stat losses');
    gain.className='gear-gain';
    copy.append(gain);
  }
  info.replaceChildren(title,node('div',item.description));
  if (item.owner==='knight' && item.slot==='Secondary') info.append(node('small',(item.tier>=4?34:20)+'% incoming hit reduction'));
  if (inventory && !worn && usable) {
    const delta=node('div');
    delta.className='tent-delta';
    delta.append(node('span','vs '+(current?.name ?? 'empty slot')));
    for (const {change,text} of gearDeltas(item,current,profile.enhancements,target)) {
      const stat=node('span',text);
      stat.className=change>0 ? 'gain' : 'loss';
      delta.append(stat);
    }
    info.append(delta);
  } else if (!stash && !worn) {
    const versus = node('div');
    versus.className = 'versus';
    const fallback = target==='Weapon' ? heroClass(selectedClass).weapon : 'Empty';
    versus.append(node('small','Equipped · '+(current ? tiers[current.tier].name+' '+current.name : fallback)));
    if (current) versus.append(node('div',current.description));
    compare.append(versus);
  }
  if (recycling) {
    const spare=profile.copies[item.id]>1;
    const sell=node('button','Salvage '+(spare?'extra':'last copy')+' · +'+salvageValue(item)+'g + '+scrapValue(item)+' scrap');
    sell.className='forge-link';
    sell.setAttribute('aria-haspopup','dialog');
    sell.addEventListener('click',()=>showSalvage(item.id));
    compare.append(sell);
    return;
  }
  if (owned && usable && (inventory || improving)) renderQuickForge(compare,item,keepQuickForge);
  if (improving) renderWork(compare,item,tempers.get(item.id),offers.get(item.id),rank);
  if(owned&&stash)renderRolls(compare,item,improving);

  // Show higher tiers already owned from drops, shops or older saves.
  if (worn && stash) {
    const better=profile.owned.map(id=>catalog[id]).reduce((best,candidate)=>
      candidate.base===item.base && candidate.tier>best.tier ? candidate : best,item);
    if (better.id!==item.id && !needsCopy(better.id)) {
      const label=tiers[better.tier].name+' '+gearDetails(better,profile.enhancements).name;
      const switchGear=node('button','Equip '+label);
      switchGear.className='forge-link primary';
      switchGear.addEventListener('click',()=>{
        if (!equip(profile,selectedClass,better.id,target)) return;
        selectedItem=better.id;
        persist();
        renderArmory(label+' equipped.');
      });
      info.append(node('small','Higher rarity in inventory · Already owned'),switchGear);
    }
  }
  const controls = node('div');
  controls.className = 'item-controls';
  const action = node('button',!usable ? who+' only' : worn ? 'Unequip' : owned ? 'Equip' : 'Buy & equip · '+item.cost+'g');
  if (improving && !worn) action.textContent='Equip '+tiers[item.tier].name+' '+item.name;
  action.className = worn || improving ? 'quiet' : 'primary';
  if (dual) {
    const hand=target==='Secondary'?'off-hand':'main hand';
    action.textContent=needsCopy(item.id)?'Need a second copy':(worn?'Unequip ':owned?'Equip ':'Buy & equip ')+hand+(owned?'':' · '+item.cost+'g');
    if (target==='Secondary') info.append(node('small','Off-hand · '+(35+6*(perks.barb?.twinAxes??0))+'% follow-up · half enhancement bonuses'));
    if (inventory && !selectedSlot) {
      const other=node('button',loadout.Secondary===item.id?'Unequip off-hand':'Equip off-hand');
      other.className='tent-sell';
      other.disabled=worn && profile.copies[item.id]<2;
      if (other.disabled) other.textContent='Off-hand needs a second copy';
      other.addEventListener('click',()=>{
        if (!equip(profile,selectedClass,item.id,'Secondary')) return;
        persist();
        renderArmory();
      });
      info.append(other);
    }
  }
  action.disabled = needsCopy(item.id) || !usable || (!owned && item.cost>profile.gold);
  action.addEventListener('click',()=>{
    if (!equip(profile,selectedClass,item.id,target)) return;
    persist();
    renderArmory(item.name+(worn?' removed.':owned?' equipped.':' purchased and equipped.'));
  });
  controls.append(action);
  if (inventory && canSalvage(profile,item.id)) {
    const spare=profile.copies[item.id]>1;
    const sell = node('button',(spare?'Salvage extra':'Salvage')+' · '+salvageValue(item)+'g + '+scrapValue(item)+' scrap');
    sell.addEventListener('click',()=>{
      if (!spare) return showSalvage(item.id);
      if (!salvage(profile,item.id)) return;
      persist();
      renderArmory('Spare salvaged. Your original is safe.');
    });
    sell.className='tent-sell';
    if (item.id==='wayfarer-4' && profile.canReturnKarl) {
      const giveBack=node('button','Return free Wayfarer’s Edge');
      giveBack.className='tent-sell';
      giveBack.type='button';
      giveBack.setAttribute('aria-haspopup','dialog');
      giveBack.addEventListener('click',()=>returnDialog.showModal());
      info.append(giveBack);
    }
    info.append(sell);
  }
  if (!improving || !worn) compare.append(controls);
  if (!improving) {
    if (inventory || (usable && (tempers.has(item.id) || offers.has(item.id)))) {
      const shortcut=node('button',stash ? 'Visit Aiden’s forge' : 'Forge this item');
      shortcut.className='forge-link';
      shortcut.addEventListener('click',()=>visitCamp('smith',usable ? item.id : null));
      compare.append(shortcut);
    }
    if (!owned && profile.gold<item.cost) compare.append(node('small','Need '+(item.cost-profile.gold)+' more gold'));
    return;
  }
}

function renderRolls(panel,item,work){
  const id=item.id,locked=profile.locked.includes(id);
  const rows=item.rolls??[],cap=capacity(item.tier);
  const wrap=node('section');
  wrap.className='forge-rolls';
  const header=node('div');
  const lock=node('button',locked?'★ Locked':'☆ Lock');
  lock.setAttribute('aria-pressed',String(locked));
  lock.onclick=()=>{
    profile.locked=locked?profile.locked.filter(x=>x!==id):[...profile.locked,id];
    persist();renderArmory(locked?'Unlocked':'Protected from salvage and reforging');
  };
  header.append(node('strong','Affixes · '+rows.length+'/'+cap),lock);
  wrap.append(header);
  const owner=item.owner??selectedClass;
  const skill=profile.mastery[owner];
  const {trees,paths}=books[owner]??{};
  for(const [key,n] of rows){
    if(['first','second'].includes(key)){
      const index=Number(key==='second');
      if(skill.book){
        const active=paths.map(k=>trees[k].skills[index+1]).filter(([id])=>skill.book.levels[id]).map(([,name])=>name);
        wrap.append(node('small','+'+n+' '+(index?'right':'left')+' branch · '+(active.join(', ')||'Learn a branch at Riley’s first')));
        continue;
      }
      wrap.append(node('small',masteryPaths[owner][index][0]+' +'+n+(skill.ranks[index]?' · Active':' · Learn at Riley’s first')));
    }
    if(key==='master'){
      if(skill.book){
        const active=skill.book.active;
        wrap.append(node('small',active?trees[active].ultimate+' +'+n+'% '+(active==='summon'?'duration':'radius'):'Unlock an ultimate at Riley’s first'));
        continue;
      }
      const effect={amazon:'duration',druid:'duration',knight:'radius',barbarian:'radius',necromancer:'radius'}[owner];
      wrap.append(node('small',advancedSkills[owner].name+' +'+n+'% '+effect+(skill.masterSkill?' · Active':' · Learn at Riley’s first')));
    }
  }
  if(!work){
    wrap.append(node('small',(item.gem?gems[item.gem][0]:'Empty socket')+' · Customize at Aiden’s → Enhance'));
    panel.append(wrap);return;
  }
  if(locked){wrap.append(node('small','Unlock to change affixes, socket or rarity.'));panel.append(wrap);return;}
  wrap.append(node('small',profile.gold+' gold · '+profile.scrap+' scrap · Changes one copy and follows your loadouts.'));
  if(item.slot==='Armor'&&!item.weight)wrap.append(node('small','Enchanting or socketing adds '+weightText(item)));
  function action(mode,label,choice){
    const [gold,scrap]=prices[mode];
    const button=node('button',label+' · '+gold+'g / '+scrap+' scrap');
    button.disabled=profile.gold<gold||profile.scrap<scrap;
    button.onclick=()=>{
      const next=smith(profile,catalog[id],mode,choice);
      if(!next)return;
      selectedItem=next;
      persist();
      renderArmory('Forged · '+catalog[next].name);
      itemDialog.scrollTop=0;
    };
    wrap.append(button);
  }
  if(rows.length<cap)action('enchant','Enchant · Add a random affix');
  if(rows.length)wrap.append(node('small','Reforge replaces the selected stat with a different random stat.'));
  rows.forEach((row,index)=>{
    const [,,min,max]=mods[row[0]];
    action('reforge','Reforge '+modText(row)+(max>min?' ('+min+'–'+max+')':''),index);
  });
  wrap.append(node('strong',item.gem?'Replace '+gems[item.gem][0]+' · old gem lost':'Socket · Choose one gem'));
  for(const [key,[name,stat,n]] of Object.entries(gems))if(key!==item.gem)action('socket',name+' · '+modText([stat,n]),key);
  panel.append(wrap);
}

function renderQuickForge(panel,item,keepVisible){
  const actions=node('section');
  actions.className='quick-forge';
  actions.setAttribute('aria-label','Quick forge');
  const summary=node('small','Max affordable · '+profile.gold.toLocaleString()+'g · '+profile.scrap.toLocaleString()+' scrap available');
  actions.append(summary);
  let available=false;
  for(const mode of ['enhance','upgrade']){
    const quote=quickQuote(profile,selectedClass,item.id,mode);
    const enhancing=mode==='enhance';
    const label=enhancing?'Enhance':'Upgrade';
    const button=node('button');
    button.type='button';
    button.disabled=!quote;
    if(!quote){
      const next=enhancing?enhancementOffer(profile,item.id):forgeOffer(profile,item.id);
      const reason=enhancing?(next?'Need resources':'Max +10'):
        profile.locked.includes(item.id)?'Locked':!next?'No upgrade':
        next.level>forgeRank(profile).level?'Rank '+next.level+' needed':
        next.requiredEnhancement && enhancementLevel(item,profile.enhancements)<next.requiredEnhancement?'Needs +10':'Need resources';
      button.append(node('strong',label),node('small',reason));
    }else{
      available=true;
      const target=enhancing?'+'+quote.level:tiers[catalog[quote.next].tier].name;
      const cost=quote.gold.toLocaleString()+'g'+(quote.scrap?' + '+quote.scrap.toLocaleString()+' scrap':'');
      button.className='primary';
      button.append(node('strong',label+' → '+target),node('small',cost));
      button.setAttribute('aria-label',label+' to '+target+' for '+cost);
      button.addEventListener('click',()=>{
        if(selectedClass!==quote.owner || selectedItem!==quote.id || !applyQuickForge(profile,quote)) return;
        selectedItem=quote.next;
        persist();
        renderArmory(tiers[catalog[quote.next].tier].name+' '+gearDetails(catalog[quote.next],profile.enhancements).name+' · Spent '+cost,true);
      });
    }
    actions.append(button);
  }
  if(available || keepVisible) panel.append(actions);
}

function renderWork(compare,item,temper,offer,rank) {
  const panel=node('div');
  panel.className='temper';
  compare.append(panel);
  function link(text,mode) {
    const button=node('button',text);
    button.addEventListener('click',()=>changeTab(mode));
    panel.append(button);
  }
  const enhancing=tab==='enhance';
  if (enhancing && !temper) {
    panel.append(node('strong','Fully enhanced · +10'));
    if (offer) link('Check rarity upgrade','upgrade');
    return;
  }
  if(!enhancing&&profile.locked.includes(item.id)){panel.append(node('strong','Rarity locked'));return;}
  if (!enhancing && !offer) {
    panel.append(node('strong',item.tier===5 ? 'Super Legendary · Maximum rarity' :
      item.tier===4 ? 'Legendary · Maximum rarity' :
      item.tier===3 ? 'Epic · Find legendary gear in the dungeon.' : 'You own every higher forge tier.'));
    if (temper) link('Check enhancement','enhance');
    return;
  }
  const cost=enhancing ? temper.gold : offer.next.cost;
  const scrap=enhancing ? temper.scrap : offer.scrap??0;
  if (enhancing) {
    panel.append(node('strong','Enhance to +'+temper.level),node('div',temper.gain));
    const track=node('div');
    track.className='temper-track';
    for (let n=1;n<=10;n++) {
      const pip=node('i');
      pip.className=n<temper.level ? 'filled' : n===temper.level ? 'next' : '';
      track.append(pip);
    }
    panel.append(track);
    if (temper.level<temper.milestone) panel.append(node('small','At +'+temper.milestone+' · '+temper.preview));
  } else {
    const {next,level}=offer;
    const heading=node('strong',tiers[item.tier].name+' → '+tiers[next.tier].name);
    heading.style.color=tiers[next.tier].color;
    panel.append(heading,node('div',gearDeltas(next,item,profile.enhancements).map(d=>d.text).join(' · ')));
    if (offer.requiredEnhancement) {
      panel.append(node('small',next.name+' · Guaranteed · Requires +10, forge rank 5, '+cost.toLocaleString('en-US')+' gold and '+scrap.toLocaleString('en-US')+' scrap.'));
      if (temper || level>rank.level) {
        if (temper) link('Check enhancement','enhance');
        return;
      }
    }
    if (level>rank.level) {
      panel.append(node('small','Cost · '+cost+'g · Requires forge rank '+level+'. Clear floors to earn XP.'));
      if (temper) link('Check enhancement','enhance');
      return;
    }
  }
  const missing=[];
  if (profile.gold<cost) missing.push((cost-profile.gold)+' gold');
  if (profile.scrap<scrap) missing.push((scrap-profile.scrap)+' scrap');
  const price=cost+'g'+(scrap?' + '+scrap+' scrap':'');
  if (missing.length) {
    panel.append(node('small','Cost · '+price),node('strong','Need '+missing.join(' and ')));
    if (profile.owned.some(id=>canSalvage(profile,id) && (id!==item.id || profile.copies[id]>1))) {
      link('Find gear to salvage','salvage');
    } else panel.append(node('small','Run the dungeon for gold and spare gear.'));
    return;
  }
  const make=node('button',(enhancing?'Enhance':'Upgrade')+' · '+price);
  make.className='primary';
  make.addEventListener('click',()=>{
    if (enhancing ? !enhance(profile,item.id) : !forge(profile,selectedClass,item.id)) return;
    selectedItem=enhancing ? item.id : offer.next.id;
    persist();
    renderArmory(enhancing ? catalog[item.id].name+' +'+temper.level+' · '+temper.gain :
      'Upgraded to '+tiers[offer.next.tier].name+' '+gearDetails(offer.next,profile.enhancements).name);
  });
  panel.append(make);
}

const route=byId('route');
let selectedRegion=0,nightMode=false;
const chosenFloor=()=>1+12*selectedRegion+(nightMode?60:0);
const routes=regions.map((name,i)=>{
  const button=node('button');
  const icon=node('canvas');
  icon.width=icon.height=96;
  icon.setAttribute('aria-hidden','true');
  drawEnemyPortrait(icon,bosses[i*2],true);
  const range=node('span');
  button.append(icon,node('strong',name),range);
  button.addEventListener('click',()=>{
    if(button.disabled)return;
    selectedRegion=i;showRoute();
  });
  byId('routes').append(button);
  return {button,range};
});
// Region selection, menu actions, and run controls.
function showRoute(){
  const locked=!nightmareUnlocked(selectedClass);
  if(locked) nightMode=false;
  const best=record.classBests[selectedClass]??0;
  byId('route-record').textContent=heroClass(selectedClass).name+' · Deepest floor: '+(best||'—');
  const allowed=unlockedRegion(chosenFloor(),best);
  selectedRegion=((allowed-1)%60)/12;
  nightMode=allowed>60;
  byId('nightmare').disabled=locked;
  byId('nightmare').textContent=locked ? 'Nightmare · Locked' : 'Nightmare';
  byId('normal').setAttribute('aria-pressed',String(!nightMode));
  byId('nightmare').setAttribute('aria-pressed',String(nightMode));
  byId('mode-hint').textContent=locked
    ? 'Clear floor 60 with the '+heroClass(selectedClass).name+' to unlock Nightmare.'
    : nightMode
    ? 'Stronger foes, boss rifts and triple Super Legendary odds.'
    : 'A boss every 6 floors. Clear floor 60 to continue into Nightmare.';
  routes.forEach(({button,range},i)=>{
    const first=1+12*i+(nightMode?60:0);
    button.disabled=!regionUnlocked(first,best);
    range.textContent=button.disabled?'Reach '+first:'Floors '+first+'–'+(first+11);
    button.setAttribute('aria-pressed',String(i===selectedRegion));
  });
  byId('route-start').textContent='Start floor '+chosenFloor();
  const preview=startRun(0,selectedClass,profile,chosenFloor(),{});
  const stats=heroStats(preview);
  byId('route-prep').textContent=chosenFloor()===1
    ? 'Start fresh · '+formatStat('attack',stats.attack)+' ATK · '+preview.maxHp+' HP'
    : 'Prepared · '+formatStat('attack',stats.attack)+' ATK · '+preview.hp+'/'+preview.maxHp+' HP · '+preview.defense+' shield · '+preview.mats+' mats';
}
byId('normal').addEventListener('click',()=>{nightMode=false;showRoute();});
byId('nightmare').addEventListener('click',()=>{if(!nightmareUnlocked(selectedClass))return;nightMode=true;showRoute();});
byId('route-back').addEventListener('click',()=>route.close());
byId('descend').addEventListener('click',()=>{
  const first=run.startFloor ?? 1;
  nightMode=first>60;
  selectedRegion=((first-1)%60)/12;
  showRoute();
  route.showModal();
});
byId('route-start').addEventListener('click',()=>{
  if(!regionUnlocked(chosenFloor(),record.classBests[selectedClass]??0))return;
  route.close();
  classPicker.close();
  start(selectedClass,false,chosenFloor());
  byId('menu-button').focus({preventScroll:true});
});

function openMenu() {
  cancelAuto();
  const playing = screen === 'play';
  restartActivity.hidden=!playing;
  const remaining = enemiesLeft(run);
  byId('menu-title').textContent = playing ? 'Run paused' : 'Menu';
  byId('menu-summary').textContent = playing
    ? `${heroClass(run.classId).name} · Floor ${run.floor} · ${remaining} ${remaining===1 ? 'enemy' : 'enemies'} left`
    : 'Hollow Dice';
  byId('seed-row').hidden = screen==='ready';
  byId('run-seed').textContent = String(run.seed);
  byId('copy-seed').textContent = 'Copy';
  byId('menu-close').textContent = playing ? 'Resume' : 'Close';
  greet('menu-companion',playing ? 'resume' : screen);
  menu.showModal();
  setScreenLock(false);
  menu.scrollTop = 0;
  if (playing) persist();
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// Fixed-step simulation and rendering loop.
function playingDungeon() {
  return screen==='play' && run.phase==='running' && !byId('merc-hire-dialog').open && (!puzzleActive(run)||puzzleAuto()) && !news.open && !bossIntro.open && !druidIntro.open&&!nathanIntro.open&&!gearIntro.open && !menu.open && !guide.open &&
    !classPicker.open && !reset.open && !resetBest.open && !equipment.open;
}
const MAX_OFFLINE_SECONDS = 4*60*60;
function offlineEligible() {
  const blocked = news.open || bossIntro.open || druidIntro.open || nathanIntro.open || gearIntro.open || menu.open || guide.open || classPicker.open || reset.open || resetBest.open || equipment.open;
  if (blocked) return false;
  if (screen==='lost') return run.phase==='lost' && automation.replay && !run.stopAfterBoss;
  if (screen!=='play') return false;
  return (run.phase==='running' && automation.roll && (!puzzleActive(run)||puzzleAuto())) ||
    (run.phase==='shop' && automation.shop && !mercHiring(run) && (automation.roll||!mercenaryShopEligible(run)));
}
function catchUpOffline(now=Date.now()) {
  if (!Number.isSafeInteger(offlineAt)) return;
  const elapsed=Math.min(MAX_OFFLINE_SECONDS,Math.max(0,(now-offlineAt)/1000));
  if (!offlineEligible() || elapsed<1/60) return;
  cancelAuto();
  catchingUp=true;
  let remaining=elapsed;
  const previousFloor=run.floor;
  try {
    while (remaining>=1/60) {
      if (run.phase==='running' && automation.roll) {
        const classId=run.classId;
        const startingFloor=run.floor;
        const result=simulateOffline(run,remaining,speed,automation.puzzle);
        run=result.run;
        if (run.floor>startingFloor) record=floorRecord(record,{floor:run.floor,classId});
        if(run.sessionStats) run.sessionStats.seconds+=result.elapsed;
        remaining-=result.elapsed;
        if (safeStopReached(run) || run.phase==='running' || result.elapsed===0) break;
      } else if (run.phase==='shop' && automation.shop && !mercHiring(run) && (automation.roll||!mercenaryShopEligible(run)) && remaining>=2) {
        remaining-=2;
        for (const stat of workshopPlan(run)) upgradeGear(run,stat);
        run=leaveShop(run);
        record=floorRecord(record,run);
      } else if (run.phase==='lost') {
        screen='lost';
        if (run.stopAfterBoss || !automation.replay || remaining<5) break;
        remaining-=5;
        // Save the simulated-through time even if the OS terminates catch-up
        // partway through a long absence.
        persist(now-remaining*1000-5000);
        start(run.classId,true,run.startFloor ?? 1,now-remaining*1000);
      } else break;
    }
    if (settleSafeStop()) return;
    if (run.phase==='lost') screen='lost';
    if (previousFloor!==run.floor) record=floorRecord(record,run);
    floor=run.floor;
    // Carry unfinished wait time forward. A manual phase deliberately discards
    // unused time; a running phase has consumed all available simulation steps.
    const waiting=(run.phase==='shop' && automation.shop && !mercHiring(run) && (automation.roll||!mercenaryShopEligible(run))) ||
      (run.phase==='lost' && automation.replay && !run.stopAfterBoss);
    persist(waiting ? now-remaining*1000 : now);
  } finally {
    catchingUp=false;
  }
}
function frame(time) {
  frameRequest = 0;
  if (document.hidden && !backgroundPlay()) return;
  if (document.hidden && offlineEligible() && Number.isSafeInteger(offlineAt)) {
    catchUpOffline();
    render();
    return;
  }
  const active = playingDungeon();
  const elapsed = time-lastPaint;
  if (active && !document.hidden && elapsed < paintInterval-.5) {
    requestFrame();
    return;
  }
  const dt = Math.min((time - (last || time))/1000,document.hidden ? 60 : .1);
  last = time;
  lastPaint = Number.isFinite(elapsed) ? time-elapsed%paintInterval : time;
  let newDiceNotice=false;
  if (active) {
    const previousCorpseNotice=run.corpseNotice;
    const previousBossNotice = run.bossNotice;
    const previousPuzzle=run.puzzle?.state;
    const previousPuzzleProgress=run.puzzle?.progress;
    simulationTime += dt * speed;
    while (simulationTime >= step && run.phase === 'running' && (!puzzleActive(run)||puzzleAuto()) && !safeStopReached(run)) {
      run = tick(run,step);
      if(run.sessionStats) run.sessionStats.seconds+=step/speed;
      const gary = profile.pet==='demon' ? advanceGaryPose(run,step) : undefined;
      if (run.ally) advanceAllyPose(run,step,gary);
      simulationTime -= step;
    }
    newDiceNotice=previousBossNotice!==run.bossNotice||previousCorpseNotice!==run.corpseNotice;
    if (floor !== run.floor) record = floorRecord(record,run);
    if (settleSafeStop()) return;
    if (run.phase === 'lost') {
      screen = 'lost';
      persist();
    }
    if (run.phase === 'shop' || run.phase === 'encounter' || run.phase === 'skill' || previousPuzzle!==run.puzzle?.state || previousPuzzleProgress!==run.puzzle?.progress) persist();
    if (previousBossNotice !== run.bossNotice || run.gold > (run.banked ?? 0) || time - lastSave > 1200) {
      lastSave = time;
      persist();
    }
    syncLiveActivity();
    updatePetTimer();
  } else simulationTime = 0;
  const remaining = enemiesLeft(run);
  const signature = [screen,run.phase,run.floor,run.hp,run.defense,run.gold,run.loot,run.mats,remaining,profile.gold,run.bossNotice?.name,run.enemies.find(e=>e.kind==='boss')?.hp,run.hero.chill>0,run.hero.stun>0,run.hero.sick>0,run.dropNotice?.id,run.drops?.length,run.gearNotice?.text,run.potionFind?.id,!!run.tokenFind,run.mercenary?.favors,run.mercenary?.hire?.active,run.mercenary?.shopAttemptFloor,run.mercenary?.actor?.hp,run.potionInventory?.mend,run.potionInventory?.ward,run.potionInventory?.munchie,activeSkill(),run.corpseNotice?.text,run.revival?.text,run.puzzle?.state,run.puzzle?.progress,run.message].join('|');
  if (signature !== shown || (screen==='play'&&run.phase==='running'&&newDiceNotice)) {
    shown = signature;
    render(remaining);
  }
  const smoothing = floor === run.floor ? Math.min(1,dt*13) : 1;
  floor = run.floor;
  camera.x += (run.hero.x*25-camera.x)*smoothing;
  const framing = run.phase === 'encounter' && narrowCanvas ? 28 : 0;
  camera.y += (run.hero.y*25 + framing-camera.y)*smoothing;
  if (!document.hidden && (active || needsPaint)) {
    drawScene(canvas,run,camera,time/1000,enemyType,reducedMotion.matches,profile.pet);
    needsPaint = false;
  }
  if (playingDungeon()) requestFrame();
  else last = 0;
}

new ResizeObserver(entries => {
  const {width,height} = entries[0].contentRect;
  narrowCanvas = width < 600;
  const zoom = narrowCanvas ? 1.2 : 1;
  canvas.width = Math.max(1,Math.round(width/zoom));
  canvas.height = Math.max(1,Math.round(height/zoom));
  invalidateScene();
}).observe(canvas);
byId('enter').addEventListener('click',returnToCamp);
byId('menu-button').addEventListener('click',openMenu);
byId('copy-seed').addEventListener('click',async ()=>{
  const seed = byId('run-seed');
  try {
    await navigator.clipboard.writeText(seed.textContent);
    byId('copy-seed').textContent = 'Copied';
  } catch {
    window.getSelection()?.selectAllChildren(seed);
    byId('copy-seed').textContent = 'Select';
  }
});
byId('menu-close').addEventListener('click',()=>menu.close());
for (const button of speedButtons) button.addEventListener('click',() => {
  speed = Number(button.dataset.speed);
  persist();
  render();
});
byId('help').addEventListener('click',() => guide.showModal());
byId('gear').addEventListener('click',() => {
  cancelAuto();
  bank(profile,run);
  byId('gear-wallet').textContent = `${profile.gold} gold · +${run.gold} this run`;
  const passives = passiveBonuses(run.loadout,run.enhancements);
  byId('gear-passives').hidden = !passives.length;
  byId('passive-list').replaceChildren(...passives.map(({text,sources})=>{
    const row=node('div',text);
    if (sources.length>1) row.append(node('small',sources.join(' + ')));
    return row;
  }));
  renderLoadout('gear-loadout');
  listGear(byId('found'),run.drops,run.phase==='lost' ? 'Added to inventory' : 'Found this run · Equip at camp');
  const preview=inventoryItems(profile).slice(0,30).map(item=>item.id);
  listGear(byId('pack-list'),preview,profile.owned.length>30
    ? 'Showing 30 of '+profile.owned.length+' · Full inventory at camp'
    : profile.owned.length?'Manage gear at camp':'Your inventory is empty',true);
  byId('gear-title').textContent = `${heroClass(run.classId).name} gear`;
  const stats = heroStats(run);
  const fields = Object.entries(UPGRADES).flatMap(([stat,upgrade]) => {
    const label = document.createElement('dt');
    const value = document.createElement('dd');
    label.append(gearIcon(stat),`${slotLabel(upgrade.gear)} · ${upgrade.label}`);
    value.textContent = formatStat(stat,stats[stat]);
    return [label,value];
  });
  const perks = run.perks;
  const interval = combatClass(run).interval/(1+(perks.speed ?? 0)/100);
  for (const [name,value] of [
    ['Attacks / sec',(1/interval).toFixed(2)],
    ['Crit chance',(100/6+(perks.critChance ?? 0)).toFixed(1)+'%'],
    ['Crit damage','+'+(6+(perks.crit ?? 0))],
    ['Armor penetration',perks.piercing ?? 0],
  ]) fields.push(node('dt',name),node('dd',String(value)));
  masteryPaths[run.classId].forEach(([name,,amount,unit],i)=>{
    if(run.ranks[i]) fields.push(node('dt',name),node('dd','+'+amount*run.ranks[i]+' '+unit));
  });
  if(run.book){
    const {paths,trees,spent,triggers}=books[run.classId];
    for(const k of paths)if(spent(run.book,k))fields.push(node('dt',trees[k].name),node('dd',spent(run.book,k)+'/25'));
    if(run.book.active)fields.push(node('dt',run.perks.ultimate),node('dd',triggers[run.book.trigger]));
  }
  byId('gear-stats').replaceChildren(...fields);
  equipment.showModal();
  equipment.scrollTop=0;
});
encounter.addEventListener('cancel',event => event.preventDefault());
dieButtons.forEach((button,slot) => {
  button.addEventListener('click',() => {
    if (!selectEncounterTactic(run,slot)) return;
    persist();
    renderEncounter();
  });
});
rollAction.addEventListener('click',() => {
  if (rolling) return;
  const skill = run.phase === 'skill';
  if (skill ? run.corpses.at(-1).roll : encounterOutcome(run)) {
    if (!(skill ? finishSkill(run) : resolveEncounterDie(run))) return;
    if (run.phase === 'lost') screen = 'lost';
    simulationTime = 0;
    encounter.close();
    if (settleSafeStop()) return;
    persist();
    render();
    byId(screen === 'lost' ? 'enter' : 'menu-button').focus({preventScroll:true});
    return;
  }
  if (!(skill ? rollSkill(run) : rollEncounterDie(run))) return;
  playHaptic('dice');
  persist();
  if (reducedMotion.matches) {
    renderEncounter();
    return;
  }
  rolling = true;
  rollStage.classList.add('is-rolling');
  let frame = 0;
  showPips(1);
  renderEncounter();
  const timer = setInterval(() => {
    frame++;
    if (frame < 10) {
      showPips(frame%6+1);
      return;
    }
    clearInterval(timer);
    rolling = false;
    rollStage.classList.remove('is-rolling');
    renderEncounter();
    rollAction.focus({preventScroll:true});
  },DICE_TUMBLE_MS/10);
});
shop.addEventListener('cancel',event => event.preventDefault());
byId('shop-merc-hire').addEventListener('click',()=>{if(beginMercenaryShopHire(run)){cancelAuto();persist();render();}});
byId('leave-shop').addEventListener('click',continueFromShop);
function continueFromShop() {
  if (run.phase!=='shop'||mercHiring(run)||byId('merc-hire-dialog').open) return;
  cancelAuto();
  run = leaveShop(run);
  shop.close();
  invalidateScene();
  record = floorRecord(record,run);
  persist();
  render();
  byId('menu-button').focus({preventScroll:true});
}
function recordAfterForfeit() {
  const checkpoint=run.checkpoint;
  return checkpoint?.floor
    ? floorRecord(recordBeforeRun,{floor:Math.min(run.floor,checkpoint.floor+1),classId:run.classId})
    : recordBeforeRun;
}
byId('safe-stop').addEventListener('click',()=>{
  if (screen!=='play') return;
  if (run.stopAfterBoss) {
    delete run.stopAfterBoss;
  } else {
    run.stopAfterBoss=Math.ceil(run.floor/BOSS_INTERVAL)*BOSS_INTERVAL;
    menu.close();
  }
  persist();
  render();
});
byId('restart').addEventListener('click',() => {
  if (screen!=='play') return;
  const loss=forfeitSummary(run);
  const checkpoint=loss.checkpoint;
  const recordLoss=record.classBests[run.classId]>(recordAfterForfeit().classBests[run.classId] ?? 0) ? ' Your floor record since the checkpoint will also be lost.' : '';
  const kept=runXp(run,checkpoint.floor);
  const secured=checkpoint.floor
    ? `Boss checkpoint: floor ${checkpoint.floor}. Keep ${checkpoint.gold} gold, ${checkpoint.drops} gear drops and ${kept.cleared} forge XP${kept.mastery ? ' plus '+kept.mastery+' mastery XP' : ''}. `
    : 'No boss defeated yet. ';
  const ingredientLoss=Object.entries(loss.ingredients).filter(([,n])=>n).map(([id,n])=>n+' '+ingredientInfo[id].name).join(', ');
  const potionLoss=Object.entries(loss.potions).filter(([,n])=>n).map(([id,n])=>n+' '+POTION_RECIPES[id].name).join(', ');
  byId('forfeit').textContent = secured+`You’ll lose ${loss.gold} gold, ${loss.drops} gear ${loss.drops===1 ? 'drop' : 'drops'} and ${loss.forgeXp} forge XP${loss.masteryXp ? ' plus '+loss.masteryXp+' mastery XP' : ''} since the last checkpoint. ${companions[profile.pet].name} keeps ${kept.cleared} pet XP and loses ${loss.forgeXp}. Materials and workshop upgrades reset.${ingredientLoss ? ' Lose '+ingredientLoss+' since the checkpoint.' : ''} Unused crafted and secured potions return to camp.${potionLoss ? ' Lose '+potionLoss+' found since the checkpoint.' : ''}${recordLoss}`;
  reset.showModal();
});
byId('confirm').addEventListener('click',event => {
  event.preventDefault();
  if (screen!=='play' || !reset.open) return;
  reset.close();
  menu.close();
  const keptRecord=recordAfterForfeit();
  const settled=forfeitRun(profile,run);
  if (!settled) return;
  const sale=recordRun(ledger,profile,settled.drops,run.floor,settled.checkpoint.floor && automation.salvage ? automation.salvageTier : null,automation.equip?run.classId:null,run);
  record=keptRecord;
  returnToCamp(settled.drops);
  if (sale?.count) byId('camp-status').textContent=`Auto Salvage: ${sale.count} items · +${sale.gold}g · +${sale.scrap} scrap`;
});
byId('reset-best-button').addEventListener('click',() => resetBest.showModal());
byId('confirm-reset-best').addEventListener('click',() => {
  record = floorRecord();
  recordBeforeRun = record;
  persist();
  render();
});
for (const id of ['reset-game-menu','reset-game-camp']) {
  byId(id).addEventListener('click',()=>{
    fullResetStatus.textContent='';
    fullReset.showModal();
  });
}
byId('confirm-full-reset').addEventListener('click',()=>{
  if (!fullReset.open) return;
  const previous=[];
  importing=true;
  try {
    for (const storageKey of fullResetKeys) previous.push([storageKey,localStorage.getItem(storageKey)]);
    for (const storageKey of fullResetKeys) localStorage.removeItem(storageKey);
    location.reload();
  } catch (error) {
    importing=false;
    for (const [storageKey,value] of previous) {
      try {
        if (value===null) localStorage.removeItem(storageKey);
        else localStorage.setItem(storageKey,value);
      } catch (restoreError) {
        console.error('Could not restore local data after failed full reset:',restoreError);
      }
    }
    console.error('Could not clear local game data:',error);
    fullResetStatus.textContent='Could not erase local game data. Check browser storage and try again.';
  }
});
classPicker.addEventListener('close',()=>{ stopCampAnimation(); if (campMenu.open) campMenu.close(); if (screen==='ready') persist(); });
// visibilitychange already captured the hidden checkpoint. pagehide may arrive
// hours later without another simulation tick; never replace that timestamp.
window.addEventListener('pagehide',()=>{ stopCampAnimation(); if (!document.hidden) persist(); });
window.addEventListener('pageshow',event=>{
  if (!event.persisted || document.hidden) return;
  last=0;
  catchUpOffline();
  render();
  syncCampAnimation();
});
document.addEventListener('visibilitychange',() => {
  syncScreenLock(true);
  if (document.hidden) {
    stopCampAnimation();
    persist();
    cancelAnimationFrame(frameRequest);
    frameRequest=0;
    last=0;
    requestFrame();
  } else {
    if (backgroundTimer!==null) clearTimeout(backgroundTimer);
    backgroundTimer=null;
    last=0;
    catchUpOffline();
    render();
    syncCampAnimation();
    invalidateScene();
  }
  syncLiveActivity(true);
  syncAuto();
});
for (const dialog of [menu,guide,reset,fullReset,classPicker,resetBest,equipment,shop,encounter,puzzleDialog]) {
  dialog.addEventListener('close',()=>{ if (!catchingUp && offlineEligible() && offlineAt===null) persist(); invalidateScene(); syncAuto(); });
}
reducedMotion.addEventListener('change',()=>{ invalidateScene(); syncCampAnimation(); });
// A save from before boss auto-roll may already have a chosen or rolled tactic.
if (autoResolveBoss(run)) {
  if (run.phase === 'lost') screen = 'lost';
  persist();
}
const resumeAutomatically=Number.isSafeInteger(offlineAt) && offlineEligible();
catchUpOffline();
settleSafeStop();
syncLiveActivity(true);
if (run.phase==='lost') persist(offlineAt ?? undefined);
render();
// Restored runs wait for Resume. Other phases have their own dialogs.
if (screen === 'play' && run.phase === 'running' && !puzzleActive(run) && !run.stopAfterBoss && !resumeAutomatically) openMenu();
else if (screen==='ready' && stored?.camp && profile.lastClass) openCamp(profile.lastClass);

// Each announcement has an independent device-local dismissal. Queue them so
// new players see all, while returning players see only what is new to them.
const announcements=[
  {dialog:bossIntro,key:introKey,draw(){
    drawEnemyPortrait(byId('intro-brood'),bosses[1],true);
    drawEnemyPortrait(byId('intro-king'),bosses[0],true);
    drawEnemyPortrait(byId('intro-queen'),bosses[6],true);
  }},
  {dialog:druidIntro,key:druidIntroKey,draw(){
    drawClassPortrait(byId('intro-druid'),'druid');
    drawClassPortrait(byId('intro-bear'),'druid-bear');
  }},
  {dialog:nathanIntro,key:nathanIntroKey,draw(){
    drawClassPortrait(byId('intro-nathan'),'nathan');
  }},
  {dialog:gearIntro,key:gearIntroKey,draw(){
    for(const id of ['gear-fast','gear-leech']){
      const tile=byId(id);
      if(!tile.querySelector('canvas'))tile.prepend(icon(catalog['blood-1']));
    }
  }},
];
const unseenAnnouncements=announcements.filter(item=>{
  try { return localStorage.getItem(item.key)!=='1'; } catch { return true; }
});
let startupAnnouncement=null;
function openAnnouncement(item) {
  item.draw();
  item.dialog.showModal();
  invalidateScene();
  syncAuto();
}
function nextAnnouncement() {
  startupAnnouncement=unseenAnnouncements.shift()??null;
  if (startupAnnouncement) openAnnouncement(startupAnnouncement);
  else { invalidateScene(); syncAuto(); }
}
for (const item of announcements) {
  item.dialog.addEventListener('close',()=>{
    try { localStorage.setItem(item.key,'1'); } catch {}
    if (startupAnnouncement===item) nextAnnouncement();
    else { invalidateScene(); syncAuto(); }
  });
}
for (const id of ['menu-news','camp-news']) {
  byId(id).addEventListener('click',()=>{
    news.showModal();
    invalidateScene();
    syncAuto();
  });
}
byId('news-druid').addEventListener('click',()=>openAnnouncement(announcements[1]));
byId('news-bosses').addEventListener('click',()=>openAnnouncement(announcements[0]));
byId('news-gear').addEventListener('click',()=>openAnnouncement(announcements.find(item=>item.dialog===gearIntro)));
byId('news-nathan').addEventListener('click',()=>openAnnouncement(announcements[2]));
byId('news-close').addEventListener('click',()=>news.close());
news.addEventListener('close',()=>{ invalidateScene(); syncAuto(); });
if (unseenAnnouncements.length) nextAnnouncement();
