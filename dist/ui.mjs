import { ACTIONS, FIRE_ATTACK, rollSkill, finishSkill, BOSS_INTERVAL, ENCOUNTER_DICE, HERO_CLASSES, UPGRADES, encounterOutcome, enemiesLeft, enemyType, heroClass, heroStats, leaveShop, restore, snapshot, startRun, tick,
  resolveEncounterDie, rollEncounterDie, selectEncounterTactic, upgradeCost, upgradeGear } from './game.mjs';
import { advanceAllyPose, drawClassPortrait, drawEnemyPortrait, drawScene } from './art.mjs';

const elements = new Map();
const byId = id => {
  if (!elements.has(id)) elements.set(id,document.getElementById(id));
  return elements.get(id);
};
const key = 'hollow-dice-auto-v1';
const canvas = byId('scene');
const guide = byId('guide');
const reset = byId('reset');
const classPicker = byId('class-picker');
const resetBest = byId('reset-best');
const equipment = byId('equipment');
const shop = byId('shop');
const encounter = byId('encounter');
const dieButtons = [...byId('encounter-dice').querySelectorAll('button')];
const rollStage = byId('roll-stage');
const rolledDie = byId('rolled-die');
const rollAction = byId('roll-action');
const pipLayouts = [[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
const pips = Array.from({length:9},() => document.createElement('span'));
rolledDie.append(...pips);
const bannerPips = pips.map(() => document.createElement('span'));
byId('skill-die').append(...bannerPips);
let rolling = false;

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
let autoRoll = stored?.autoRoll ?? run.autoRoll ?? true;
run.autoRoll = autoRoll;
let screen = run.phase === 'lost' ? 'lost' : ['shop','encounter','skill'].includes(run.phase) ? 'play' : stored?.run ? 'resume' : 'ready';
let best = stored?.best ?? 0;
const speeds = [1,1.5,2];
let speed = speeds.includes(stored?.speed) ? stored.speed : 1.5;
let simulationTime = 0;
const step = 1/60;
let last = 0;
let lastSave = 0;
let shown = '';
const camera = {x:run.hero.x*25,y:run.hero.y*25};
let floor = run.floor;
let frameRequest = 0;
let lastPaint = -Infinity;
let needsPaint = true;
let narrowCanvas = false;
const paintInterval = 1000/30;

function requestFrame() {
  if (!frameRequest && !document.hidden) frameRequest = requestAnimationFrame(frame);
}

function invalidateScene() {
  needsPaint = true;
  requestFrame();
}

function persist() {
  try {
    localStorage.setItem(key,JSON.stringify({run:screen === 'ready' ? null : snapshot(run),best,speed,autoRoll}));
  } catch {
    // A run can still be played without browser storage.
  }
}

const companionLines = {
  ready: ["I'm Thteve. Like Steve with a lisp. I also answer to cheese."],
  resume: [
    "You paused. I sat. Who gets a treat?",
    "I can hear a snack bag from three floors down.",
    "I'm guarding the pause button. So far, no casualties.",
    "One of us should check the kitchen. I volunteer.",
  ],
  choose: [
    "Pick whoever throws the stick the farthest.",
    "Still no Husky class? I'll speak to Rowan.",
    "You pick the hero. I call dibs on the bones.",
  ],
  lost: [
    "I dug a hole for the loot. Forgot where.",
    "We can try again. I saved your spot.",
    "Good news. I found the way back up.",
  ],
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
  if (!panel.firstChild) {
    const face = document.createElement('canvas');
    face.width = face.height = 112;
    face.setAttribute('aria-hidden','true');
    drawClassPortrait(face,'thteve');
    const words = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = 'Thteve';
    words.append(name,document.createElement('span'));
    panel.append(face,words);
  }
  const lines = companionLines[context];
  const index = lineIndex[context] ?? 0;
  const reminder = context !== 'ready' && ++visits % 5 === 0;
  panel.lastChild.lastChild.textContent = reminder
    ? nameJokes[jokeIndex++ % nameJokes.length] : lines[index % lines.length];
  if (!reminder) lineIndex[context] = index+1;
}

const formatStat = (stat,value) => stat === 'accuracy' ? `${value}%` : String(value);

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
    byId('shop-status').textContent = `${upgrade.label} upgraded to ${formatStat(stat,heroStats(run)[stat])}.`;
    persist();
    render();
    if (purchase.disabled) byId('leave-shop').focus({preventScroll:true});
  });
  return {stat,upgrade,name,purchase};
});

function renderShop() {
  const stats = heroStats(run);
  byId('shop-title').textContent = `Floor ${run.floor} workshop`;
  byId('shop-mats').textContent = `${run.mats} mats`;
  byId('leave-shop').textContent = `Continue to floor ${run.floor+1}`;
  for (const {stat,upgrade,name,purchase} of shopRows) {
    const cost = upgradeCost(run,stat);
    const capped = stat === 'accuracy' && stats.accuracy === 100;
    name.textContent = `${upgrade.label} · ${formatStat(stat,stats[stat])}`;
    purchase.textContent = capped ? 'Maxed' : `Buy · ${cost} mats`;
    purchase.setAttribute('aria-label',capped ? 'Accuracy is maxed'
      : `Upgrade ${upgrade.label.toLowerCase()} for ${cost} materials`);
    purchase.disabled = capped || run.mats < cost;
  }
  if (!shop.open) {
    byId('shop-hero').dataset.hero = run.classId;
    byId('shop-class').textContent = heroClass(run.classId).name;
    byId('shop-status').textContent = 'Unspent materials carry over.';
    shop.showModal();
    byId('shop-title').focus({preventScroll:true});
  }
}

function renderSkillRoll() {
  const [name,reward] = ACTIONS[run.classId];
  const value = run.corpses.at(-1).roll;
  byId('encounter-title').textContent = heroClass(run.classId).name+' · '+name;
  byId('encounter-threat').textContent = run.classId === 'necromancer' && run.ally
    ? 'Restore your minion to full HP' : reward;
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
  byId('encounter-threat').textContent = roll.kind === 'revive' ? 'Next move: Raise a minion' : 'Next move: Summon a minion';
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
  byId('encounter-dice').hidden = showRoll;
  rollStage.hidden = !showRoll;
  rollAction.disabled = rolling || roll.slot == null;
  rollAction.textContent = rolling ? 'Rolling…' : outcome ? 'Continue' : 'Roll d6';
  byId('encounter-instruction').textContent = showRoll ? ENCOUNTER_DICE[roll.faces[roll.slot]].name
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
  if (run.fireArrows > 0) return `${run.fireArrows} fire arrow${run.fireArrows === 1 ? '' : 's'} · +${FIRE_ATTACK} ATK`;
  if (run.ally) return `Minion · ${run.ally.hp}/${run.ally.maxHp} HP`;
  return run.shoutAttacks > 0 ? `+3 ATK · ${run.shoutAttacks} swing${run.shoutAttacks === 1 ? '' : 's'}` : '';
}

function renderSkillBanner() {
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
  if (notice?.roll) showPips(notice.roll,bannerPips);
  byId('skill-name').textContent = name+(notice?.roll ? ' · Rolled '+notice.roll : '');
  byId('skill-detail').textContent = missed ? 'No effect'+(active ? ' · '+active : '') : active || notice.result;
}

const toggles = [byId('auto-roll'),byId('class-auto-roll')];
function showRollMode() {
  for (const button of toggles) {
    button.setAttribute('aria-pressed',String(autoRoll));
    button.textContent = autoRoll ? 'Auto roll ON' : 'Auto roll OFF';
    button.title = 'Roll automatically for class abilities';
  }
}
for (const button of toggles) button.addEventListener('click',() => {
  run.autoRoll = autoRoll = !autoRoll;
  showRollMode();
  persist();
});
showRollMode();

function render(remaining = enemiesLeft(run)) {
  renderSkillBanner();
  byId('auto-roll').hidden = screen !== 'play';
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
  byId('boss-bar').style.width = `${bossStep / BOSS_INTERVAL * 100}%`;
  bossHud.parentElement.dataset.arena = String(floorsToBoss === 0);
  bossHud.setAttribute('aria-valuemax',BOSS_INTERVAL);
  bossHud.setAttribute('aria-valuenow',bossStep);
  bossHud.setAttribute('aria-valuetext',floorsToBoss
    ? `Boss on floor ${run.floor+floorsToBoss}, ${floorsToBoss} ${floorsToBoss === 1 ? 'floor' : 'floors'} away`
    : 'Boss on this floor');
  byId('gold').textContent = run.gold;
  byId('mats').textContent = run.mats;
  byId('chests').textContent = `${run.chests.filter(chest => chest.opened).length} / ${run.chests.length}`;
  byId('enemies-left').textContent = remaining;
  byId('best').textContent = best || '—';
  byId('reset-best-button').disabled = best === 0;
  byId('activity').textContent = screen === 'play' ? run.revival?.text ?? run.message
    : screen === 'ready' ? 'Ready to descend' : screen === 'lost' ? run.message : 'Run paused';
  const overlay = byId('overlay');
  overlay.hidden = screen === 'play';
  if (!overlay.hidden && screen !== lastScreen) greet('run-companion',screen);
  lastScreen = screen;
  byId('pause').disabled = screen === 'ready' || screen === 'lost';
  byId('pause').textContent = screen === 'play' ? 'Pause' : 'Resume';
  byId('restart').disabled = screen === 'ready';
  byId('speed').setAttribute('aria-label',`Game speed ${speed}×. Tap to change.`);
  byId('speed').textContent = `${speed}×`;
  if (run.phase === 'shop') renderShop();
  if (run.phase === 'encounter' || run.phase === 'skill') renderEncounter();
  const portrait = byId('killer-portrait');
  const killer = screen === 'lost' ? run.defeatedBy : null;
  portrait.hidden = !killer;
  if (killer) drawEnemyPortrait(portrait,enemyType(killer.index,killer.kind),killer.kind === 'boss');
  if (screen === 'lost') {
    byId('overlay-title').textContent = run.message || `Fell on floor ${run.floor}`;
    byId('overlay-copy').textContent = `${run.kills} defeated · ${run.loot} chests · ${run.gold} gold`;
    byId('enter').textContent = 'New run';
  } else if (screen === 'resume') {
    byId('overlay-title').textContent = 'Run paused';
    byId('overlay-copy').textContent = `Floor ${run.floor} · ${remaining} ${remaining === 1 ? 'enemy' : 'enemies'} left`;
    byId('enter').textContent = 'Resume';
  } else {
    byId('overlay-title').textContent = 'The descent';
    byId('overlay-copy').textContent = 'Your hero explores, fights, and opens chests automatically.';
    byId('enter').textContent = 'Enter dungeon';
  }
}

function start(classId) {
  if (classId) {
    run = startRun(undefined,classId);
    run.autoRoll = autoRoll;
    best = Math.max(best,run.floor);
  }
  screen = 'play';
  camera.x = run.hero.x*25;
  camera.y = run.hero.y*25;
  persist();
  render();
}

for (const [id,info] of Object.entries(HERO_CLASSES)) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'quiet class-option';
  const portrait = document.createElement('canvas');
  portrait.width = portrait.height = 112;
  portrait.setAttribute('aria-hidden','true');
  drawClassPortrait(portrait,id);
  const label = document.createElement('strong');
  label.textContent = info.name;
  const weapon = document.createElement('span');
  weapon.textContent = `${info.weapon} · ${info.range ? 'Ranged' : 'Melee'}`;
  const stats = document.createElement('span');
  stats.textContent = `${info.attack} ATK · ${info.health} HP · ${info.accuracy}% ACC`;
  const action = document.createElement('span');
  action.textContent = ACTIONS[id].slice(0,2).join(' · ');
  action.style.color = ACTIONS[id][2];
  button.append(portrait,label,weapon,stats,action);
  button.addEventListener('click',() => {
    classPicker.close();
    start(id);
    byId('pause').focus({preventScroll:true});
  });
  byId('class-options').append(button);
}

function chooseClass() {
  greet('class-companion','choose');
  classPicker.showModal();
  byId('class-title').focus({preventScroll:true});
}

function pause() {
  if (screen === 'play') {
    screen = 'resume';
    persist();
    render();
  } else if (screen === 'resume') start();
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function frame(time) {
  frameRequest = 0;
  if (document.hidden) return;
  const active = screen === 'play' && run.phase === 'running' && !guide.open && !classPicker.open && !reset.open && !resetBest.open && !equipment.open;
  const elapsed = time-lastPaint;
  if (active && elapsed < paintInterval-.5) {
    requestFrame();
    return;
  }
  const dt = Math.min((time - (last || time))/1000,.1);
  last = time;
  lastPaint = Number.isFinite(elapsed) ? time-elapsed%paintInterval : time;
  if (active) {
    simulationTime += dt * speed;
    while (simulationTime >= step && run.phase === 'running') {
      run = tick(run,step);
      if (run.ally) advanceAllyPose(run,step);
      simulationTime -= step;
    }
    if (floor !== run.floor) best = Math.max(best,run.floor);
    if (run.phase === 'lost') {
      screen = 'lost';
      persist();
    }
    if (run.phase === 'shop' || run.phase === 'encounter' || run.phase === 'skill') persist();
    if (time - lastSave > 1200) {
      lastSave = time;
      persist();
    }
  } else simulationTime = 0;
  const remaining = enemiesLeft(run);
  const signature = [screen,run.phase,run.floor,run.hp,run.defense,run.gold,run.loot,run.mats,remaining,activeSkill(),run.corpseNotice?.text,run.revival?.text,run.message].join('|');
  if (signature !== shown) {
    shown = signature;
    render(remaining);
  }
  const smoothing = floor === run.floor ? Math.min(1,dt*13) : 1;
  floor = run.floor;
  camera.x += (run.hero.x*25-camera.x)*smoothing;
  const framing = run.phase === 'encounter' && narrowCanvas ? 28 : 0;
  camera.y += (run.hero.y*25 + framing-camera.y)*smoothing;
  if (active || needsPaint) {
    drawScene(canvas,run,camera,time/1000,enemyType,reducedMotion.matches);
    needsPaint = false;
  }
  if (active) requestFrame();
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
byId('enter').addEventListener('click',() => {
  if (screen !== 'resume') {
    chooseClass();
    return;
  }
  start();
  byId('pause').focus({preventScroll:true});
});
byId('pause').addEventListener('click',pause);
byId('speed').addEventListener('click',() => {
  speed = speeds[(speeds.indexOf(speed)+1) % speeds.length];
  persist();
  render();
});
byId('help').addEventListener('click',() => guide.showModal());
byId('gear').addEventListener('click',() => {
  byId('gear-title').textContent = `${heroClass(run.classId).name} gear`;
  const stats = heroStats(run);
  const fields = Object.entries(UPGRADES).flatMap(([stat,upgrade]) => {
    const label = document.createElement('dt');
    const value = document.createElement('dd');
    label.append(gearIcon(stat),`${upgrade.gear} · ${upgrade.label}`);
    value.textContent = formatStat(stat,stats[stat]);
    return [label,value];
  });
  byId('gear-stats').replaceChildren(...fields);
  equipment.showModal();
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
    persist();
    render();
    byId(screen === 'lost' ? 'enter' : 'pause').focus({preventScroll:true});
    return;
  }
  if (!(skill ? rollSkill(run) : rollEncounterDie(run))) return;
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
    if (frame < 6) {
      showPips(frame%6+1);
      return;
    }
    clearInterval(timer);
    rolling = false;
    rollStage.classList.remove('is-rolling');
    renderEncounter();
    rollAction.focus({preventScroll:true});
  },75);
});
shop.addEventListener('cancel',event => event.preventDefault());
byId('leave-shop').addEventListener('click',() => {
  run = leaveShop(run);
  shop.close();
  best = Math.max(best,run.floor);
  persist();
  render();
  byId('pause').focus({preventScroll:true});
});
byId('restart').addEventListener('click',() => reset.showModal());
byId('confirm').addEventListener('click',event => {
  event.preventDefault();
  reset.close();
  chooseClass();
});
byId('reset-best-button').addEventListener('click',() => resetBest.showModal());
byId('confirm-reset-best').addEventListener('click',() => {
  best = 0;
  persist();
  render();
});
window.addEventListener('pagehide',persist);
document.addEventListener('visibilitychange',() => {
  if (document.hidden) {
    persist();
    cancelAnimationFrame(frameRequest);
    frameRequest = 0;
    last = 0;
    simulationTime = 0;
  } else invalidateScene();
});
for (const dialog of [guide,reset,classPicker,resetBest,equipment,shop,encounter]) {
  dialog.addEventListener('close',invalidateScene);
}
reducedMotion.addEventListener('change',invalidateScene);
render();
