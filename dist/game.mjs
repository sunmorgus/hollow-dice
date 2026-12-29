import {books} from './mastery-books.mjs?v=214';
import {mercenaryConfig,mercenaryStats,newHire,playHire,MERC_AURAS,MERC_HIRE_COST,MERC_AURA_RADIUS,mercenaryAuraRates} from './mercenary.mjs';
import {createPuzzle,restorePuzzle,puzzleActive,puzzleUnlocked,beginPuzzle,advancePuzzle,claimPuzzleReward} from './puzzles.mjs';
import {bossIndex,bossType,bosses,creatures,populate,regionName,beginFight,bossPulse,nextGate,reaction,resolvePhase,incoming,onStrike,specialTick,helper} from './depths.mjs';
import {elements,elementColors} from './equipment.mjs';
import { bonuses,migrateGear, petSkills, catalog, classBonuses, masteryRanks, advancedUnlocked, advancedSkills, equipmentProcs, fitsSlot, bonusSources, rollDrop, POTION_RECIPES } from './armory.mjs?v=214';
import {HERO_CLASSES,UPGRADES} from './src/config/class-stats.mjs';
import {BOSS_INTERVAL,OPENING_DAMAGE_FLOORS,REVIVAL_FLOOR,SECOND_CALLER_FLOOR,REGION_FLOOR_INTERVAL,FIRST_REGION_END_FLOOR,MAX_START_FLOOR} from './src/config/floor-milestones.mjs';
import {WILD_POTION_CHANCE,BOSS_HIRING_TOKEN_CHANCE} from './src/config/loot-drop-tables.mjs?v=201';
import {ACTIONS,BARBARIAN_SHOUT_ATTACK,BEAR_ATTACK,BEAR_SECONDS,CORPSE_BLAST_DAMAGE,CORPSE_BLAST_RADIUS,CORPSE_CHANCE,CORPSE_EXPLOSION_EFFECT_SECONDS,CORPSE_LIFETIME,CORPSE_NOTICE_SECONDS,CORPSE_ROLL_SIDES,CORPSE_SKILL_SUCCESS_ROLL,DRUID_BARK_SHIELD,FIRE_ARROWS,FIRE_ATTACK,KNIGHT_HEAL,MINION_ATTACK,MINION_HP,SHOUT_ATTACKS,SPECIAL_RULES} from './src/config/corpse-skills.mjs';
export {HERO_CLASSES,UPGRADES,BOSS_INTERVAL,REVIVAL_FLOOR,WILD_POTION_CHANCE,BOSS_HIRING_TOKEN_CHANCE,ACTIONS,FIRE_ATTACK,BEAR_SECONDS,BEAR_ATTACK,SPECIAL_RULES};
// Core combat rules, character stats, and simulation constants.
const GRID = 3;
const CELL = 12;
const LARGE_CELL = 21;
export const SIZE = GRID * LARGE_CELL + 4;
const LARGE_ROOMS = 'great-halls';
const ENTRY_ROOMS = 'antechamber';
// Scale each axis by sqrt(3) to triple floor area on the integer grid.
const enlarge = n => Math.round(n * Math.sqrt(3));
const ENEMY_SPEED = 1.15;
const MELEE_RANGE = 1.12;
const ARCHER_INDEX = -1;
const KING_INDEX = -2;
const GRAVECALLER_INDEX = -3;
const SWARM_ANGLES = Array.from({length:8},(_,i) => [Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)]);
const CHASE_DISTANCE = .78;
const GRAND_ARENA = 'grand';
const WIDER_ROOMS_LAYOUT = 'wide-halls';
const hallOffsets = [[0,0],[3,0],[-3,0],[0,-3],[0,3],[-3,3],[3,-3]];
const attacks = new WeakMap();

function emitHapticFeedback(kind) {
  if (typeof window === 'undefined' || !window.dispatchEvent || typeof CustomEvent==='undefined') return;
  window.dispatchEvent(new CustomEvent('hollowdice:haptic',{detail:kind}));
}

export function attackAnimation(actor) {
  return attacks.get(actor);
}

function animateAttack(actor,kind,target,duration) {
  attacks.set(actor,{kind,dx:target.x-actor.x,dy:target.y-actor.y,duration,time:0});
}

function advanceAttack(actor,dt) {
  const attack = attacks.get(actor);
  if (!attack) return;
  attack.time += dt;
  if (attack.time >= attack.duration) attacks.delete(actor);
}
const BOSS_BALANCE_VERSION = 3;
export const ENCOUNTER_DICE = {
  guard:{name:'Guard',glyph:'⛨',text:'Block 2 hits on 3–4 or 3 hits on 5–6.',tiers:[1,2,3]},
  silence:{name:'Silence',glyph:'⊘',text:'Cancel the spell on 3–6. Roll 5–6 to slow the next cast.',tiers:[0,1,2]},
  strike:{name:'Power Strike',glyph:'⚔',text:'Your next hit deals +6 on 3–4 or +9 on 5–6.',tiers:[3,6,9]},
  mend:{name:'Mend',glyph:'✚',text:'Heal 12% of max HP on 3–4 or 18% on 5–6.',tiers:[6,12,18]},
  pierce:{name:'Pierce',glyph:'◆',text:'Ignore armor for 2 hits (3–4) or 3 hits (5–6).',tiers:[1,2,3]},
  quick:{name:'Quickstrike',glyph:'ϟ',text:'Speed up 3 attacks on 3–4 or 4 on 5–6.',tiers:[2,3,4]},
};

// A tie can fill in a missing class from an older save, but never replaces a known holder.
export function floorRecord({best=0,bestClass=null,classBests={}}={},run) {
  const valid = n => Number.isSafeInteger(n) && n>0;
  if (!valid(best)) best=0;
  if (!best || !Object.hasOwn(HERO_CLASSES,bestClass)) bestClass=null;
  const floors = {};
  function include(id,floor) {
    if (!Object.hasOwn(HERO_CLASSES,id) || !valid(floor)) return;
    floors[id]=Math.max(floors[id] ?? 0,floor);
    if (floor>best || (floor===best && !bestClass)) {
      best=floor;
      bestClass=id;
    }
  }
  // Keep the overall best for progression and migrate saves with one known record.
  include(bestClass,best);
  for (const id of Object.keys(HERO_CLASSES)) include(id,classBests?.[id]);
  if (run && (!(run.startFloor>1) || run.floor>run.startFloor)) include(run.classId,run.floor);
  return {best,bestClass,classBests:floors};
}

export function heroClass(id) {
  return Object.hasOwn(HERO_CLASSES,id) ? HERO_CLASSES[id] : HERO_CLASSES.knight;
}

export function bearActive(run) { return run.classId==='druid' && run.bearTime>0; }
export function combatClass(run) {
  const hero=heroClass(run.classId);
  return bearActive(run) ? {...hero,weapon:'Bear claws',range:0,interval:.49,animation:'claw'} : hero;
}
export function startingStats(id,perks) {
  const base = heroClass(id);
  return {attack:base.attack+(perks.attack ?? 0),health:base.health+(perks.health ?? 0),
    defense:(perks.defense ?? 0)+(perks.reserve?6:0),accuracy:Math.min(100,base.accuracy+(perks.accuracy ?? 0))};
}

export function skillStats(id,perks = {}) {
  const [name,,color] = ACTIONS[id];
  const swings = SHOUT_ATTACKS+(perks.swings ?? 0);
  const shout = BARBARIAN_SHOUT_ATTACK+(perks.shout ?? 0);
  const arrows = FIRE_ARROWS+(perks.arrows ?? 0);
  const fire = FIRE_ATTACK+(perks.fire ?? 0);
  const minionHp = MINION_HP+(perks.minionHp ?? 0);
  const bark=DRUID_BARK_SHIELD+(perks.bark??0);
  const heal = KNIGHT_HEAL+(perks.heal ?? 0);
  const reward = {
    knight:`+${heal} HP`+(perks.prayerShield ? ` · +${perks.prayerShield} shield` : ''),
    barbarian:`+${shout} ATK · ${swings} swings`,
    amazon:`${arrows} fire arrows · +${fire} ATK`,
    necromancer:`Minion · ${minionHp} HP · ${MINION_ATTACK+(perks.minionDamage ?? 0)} ATK`,
    druid:`+${bark} shield`+(perks.bearForm?' · Bear Form':''),
  }[id];
  return {name,reward:reward+(perks.special ? " · "+(perks.ultimate??advancedSkills[id].name)+" ready" : ""),color,swings,shout,arrows,fire,minionHp,heal,bark};
}

export function heroStats(run) {
  const {attack,accuracy,defense} = run.gear;
  return {attack:run.power + attack * UPGRADES.attack.amount + (run.shoutAttacks > 0 ? 3+(run.perks?.shout ?? 0) : 0)
      + (run.weaponSurgeTime > 0 ? (run.power + attack * UPGRADES.attack.amount) * equipmentProcs.Weapon.amount : 0)
      + (run.munchieAttacks > 0 ? (run.power + attack * UPGRADES.attack.amount) * .10 : 0)
      + (run.fireArrows > 0 ? FIRE_ATTACK+(run.perks?.fire ?? 0) : 0) + (bearActive(run)?BEAR_ATTACK:0) + (mercAura(run,'attack') ? (run.power+attack*UPGRADES.attack.amount)*mercenaryAuraRates(run.floor).attack : 0), health:run.maxHp,
    accuracy:Math.min(100,(run.baseAccuracy ?? heroClass(run.classId).accuracy) + accuracy * UPGRADES.accuracy.amount),
    defense:run.defense,maxDefense:Math.max(run.shieldCapacity ?? 0,defense * UPGRADES.defense.amount+(run.perks?.defense ?? 0))};
}

export function upgradeCost(run,stat) {
  return 8 + run.gear[stat] * 5;
}

export function upgradeGear(run,stat) {
  if (run.phase !== 'shop' || !Object.hasOwn(UPGRADES,stat)) return false;
  const cost = upgradeCost(run,stat);
  if (run.mats < cost || (stat === 'accuracy' && heroStats(run).accuracy === 100)) return false;
  run.mats -= cost;
  run.gear[stat]++;
  if (stat === 'defense') {
    run.defense += UPGRADES.defense.amount;
    run.shieldCapacity = Math.max(run.defense,heroStats(run).maxDefense);
  }
  if (stat === 'health') {
    const {amount,healPercent} = UPGRADES.health;
    run.maxHp += amount;
    run.hp = Math.min(run.maxHp,run.hp + Math.round(run.maxHp*healPercent/100));
    refreshMercenaryHealth(run);
  }
  return true;
}
export function workshopType(floor) {
  const stage=floor%BOSS_INTERVAL;
  if (stage===BOSS_INTERVAL-1) return 'boss';
  if (stage===BOSS_INTERVAL/2) return 'midway';
  return null;
}

// Preview the exact purchases without touching the live run.
export function workshopPlan(run) {
  const plan=[];
  if (run.phase!=='shop') return plan;
  const preview={...run,gear:{...run.gear}};
  const beforeBoss=workshopType(run.floor)==='boss';
  while (preview.mats>=8) {
    // Reassess after each purchase so healing can give way to shields.
    const order=beforeBoss
      ? (preview.hp<preview.maxHp ? ['health','defense','attack','accuracy'] : ['defense','health','attack','accuracy'])
      : ['attack','accuracy','defense','health'];
    if (!beforeBoss && preview.hp<=preview.maxHp*.5) order.unshift('health');
    const stat=order.find(key=>upgradeCost(preview,key)<=preview.mats &&
      (key!=='accuracy' || heroStats(preview).accuracy<100));
    if (!stat) break;
    if (!upgradeGear(preview,stat)) break;
    plan.push(stat);
  }
  return plan;
}

// Procedural floor generation and enemy setup.
const directions = [[1,0], [-1,0], [0,1], [0,-1]];
const gap = (a,b) => Math.hypot(a.x - b.x, a.y - b.y);
const tile = (x,y) => y * SIZE + x;
const offsets = [[0,0], [2,0], [-2,1], [1,-2], [-1,-2], [0,2], [2,2]];
const arenaOffsets = [[0,0], [5,0], [-5,2], [2,-5], [-3,-4], [0,5], [4,4]];
const types = [
  {name:'Mossling', sprite:'moss', hp:16, strike:3, interval:1.15, armor:0},
  {name:'Lantern Bat', sprite:'bat', hp:18, strike:4, interval:.65, armor:0},
  {name:'Bone Guard', sprite:'bone', hp:24, strike:5, interval:1.2, armor:3},
  {name:'Ash Sentinel', sprite:'ash', hp:33, strike:10, interval:1.6, armor:1},
  {name:'Spore Knight', sprite:'spore', hp:38, strike:8, interval:1.0, armor:4},
];

const specials = {
  archer:{name:'Soot Archer', sprite:'archer', hp:17, strike:4, interval:1.5, armor:0, range:6.5},
  leader:{name:'Gravecaller', sprite:'caller', hp:23, strike:4, interval:1.3, armor:1},
  boss:{name:'The Hollow King', sprite:'king', hp:33, strike:7, interval:1.35, armor:1},
};

export function enemyType(index,kind) {
  if(kind==='boss' && bosses[-10-index])return bosses[-10-index];
  if(Object.hasOwn(creatures,kind)){
    const [name,sprite]=creatures[kind];
    return {...regularEnemyType(Math.max(0,index)),name,sprite};
  }
  if (kind === 'boss'||kind==='champion') {
    if (index === KING_INDEX) return specials.boss;
    const base = regularEnemyType(index);
    return {...base,name:`${base.name} Champion`,strike:Math.max(7,base.strike+1),
      interval:Math.max(1,base.interval),armor:Math.max(1,base.armor)};
  }
  return regularEnemyType(kind === 'leader' ? GRAVECALLER_INDEX : index);
}

function regularEnemyType(index) {
  if (index === ARCHER_INDEX) return specials.archer;
  if (index === GRAVECALLER_INDEX) return specials.leader;
  const base = types[index < types.length ? index : 1 + (index - 1) % (types.length - 1)];
  if (index < types.length) return base;
  const rank = Math.floor((index - 1) / (types.length - 1));
  return {...base, name:`Deep ${base.name} · ${rank}`, armor:base.armor + rank, hp:base.hp + rank * 7,
    strike:base.strike + rank * 2, hue:(rank * 47 + index * 13) % 360};
}

export function unlocked(floor) {
  return Math.floor(floor / 5);
}

// Keep gameplay rolls independent of rendering, camp stock and other browser randomness.
// Cache the callback across frames, but store only the numeric state in the save.
const streams = new WeakMap();
function runRandom(run) {
  if (!streams.has(run)) streams.set(run,()=>{
    run.rollState = (Math.imul(run.rollState ?? run.seed,1664525)+1013904223)>>>0;
    return run.rollState/4294967296;
  });
  return streams.get(run);
}

function rng(seed) {
  let state = seed >>> 0;
  return max => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor(state / 4294967296 * max);
  };
}

// Rare bonus loot uses its own chest-specific seeded stream, leaving combat,
// dungeon layout, regular drops, and the offline replay RNG unchanged.
export function wildPotionAt(seed,floor,chest) {
  const roll=rng(seed ^ Math.imul(floor,0x27d4eb2d) ^ Math.imul(Math.round(chest.x*100),0x85ebca6b) ^ Math.imul(Math.round(chest.y*100),0xc2b2ae35) ^ 0x8b71d05a);
  if (roll(1/WILD_POTION_CHANCE)!==0) return null;
  const types=Object.keys(POTION_RECIPES);
  return types[roll(types.length)];
}

// The opening stretch leads to the shop, then bats and archers on floor 5.
// These offsets are added before the regular enemy HP bonus.
const openingHealthOffsets = [-6,-4,-3,-3,6];

function floorEnemyHealth(floor) {
  if (floor <= openingHealthOffsets.length) return openingHealthOffsets[floor-1];
  return floor > 1 ? 3 + Math.floor((floor - 1) * 1.65) : 0;
}

function bossTier(floor) {
  return Math.floor(floor / BOSS_INTERVAL);
}

function bossHealth(floor) {
  if (floor === BOSS_INTERVAL) return 80;
  return specials.boss.hp + floorEnemyHealth(floor) + floor + 10 + Math.max(0,bossTier(floor)-1) * 22;
}

function restoreEnemy(enemy,floor) {
  const restored = {...enemy,walking:false,fleeing:false};
  if (enemy.kind !== 'boss' || enemy.balanceVersion === BOSS_BALANCE_VERSION) return restored;
  const maxHp = bossHealth(floor);
  return {...restored,index:KING_INDEX,hp:Math.ceil(enemy.hp / enemy.maxHp * maxHp),maxHp,
    balanceVersion:BOSS_BALANCE_VERSION};
}

function archerPost(room,map,occupied = []) {
  const posts = [];
  const inset = Math.min(3,Math.floor(Math.min(room.width,room.height)/5));
  const doorways = [];
  for (let y = room.top; y < room.top+room.height; y++) {
    for (let x = room.left; x < room.left+room.width; x++) {
      const depth = Math.min(x-room.left,room.left+room.width-1-x,y-room.top,room.top+room.height-1-y);
      if (depth === inset) posts.push({x:x+.5,y:y+.5});
      if (depth !== 0) continue;
      const point = {x:x+.5,y:y+.5};
      if (directions.some(([dx,dy]) => map[tile(x+dx,y+dy)]
        && !inRoom({x:point.x+dx,y:point.y+dy},room))) doorways.push(point);
    }
  }
  // Rooms can have multiple entrances. Keep the post far from even the closest doorway.
  const distanceToNearest = point => doorways.length
    ? Math.min(...doorways.map(door => gap(point,door)))
    : gap(point,{x:room.x+.5,y:room.y+.5});
  // Prefer a firing lane over a corner when both are safely away from the doors.
  let best = posts[0], bestScore = -Infinity;
  for (const point of posts) {
    if (occupied.some(other => gap(other,point) < 2.25)) continue;
    const offset = Math.min(Math.abs(point.x-room.x-.5),Math.abs(point.y-room.y-.5));
    const score = Math.min(distanceToNearest(point),Math.max(room.width,room.height)*.72) - offset*.22;
    if (score > bestScore) { best = point; bestScore = score; }
  }
  return best;
}

export function generate(seed, floor, arenaLayout = floor % BOSS_INTERVAL === 0 ? GRAND_ARENA : 'dedicated', roomLayout = (floor === 1 || floor % BOSS_INTERVAL === 0) ? ENTRY_ROOMS : LARGE_ROOMS) {
  const random = rng((seed ^ Math.imul(floor, 0x9e3779b1)) >>> 0);
  const map = new Uint8Array(SIZE * SIZE);
  const rooms = [];
  const seen = new Set();
  const first = random(GRID * GRID);
  const roomCount = 5 + random(2) + Math.min(2, Math.floor((floor - 1) / 5));

  const bossFloor = floor % BOSS_INTERVAL === 0;
  const grandArena = bossFloor && arenaLayout === GRAND_ARENA;
  const dedicatedArena = grandArena || (bossFloor && arenaLayout === 'dedicated');

  const tall = (seed ^ floor) & 1;
  const entry = roomLayout === ENTRY_ROOMS;
  const large = (entry || roomLayout === LARGE_ROOMS) && (!bossFloor || grandArena);
  const wider = !bossFloor && (large || roomLayout === WIDER_ROOMS_LAYOUT);
  const halls = wider || !bossFloor && roomLayout === 'halls';
  const firstHall = 1 + (((seed >>> 2) ^ floor) & 1);
  const secondHall = roomCount - 2;

  function addRoom(cell, size, center) {
    const hall = halls && (rooms.length === firstHall || floor >= 9 && rooms.length === secondHall);
    const w = size ?? 7 + random(3);
    const h = size ?? 7 + random(3);
    const insetX = size ? Math.floor((11-size)/2) : random(3);
    const insetY = size ? Math.floor((11-size)/2) : random(3);
    const baseWidth = hall ? (wider ? 11 : 11-tall) : w + Number(wider);
    const baseHeight = hall ? (wider ? 11 : 10+tall) : h + Number(wider);
    const width = large ? enlarge(baseWidth) : baseWidth;
    const height = large ? enlarge(baseHeight) : baseHeight;
    const pitch = large ? LARGE_CELL : CELL;
    const inset = (offset,extent) => hall ? 0 : large ? Math.min(enlarge(offset),19-extent)
      : wider ? Math.min(offset,11-extent) : offset;
    const left = center ? center.x - (width >> 1) : 2 + cell % GRID * pitch + inset(insetX,width);
    const top = center ? center.y - (height >> 1) : 2 + Math.floor(cell / GRID) * pitch + inset(insetY,height);
    const room = {cell,left,top,width,height,x:left + (width >> 1),y:top + (height >> 1)};
    if (hall) room.hall = true;
    for (let y = top; y < top + height; y++) map.fill(1, tile(left,y), tile(left + width,y));
    seen.add(cell);
    rooms.push(room);
    return room;
  }

  const entrances = new Map();
  function corridor(a,b) {
    // Orient defenders and treasure relative to the connecting hallway.
    entrances.set(b,{dx:b.cell%GRID-a.cell%GRID,dy:Math.floor(b.cell/GRID)-Math.floor(a.cell/GRID)});
    function line(x1,y1,x2,y2) {
      const dx = Math.sign(x2 - x1);
      const dy = Math.sign(y2 - y1);
      const steps = Math.abs(x2 - x1) + Math.abs(y2 - y1);
      for (let i = 0; i <= steps; i++) {
        const x = x1 + i * dx;
        const y = y1 + i * dy;
        map[tile(x,y)] = 1;
        map[tile(x + (dy ? 1 : 0), y + (dy ? 0 : 1))] = 1;
      }
    }
    const corner = random(2) ? {x:a.x,y:b.y} : {x:b.x,y:a.y};
    line(a.x,a.y,corner.x,corner.y);
    line(corner.x,corner.y,b.x,b.y);
  }

  // Reserve one neighboring cell without consuming a combat room or loot roll.
  let entryCell;
  if (entry && !bossFloor) {
    const neighbors = directions.map(([dx,dy]) => [first%GRID+dx,Math.floor(first/GRID)+dy])
      .filter(([x,y]) => x >= 0 && x < GRID && y >= 0 && y < GRID);
    const [x,y] = neighbors[((seed ^ floor) >>> 0) % neighbors.length];
    entryCell = y*GRID+x;
    seen.add(entryCell);
  }
  if (dedicatedArena) {
    const x = first % GRID;
    const y = Math.floor(first / GRID);
    const adjacent = directions.map(([dx,dy]) => [x+dx,y+dy])
      .filter(([x,y]) => x >= 0 && x < GRID && y >= 0 && y < GRID);
    const [arenaX,arenaY] = adjacent[random(adjacent.length)];
    const arenaCell = arenaY * GRID + arenaX;
    if (grandArena) {
      // Older saves retain the original arena center and entrance.
      const mid = large ? SIZE >> 1 : 19;
      const spacing = large ? enlarge(15) : 15;
      const outer = addRoom(first,5,{x:mid+(x-arenaX)*spacing,y:mid+(y-arenaY)*spacing});
      corridor(outer,addRoom(arenaCell,19,{x:mid,y:mid}));
    } else {
      corridor(addRoom(first,5),addRoom(arenaCell,11));
    }
  } else addRoom(first);
  while (!dedicatedArena && rooms.length < roomCount) {
    const frontier = rooms.flatMap(room => directions.flatMap(([dx,dy]) => {
      const x = room.cell % GRID + dx;
      const y = Math.floor(room.cell / GRID) + dy;
      const cell = y * GRID + x;
      return x >= 0 && y >= 0 && x < GRID && y < GRID && !seen.has(cell) ? [[room,cell]] : [];
    }));
    const [parent, cell] = frontier[random(frontier.length)];
    corridor(parent, addRoom(cell));
  }
  const start = {x:rooms[0].x + .5,y:rooms[0].y + .5};
  const last = rooms.at(-1);
  if (bossFloor && arenaLayout === 'expanded') {
    last.left = 2 + last.cell % GRID * CELL;
    last.top = 2 + Math.floor(last.cell / GRID) * CELL;
    last.width = last.height = 11;
    for (let y = last.top; y < last.top + last.height; y++) map.fill(1,tile(last.left,y),tile(last.left+last.width,y));
  }
  const exit = {x:last.x+.5,y:last.y+.5};
  const enemies = [];
  const chests = [];
  const newest = unlocked(floor);
  const floorHealth = floorEnemyHealth(floor);
  rooms.forEach((room,i) => {
    const bossRoom = room === last && bossFloor;
    const firstEnemy = enemies.length;
    const earlyPack = floor < BOSS_INTERVAL;
    const leaderRoom = !bossFloor && floor >= REVIVAL_FLOOR && (!earlyPack || floor % 2 === 1)
      && (i === rooms.length - 2 || (floor >= SECOND_CALLER_FLOOR && i === 3));
    const packRoll = i ? random(12) : 11;
    let count = 1;
    if (i && floor >= 19 && packRoll < 2) count = 3;
    else if (packRoll < (floor >= 9 ? 6 : floor >= 5 ? 5 : 4)) count = 2;
    if (room.hall) count = Math.max(count,floor < 4 ? 2 : floor < 16 ? 3 : 4);
    if (leaderRoom) count = earlyPack ? 2 : 4;
    if (bossRoom) count = grandArena ? 3 : Math.min(2,count);
    if (dedicatedArena && i === 0) count = 0;
    const slots = [1,2,3,4,5,6];
    function place() {
      const positions = grandArena && bossRoom ? arenaOffsets : room.hall ? hallOffsets : offsets;
      const [dx,dy] = positions[slots.splice(random(slots.length),1)[0]];
      return {x:room.x+(large ? enlarge(dx) : dx)+.5,y:room.y+(large ? enlarge(dy) : dy)+.5};
    }
    function spawn(index,kind,wing) {
      const type = enemyType(index,kind);
      const regularBonus = kind === 'boss' || kind === 'leader' ? 0 : 2 + Math.floor(floor/8);
      let hp = kind === 'boss' ? bossHealth(floor) : type.hp + floorHealth + regularBonus;
      if (bossRoom && floor === BOSS_INTERVAL && kind === 'bossMinion') hp = Math.ceil(hp * .75);
      if (leaderRoom && earlyPack) hp = kind === 'leader' ? 14 : Math.ceil(hp * .36);
      const position = place();
      const spawnPoint = index === ARCHER_INDEX && !large ? archerPost(room,map) : position;
      const enemy = {...spawnPoint,index,kind,hp,maxHp:hp,cooldown:kind === 'boss' ? .65 : .52,hit:0};
      if (leaderRoom) enemy.packCell = room.cell;
      if (leaderRoom && earlyPack) enemy.cooldown = .95;
      if (wing && index !== ARCHER_INDEX) enemy.wing = wing;
      if (kind === 'boss') enemy.balanceVersion = BOSS_BALANCE_VERSION;
      enemies.push(enemy);
    }
    for (let n = 0; n < count; n++) {
      const debut = floor % 5 === 0 && (dedicatedArena ? bossRoom && n === 0 : i === 0);
      const index = debut ? newest : random(newest+1);
      const firstArcher = floor >= 5 && i === (halls ? firstHall : 1);
      const archer = !bossRoom && (leaderRoom ? n === 3 : firstArcher && n === 0);
      const wing = room.hall && n > (firstArcher ? 1 : 0) ? (n%2 ? 1 : -1) : 0;
      spawn(archer ? ARCHER_INDEX : index,leaderRoom ? 'minion' : bossRoom ? 'bossMinion' : undefined,wing);
    }
    if (bossRoom) spawn(bossIndex(floor),'boss');
    // Reinforce a regular room without changing the seeded loot rolls.
    if (large && !bossFloor && !leaderRoom && floor >= 3 && (i === 1 || (i === 2 && (floor !== 5 || seed%2 === 0)))) {
      const hp = types[0].hp+floorHealth+2+Math.floor(floor/8);
      enemies.push({index:0,hp,maxHp:hp,cooldown:.52,hit:0});
    }
    if (leaderRoom) spawn(0,'leader');
    if (i === 0 || room === last || random(2) === 0) {
      const position = place();
      const reward = ['Tonic','Iron charm','Gold cache'][i === 0 ? 0 : random(3)];
      const supplyRoll = (Math.imul(seed ^ floor,0x9e3779b1) + Math.imul(room.cell,0x85ebca6b)) >>> 0;
      const extraTonic = floor >= 7 && reward !== 'Tonic' && supplyRoll % 4 === 0;
      chests.push({...position,opened:false,reward,extraTonic});
    }
    if (large && !bossFloor && i) {
      const {dx,dy} = entrances.get(room);
      const depth = dx ? room.width : room.height;
      const span = dx ? room.height : room.width;
      const side = (seed+room.cell+floor)%2 ? 1 : -1;
      const post = (forward,lateral) => {
        const d = Math.round(forward*depth), l = side*Math.round(lateral*span);
        return {x:room.x+.5+dx*d-dy*l,y:room.y+.5+dy*d+dx*l};
      };
      const residents = enemies.slice(firstEnemy);
      const pack = residents.filter(e => e.index !== ARCHER_INDEX);
      const spots = [[-.08,.19],[.28,-.22],[.06,.31],[.04,-.29],[.31,.02]];
      pack.forEach((enemy,n) => {
        const spot = enemy.kind === 'leader' ? [.31,.02] : pack.length === 1 ? [.18,.16] : spots[n];
        Object.assign(enemy,post(...spot));
        if (n === 1 && !enemy.kind) enemy.sentry = true;
      });
      const chest = chests.at(-1);
      if (chest && inRoom(chest,room)) {
        Object.assign(chest,post(.33,.32));
        pack.push(chest);
      }
      const archer = residents.find(e => e.index === ARCHER_INDEX);
      if (archer) Object.assign(archer,archerPost(room,map,pack));
    }
  });
  if (grandArena) {
    // Rotate the same formation for all four entrances.
    const dx = Math.sign(exit.x-start.x), dy = Math.sign(exit.y-start.y);
    const post = (depth,side) => ({x:exit.x+dx*depth-dy*side,y:exit.y+dy*depth+dx*side});
    const boss = enemies.find(e => e.kind === 'boss');
    const guards = enemies.filter(e => e.kind === 'bossMinion');
    boss.throne = post((last.width >> 1)-2,0);
    Object.assign(boss,boss.throne,{seated:true});
    Object.assign(guards[0],large ? post(-6,-4) : post(-3,-2));
    Object.assign(guards[1],large ? post(-5,4) : post(0,2));
    Object.assign(guards[2],large ? post(4,-4) : post(4,-2),{sentry:true});
    // Keep the opening tonic available just inside the arena.
    if (entry) Object.assign(chests[0],post(2-(last.width >> 1),0));
    Object.assign(chests.at(-1),large ? post(9,9) : post(5,5));
  }
  if (entryCell != null) {
    const firstRoom = rooms[0];
    const x = firstRoom.x + (entryCell%GRID-first%GRID)*LARGE_CELL;
    const y = firstRoom.y + (Math.floor(entryCell/GRID)-Math.floor(first/GRID))*LARGE_CELL;
    const outer = {cell:entryCell,left:x-3,top:y-3,width:7,height:7,x,y};
    for (let row=y-3;row<=y+3;row++) map.fill(1,tile(x-3,row),tile(x+4,row));
    corridor(outer,firstRoom);
    rooms.unshift(outer);
    Object.assign(start,{x:x+.5,y:y+.5});
  }
  populate(floor,enemies,chests,rng(Math.imul(seed,0x85ebca6b)^Math.imul(floor,0x27d4eb2d)));
  return {map,rooms,start,exit,enemies,chests,arenaLayout,roomLayout,puzzle:createPuzzle(seed,floor,exit,BOSS_INTERVAL)};
}

// Run lifecycle, save migration, and workshop transitions.
export const validStart = floor => Number.isInteger(floor) && floor>=1 && floor<=MAX_START_FLOOR && (floor-1)%REGION_FLOOR_INTERVAL===0;

// A class can start only at a region it has actually reached. The UI owns
// the record; this helper also normalizes old Auto Replay choices.
export function regionUnlocked(floor,best=0) {
  return validStart(floor) && (floor===1 || best>=floor);
}

export function unlockedRegion(floor,best=0) {
  if (!validStart(floor)) return 1;
  if (floor>FIRST_REGION_END_FLOOR && best<=FIRST_REGION_END_FLOOR) floor-=FIRST_REGION_END_FLOOR;
  while (!regionUnlocked(floor,best)) floor-=REGION_FLOOR_INTERVAL;
  return floor;
}

// Replay the skipped dungeon economy, not the fights. A stable seed keeps
// previews and Auto Replay identical for the same class/loadout. No combat
// rolls, loot, ingredients, potion use, records or XP are credited.
function prepareRegion(run,startFloor) {
  if (startFloor===1) return run;
  const startingDefense=run.defense;
  const hero=heroClass(run.classId);
  const prepSeed=304; // representative chest and charm totals across regions
  for (let floor=1;floor<startFloor;floor++) {
    run.floor=floor;
    const world=generate(prepSeed,floor);
    const stats=heroStats(run);
    // Estimate exposure using encounter health, armor, swing cadence and
    // range. Only a rough attrition estimate is needed for shop priorities.
    let damage=0;
    for (const enemy of world.enemies) {
      const type=enemyType(enemy.index,enemy.kind);
      const armor=Math.max(0,type.armor+(enemy.kind==='boss'?bossTier(floor):0)-(run.perks?.piercing??0));
      const hit=Math.max(2,stats.attack+1-armor);
      const duration=enemy.hp/hit*hero.interval/(stats.accuracy/100)/(1+(run.perks?.speed??0)/100);
      const lead=hero.range && enemy.index!==ARCHER_INDEX ? .9 : .2;
      const strike=(floor<=OPENING_DAMAGE_FLOORS?2.3:type.strike)+Math.floor((floor-1)/4)
        +(enemy.kind==='boss'?bossTier(floor)*2-1:0);
      damage+=Math.max(.12,(duration-lead)/type.interval)*strike*(enemy.kind==='boss'?.85:.55);
    }
    // Average attrition rises as rooms get more crowded, even when gear
    // permits fast kills. Never make an already unlocked route fail in prep.
    damage=Math.round(damage+world.enemies.length*Math.min(2,floor/16));
    const shieldUsed=Math.min(run.defense,damage);
    run.defense-=shieldUsed;
    run.hp=Math.max(1,run.hp-(damage-shieldUsed));
    for (const chest of world.chests) {
      run.mats++;
      if (chest.reward==='Iron charm') run.power++;
      if(chest.reward==='Tonic'||chest.extraTonic){
        const amount=Math.round(run.maxHp*(25+(run.perks?.tonic??0))/100);
        if (run.hp===run.maxHp) grantShield(run,Math.min(amount,Math.max(0,run.maxHp*2-run.defense)));
        else run.hp=Math.min(run.maxHp,run.hp+amount);
      }
    }
    if (workshopType(floor)) {
      run.phase='shop';
      for (const stat of workshopPlan(run)) upgradeGear(run,stat);
    }
    run.power+=.25;
    if (run.perks?.ward) grantShield(run,3);
  }
  // Successful full runs usually arrive healthy. Give a modest minimum
  // supply reserve, while capping accumulated virtual tonics so skipping
  // cannot provide an enormous shield advantage on deep routes.
  run.hp=Math.max(run.hp,Math.ceil(run.maxHp*.8));
  const cap=Math.max(startingDefense,Math.round(run.maxHp*(startFloor===13?1.5:1)));
  run.defense=Math.min(cap,Math.max(startingDefense,Math.round(run.maxHp*.5),run.defense));
  run.shieldCapacity=Math.max(run.defense,run.gear.defense*UPGRADES.defense.amount+(run.perks?.defense??0));
  run.floor=startFloor;
  run.phase='running';
  return run;
}

export function startRun(seed = Math.floor(Math.random() * 4294967296), classId = 'knight', profile = null, startFloor = 1, preparedPotions = null, automaticReplay = false) {
  if (!validStart(startFloor)) startFloor=1;
  classId = Object.hasOwn(HERO_CLASSES,classId) ? classId : 'knight';
  const loadout = Object.fromEntries(Object.entries(profile?.loadouts?.[classId]??{}).filter(([slot,id])=>fitsSlot(classId,catalog[id],slot)));
  const enhancements={};
  for (const id of Object.values(loadout)) {
    const base=catalog[id]?.base;
    if (profile?.enhancements?.[base]) enhancements[base]=profile.enhancements[base];
  }
  const ranks=masteryRanks(classId,profile?.mastery?.[classId]?.ranks);
  const masterSkill=advancedUnlocked(classId,ranks,profile?.mastery?.[classId]?.masterSkill);
  const training=profile?.mastery?.[classId];
  const book=books[classId]&&training?.book?books[classId].cleanBook(training.book,training.xp):undefined;
  const perks=classBonuses(classId,loadout,enhancements,ranks,masterSkill,book);
  const {attack,accuracy,health,defense} = startingStats(classId,perks);
  const id=profile?.pet ?? 'husky';
  const petSkill={id,rank:profile?.training?.[id]?.rank ?? 0,used:false,cooldown:0};
  const potionInventory=preparedPotions ? {
    mend:Math.max(0,Number.isSafeInteger(preparedPotions.mend)?preparedPotions.mend:0),
    ward:Math.max(0,Number.isSafeInteger(preparedPotions.ward)?preparedPotions.ward:0),
    munchie:Math.max(0,Number.isSafeInteger(preparedPotions.munchie)?preparedPotions.munchie:0),
  } : {
    mend:Math.max(0,Number.isSafeInteger(profile?.potions?.mend)?profile.potions.mend:0),
    ward:Math.max(0,Number.isSafeInteger(profile?.potions?.ward)?profile.potions.ward:0),
    munchie:Math.max(0,Number.isSafeInteger(profile?.potions?.munchie)?profile.potions.munchie:0),
  };
  const merc=mercenaryConfig(profile?.mercenary,catalog,profile?.owned,profile?.copies);
  const result=loadFloor(prepareRegion({seed,classId,petSkill,ranks,masterSkill,book,loadout,enhancements,perks,banked:0,checkpoint:null,shieldCapacity:defense,potionInventory,unsecuredPotions:{},munchieAttacks:0,
    ingredients:{earned:{moonmint:0,emberroot:0},banked:{moonmint:0,emberroot:0}},
    startFloor,floor:startFloor,hp:health,maxHp:health,defense,power:attack,baseAccuracy:accuracy,gold:0,kills:0,loot:0,mats:0,
    gear:{attack:0,health:0,accuracy:0,defense:0}},startFloor));
  if(perks.necro?.raise)result.ally=servant(result,'bone');
  if(merc.enabled||merc.favors)result.mercenary={...merc,bonus:bonuses(merc.loadout,profile?.enhancements),actor:null,hireBudget:profile?.gold??0,hireSpent:0,hireBanked:0,hire:merc.enabled&&(profile?.gold??0)>=MERC_HIRE_COST&&(!automaticReplay||merc.favors>0)?newHire():null,retryFloor:startFloor};
  return result;
}

function loadFloor(run,arenaLayout,roomLayout) {
  const world = generate(run.seed,run.floor,arenaLayout,roomLayout);
  const boss = world.enemies.find(enemy => enemy.kind === 'boss');
  return {...run,...world,hero:{...world.start,facing:1,hit:0,walking:false}, path:[], goal:null,
    mercenary:run.mercenary?{...run.mercenary,actor:run.mercenary.actor?{...run.mercenary.actor,...world.start,walking:false,hit:0,routeWaypoint:null}:null}:undefined,
    phase:'running', gearNotice:null, bossNotice:null, corpses:[], corpseNotice:null, ally:run.ally ? {...run.ally,...world.start} : null, cooldown:0, exitTime:0, effects:[], arrows:[], shots:[], revival:null, pendingRoll:null, tactics:null, message:boss
      ? `Boss floor · ${enemyType(boss.index,boss.kind).name}` : run.floor % 5 === 0
        ? `New enemy · ${enemyType(unlocked(run.floor)).name}` : `${regionName(run.floor)} · Floor ${run.floor}`};
}

export function snapshot(run) {
  const {seed,rollState,book,retinue,necHits,regenTime,leechPoints,classId,petSkill,startFloor,floor,hp,maxHp,defense,power,baseAccuracy,gold,kills,loot,mats,gear,hero,enemies,chests,phase,cooldown,message,defeatedBy,arenaLayout,roomLayout,pendingRoll,tactics,arrows,shots,corpses,corpseNotice,ally,shoutAttacks,munchieAttacks,fireArrows,shieldCapacity,autoRoll,autoPotion,banked,loadout,enhancements,drops,claimed,dropNotice,bossNotice,ranks,masterSkill,masteryEarned,shopRefreshed,autoSalvaged,checkpoint,forfeitSettled,potionInventory,unsecuredPotions,ingredients,stopAfterBoss,bearTime,special,weaponSurgeTime,puzzle,mercenary,bossTokenFloor,tokenFind} = run;
  return {seed,rollState,book,retinue,necHits,regenTime,leechPoints,classId,petSkill,startFloor,floor,hp,maxHp,defense,power,baseAccuracy,gold,kills,loot,mats,gear,hero,enemies,chests,phase,cooldown,message,defeatedBy,arenaLayout,roomLayout,pendingRoll,tactics,arrows,shots,corpses,corpseNotice,ally,shoutAttacks,munchieAttacks,fireArrows,shieldCapacity,autoRoll,autoPotion,banked,loadout,enhancements,drops,claimed,dropNotice,bossNotice,ranks,masterSkill,masteryEarned,shopRefreshed,autoSalvaged,checkpoint,forfeitSettled,potionInventory,unsecuredPotions,ingredients,stopAfterBoss,bearTime,special,weaponSurgeTime,puzzle,mercenary,bossTokenFloor,tokenFind};
}

// A separate seeded bonus roll preserves existing combat, drop and offline RNG.
export function bossHiringTokenAt(seed,floor){
  let hash=(seed^Math.imul(floor,0x9e3779b1)^0x51bb68a9)>>>0;
  hash=Math.imul(hash^(hash>>>16),0x85ebca6b);
  hash=Math.imul(hash^(hash>>>13),0xc2b2ae35);
  hash=(hash^(hash>>>16))>>>0;
  return hash/4294967296<BOSS_HIRING_TOKEN_CHANCE;
}
export function awardBossHiringToken(run){
  if(run.floor%BOSS_INTERVAL!==0||run.bossTokenFloor===run.floor)return false;
  run.bossTokenFloor=run.floor;
  if(run.mercenary?.favors>=1||!bossHiringTokenAt(run.seed,run.floor))return false;
  // Even players who do not hire mercenaries can earn and bank a contract.
  run.mercenary??={enabled:false,aura:'attack',loadout:{},favors:0,actor:null,hire:null};
  run.mercenary.favors=1;
  run.mercenary.reserved=true;
  run.tokenFind={time:4};
  return true;
}

// Secures cumulative rewards, not just the rewards from the boss floor.
function markBossCheckpoint(run) {
  run.checkpoint = {floor:run.floor,gold:run.gold,drops:run.drops?.length ?? 0,ingredients:{...run.ingredients?.earned}};
  run.unsecuredPotions={};
}

export function restore(data,random) {
  if (!data || !Number.isInteger(data.seed) || !Number.isInteger(data.floor) || data.floor < 1) return null;
  // Keep the saved encounters and reconstruct their original floor geometry.
  if (!Array.isArray(data.enemies) || !Array.isArray(data.chests) || !data.hero) return null;
  if(data.startFloor!==undefined && (!validStart(data.startFloor) || data.startFloor>data.floor))return null;
  data=migrateGear(data);
  const legacyArena = data.enemies.some(enemy => enemy.kind === 'boss') ? 'expanded' : 'classic';
  const world = loadFloor(data,data.arenaLayout ?? legacyArena,data.roomLayout ?? 'classic');
  const gear = {attack:0,health:0,accuracy:0,defense:0,...data.gear};
  const maxDefense = Math.max(data.shieldCapacity ?? 0,gear.defense * UPGRADES.defense.amount);
  const defense = Math.max(0,Math.min(data.defense ?? maxDefense,maxDefense));
  // Older saves used 94% base accuracy before it became a saved stat.
  const classId=Object.hasOwn(HERO_CLASSES,data.classId) ? data.classId : 'knight';
  const ranks=masteryRanks(classId,data.ranks);
  const masterSkill=advancedUnlocked(classId,ranks,data.masterSkill);
  const book=books[classId]&&data.book?books[classId].cleanBook(data.book,Number.MAX_SAFE_INTEGER):undefined;
  const restored = {...world,...data,book,classId,ranks,masterSkill,baseAccuracy:data.baseAccuracy ?? 94,mats:data.mats ?? data.loot ?? 0,
    gear,defense,perks:classBonuses(classId,data.loadout,data.enhancements,ranks,masterSkill,book),hero:{...data.hero,walking:false},
    enemies:data.enemies.map(enemy => restoreEnemy(enemy,data.floor))};
  restored.puzzle=data.puzzle===undefined ? undefined : restorePuzzle(world.puzzle,data.puzzle);
  if (restored.puzzle?.state==='active' && !floorCleared(restored)) restored.puzzle=null;
  if(!validAdvancedState(restored))delete restored.special;
  if(!restored.perks.bearForm)delete restored.bearTime;
  if(!restored.perks.special) for(const enemy of restored.enemies)delete enemy.novaPoison;
  if(restored.weaponSurgeTime!==undefined && (!Number.isFinite(restored.weaponSurgeTime)||restored.weaponSurgeTime<0||restored.weaponSurgeTime>equipmentProcs.Weapon.duration||!restored.perks.weaponSurge))delete restored.weaponSurgeTime;
  restored.potionInventory={
    mend:Math.max(0,Number.isSafeInteger(data.potionInventory?.mend)?data.potionInventory.mend:0),
    ward:Math.max(0,Number.isSafeInteger(data.potionInventory?.ward)?data.potionInventory.ward:0),
    munchie:Math.max(0,Number.isSafeInteger(data.potionInventory?.munchie)?data.potionInventory.munchie:0),
  };
  restored.unsecuredPotions=Object.fromEntries(Object.keys(data.unsecuredPotions ?? {})
    .filter(id=>Object.hasOwn(POTION_RECIPES,id))
    .map(id=>[id,Math.min(restored.potionInventory[id],
      Math.max(0,Number.isSafeInteger(data.unsecuredPotions[id])?data.unsecuredPotions[id]:0))]));
  restored.munchieAttacks=Math.max(0,Number.isSafeInteger(data.munchieAttacks)?data.munchieAttacks:0);
  restored.ingredients={
    earned:{
      moonmint:Math.max(0,Number.isSafeInteger(data.ingredients?.earned?.moonmint)?data.ingredients.earned.moonmint:0),
      emberroot:Math.max(0,Number.isSafeInteger(data.ingredients?.earned?.emberroot)?data.ingredients.earned.emberroot:0),
    },
    banked:{
      moonmint:Math.max(0,Number.isSafeInteger(data.ingredients?.banked?.moonmint)?data.ingredients.banked.moonmint:0),
      emberroot:Math.max(0,Number.isSafeInteger(data.ingredients?.banked?.emberroot)?data.ingredients.banked.emberroot:0),
    },
  };
  if (data.petSkill) {
    const skill=data.petSkill;
    // A legacy spent cast has no timestamp. Start its cooldown once on migration.
    restored.petSkill={...skill,cooldown:skill.cooldown ?? (skill.used ? petSkills[skill.id].cooldown : 0)};
  }
  if (!Object.hasOwn(data,'checkpoint')) {
    // Older saves lack reward history. Preserve existing gold and drops rather
    // than guess and potentially discard rewards that were earned before a boss.
    const clearedHere = data.floor%BOSS_INTERVAL===0 && data.enemies.some(e=>e.kind==='boss' && e.hp<=0);
    const bossFloor = clearedHere ? data.floor : Math.floor((data.floor-1)/BOSS_INTERVAL)*BOSS_INTERVAL;
    restored.checkpoint = bossFloor ? {floor:bossFloor,gold:data.gold,drops:data.drops?.length ?? 0} : null;
  }
  // Existing checkpoints did not record ingredients. Preserve their already-accrued stock.
  if (restored.checkpoint && !restored.checkpoint.ingredients) {
    restored.checkpoint={...restored.checkpoint,ingredients:{...restored.ingredients.earned}};
  }
  if (data.shout > 0 && data.shoutAttacks == null) {
    restored.shoutAttacks = Math.min(SHOUT_ATTACKS,Math.ceil(data.shout));
    restored.corpseNotice = null;
  }
  // Convert the former timed summon once. Keep wounded allies wounded on reload.
  if(restored.mercenary?.actor){restored.mercenary.actor={...data.mercenary.actor,walking:false};recoverMercenary(restored);refreshMercenaryStats(restored);}
  if(restored.mercenary&&!Object.hasOwn(MERC_AURAS,restored.mercenary.aura))restored.mercenary.aura='attack';
  if (restored.ally && restored.ally.hp == null) {
    const {x,y,facing,cooldown} = restored.ally;
    restored.ally = {x,y,facing,cooldown,hp:MINION_HP,maxHp:MINION_HP};
    restored.corpseNotice = null;
  }
  // Older saves may be paused on a regular Gravecaller's first revival.
  const pending = restored.pendingRoll;
  const caster = restored.enemies[pending?.caster];
  if (restored.phase === 'encounter' && caster?.kind === 'leader') {
    restored.phase = 'running';
    restored.pendingRoll = null;
    const corpse = restored.enemies[pending.target];
    if (caster.hp && pending.kind === 'revive' && corpse && !corpse.hp && belongsToLeader(corpse,caster)) {
      castSpell(restored,caster,pending,random ?? runRandom(restored));
    }
  } else if (restored.phase === 'encounter' && !validRoll(restored)) {
    restored.phase = 'running';
    restored.pendingRoll = null;
  }
  return restored;
}

function grantShield(run,amount) {
  run.defense += amount;
  run.shieldCapacity = Math.max(run.defense,heroStats(run).maxDefense);
}

function descend(run) {
  // Include the arena chests and any remaining guards when leaving the boss floor.
  if (run.floor%BOSS_INTERVAL===0) markBossCheckpoint(run);
  const next = loadFloor({...run,floor:run.floor+1,power:run.power+.25});
  if(next.retinue)next.retinue=next.retinue.map(a=>({...a,...next.start,cooldown:0}));
  refreshMercenaryStats(next);
  if (next.special?.phase!=="armed") delete next.special;
  // Cooldown follows the pet. Enemy indices only refer to the old floor.
  if (next.petSkill) {
    const {id,rank,cooldown}=next.petSkill;
    next.petSkill={id,rank,cooldown,used:false};
  }
  next.petPulse=0;
  if (run.perks?.ward) {
    grantShield(next,3);
    gearCue(next,'ward','+3 shield',4);
  }
  // Only a new descent triggers the seal. Loading a save must never revive an ally.
  if (next.floor % BOSS_INTERVAL === 0 && next.perks?.bossPact && next.classId === 'necromancer') {
    const hp = skillStats(next.classId,next.perks).minionHp;
    const raised = !next.ally;
    next.ally = {...next.hero,hp,maxHp:hp,cooldown:0};
    gearCue(next,'bossPact',raised ? 'Minion raised' : 'Minion at full HP',5);
  }
  return next;
}

export function leaveShop(run) {
  if(run.phase!=='shop')return run;
  if(run.autoRoll!==false&&mercenaryShopEligible(run))beginMercenaryShopHire(run);
  if(mercHiring(run)){
    if(run.autoRoll===false)return run;
    autoHireMercenary(run);
  }
  healMercenary(run,mercenaryAuraRates(run.floor).recovery);
  return descend(run);
}

export function enemiesLeft(run) {
  return run.enemies.reduce((count,enemy) => count + (enemy.hp > 0 ? 1 : 0),0);
}

function floorCleared(run) {
  return run.enemies.every(enemy => !enemy.hp) && run.chests.every(chest => chest.opened);
}
export function stairOpen(run) {
  return floorCleared(run) && puzzleUnlocked(run);
}

// Floor navigation and hero movement.
const pathWorkspaces = new WeakMap();

function plan(run) {
  const start = tile(Math.floor(run.hero.x),Math.floor(run.hero.y));
  let workspace = pathWorkspaces.get(run.map);
  if (!workspace) {
    workspace = {previous:new Int32Array(run.map.length),queue:new Int32Array(run.map.length),candidates:new Map()};
    pathWorkspaces.set(run.map,workspace);
  }
  const {previous,queue,candidates} = workspace;
  previous.fill(-1);
  previous[start] = start;
  queue[0] = start;
  let queued = 1;
  candidates.clear();
  function mark(target, kind) {
    candidates.set(tile(Math.floor(target.x),Math.floor(target.y)),{target,kind});
  }
  if (stairOpen(run)) mark(run.exit,'exit');
  else if (floorCleared(run) && run.puzzle?.state==='waiting') mark(run.puzzle.master,'puzzle');
  else {
    const seated = run.floor % BOSS_INTERVAL === 0 && run.enemies.find(e => e.seated);
    if (!seated || !inRoom(run.hero,run.rooms.at(-1))) {
      for (const chest of run.chests) if (!chest.opened) mark(chest,'chest');
    }
    const guarded = seated && run.enemies.some(e => e.kind === 'bossMinion' && e.hp);
    for (const enemy of run.enemies) if (enemy.hp && !(guarded && enemy.seated)) mark(enemy,'enemy');
  }
  for (let i = 0; i < queued; i++) {
    const cell = queue[i];
    if (candidates.has(cell)) {
      run.goal = candidates.get(cell);
      const path = [];
      for (let at = cell; at !== start; at = previous[at]) path.push({x:at % SIZE+.5,y:Math.floor(at/SIZE)+.5});
      path.push({x:start % SIZE+.5,y:Math.floor(start/SIZE)+.5});
      run.path = crossRooms(run,path.reverse());
      return;
    }
    const x = cell % SIZE;
    const y = Math.floor(cell / SIZE);
    for (const [dx,dy] of directions) {
      const next = tile(x+dx,y+dy);
      if (x+dx < 0 || x+dx >= SIZE || !run.map[next] || previous[next] !== -1) continue;
      previous[next] = cell;
      queue[queued++] = next;
    }
  }
}

// Keep hallway tiles and both sides of each doorway. Inside a rectangular
// room a direct segment is always walkable, even across a diagonal.
function crossRooms(run,path) {
  const route = [];
  for (let i=0;i<path.length;i++) {
    const first = path[i];
    const room = run.rooms.find(r => inRoom(first,r));
    if (!room) {
      route.push(first);
      continue;
    }
    const start = i;
    while (i+1 < path.length && inRoom(path[i+1],room)) i++;
    if (start > 0 || i === start) route.push(first);
    if (i === start) continue;
    const from = start === 0 ? run.hero : first;
    const to = path[i];
    // Bend long perimeter routes toward the interior without forcing a
    // detour through the center for every pickup.
    if (gap(from,to) > 5) {
      const mid = {x:(from.x+to.x)/2,y:(from.y+to.y)/2};
      if (wallDistance(mid,room) < 3) {
        const margin = Math.min(3.5,room.width/3,room.height/3);
        route.push({
          x:Math.max(room.left+margin,Math.min(room.left+room.width-margin,mid.x)),
          y:Math.max(room.top+margin,Math.min(room.top+room.height-margin,mid.y)),
        });
      }
    }
    route.push(to);
  }
  return route;
}

function wallDistance(point,room) {
  return Math.min(point.x-room.left,room.left+room.width-point.x,
    point.y-room.top,room.top+room.height-point.y);
}

function inRoom(point, room) {
  return room && point.x >= room.left && point.x < room.left + room.width
    && point.y >= room.top && point.y < room.top + room.height;
}

function moveToward(actor,target,step,distance = gap(actor,target)) {
  if (distance === 0 || step <= 0) return;
  const fraction = Math.min(1,step/distance);
  if (Math.abs(target.x - actor.x) > .01) actor.facing = Math.sign(target.x - actor.x);
  actor.x += (target.x - actor.x) * fraction;
  actor.y += (target.y - actor.y) * fraction;
  actor.walking = true;
}

function move(run,dt) {
  const waypoint = run.path[0];
  if (!waypoint) return;
  const distance = gap(run.hero,waypoint);
  const step = dt * 4.8 * (1+(run.perks?.stride??0)/100);
  moveToward(run.hero,waypoint,step,distance);
  if (distance <= step) run.path.shift();
}

// Pick a lane once on entry so a moving pack can't make the hero zigzag.
function enterRoom(run,room) {
  const {hero} = run;
  if (hero.roomCell === room?.cell) return;
  hero.roomCell = room?.cell;
  // Read the room before anticipating windups. Taking a hit can still trigger a retreat.
  hero.readRoom=2.3;
  hero.approach = null;
  if (!room || hero.reposition) return;
  const right = room.left + room.width, bottom = room.top + room.height;
  if (Math.min(hero.x-room.left,right-hero.x,hero.y-room.top,bottom-hero.y) > .5) return;
  const foes = run.enemies.filter(e => e.hp && inRoom(e,room));
  if (!foes.length) return;

  // Step inside and angle toward the less crowded side of the doorway.
  const inset = Math.min(5.5,room.width*.36,room.height*.36);
  const insideX = x => Math.max(room.left+inset,Math.min(right-inset,x));
  const insideY = y => Math.max(room.top+inset,Math.min(bottom-inset,y));
  const horizontal = hero.x-room.left <= .5 || right-hero.x <= .5;
  let best = -1;
  for (const offset of [0,-1.25,1.25]) {
    const point = {x:insideX(hero.x+(horizontal ? 0 : offset)),y:insideY(hero.y+(horizontal ? offset : 0))};
    const clearance = Math.min(...foes.map(e => gap(e,point)),3);
    if (clearance > best) {
      best = clearance;
      hero.approach = point;
    }
  }
  run.goal = null;
  run.path.length = 0;
}

function swarmTargets(hero,room) {
  const targets = [];
  for (const radius of [1,1.85]) {
    for (const [dx,dy] of SWARM_ANGLES) {
      const x = hero.x+dx*radius;
      const y = hero.y+dy*radius;
      const point = {x,y};
      if (inRoom(point,room)) targets.push(point);
    }
  }
  return targets;
}

function flankPoint(enemy,hero,room,lead,dt) {
  if (!enemy.wing || enemy.flankTime >= 1.15) return;
  const angle = Math.atan2(lead.y-hero.y,lead.x-hero.x);
  if (gap(enemy,hero) > 1.35) {
    for (const offset of [1.8,1.25,.8]) {
      const turn = angle+enemy.wing*offset;
      const side = {x:hero.x+Math.cos(turn)*2.35,y:hero.y+Math.sin(turn)*2.35};
      if (!inRoom(side,room)) continue;
      if (gap(enemy,side) <= .42) break;
      enemy.flankTime = (enemy.flankTime ?? 0)+dt;
      return side;
    }
  }
  enemy.flankTime = 1.15;
}

function spreadPack(pack,hero,room,dt) {
  const slots = swarmTargets(hero,room);
  const lead = pack.find(enemy => !enemy.wing) ?? pack[0];
  pack.sort((a,b) => gap(a,hero)-gap(b,hero));
  for (const enemy of pack) {
    const flank = enemy !== lead && flankPoint(enemy,hero,room,lead,dt);
    if (flank) {
      steerAroundPack(enemy,flank,pack,room,dt,3.15);
      continue;
    }
    // Reserve the close ring first. Extra enemies wait just outside melee range.
    const candidates = slots.filter(slot => gap(slot,hero) <= MELEE_RANGE);
    const available = candidates.length ? candidates : slots;
    const target = available.reduce((best,slot) => !best || gap(enemy,slot) < gap(enemy,best) ? slot : best,null);
    if (!target) continue;
    slots.splice(slots.indexOf(target),1);
    steerAroundPack(enemy,target,pack,room,dt);
  }
}

function steerAroundPack(enemy,target,pack,room,dt,speed = 2.8) {
  const before = {x:enemy.x,y:enemy.y};
  const step = dt*speed*ENEMY_SPEED*(enemy.mercAura==='slow'?(1-(enemy.mercSlow??.15)):1)*(enemy.kind==='bomb'?1.55:enemy.mod==='Frenzied'?1.2:1);
  const blocker = () => pack.find(other => other !== enemy && gap(enemy,other) < .64
      && gap(enemy,other) < gap(before,other));
  moveToward(enemy,target,step);
  const obstacle = blocker();
  if (!obstacle) return;
  const dx = before.x-obstacle.x;
  const dy = before.y-obstacle.y;
  const detours = [
    {x:before.x-dy+dx*.2,y:before.y+dx+dy*.2},
    {x:before.x+dy+dx*.2,y:before.y-dx+dy*.2},
  ].sort((a,b) => gap(a,target)-gap(b,target));
  for (const detour of detours) {
    Object.assign(enemy,before);
    moveToward(enemy,detour,step);
    if (inRoom(enemy,room) && !blocker()) return;
  }
  Object.assign(enemy,before);
  enemy.walking = false;
}

function isGravecaller(enemy) {
  return enemy.kind === 'leader' || enemy.index === GRAVECALLER_INDEX;
}

function positionTile(point) {
  return tile(Math.floor(point.x),Math.floor(point.y));
}

function clearShot(map,from,to) {
  const dx = to.x-from.x;
  const dy = to.y-from.y;
  const steps = Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))*5);
  for (let i=1;i<steps;i++) {
    if (!map[tile(Math.floor(from.x+dx*i/steps),Math.floor(from.y+dy*i/steps))]) return false;
  }
  return true;
}

const chaseRoutes = new WeakMap();
const chaseWaypoints = new WeakMap();

// One route field serves every enemy chasing the hero through corridors.
function routesToHero(map,heroTile,cache=chaseRoutes) {
  let route = cache.get(map);
  if (!route) {
    route = {goal:-1,steps:new Int16Array(map.length),queue:new Int16Array(map.length)};
    cache.set(map,route);
  }
  if (route.goal === heroTile) return route.steps;
  const {steps,queue} = route;
  route.goal = heroTile;
  steps.fill(-1);
  steps[heroTile] = heroTile;
  queue[0] = heroTile;
  let length = 1;
  for (let i=0;i<length;i++) {
    const current = queue[i];
    const x = current%SIZE;
    const y = Math.floor(current/SIZE);
    for (const [dx,dy] of directions) {
      if (x+dx < 0 || x+dx >= SIZE) continue;
      const next = tile(x+dx,y+dy);
      if (!map[next] || steps[next] !== -1) continue;
      steps[next] = current;
      queue[length++] = next;
    }
  }
  return steps;
}

function followThroughDungeon(run,enemy,dt) {
  const {hero,map} = run;
  if (gap(hero,enemy) < MELEE_RANGE && clearShot(map,enemy,hero)) return true;
  const current = positionTile(enemy);
  const heroTile = positionTile(hero);
  let waypoint = chaseWaypoints.get(enemy);
  if (!waypoint) {
    waypoint = {x:current%SIZE+.5,y:Math.floor(current/SIZE)+.5};
    chaseWaypoints.set(enemy,waypoint);
  }
  if (gap(enemy,waypoint) < .001) {
    const next = routesToHero(map,heroTile)[current];
    if (next < 0 || next === current) return false;
    waypoint.x = next%SIZE+.5;
    waypoint.y = Math.floor(next/SIZE)+.5;
  }
  moveToward(enemy,waypoint,dt*2.8*ENEMY_SPEED);
  return gap(hero,enemy) < MELEE_RANGE && clearShot(map,enemy,hero);
}

function canPursueOutsideRoom(enemy) {
  return enemy.kind !== 'boss' && enemy.kind !== 'bossMinion' && !isGravecaller(enemy) && enemy.index !== ARCHER_INDEX;
}

// Target by hero position so visual pet
// interpolation and the animation frame rate never change the simulation.
// Companion actions and real-time combat.
function advancePet(run,room,dt,random) {
  const skill=run.petSkill;
  if (!skill?.rank) return;
  const gary=skill.id==='demon';
  const elapsed=dt*(1+(run.perks?.recovery??0)/100);
  skill.cooldown=skill.cooldown>elapsed+1e-9 ? skill.cooldown-elapsed : 0;
  if (gary && skill.used) {
    // Reserve the second dose while there is time for its final tick at 2.4s.
    // Legacy casts have no secondTarget field and remain spent.
    if (skill.secondTarget===-1 && skill.cooldown>=2.5 && room) {
      let best=5;
      for (let i=0;i<run.enemies.length;i++) {
        const e=run.enemies[i];
        if (i===skill.target || !e.hp || e.seated || e.rising || !inRoom(e,room)) continue;
        const d=gap(e,run.hero);
        if (d<=best) { best=d; skill.secondTarget=i; }
      }
      if (skill.secondTarget>=0) {
        const e=run.enemies[skill.secondTarget];
        e.poisonTicks=3;
        e.poisonTimer=.4;
        royalPoopEffect(run,huskyFor(run).pose,e);
        run.petPulse=.8;
        flash(run,huskyFor(run).pose,'Royal Poop!','#bcec78');
      }
    }
    // Finish both doses even when the second one lands late in the cycle.
    let poisoning=false;
    for (let i=0;i<2;i++) {
      const target=run.enemies[i===0 ? skill.target : skill.secondTarget];
      if (!target?.hp || !target.poisonTicks) continue;
      target.poisonTimer-=dt;
      if (target.poisonTimer<=0) {
        target.poisonTimer+=1;
        target.poisonTicks--;
        hitEnemy(run,target,{damage:skill.rank+1,poison:true},random);
        if (run.phase!=='running') return;
      }
      if (target.hp && target.poisonTicks) poisoning=true;
    }
    if (!poisoning && (skill.secondTarget!==-1 || skill.cooldown<2.5)) skill.used=false;
  }
  if (skill.cooldown>0 || !room) return;
  let nearest=null, second=null, distance=Infinity, secondDistance=Infinity;
  for (const e of run.enemies) {
    if (!e.hp || e.seated || e.rising || !inRoom(e,room) || (!gary && e.kind==='boss')) continue;
    const d=gap(e,run.hero);
    if (!gary && d>2.4) continue;
    if (gary) {
      if (d<=distance) {
        second=nearest;
        secondDistance=distance;
        nearest=e;
        distance=d;
      } else if (d<secondDistance) {
        second=e;
        secondDistance=d;
      }
    } else {
      nearest=e;
      e.scared=.55;
      e.reposition=null;
    }
  }
  if (!nearest || (gary && distance>5)) return;
  skill.used=true;
  skill.cooldown=petSkills[skill.id].cooldown;
  const pose=huskyFor(run).pose;
  if (gary) {
    skill.target=run.enemies.indexOf(nearest);
    skill.secondTarget=run.enemies.indexOf(second);
    for (const target of [nearest,second]) {
      if (!target) continue;
      target.poisonTicks=3;
      target.poisonTimer=.4;
      royalPoopEffect(run,pose,target);
    }
    flash(run,pose,'Royal Poop!','#bcec78');
  } else if (skill.id==='husky') {
    grantShield(run,skill.rank);
    flash(run,pose,'Woof! +'+skill.rank+' shield','#96e4ff');
  } else {
    run.gold+=2*skill.rank;
    flash(run,pose,'Awoo! +'+(2*skill.rank)+' gold','#ffdc79');
  }
  run.petPulse=.8;
}

// Bosses alternate short lateral bursts with committed attack windows.
// Keep the destination and cooldown on the actor so saves and offline ticks
// continue the same maneuver without consuming combat randomness.
function bossFootwork(enemy,hero,room,dt) {
  if (enemy.bossStep) {
    const destination = enemy.bossStep;
    const step = dt*4.1*ENEMY_SPEED;
    const distance = gap(enemy,destination);
    moveToward(enemy,destination,step,distance);
    if (distance <= step) delete enemy.bossStep;
    if (Math.abs(hero.x-enemy.x)>.02) enemy.facing=Math.sign(hero.x-enemy.x);
    return true;
  }
  enemy.bossStepWait=Math.max(0,(enemy.bossStepWait??.75)-dt);
  const id=bossType(enemy)?.id;
  const heavy=id===3 || id===4;
  const swift=id===2 || id===5 || id===6 || id===8;
  const evasive=enemy.index===ARCHER_INDEX || isGravecaller(enemy);
  const radius=heavy ? 1.65 : swift || evasive ? 2.15 : 1.95;
  const distance=gap(enemy,hero);
  // Never interrupt an aimed strike or chase a hero across the arena sideways.
  if (enemy.bossStepWait>0 || enemy.aim || distance>radius+.35) return false;
  const angle=distance>.01 ? Math.atan2(enemy.y-hero.y,enemy.x-hero.x) : (enemy.facing===-1 ? 0 : Math.PI);
  const side=enemy.bossStepSide || 1;
  let destination, chosenSide, best=-Infinity;
  for (const direction of [side,-side]) {
    for (const offset of [1.25,.8]) {
      const turn=angle+direction*offset;
      const point={x:hero.x+Math.cos(turn)*radius,y:hero.y+Math.sin(turn)*radius};
      if (wallDistance(point,room)<.55 || gap(enemy,point)<.9) continue;
      const score=Math.min(2,wallDistance(point,room))*.5+offset+(direction===side?.45:0);
      if (score>best) { best=score; destination=point; chosenSide=direction; }
    }
  }
  if(!destination) {
    enemy.bossStepWait=.35;
    return false;
  }
  enemy.bossStep=destination;
  enemy.bossStepSide=-chosenSide;
  enemy.bossStepWait=heavy ? 2.9 : swift || evasive ? 1.65 : 2.15;
  return bossFootwork(enemy,hero,room,dt);
}

function pursue(run,room,dt) {
  const hero = run.hero;
  const pack = [], diverted=[];
  const ready = [];
  for (const enemy of run.enemies) {
    advanceAttack(enemy,dt);
    enemy.hit = Math.max(0,enemy.hit-dt);
    enemy.rising = Math.max(0,(enemy.rising ?? 0)-dt);
    enemy.walking = false;
    const evasive = isGravecaller(enemy) || enemy.index === ARCHER_INDEX;
    enemy.fleeing = false;
    if (!enemy.hp || enemy.rising || enemy.seated) continue;
    if(enemy.stagger>0){
      enemy.stagger=Math.max(0,enemy.stagger-dt);
      enemy.fleeing=true;
      continue;
    }
    if(enemy.kind==='egg'){ready.push(enemy);continue;}
    if (enemy.frozen>0||enemy.prison>0) {
      enemy.fleeing=true;
      continue;
    }
    if (enemy.scared>0) {
      const step=Math.min(dt,enemy.scared);
      enemy.scared-=step;
      if (inRoom(enemy,room)) {
        const angle=Math.atan2(enemy.y-hero.y,enemy.x-hero.x);
        enemy.x=Math.max(room.left+.35,Math.min(room.left+room.width-.35,enemy.x+Math.cos(angle)*step*3));
        enemy.y=Math.max(room.top+.35,Math.min(room.top+room.height-.35,enemy.y+Math.sin(angle)*step*3));
        enemy.fleeing=enemy.walking=true;
        continue;
      }
    }
    if (!inRoom(enemy,room)) {
      if (enemy.pursuing && canPursueOutsideRoom(enemy) && followThroughDungeon(run,enemy,dt*(enemy.mercAura==='slow'?(1-(enemy.mercSlow??.15)):1))) ready.push(enemy);
      continue;
    }
    // Rear guards hold their ground until approached or hit. Once alerted
    // they pursue normally, including through hallways for regular enemies.
    if (enemy.sentry) {
      if (enemy.hp === enemy.maxHp && gap(enemy,hero) > 6.75) continue;
      enemy.sentry = false;
    }
    if (canPursueOutsideRoom(enemy)) {
      enemy.pursuing = true;
      chaseWaypoints.delete(enemy);
    }
    const lure=decoyTarget(run,enemy);
    if(lure && !evasive){diverted.push(enemy);ready.push(enemy);continue;}
    const distance = gap(enemy,hero);
    // Preserve legacy throne dismounts before starting repeatable boss footwork.
    if (enemy.kind==='boss' && !enemy.reposition && bossFootwork(enemy,hero,room,dt*(enemy.mercAura==='slow'?(1-(enemy.mercSlow??.15)):1))) {
      enemy.fleeing=true;
    } else if (evasive) {
      if (enemy.kind!=='boss' && distance < 2.5) beginReposition(enemy,hero,room);
      enemy.fleeing = advanceReposition(enemy,dt*(enemy.mercAura==='slow'?(1-(enemy.mercSlow??.15)):1));
      if (Math.abs(enemy.x-hero.x) > .02) enemy.facing = Math.sign(hero.x-enemy.x);
    } else pack.push(enemy);
    ready.push(enemy);
  }
  spreadPack(pack,hero,room,dt);
  if(diverted.length)spreadPack(diverted,activeDecoy(run),room,dt);
  return ready;
}

function royalPoopEffect(run,from,target) {
  run.effects.push({x:target.x,y:target.y,fromX:from.x,fromY:from.y,visual:'royal-poop',duration:1,time:1});
}

function flash(run, target, text, color) {
  run.effects.push({x:target.x,y:target.y,text,color,time:.72});
}

function damageRoll(base,random) {
  return Math.round(base * (.85 + random() * .3));
}

// Coalesce repeated hits and keep rare activations readable during a flurry.
function gearCue(run,key,text,priority) {
  if (!run.perks?.[key] || run.gearNotice?.priority >= priority) return;
  const ids = bonusSources(run.loadout,key,run.enhancements);
  if (!ids.length) return;
  run.gearNotice = {ids,text,priority,time:2.2};
}

// Procs use the existing seeded run RNG. Only landed direct weapon attacks roll.
function weaponHitProc(run,slot,random) {
  const chance=catalog[run.loadout?.[slot]]?.bonus.weaponSurge??0;
  if(!chance || run.weaponSurgeTime>0 || random()*100>=chance)return;
  run.weaponSurgeTime=equipmentProcs.Weapon.duration;
  gearCue(run,'weaponSurge','Attack surge · +15% base ATK · 3s',5);
  flash(run,run.hero,'ATK +15%','#ffcb83');
}
function dodgeProc(run,random) {
  const ward=run.perks?.dodgeWard??0,mend=run.perks?.dodgeMend??0;
  const shield=Math.min(Math.ceil(run.maxHp*equipmentProcs.Armor.amount),Math.max(0,run.maxHp*2-run.defense));
  if(ward && shield>0 && random()*100<ward){
    grantShield(run,shield);
    gearCue(run,'dodgeWard','Dodge · +'+shield+' shield',5);
    flash(run,run.hero,'+'+shield+' shield','#91d6ff');
  }
  const heal=Math.min(Math.ceil(run.maxHp*equipmentProcs.Ring.amount),run.maxHp-run.hp);
  if(mend && heal>0 && random()*100<mend){
    run.hp+=heal;
    gearCue(run,'dodgeMend','Dodge · +'+heal+' HP',5);
    flash(run,run.hero,'+'+heal+' HP','#a9e7a6');
  }
}

// Carry sub-frame overshoot into the next swing only if we attack this tick.
function advanceCooldown(remaining,dt) {
  return remaining > 0 ? remaining-dt : 0;
}

function strike(run,enemy,random,room) {
  const hero = run.hero;
  if (Math.abs(enemy.x - hero.x) > .01) hero.facing = Math.sign(enemy.x - hero.x);
  if (run.cooldown > 0 || enemy.rising || run.hero.stun>0 || enemy.warning>0) return;
  emitHapticFeedback('attack');
  const stats = heroStats(run);
  const tactics = run.tactics;
  const weapon = combatClass(run);
  const rhythm=run.shoutAttacks>0?(run.perks?.barb?.tempo??0)*6:0;
  run.cooldown += weapon.interval*(hero.chill>0?1.45:1)*(tactics?.quick ? .27/.43 : 1)/(1+((run.perks?.speed ?? 0)+rhythm)/100);
  animateAttack(hero,weapon.animation,enemy,.24);
  // Stats already include the bonus for this swing, even on the last charge.
  if (run.shoutAttacks > 0) run.shoutAttacks--;
  if (run.munchieAttacks > 0) run.munchieAttacks--;
  if (tactics?.quick) tactics.quick--;
  const aim = random()*100;
  const hit = aim < stats.accuracy;
  const unassisted = weapon.accuracy + run.gear.accuracy * UPGRADES.accuracy.amount;
  const assisted = hit && aim >= unassisted;
  if (!hit && !weapon.range) {
    flash(run,enemy,'Miss','#cedbd1');
    return;
  }
  if (weapon.range) {
    // Capture the bonus at launch, including the final charged arrow.
    const fire = weapon.animation === 'bow' && run.fireArrows > 0;
    if (fire) run.fireArrows--;
    // A volley spends one Burn charge. Each projectile rolls independently,
    // and only the primary arrow uses limited boss tactics.
    function launch(target,roll,boost) {
      const damage = roll < stats.accuracy
        ? heroDamage(run,target,stats,boost,random,roll>=unassisted) : null;
      run.shots.push({x:hero.x,y:hero.y,target:run.enemies.indexOf(target),kind:weapon.animation,fire,element:elements.find(k=>run.perks?.[k]),hit:damage});
    }
    launch(enemy,aim,tactics);
    if (weapon.animation==='bow' && run.perks?.multishot) {
      const second = rangedEngagement(run,room,weapon.range,null,enemy).target;
      if (second && random()*100 < run.perks.multishot) {
        launch(second,random()*100,null);
        gearCue(run,'multishot','Multishot · 2 arrows',4);
      }
    }
    return;
  }
  const main=heroDamage(run,enemy,stats,tactics,random,assisted);
  const barb=run.perks?.barb;
  if(barb?.finish && enemy.hp<enemy.maxHp*.3) main.damage=Math.round(main.damage*(1+.06*barb.finish));
  if(bearActive(run)) projectileHit(run,enemy,{hit:main,element:elements.find(k=>run.perks?.[k])},random);
  else hitEnemy(run,enemy,main,random);
  if(barb?.cleave){
    const other=neighbors(run,enemy,2).sort((a,b)=>gap(a,enemy)-gap(b,enemy))[0];
    if(other)hitEnemy(run,other,{damage:Math.max(1,Math.round(main.damage*.08*barb.cleave))},random);
  }
  if (run.perks?.dual && enemy.hp) {
    hero.followUp={target:run.enemies.indexOf(enemy),delay:.13,damage:Math.max(1,Math.round(main.damage*(.35+.06*(barb?.twinAxes??0))))};
  }
}

function heroDamage(run,enemy,stats,tactics,random,assisted) {
  const type = enemyType(enemy.index,enemy.kind);
  const roll = random();
  const critical = roll < 1/6+(run.perks?.critChance ?? 0)/100;
  const baseArmor = tactics?.pierce ? 0 : type.armor + (enemy.kind === 'boss' ? bossTier(run.floor) : 0);
  const pierced = Math.min(baseArmor,run.perks?.piercing ?? 0);
  const armor = baseArmor - pierced;
  const bonus = tactics?.strikeDamage ?? (tactics?.strike ? 6 : 0);
  if (tactics?.pierce) tactics.pierce--;
  if (tactics?.strike) tactics.strike--;
  if (tactics?.strikeDamage) tactics.strikeDamage = 0;
  const damage = Math.max(2,damageRoll(stats.attack,random) + (critical ? 6+(run.perks?.crit ?? 0) : 0) + bonus - armor);
  return {damage,critical,assisted,pierced,weaponSlot:"Weapon",bonusCrit:critical && roll >= 1/6};
}

function d6(random) {
  return Math.floor(random()*CORPSE_ROLL_SIDES)+1;
}

function rollDropWithHaptics(run,source,random) {
  const previousCount=run.drops?.length ?? 0;
  rollDrop(run,source,random);
  if (run.drops?.length>previousCount && catalog[run.drops.at(-1)]?.tier>=4) {
    emitHapticFeedback('legendary');
  }
}

// Spent drops stay recorded until descent, independent of enemy revivals.
function tryCorpse(run,enemy,random) {
  const room = run.rooms.find(r => inRoom(enemy,r));
  if (!room || run.corpses.some(c => c.cell === room.cell) || random() >= CORPSE_CHANCE) return;
  const body = {cell:room.cell,x:enemy.x,y:enemy.y,roll:null,time:CORPSE_LIFETIME};
  run.corpses.push(body);
  if (run.autoRoll === false) run.phase = 'skill';
  else applySkill(run,body,random);
}

export function rollSkill(run,random = runRandom(run)) {
  const body = run.corpses.at(-1);
  if (run.phase !== 'skill' || !body || body.roll != null) return false;
  applySkill(run,body,random);
  return true;
}

export function finishSkill(run) {
  if (run.phase !== 'skill' || !run.corpses.at(-1)?.roll) return false;
  run.phase = 'running';
  return true;
}

function applySkill(run,body,random) {
  const roll = body.roll = d6(random);
  const skill = skillStats(run.classId,run.perks);
  const {name,reward,color} = skill;
  let result = 'No effect';
  if (roll >= CORPSE_SKILL_SUCCESS_ROLL) {
    result = reward;
    switch (run.classId) {
      case 'knight': {
        const heal = Math.min(skill.heal,run.maxHp-run.hp);
        run.hp += heal;
        if (heal>3) gearCue(run,'heal','+'+(heal-3)+' extra HP',3);
        result = heal ? '+'+heal+' HP' : 'Full HP';
        if (run.perks?.prayerShield) {
          grantShield(run,run.perks.prayerShield);
          gearCue(run,'prayerShield','+'+run.perks.prayerShield+' Prayer shield',3);
          result += ` · +${run.perks.prayerShield} shield`;
        }
        break;
      }
      case 'barbarian':
        run.shoutAttacks = skill.swings;
        if(run.perks.barb?.rally){
          const heal=Math.min(run.maxHp-run.hp,2*run.perks.barb.rally);
          run.hp+=heal;
          if(heal) result+=' · +'+heal+' HP';
        }
        if(run.perks.barb?.defiance){
          grantShield(run,2*run.perks.barb.defiance);
          result+=' · +'+2*run.perks.barb.defiance+' shield';
        }
        if (run.perks?.swings) gearCue(run,'swings','+'+run.perks.swings+' Shout swings',3);
        else if (run.perks?.shout) gearCue(run,'shout','+'+run.perks.shout+' Shout ATK',3);
        break;
      case 'amazon':
        if (run.perks?.arrows) gearCue(run,'arrows','+'+run.perks.arrows+' fire arrows',3);
        else if (run.perks?.fire) gearCue(run,'fire','+'+run.perks.fire+' fire ATK',3);
        run.fireArrows = (run.fireArrows ?? 0) + skill.arrows;
        break;
      case 'druid':
        grantShield(run,skill.bark);
        if (run.perks?.bearForm) {
          run.bearTime=BEAR_SECONDS*(1+(run.perks?.master??0)/100);
          run.hero.reposition=null;
          run.goal=null;
          run.path=[];
        }
        break;
      case 'necromancer':
        if(run.book){
          const n=run.perks.necro;
          if(n.armor)grantShield(run,n.armor);
          if(run.ally)run.ally.hp=run.ally.maxHp;
          else run.ally=servant(run,'bone');
          run.retinue??=[];
          for(const role of ['mage','golem'])if(n[role]){
            const a=run.retinue.find(x=>x.role===role);
            if(a)a.hp=a.maxHp;
            else run.retinue.push(servant(run,role));
          }
          result='Raised / healed · '+(1+run.retinue.length)+(n.armor?' · +'+n.armor+' shield':'');
          break;
        }
        if (run.ally) {
          run.ally.hp = run.ally.maxHp;
          result = 'Minion at full HP';
        } else {
          run.ally = {x:body.x,y:body.y,facing:run.hero.facing,hp:skill.minionHp,maxHp:skill.minionHp,cooldown:0};
        }
        break;
    }
  }
  if (roll >= CORPSE_SKILL_SUCCESS_ROLL && run.perks?.special) {
    if (!run.special) run.special={kind:run.classId,phase:'armed'};
    if (run.special.phase==='armed' && !result.includes((run.perks.ultimate??advancedSkills[run.classId].name))) result += ' · '+(run.perks.ultimate??advancedSkills[run.classId].name)+' ready';
  }
  if (roll >= CORPSE_SKILL_SUCCESS_ROLL && run.perks?.aegis) {
    grantShield(run,2);
    gearCue(run,'aegis','+2 shield',4);
    result += ' · +2 shield';
  }
  const text = name+' · d6 '+roll+' · '+result;
  run.corpseNotice = {text,roll,result,time:CORPSE_NOTICE_SECONDS};
  flash(run,{x:run.hero.x,y:run.hero.y-.9},text,roll >= CORPSE_SKILL_SUCCESS_ROLL ? color : '#cedbd1');
}

function masterRule(run){
  const rule=SPECIAL_RULES[run.classId];
  const scale=1+(run.perks?.master??0)/100;
  if(run.book?.active==='cry'||run.book?.active==='iron')return {range:4*scale,multiplier:run.book.active==='cry'?2.2:1};
  if(run.book?.active==='bone')return {range:4*scale,duration:2.4,multiplier:.45};
  if(run.book?.active==='summon')return {range:7};
  if(scale===1)return rule;
  if(run.classId==='amazon')return {...rule,duration:rule.duration*scale};
  if(run.classId==='necromancer')return {...rule,range:rule.range*scale};
  return {...rule,radius:rule.radius*scale};
}
export function validAdvancedState(run) {
  const s=run.special;
  if(s===undefined)return true;
  if(!s || !Object.hasOwn(SPECIAL_RULES,s.kind) || s.kind!==run.classId || !(run.book?run.book.active:advancedUnlocked(run.classId,run.ranks,run.masterSkill)))return false;
  if(s.phase==='armed')return true;
  if(s.phase!=='active')return false;
  const rule=masterRule(run),pos=o=>Number.isFinite(o?.x)&&Number.isFinite(o?.y);
  const damage=Number.isSafeInteger(s.damage)&&s.damage>0;
  if(!pos(s)||!Number.isInteger(s.room)||!Number.isFinite(s.elapsed)||s.elapsed<0||s.elapsed>=rule.duration)return false;
  if(['summon','cry','iron'].includes(run.book?.active))return false;
  if(run.book?.active==='bone')return damage&&Number.isInteger(s.pulses)&&s.pulses>=0&&s.pulses<6;
  if(s.kind==='amazon')return Number.isInteger(s.hits)&&s.hits>0&&s.hits<=rule.hits&&[-1,1].includes(s.facing);
  if(s.kind==='knight')return damage&&Number.isFinite(s.tx)&&Number.isFinite(s.ty);
  if(s.kind==='barbarian')return damage&&Array.isArray(s.vertices)&&s.vertices.length===3&&s.vertices.every(pos)&&Number.isInteger(s.pulses)&&s.pulses>=0&&s.pulses<rule.pulses;
  return damage&&Array.isArray(s.seen)&&s.seen.every(i=>Number.isInteger(i)&&i>=0&&i<run.enemies.length)&&new Set(s.seen).size===s.seen.length;
}
function specialDamage(run,multiplier) {
  return Math.max(1,Math.round((run.power+run.gear.attack*UPGRADES.attack.amount)*multiplier));
}
function specialFoes(run,room,origin,range) {
  return run.enemies.filter(e=>e.hp && !e.seated && !e.rising && inRoom(e,room) &&
    gap(e,origin)<=range && clearShot(run.map,origin,e));
}
function activeDecoy(run,room) {
  const s=run.special;
  return s?.kind==='amazon' && s.phase==='active' && s.hits>0 && s.elapsed<masterRule(run).duration &&
    (!room || s.room===room.cell) ? s : null;
}
function decoyTarget(run,enemy) {
  const d=activeDecoy(run);
  return d && run.rooms.some(room=>room.cell===d.room && inRoom(enemy,room)) &&
    gap(enemy,d)<=7 && clearShot(run.map,enemy,d) ? d : null;
}
function hurtDecoy(run) {
  const d=activeDecoy(run);
  if(!d)return;
  d.hits--;
  flash(run,d,d.hits?'Decoy hit':'Decoy shattered','#a2d6ef');
  if (!d.hits) delete run.special;
}
export function whirlwindActive(run) {
  return run.special?.kind==='barbarian' && run.special.phase==='active';
}
function advanceAdvanced(run,room,dt,random) {
  const hero=run.hero;
  // Poison is separate from pet and equipment poison; each wave applies once.
  for(const e of run.enemies) {
    if(!e.hp || !e.novaPoison)continue;
    const p=e.novaPoison;
    p.time-=dt;
    while(p.time<=1e-9 && p.ticks>0 && e.hp) {
      p.time+=.75;
      p.ticks--;
      hitEnemy(run,e,{damage:p.damage,poison:true},random);
      if(run.phase!=='running')break;
    }
    if(!p.ticks || !e.hp)delete e.novaPoison;
    if(run.phase!=='running')return;
  }
  let s=run.special;
  if (!s || run.perks?.special!==s.kind) {delete run.special;return;}
  const rule=masterRule(run);
  if(s.phase==='armed') {
    if(!room || hero.stun>0 || hero.approach || hero.reposition)return;
    const foes=specialFoes(run,room,hero,rule.range).sort((a,b)=>gap(a,hero)-gap(b,hero));
    if(!foes.length)return;
    const boss=foes.some(e=>e.kind==='boss'||e.kind==='twin');
    if(!boss&&(run.book?.trigger==='boss'||run.book?.trigger==='crowd'&&foes.length<3))return;
    if(run.book?.active==='cry'||run.book?.active==='iron'){
      const fortress=run.book.active==='iron';
      const shield=fortress?Math.min(45,20+5*foes.length):0;
      const damage=specialDamage(run,rule.multiplier);
      delete run.special;
      if(shield)grantShield(run,shield);
      run.effects.push({x:hero.x,y:hero.y,visual:run.book.active,radius:rule.range,time:.65,duration:.65});
      flash(run,hero,run.perks.ultimate+(shield?' +'+shield+' shield':''),fortress?'#8bd7ef':'#ffce75');
      for(const e of foes){
        if(!fortress && !['boss','twin'].includes(e.kind))e.stagger=1.5;
        hitEnemy(run,e,{damage},random);
      }
      return;
    }
    if(run.book?.active==='summon'){
      run.retinue=(run.retinue??[]).filter(a=>a.role!=='army');
      for(let i=0;i<3;i++)run.retinue.push(servant(run,'army'));
      flash(run,hero,run.perks.ultimate,'#dbbcff');
      delete run.special;return;
    }
    const target=foes[0];
    Object.assign(s,{phase:'active',room:room.cell,elapsed:0,x:hero.x,y:hero.y});
    if(s.kind==='knight'){
      s.tx=target.x;s.ty=target.y;s.damage=specialDamage(run,rule.multiplier);
    } else if(s.kind==='amazon'){
      s.hits=rule.hits;s.facing=hero.facing;
      const retreat=pickReposition(hero,target,room);
      if(retreat)hero.reposition=retreat;
    } else if(s.kind==='barbarian'){
      // Two vertices ahead of the hero, and back to the start. Clamp inside room,
      // intentionally bypass actor collision, not walls.
      const a=Math.atan2(target.y-hero.y,target.x-hero.x);
      const clamp=(x,y)=>({x:Math.max(room.left+.45,Math.min(room.left+room.width-.45,x)),y:Math.max(room.top+.45,Math.min(room.top+room.height-.45,y))});
      s.vertices=[{x:hero.x,y:hero.y},...[-.45,.65].map(angle=>clamp(hero.x+Math.cos(a+angle)*3.5,hero.y+Math.sin(a+angle)*3.5))];
      s.pulses=0;s.damage=specialDamage(run,rule.multiplier);
      hero.reposition=null;hero.approach=null;run.goal=null;run.path=[];
      delete hero.followUp;
    } else {
      if(run.book?.active==='bone')s.pulses=0;else s.seen=[];
      s.damage=specialDamage(run,rule.multiplier);
    }
    flash(run,hero,run.perks.ultimate??advancedSkills[s.kind].name,'#ffd88c');
  }
  if(!room || room.cell!==s.room) {delete run.special;return;}
  s.elapsed=Math.min(rule.duration,s.elapsed+dt);
  if(s.kind==='amazon') {
    if(s.elapsed>=rule.duration)delete run.special;
  } else if(s.kind==='knight') {
    if(s.elapsed>=rule.duration){
      const center={x:s.tx,y:s.ty};
      // Visual and damage share the same impact center.
      run.effects.push({...center,burst:true,visual:'holy-blast',radius:rule.radius,duration:.9,time:.9});
      for(const e of specialFoes(run,room,center,rule.radius))hitEnemy(run,e,{damage:s.damage},random);
      delete run.special;
    }
  } else if(run.book?.active==='bone'){
    s.x=hero.x;s.y=hero.y;
    const due=Math.min(6,Math.floor((s.elapsed+1e-9)/.4));
    while(s.pulses<due){
      s.pulses++;
      for(const e of specialFoes(run,room,hero,rule.range))hitEnemy(run,e,{damage:s.damage},random);
    }
    if(s.pulses===6)delete run.special;
  } else if(s.kind==='necromancer') {
    const radius=rule.range*s.elapsed/rule.duration;
    for(const e of specialFoes(run,room,s,radius)){
      const idx=run.enemies.indexOf(e);
      if(s.seen.includes(idx))continue;
      s.seen.push(idx);
      e.novaPoison={ticks:rule.ticks-1,time:.75,damage:s.damage};
      flash(run,e,'Poison Nova','#a7e86e');
      hitEnemy(run,e,{damage:s.damage,poison:true},random);
    }
    if(s.elapsed>=rule.duration)delete run.special;
  } else if(s.kind==='barbarian') {
    const progress=s.elapsed/rule.duration*3;
    const edge=Math.min(2,Math.floor(progress));
    const from=s.vertices[edge],to=s.vertices[(edge+1)%3],part=progress-edge;
    const point={x:from.x+(to.x-from.x)*part,y:from.y+(to.y-from.y)*part};
    moveToward(hero,point,Infinity);
    // One damage pulse every 0.3s; the animation and position use this same clock.
    const due=Math.min(rule.pulses,Math.floor((s.elapsed+1e-9)/rule.duration*rule.pulses));
    while(s.pulses<due){
      s.pulses++;
      for(const e of specialFoes(run,room,hero,rule.radius))hitEnemy(run,e,{damage:s.damage},random);
    }
    if(s.elapsed>=rule.duration)delete run.special;
  }
}

function servant(run,role){
  const n=run.perks.necro;
  const hp=MINION_HP+(run.perks.minionHp??0)+(role==='golem'?6*n.golem:0);
  const a={role,x:run.hero.x,y:run.hero.y,facing:run.hero.facing,hp,maxHp:hp,cooldown:0};
  if(role==='army')a.life=12*(1+(run.perks.master??0)/100);
  return a;
}
// Assign separate stations around the hero or target. Reserve them in party
// order, even while allies approach, so two melee units never chase one spot.
const summonAngles=Array.from({length:16},(_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)]);
function summonStation(run,room,ally,target,stations){
  const center=target??run.hero, mage=ally.role==='mage';
  const radius=target?(mage?4.2:1.48):(mage?3.6:2.85);
  const preferred=[0,8,4,12,2,10][stations.length]??6;
  const pet=huskyFor(run).pose;
  let best,score=-Infinity;
  for(let i=0;i<16;i++){
    const [dx,dy]=summonAngles[(preferred+i)%16];
    const x=Math.max(room.left+.4,Math.min(room.left+room.width-.4,center.x+radius*dx));
    const y=Math.max(room.top+.4,Math.min(room.top+room.height-.4,center.y+radius*dy));
    if(!onFloor(run.map,x,y))continue;
    const p={x,y};
    let space=Math.min(2.2,gap(p,run.hero)-.4,gap(p,pet));
    if(run.mercenary?.actor)space=Math.min(space,gap(p,run.mercenary.actor));
    for(const other of stations)space=Math.min(space,gap(p,other));
    const value=space*2-Math.abs(gap(center,p)-radius)-Math.min(i,16-i)*.09;
    if(value>score&&clearShot(run.map,ally,p)){score=value;best=p;}
  }
  stations.push(best??ally);
  return best??ally;
}
function advanceAlly(run,room,dt,random,ally=run.ally,merc=false,stations=null) {
  if (!ally) return;
  if(merc){advanceMercenary(run,dt,random);return;}
  ally.hit = Math.max(0,(ally.hit ?? 0)-dt);
  advanceAttack(ally,dt);
  ally.cooldown = advanceCooldown(ally.cooldown,dt);
  let target;
  let nearest = Infinity;
  if (room) {
    for (const enemy of run.enemies) {
      if (!enemy.hp || enemy.rising || enemy.seated || enemy.sentry || !inRoom(enemy,room)) continue;
      const distance = gap(ally,enemy);
      if (distance < nearest) {
        nearest = distance;
        target = enemy;
      }
    }
  }
  const index=run.retinue?.indexOf(ally)??-1;
  const grouped=!!stations;
  const reach=ally.role==='mage'?5:grouped?1.55:.9;
  if(grouped&&inRoom(ally,room)){
    const station=summonStation(run,room,ally,target,stations);
    if(gap(ally,station)>.08)moveToward(ally,station,dt*(target?7:8));
  }else if(!target||!inRoom(ally,room)){
    const trail=huskyFor(run).trail;
    const goal=room&&(target||grouped)
      ? trail.find(point=>inRoom(point,room))??run.hero
      : trailPoint(trail,allyLeash+(index+1)*.9);
    if(clearShot(run.map,ally,goal))moveToward(ally,goal,dt*8);
    else mercWalk(run,ally,run.hero,dt);
    return;
  }else if(nearest>reach){
    moveToward(ally,target,Math.min(dt*7,nearest-.8),nearest);
    return;
  }
  if(target&&gap(ally,target)<=reach&&ally.cooldown<=0){
    ally.facing=target.x>=ally.x?1:-1;
    ally.cooldown += .85/(1+(run.perks?.minionSpeed ?? 0)/100);
    animateAttack(ally,'slash',target,.22);
    if(ally.role==='mage')run.effects.push({visual:'soul',x:target.x,y:target.y,fromX:ally.x,fromY:ally.y,time:.2,duration:.2});
    hitEnemy(run,target,{damage:3+(run.perks?.minionDamage ?? 0)+(ally.role==='mage'?run.perks.necro.mage:0),critical:false},random);
  }
}

// Walk ahead along the hero's route, not a straight line through walls.
const mercRoutes=new WeakMap();
function mercLead(run){
  const h=run.hero, points=h.approach?[h.approach]:run.path??[];
  let from=h, remaining=2.1;
  for(const p of points){
    const d=gap(from,p);
    if(d>=remaining)return {x:from.x+(p.x-from.x)*remaining/d,y:from.y+(p.y-from.y)*remaining/d};
    remaining-=d;from=p;
  }
  if(from!==h&&gap(h,from)>.3)return from;
  for(const [dx,dy] of [[h.facing||1,0],[0,1],[0,-1],[-(h.facing||1),0]]){
    const p={x:h.x+dx*1.85,y:h.y+dy*1.85};
    if(onFloor(run.map,p.x,p.y)&&clearShot(run.map,h,p))return p;
  }
  return h;
}
export function recoverMercenary(run){
  const a=run.mercenary?.actor,h=run.hero;
  if(!a)return;
  if(!onFloor(run.map,a.x,a.y)||gap(a,h)>5){
    const lead=mercLead(run),p=onFloor(run.map,lead.x,lead.y)&&clearShot(run.map,h,lead)?lead:h;
    Object.assign(a,{x:p.x,y:p.y,walking:false,hit:0});delete a.routeWaypoint;
  }
}
function mercWalk(run,a,target,dt){
  if(gap(a,target)<.12)return;
  if(onFloor(run.map,target.x,target.y)&&clearShot(run.map,a,target)){
    delete a.routeWaypoint;moveToward(a,target,dt*5.8);return;
  }
  const cell=positionTile(a),goal=positionTile(target);
  if(!run.map[goal])return;
  if(a.routeWaypoint&&gap(a,a.routeWaypoint)>.001){
    moveToward(a,a.routeWaypoint,dt*5.8);return;
  }
  const center={x:cell%SIZE+.5,y:Math.floor(cell/SIZE)+.5};
  if(gap(a,center)>.03)a.routeWaypoint=center;
  else{
    const next=routesToHero(run.map,goal,mercRoutes)[cell];
    if(next<0||next===cell)return;
    a.routeWaypoint={x:next%SIZE+.5,y:Math.floor(next/SIZE)+.5};
  }
  moveToward(a,a.routeWaypoint,dt*5.8);
}
function advanceMercenary(run,dt,random){
  const a=run.mercenary.actor,h=run.hero;
  recoverMercenary(run);
  a.walking=false;a.hit=Math.max(0,(a.hit??0)-dt);advanceAttack(a,dt);a.cooldown=advanceCooldown(a.cooldown,dt);
  const foes=run.enemies.filter(e=>e.hp&&!e.rising&&!e.seated&&!e.sentry&&gap(h,e)<=5&&clearShot(run.map,h,e));
  const target=foes.reduce((best,e)=>!best||gap(a,e)<gap(a,best)?e:best,null);
  if(target&&gap(a,h)<4.2){
    if(gap(a,target)>.9||!clearShot(run.map,a,target))mercWalk(run,a,target,dt);
    else if(a.cooldown<=0){
      a.cooldown=1.1;animateAttack(a,'slash',target,.22);hitEnemy(run,target,{damage:a.attack,critical:false},random);
    }
  }else mercWalk(run,a,mercLead(run),dt);
  if(run.phase==='running')advanceMercAura(run,dt,random);
}
function advanceMercAura(run,dt,random){
  const m=run.mercenary,a=m?.actor;
  const kind=m?.aura;
  const hostile=a?.hp&&['slow','poison','damage'].includes(kind);
  const marked=hostile?run.enemies.filter(e=>e.hp&&!e.seated&&!e.rising&&!e.sentry&&gap(a,e)<=MERC_AURA_RADIUS&&clearShot(run.map,a,e))
    .sort((a1,b)=>gap(a,a1)-gap(a,b)).slice(0,kind==='poison'?2:kind==='damage'?3:Infinity):[];
  const rates=mercenaryAuraRates(run.floor);
  for(const e of run.enemies){if(marked.includes(e)){e.mercAura=kind;if(kind==='slow')e.mercSlow=rates.slow;else delete e.mercSlow;}else{delete e.mercAura;delete e.mercSlow;}}
  if(!hostile||kind==='slow'||!marked.length)return;
  m.auraCooldown=Math.max(0,(m.auraCooldown??0)-dt);
  if(m.auraCooldown>0)return;
  m.auraCooldown=kind==='poison'?1:3;
  for(const e of marked){
    if(run.phase!=='running')break;
    hitEnemy(run,e,{damage:kind==='poison'?rates.poison:rates.damage,critical:false,poison:kind==='poison'},random);
  }
}
// A corpse explosion primes survivors too, allowing a group of low-HP foes
// to chain. Persist the queued damage on each target across skill rolls/saves.
function explodeCorpse(run,corpse) {
  gearCue(run,'blast','Corpse Explosion',4);
  const room=run.rooms.find(r=>inRoom(corpse,r));
  for (const e of run.enemies) {
    if (e!==corpse && e.hp && !e.seated && !e.rising && gap(corpse,e)<=CORPSE_BLAST_RADIUS &&
      (room ? inRoom(e,room) : clearShot(run.map,corpse,e))) {
      e.splash=(e.splash??0)+CORPSE_BLAST_DAMAGE+(run.perks?.element??0);
    }
  }
  run.effects.push({x:corpse.x,y:corpse.y,burst:true,time:CORPSE_EXPLOSION_EFFECT_SECONDS});
}

function hitEnemy(run,enemy,{damage,poison,critical,assisted,pierced,bonusCrit,blast,weaponSlot},random) {
  if (bonusCrit) gearCue(run,'critChance','Bonus critical hit',3);
  else if (critical && run.perks?.crit) gearCue(run,'crit','+'+run.perks.crit+' crit damage',3);
  else if (assisted) gearCue(run,'accuracy','Miss turned into a hit',3);
  else if (pierced) gearCue(run,'piercing',pierced+' armor bypassed',2);
  damage=incoming(run,enemy,damage);
  if(!damage)return;
  if (blast) enemy.blastMarked=true;
  if(weaponSlot&&run.perks?.leech&&run.hp<run.maxHp&&run.hp>0){
    const points=(run.leechPoints??0)+Math.min(enemy.hp,damage)*run.perks.leech;
    run.leechPoints=points%100;
    const heal=Math.min(run.maxHp-run.hp,Math.floor(points/100));
    if(heal){run.hp+=heal;flash(run,run.hero,'+'+heal+' HP','#a5e599');}
  }
  enemy.hp = Math.max(0,enemy.hp - damage);
  if(weaponSlot)weaponHitProc(run,weaponSlot,random);
  enemy.hit = .18;
  flash(run,enemy,poison ? '-'+damage : critical ? `CRIT · Total DMG ${damage}` : pierced ? `PIERCE · Total DMG ${damage}` : `Total DMG ${damage}`,poison ? '#bcec78' : critical ? '#ffcf76' : pierced ? '#89e6f7' : '#f3ede0');
  if (!enemy.hp) {
    enemy.poisonTicks=enemy.scared=0;
    const nec=run.perks?.necro;
    if(nec?.spread&&enemy.blight)for(const other of neighbors(run,enemy,nec.spread))infect(other,nec);
    delete enemy.blight;delete enemy.prison;delete enemy.stagger;
    delete enemy.venom;
    delete enemy.novaPoison;
    delete enemy.frozen;
    delete enemy.thaw;
    delete enemy.splash;
    if (enemy.blastMarked) {
      delete enemy.blastMarked;
      explodeCorpse(run,enemy);
    }
    if (run.hero.followUp && run.enemies[run.hero.followUp.target]===enemy) delete run.hero.followUp;
    // Promote the surviving twin in place so projectiles retain their target IDs.
    if(enemy.kind==='twin' || bossType(enemy)?.id===5){
      const twin=run.enemies.find(e=>e!==enemy && e.hp && (e.kind==='twin'||bossType(e)?.id===5));
      if(twin){
        enemy.kind='twin';
        Object.assign(twin,{kind:'boss',begun:true,stage:0,inherited:true,balanceVersion:BOSS_BALANCE_VERSION,
          bondBroken:true,castTimer:1});
        run.goal=null;run.path=[];flash(run,twin,'Inherited flame','#ffaa54');return;
      }
    }
    if (!enemy.raised) {
      tryCorpse(run,enemy,random);
      run.kills++;
      if (run.perks?.siphon && run.kills%5 === 0 && run.hp < run.maxHp) {
        const heal = Math.min(2,run.maxHp-run.hp);
        run.hp += heal;
        gearCue(run,'siphon','+'+heal+' HP on kill',4);
        flash(run,run.hero,`+${heal} HP`,'#a2e4b3');
      }
      rollDropWithHaptics(run,enemy.kind==='champion'?'champion':enemy.kind === 'boss' ? 'boss' : 'enemy',random);
      run.gold += enemy.kind === 'boss' ? 20 : enemy.kind === 'leader' ? 8 : enemy.kind==='champion'?12:enemy.index === ARCHER_INDEX ? 3 : 2 + enemy.index;
      if (enemy.kind === 'boss') {
        if(awardBossHiringToken(run))flash(run,run.hero,'Hiring token +1','#efbd7a');
        markBossCheckpoint(run);
      }
    }
    run.message = `${enemyType(enemy.index,enemy.kind).name} defeated`;
    run.goal = null;
    run.path = [];
  } else if (enemy.kind === 'boss') {
    enrageBoss(run,enemy);
  }
}

function enrageBoss(run,boss) {
  if (!boss?.hp || boss.enraged || boss.hp > boss.maxHp * .5) return;
  boss.enraged = true;
  boss.cooldown = Math.min(boss.cooldown,.4);
  boss.castTimer = Math.min(boss.castTimer ?? .6,.6);
  run.message = `${enemyType(boss.index,boss.kind).name} is enraged`;
  flash(run,boss,'Enraged','#ff9576');
}

function fightMelee(run,nearby,dt,random,priority) {
  if (priority && !nearby.includes(priority)) {
    moveToward(run.hero,priority,dt * 4.8 * (1+(run.perks?.stride??0)/100));
  } else {
    const target = priority ?? nearby.reduce((closest,enemy) => gap(enemy,run.hero) < gap(closest,run.hero) ? enemy : closest);
    strike(run,target,random);
  }
}

function enemyTarget(run,enemy,range = Infinity) {
  const d=decoyTarget(run,enemy);
  if(d)return d;
  let target=run.hero;
  for(const ally of [run.ally,...(run.retinue??[]),run.mercenary?.actor])if(ally?.hp&&gap(enemy,ally)<Math.min(range,gap(enemy,target))&&clearShot(run.map,enemy,ally))target=ally;
  return target;
}

function hurtMinion(run,damage,ally=run.ally) {
  ally.hp = Math.max(0,ally.hp-damage);
  ally.hit = .18;
  if (ally.hp) {
    flash(run,ally,`−${damage}`,'#ffac9b');
  } else {
    flash(run,ally,'Minion fell','#ffac9b');
    if(ally===run.ally)run.ally=null;
    else run.retinue=run.retinue.filter(a=>a!==ally);
    run.corpseNotice = null;
    run.message = 'Minion fell';
  }
}

function enemyStrikes(run,attackers,dt,random) {
  for (const enemy of attackers) {
    if (!enemy.hp || enemy.kind==='egg' || enemy.fleeing || enemy.index === ARCHER_INDEX) continue;
    // A telegraphed swing lands where it was aimed, even if the hero has left reach.
    if(enemy.aim){
      enemy.aim.remaining-=dt;
      if(enemy.aim.remaining>0)continue;
      const aim=enemy.aim;
      delete enemy.aim;
      if(gap(run.hero,aim)>.72 || gap(enemy,run.hero)>=MELEE_RANGE){
        enemy.cooldown=(enemy.enraged ? .8 : enemyType(enemy.index,enemy.kind).interval)*(enemy.mod==='Frenzied'?.74:1);
        animateAttack(enemy,'lunge',aim,.25);
        flash(run,run.hero,'Evaded','#95edce');
        dodgeProc(run,random);
        continue;
      }
      enemy.cooldown=0;
    }
    const target = enemyTarget(run,enemy,MELEE_RANGE);
    if (gap(enemy,target) >= MELEE_RANGE) continue;
    enemy.cooldown -= dt;
    if (enemy.cooldown > 0) continue;
    const type = enemyType(enemy.index,enemy.kind);
    enemy.cooldown = (enemy.enraged ? .8 : type.interval)*(enemy.mod==='Frenzied'?.74:1);
    const depthDamage = Math.floor((run.floor - 1) / 4);
    const tierDamage = enemy.kind === 'boss' ? bossTier(run.floor) * 2 - 1 : 0;
    const regularDamage = enemy.kind === 'boss' || enemy.kind === 'leader' ? 0 : Math.floor((run.floor-1)/8);
    const strike = run.floor <= OPENING_DAMAGE_FLOORS ? 2.3 : type.strike;
    const base = strike + depthDamage + tierDamage + regularDamage + (enemy.enraged ? 3 : 0);
    const damage = Math.max(1,damageRoll(base,random));
    animateAttack(enemy,'lunge',target,.25);
    if (target === activeDecoy(run)) hurtDecoy(run);
    else if (target === run.ally||run.retinue?.includes(target)) hurtMinion(run,damage,target);
    else if(target===run.mercenary?.actor)hurtMercenary(run,damage);
    else hurtHero(run,onStrike(run,enemy,damage,flash),enemy);
    if (run.phase === 'lost') return;
  }
}

function hurtHero(run,damage,source,projectile=false) {
  const p=run.perks??{},random=runRandom(run);
  if(damage>0&&p.dodge&&random()*100<p.dodge){
    flash(run,run.hero,'Dodge','#97e6da');dodgeProc(run,random);return;
  }
  if(damage>1&&p.block&&random()*100<p.block){
    damage=Math.ceil(damage/2);flash(run,run.hero,'Block','#acdfff');
  }
  if(damage>1&&(p.resist||projectile&&p.warding))
    damage=Math.max(1,Math.round(damage*(1-(p.resist??0)/100)*(projectile?1-(p.warding??0)/100:1)));

  if(mercAura(run,'defense'))damage=Math.max(damage>0?1:0,damage-Math.round(damage*mercenaryAuraRates(run.floor).defense));
  if(bearActive(run) && damage>1) damage=Math.max(1,damage-Math.round(damage*.25));
  if(run.classId==='knight' && run.loadout?.Secondary && damage>1){
    damage=Math.max(1,damage-Math.round(damage*(catalog[run.loadout.Secondary].tier>=4?.34:.2)));
  }
  if (run.tactics?.guard) {
    run.tactics.guard--;
    flash(run,run.hero,'Blocked','#aedcc2');
    return;
  }
  if(p.thorns&&damage>0&&!projectile&&source?.hp&&run.enemies.includes(source)&&gap(source,run.hero)<2)
    hitEnemy(run,source,{damage:p.thorns},random);
  const absorbed = Math.min(run.defense,damage);
  run.defense -= absorbed;
  damage -= absorbed;
  if (!damage) {
    flash(run,run.hero,`Shield −${absorbed}`,'#a3cde4');
    return;
  }
  run.hp = Math.max(0,run.hp-damage);
  run.hero.hit = .2;
  flash(run,run.hero,`−${damage}`,'#fb9d91');
  if (!run.hp) {
    run.phase = 'lost';
    run.defeatedBy = source ? {index:source.index,kind:source.kind} : null;
    const name = source ? enemyType(source.index,source.kind).name : 'a fireball';
    run.message = `Defeated by ${name} on floor ${run.floor}`;
  }
}

function shootArrows(run,room,dt,random) {
  if (!room) return;
  for (const archer of run.enemies) {
    if (archer.index !== ARCHER_INDEX || !archer.hp || archer.seated || archer.rising || !inRoom(archer,room)) continue;
    archer.cooldown -= dt;
    const type = enemyType(archer.index,archer.kind);
    const target = enemyTarget(run,archer);
    const distance = gap(archer,target);
    const range = type.range + (room.hall ? 1.5 : 0);
    if (archer.fleeing || archer.cooldown > 0 || distance > range) continue;
    const dx = (target.x-archer.x)/(distance || 1);
    const dy = (target.y-archer.y)/(distance || 1);
    const depthDamage = Math.floor((run.floor-1)/6);
    const tierDamage = archer.kind === 'boss' ? bossTier(run.floor) * 2 - 1 : 0;
    const base = type.strike + depthDamage + tierDamage + (archer.enraged ? 3 : 0);
    const damage = Math.max(1,damageRoll(base,random));
    animateAttack(archer,'fireball',target,.26);
    run.arrows.push({x:archer.x,y:archer.y,dx,dy,range:distance+.55,room:room.cell,damage,source:{index:archer.index,kind:archer.kind}});
    archer.cooldown = (archer.enraged ? .8 : type.interval)*(archer.mod==='Frenzied'?.74:1);
    if(archer.mod==='Vampiric')archer.hp=Math.min(archer.maxHp,archer.hp+Math.ceil(damage*.25));
  }
}

function advanceArrows(run,room,dt,random) {
  run.arrows = run.arrows.filter(arrow => {
    if (run.phase !== 'running' || arrow.room !== room?.cell) return false;
    const step = Math.min(dt*9,arrow.range);
    arrow.x += arrow.dx*step;
    arrow.y += arrow.dy*step;
    arrow.range -= step;
    const d=activeDecoy(run,room);
    if(d && gap(arrow,d)<=.48){hurtDecoy(run);return false;}
    const blocker=run.retinue?.find(a=>gap(arrow,a)<=.48);
    if(blocker){hurtMinion(run,arrow.damage,blocker);return false;}
    if (run.ally && gap(arrow,run.ally) <= .48) {
      hurtMinion(run,arrow.damage);
      return false;
    }
    if(run.mercenary?.actor&&gap(arrow,run.mercenary.actor)<=.48){hurtMercenary(run,arrow.damage);return false;}
    if (gap(arrow,run.hero) <= .48) {
      hurtHero(run,arrow.damage,arrow.source,true);
      return false;
    }
    const flying=arrow.range>0 && inRoom(arrow,room);
    // A dodge is confirmed only when the projectile passes the originally threatened
    // position and expires without hitting hero, ally or decoy.
    if(!flying && arrow.dodgeAim && (arrow.x-arrow.dodgeAim.x)*arrow.dx+(arrow.y-arrow.dodgeAim.y)*arrow.dy>=-1e-6){
      flash(run,run.hero,'Evaded','#95edce');
      dodgeProc(run,random);
    }
    return flying;
  });
}

// Delayed hits live on serialized actors so pauses and reloads never replay a kill.
function advanceSecondary(run,dt,random) {
  const swing=run.hero.followUp;
  if (swing && (swing.delay-=dt)<=0) {
    delete run.hero.followUp;
    const target=run.enemies[swing.target];
    if (target?.hp && gap(target,run.hero)<1.8) {
      animateAttack(run.hero,'axe',target,.16);
      hitEnemy(run,target,{damage:swing.damage,weaponSlot:"Secondary"},random);
      flash(run,run.hero,'Off-hand','#ffbd76');
      if (run.phase!=='running') return;
    }
  }
  const n=run.perks?.necro;
  if(n?.bolt||n?.spear)for(const e of run.enemies){
    if(!e.hp)continue;
    if(e.shards){
      const damage=e.shards;delete e.shards;
      hitEnemy(run,e,{damage},random);
      if(run.phase!=='running')return;
      if(!e.hp)continue;
    }
    if(e.prison>0)e.prison-=dt;
    const p=e.blight;
    if(p&&(p.time-=dt)<=0){
      p.time+=.75;
      hitEnemy(run,e,{damage:n.bolt,poison:true},random);
      if(--p.ticks<=0)delete e.blight;
      if(run.phase!=='running')return;
    }
  }
  if (!run.perks?.venom && !run.perks?.freeze && !run.perks?.blast) return;
  for (const e of run.enemies) {
    if (!e.hp) continue;
    if (e.frozen>0) e.frozen-=dt;
    if (e.thaw>0) e.thaw-=dt;
    if (e.venom && (e.venom.time-=dt)<=0) {
      e.venom.time+=1;
      if (--e.venom.ticks===0) delete e.venom;
      hitEnemy(run,e,{damage:2+(run.perks?.element??0),poison:true},random);
      if (run.phase!=='running') return;
    }
    if (e.splash && e.hp) {
      const damage=e.splash;
      delete e.splash;
      hitEnemy(run,e,{damage,blast:true},random);
    }
    if (run.phase!=='running') return;
  }
}

function neighbors(run,target,radius){
  return run.enemies.filter(e=>e!==target&&e.hp&&!e.rising&&!e.seated&&!e.sentry&&gap(target,e)<=radius&&clearShot(run.map,target,e));
}
function infect(e,n){e.blight={ticks:2+(n.linger??0),time:e.blight?.time??.75};}
function projectileHit(run,target,shot,random) {
  const n=run.perks?.necro;
  if(n&&(n.bolt||n.spear)){
    const hits=run.necHits=(run.necHits??0)+1;
    const poisoned=target.blight||target.venom||target.novaPoison||target.poisonTicks>0;
    shot.hit.damage=Math.round((shot.hit.damage+(n.spear??0))*(1+(poisoned?(n.rot??0)*.04:0)));
    if(n.bolt)infect(target,n);
    if(n.prison&&hits%4===0&&!['boss','twin'].includes(target.kind))target.prison=.3*n.prison;
    if(n.cloud&&hits%3===0){
      for(const e of neighbors(run,target,.8*n.cloud))infect(e,n);
      run.effects.push({visual:'plague',x:target.x,y:target.y,radius:.8*n.cloud,time:.6,duration:.6});
    }
    if(n.spikes&&hits%3===0||n.lance&&hits%2===0){
      const near=neighbors(run,target,3).sort((a,b)=>gap(a,target)-gap(b,target));
      for(const e of near){
        const damage=(hits%3===0?2*(n.spikes??0):0)+(e===near[0]&&hits%2===0&&n.lance?specialDamage(run,.12*n.lance):0);
        if(damage) e.shards=(e.shards??0)+damage;
      }
    }
  }
  const element=shot.element;
  if (element==='freeze' && target.kind!=='boss' && !(target.thaw>0)) {
    target.frozen=.6;
    target.thaw=3;
    flash(run,target,'Freeze',elementColors.freeze);
  } else if (element==='venom') {
    // Refresh duration without pushing back the next tick. Pet poison is independent.
    target.venom={ticks:3,time:target.venom?.time??1};
  }
  if (element==='ignite') flash(run,target,'Fire +'+(3+(run.perks?.element??0)),elementColors.ignite);
  hitEnemy(run,target,element==='ignite'?{...shot.hit,damage:shot.hit.damage+3+(run.perks?.element??0)}:element==='blast'?{...shot.hit,blast:true}:shot.hit,random);
}

function advanceHeroShots(run,room,dt,random) {
  if (!run.shots.length) return;
  run.shots = run.shots.filter(shot => {
    if (run.phase !== 'running') return true;
    const target = run.enemies[shot.target];
    if (!target?.hp) return false;
    const sameRoom = inRoom(shot,room) && inRoom(target,room);
    if (!sameRoom && (!target.pursuing || !canPursueOutsideRoom(target) || !clearShot(run.map,shot,target))) return false;
    const distance = gap(shot,target);
    const step = dt*(shot.kind === 'bow' ? 22 : 15);
    if (distance > step) {
      shot.dx = (target.x-shot.x)/distance;
      shot.dy = (target.y-shot.y)/distance;
      shot.x += shot.dx*step;
      shot.y += shot.dy*step;
      return true;
    }
    if (shot.hit) projectileHit(run,target,shot,random);
    else flash(run,target,'Miss','#cedbd1');
    return false;
  });
}

function rangedEngagement(run,room,range,priority,exclude) {
  let target = null;
  let threat = null;
  let closest = range;
  let danger = 3.25;
  for (const enemy of run.enemies) {
    if (enemy === exclude || !enemy.hp || enemy.rising || enemy.seated) continue;
    const distance = gap(run.hero,enemy);
    if (!inRoom(enemy,room) && (!enemy.pursuing || !canPursueOutsideRoom(enemy)
        || distance > range || !clearShot(run.map,run.hero,enemy))) continue;
    if (distance <= closest && (!priority || enemy === priority)) {
      closest = distance;
      target = enemy;
    }
    if (distance < danger && enemy.index !== ARCHER_INDEX && !enemy.fleeing) {
      danger = distance;
      threat = enemy;
    }
  }
  return {target,threat};
}

function pickReposition(hero,threat,room) {
  const away = Math.atan2(hero.y-threat.y,hero.x-threat.x);
  const archer = hero.index === ARCHER_INDEX;
  const margin = Math.min(archer ? 2.5 : 1.75,room.width/4,room.height/4);
  const dashDistance = 2.4;
  let destination = null;
  let bestScore = -Infinity;
  for (const offset of [Math.PI/4,-Math.PI/4,0,Math.PI/2,-Math.PI/2]) {
    const angle = away+offset;
    const point = {
      x:Math.max(room.left+margin,Math.min(room.left+room.width-margin,hero.x+Math.cos(angle)*dashDistance)),
      y:Math.max(room.top+margin,Math.min(room.top+room.height-margin,hero.y+Math.sin(angle)*dashDistance)),
    };
    const travel = gap(hero,point);
    const separation = gap(threat,point)-gap(threat,hero);
    if (travel < .65 || separation < .15) continue;
    // Clamping near a corner must not send an archer through the hero.
    if (archer && (point.x-hero.x)*(hero.x-threat.x)+(point.y-hero.y)*(hero.y-threat.y) < -1e-8) continue;
    const space = Math.min(4,wallDistance(point,room));
    const score = separation + (Math.abs(offset) === Math.PI/4 ? .65 : 0) + space*.85;
    if (score > bestScore) {
      bestScore = score;
      destination = point;
    }
  }
  return destination;
}

function beginReposition(actor,threat,room) {
  if (actor.reposition || actor.repositionedRooms?.includes(room.cell)) return false;
  const destination = pickReposition(actor,threat,room);
  if (!destination) return false;
  actor.reposition = destination;
  (actor.repositionedRooms ??= []).push(room.cell);
  attacks.delete(actor);
  return true;
}

function advanceReposition(actor,dt) {
  if (!actor.reposition) return false;
  const distance = gap(actor,actor.reposition);
  const step = dt*5.6*(actor.index === undefined ? 1 : ENEMY_SPEED);
  moveToward(actor,actor.reposition,step,distance);
  if (distance <= step) actor.reposition = null;
  return true;
}

// Commit to one short step. A second enemy can still connect during the move.
function footwork(run,room,nearby,ranged,tookDamage) {
  const h=run.hero;
  if (!room || h.approach || h.reposition || h.stun>0 || h.stepWait>0) return;
  const arrow=h.readRoom>0 ? null : run.arrows.find(a=>{
    const x=h.x-a.x,y=h.y-a.y;
    const along=x*a.dx+y*a.dy;
    return along>1.6 && along<3.6 && Math.abs(x*a.dy-y*a.dx)<.48;
  });
  const swing=h.readRoom>0 ? null : nearby.find(e=>e.hp && !e.fleeing && e.index!==ARCHER_INDEX && e.kind!=='egg'
    && e.cooldown>.15 && e.cooldown<=.24 && enemyTarget(run,e)===h);
  const threat=arrow ?? swing ?? (tookDamage && (ranged?.threat ?? nearby.find(e=>e.hp) ?? ranged?.target));
  if (!threat) return;
  const away=Math.atan2(h.y-threat.y,h.x-threat.x);
  const length=ranged ? 1.65 : 1.05;
  let best=-Infinity, destination;
  const side=h.stepSide || 1;
  for(const turn of [side,-side]){
    const angle=away+turn*(arrow ? Math.PI/2 : ranged ? .98 : 1.6);
    const point={x:h.x+length*Math.cos(angle),y:h.y+length*Math.sin(angle)};
    const clearance=wallDistance(point,room);
    if(clearance<.42 || h.zones?.some(z=>gap(point,z)<=z.radius))continue;
    let score=Math.min(1.5,clearance);
    for(const foe of run.enemies){
      if(foe.hp && !foe.seated)score-=Math.max(0,1.1-gap(foe,point))*3;
    }
    if(score>best){best=score;destination=point;}
  }
  if(!destination)return;
  if(arrow)arrow.dodgeAim={x:h.x,y:h.y};
  else if(swing)swing.aim={x:h.x,y:h.y,remaining:swing.cooldown};
  h.reposition=destination;
  h.stepSide=-side;
  h.stepWait=({amazon:3.2,necromancer:3.45,knight:4.2,barbarian:3.85,druid:3.5})[run.classId];
  run.goal=null;
  run.path.length=0;
  attacks.delete(h);
}

function actRanged(run,ranged,priority,room,dt,random) {
  const {hero} = run;
  if (advanceReposition(hero,dt)) return true;
  if (ranged.target) {
    strike(run,ranged.target,random,room);
    return true;
  }
  if (priority) {
    moveToward(hero,priority,dt * 4.8 * (1+(run.perks?.stride??0)/100));
    return true;
  }
  return false;
}

function revive(run,corpse,source) {
  delete corpse.blastMarked;
  delete corpse.splash;
  corpse.hp = Math.ceil(corpse.maxHp * .35);
  corpse.cooldown = .7;
  corpse.rising = .95;
  corpse.raised = true;
  const name = enemyType(corpse.index,corpse.kind).name;
  run.message = `${source} raised ${name}`;
  run.revival = {text:run.message,time:2.3};
  flash(run,corpse,'RESURRECTED','#b0e792');
}

function belongsToLeader(enemy,leader) {
  return enemy.kind === 'minion' && enemy.packCell === leader.packCell;
}

function raiseMinion(run,leader,room,dt,random) {
  if (!leader?.hp || leader.fleeing) return;
  const corpse = run.enemies.find(enemy => belongsToLeader(enemy,leader) && !enemy.hp && inRoom(enemy,room));
  if (!corpse) return;
  leader.reviveTimer = (leader.reviveTimer ?? .12) - dt;
  if (leader.reviveTimer > 0) return;
  leader.reviveTimer = 2.6;
  castSpell(run,leader,{kind:'revive',target:run.enemies.indexOf(corpse)},random);
}

function bossCast(run,boss,room,dt,random) {
  if (!boss?.hp || boss.seated) return;
  if(bossType(boss)){
    boss.castTimer-=dt;
    if(bossType(boss).id===8 && !boss.die && boss.castTimer<=1.25)boss.die=d6(random);
    if(boss.castTimer<=0)bossPulse(run,boss,room,random,flash,hurtHero);
    return;
  }
  boss.castTimer = (boss.castTimer ?? .65) - dt;
  if (boss.fleeing || boss.castTimer > 0) return;
  const helpers = run.enemies.filter(enemy => enemy.kind === 'bossMinion');
  if (helpers.filter(enemy => enemy.hp).length >= 2) {
    boss.castTimer = .2;
    return;
  }
  boss.castTimer = boss.enraged ? 1.4 : 2.3;
  const corpse = helpers.find(enemy => !enemy.hp);
  const canSummon = helpers.length < 4;
  if (corpse && (!canSummon || random() < .8)) {
    prepareSpell(run,boss,room,{kind:'revive',target:run.enemies.indexOf(corpse)},random);
  } else if (canSummon) {
    const positions = run.arenaLayout === GRAND_ARENA ? arenaOffsets : offsets;
    const spacing = (run.roomLayout === ENTRY_ROOMS || run.roomLayout === LARGE_ROOMS) ? enlarge : Math.round;
    const spots = positions.slice(1).map(([dx,dy]) => ({x:room.x+spacing(dx)+.5,y:room.y+spacing(dy)+.5}));
    const open = spots.filter(spot => gap(spot,run.hero) > 1.1 && !run.enemies.some(enemy => enemy.hp && gap(spot,enemy) < .9)
      && !run.chests.some(chest => !chest.opened && gap(spot,chest) < .8));
    if (!open.length) return;
    const spot = open[Math.floor(random()*open.length)];
    prepareSpell(run,boss,room,{kind:'summon',spot},random);
  }
}

function prepareSpell(run,caster,room,spell,random) {
  const encounter = {...spell,caster:run.enemies.indexOf(caster),room:room.cell};
  if (caster.hasCast) {
    castSpell(run,caster,encounter,random);
    return;
  }
  const faces = Object.keys(ENCOUNTER_DICE);
  const first = faces.splice(Math.floor(random()*faces.length),1)[0];
  const second = faces[Math.floor(random()*faces.length)];
  run.pendingRoll = {...encounter,faces:[first,second]};
  run.phase = 'encounter';
  run.message = 'Choose a tactic';
  autoResolveBoss(run,random);
}

function castSpell(run,caster,spell,random = runRandom(run)) {
  const {name} = enemyType(caster.index,caster.kind);
  if(spell.kind==='opening'){
    beginFight(run,caster,run.rooms.at(-1),flash);
    caster.hasCast=true;
    run.message=bossType(caster).moves[0];
    return;
  }
  if (spell.kind === 'revive') {
    const corpse = run.enemies[spell.target];
    if (corpse && !corpse.hp && isGravecaller(caster)) {
      const roll = d6(random);
      const success = roll >= 4;
      if (success) revive(run,corpse,name);
      run.message = 'Gravecaller · d6 '+roll+(success ? ' · Revived' : ' · Failed');
      run.revival = {text:run.message,time:2.3};
      flash(run,caster,'d6 '+roll+(success ? ' · Revive' : ' · Failed'),success ? '#b0e792' : '#ffa28b');
    } else if (corpse && !corpse.hp) revive(run,corpse,name);
  } else {
    const hp = Math.ceil((types[0].hp + run.floor * 1.5) * .5);
    const helper = {...spell.spot,index:0,kind:'bossMinion',hp,maxHp:hp,cooldown:.8,hit:0,raised:true};
    run.enemies.push(helper);
    run.message = `${name} summoned a minion`;
    flash(run,helper,'Summoned','#ffc578');
  }
  animateAttack(caster,'spell',spell.spot ?? run.enemies[spell.target] ?? caster,.38);
  caster.hasCast = true;
}

// Dice prompts and boss encounter resolution.
function validRoll(run) {
  const roll = run.pendingRoll;
  if(roll?.kind==='phase'){
    const b=run.enemies[roll.caster];
    return !!(b?.hp && bossType(b)?.moves[b.stage] && roll.slot===0);
  }
  return roll && run.enemies[roll.caster]?.kind === 'boss' && run.enemies[roll.caster].hp && (['revive','summon'].includes(roll.kind) || (roll.kind==='opening' && bossType(run.enemies[roll.caster])))
    && Array.isArray(roll.faces) && roll.faces.length === 2 && roll.faces.every(face => Object.hasOwn(ENCOUNTER_DICE,face));
}

export function selectEncounterTactic(run,slot) {
  if (run.phase !== 'encounter' || !validRoll(run) || run.pendingRoll.value != null
    || (slot !== 0 && slot !== 1)) return false;
  if(run.pendingRoll.kind!=='phase')run.pendingRoll.slot = slot;
  return true;
}

export function rollEncounterDie(run,random = runRandom(run)) {
  if (run.phase !== 'encounter' || !validRoll(run) || run.pendingRoll.value != null
    || ![0,1].includes(run.pendingRoll.slot)) return false;
  run.pendingRoll.value = d6(random);
  run.pendingRoll.risky = true;
  return true;
}

export function encounterOutcome(run) {
  const roll = run.pendingRoll;
  if (!roll || ![0,1].includes(roll.slot) || !Number.isInteger(roll.value) || roll.value < 1 || roll.value > 6) return null;
  if(roll.kind==='phase')return reaction(run.enemies[roll.caster],roll.value);
  const face = roll.faces[roll.slot];
  const value = roll.value;
  if (roll.risky && value === 1) {
    const amount = Math.min(run.hp,Math.max(1,Math.ceil(run.maxHp*.1)));
    return {face,value,amount,risk:'backlash',text:`Backlash. Lose ${amount} HP.`};
  }
  if (roll.risky && value === 2) {
    return {face,value,amount:0,risk:'fizzle',text:'The tactic fizzles. The enemy will cast.'};
  }
  const amount = ENCOUNTER_DICE[face].tiers[Math.floor((value-1)/2)];
  let text;
  switch (face) {
    case 'guard': text = `Block the next ${amount} ${amount === 1 ? 'hit' : 'hits'}.`; break;
    case 'silence':
      text = amount === 0 ? 'Silence failed. The enemy will cast.'
        : amount === 1 ? 'The spell is canceled.' : 'The spell is canceled. The next cast is delayed by 1.5 seconds.';
      break;
    case 'strike': text = `+${amount} damage on your next hit.`; break;
    case 'mend': {
      const healed = Math.min(run.maxHp-run.hp,Math.round(run.maxHp*amount/100));
      text = `Recover ${healed} HP.`;
      break;
    }
    case 'pierce': text = `Ignore armor on the next ${amount} ${amount === 1 ? 'hit' : 'hits'}.`; break;
    case 'quick': text = `Your next ${amount} attacks are faster.`; break;
  }
  return {face,amount,text,value:roll.value};
}

// Use the same offers, d6, risks and spell resolution as a manual turn.
export function autoResolveBoss(run,random = runRandom(run)) {
  if (run.autoRoll === false || run.phase !== 'encounter' || !validRoll(run)) return false;
  const roll = run.pendingRoll;
  if (roll.slot == null) {
    const mend = roll.faces.indexOf('mend');
    const slot = mend >= 0 && run.hp === run.maxHp ? 1-mend : Math.floor(random()*2);
    if (!selectEncounterTactic(run,slot)) return false;
  }
  if (roll.value == null && !rollEncounterDie(run,random)) return false;
  const outcome = encounterOutcome(run);
  if (!outcome || !resolveEncounterDie(run,random)) return false;
  run.bossNotice = {name:roll.kind==='phase'?'Reaction':ENCOUNTER_DICE[outcome.face].name,roll:outcome.value,
    result:outcome.risk === 'fizzle' ? 'No effect' : outcome.text,time:5};
  return true;
}

export function resolveEncounterDie(run,random = runRandom(run)) {
  if (run.phase !== 'encounter' || !validRoll(run)) return false;
  const outcome = encounterOutcome(run);
  if (!outcome) return false;
  const {face,amount,value,risk} = outcome;
  const roll = run.pendingRoll;
  const caster = run.enemies[roll.caster];
  run.pendingRoll = null;
  run.phase = 'running';
  if(roll.kind==='phase'){
    resolvePhase(run,caster,run.rooms.at(-1),outcome,flash,hurtHero);
    if(value===5 && run.phase!=='lost')dodgeProc(run,random);
    if(run.phase!=='lost')run.message=outcome.text;
    return true;
  }
  if (risk) {
    run.tactics = null;
    if (risk === 'backlash') {
      run.hp -= amount;
      run.hero.hit = .2;
      flash(run,run.hero,`−${amount} HP`,'#fb9d91');
      if (!run.hp) {
        run.phase = 'lost';
        run.message = `Fell on floor ${run.floor} · Dice backlash`;
        return true;
      }
    }
    castSpell(run,caster,roll,random);
    const summary = risk === 'backlash' ? `Backlash cost ${amount} HP` : 'Tactic fizzled';
    run.message = `Rolled ${value} · ${summary} · ${run.message}`;
    return true;
  }
  run.tactics = {room:roll.room};
  if (face === 'guard' || face === 'pierce') run.tactics[face] = amount;
  if (face === 'strike') run.tactics.strikeDamage = amount;
  if (face === 'quick') {
    run.tactics.quick = amount;
    run.cooldown = Math.min(run.cooldown,.27);
  }
  if (face === 'mend') {
    const healed = Math.min(run.maxHp-run.hp,Math.round(run.maxHp*amount/100));
    run.hp += healed;
    flash(run,run.hero,`+${healed} HP`,'#aedcc2');
  }
  if (face === 'silence' && amount > 0) {
    caster.hasCast = true;
    if(roll.kind==='opening'){
      // Silence cancels the cast, but cannot remove the second twin.
      if(bossType(caster).id===5)beginFight(run,caster,run.rooms.at(-1),flash);
      caster.begun=true;caster.castTimer=3;
    }
    if (amount === 2) {
      if (caster.kind === 'boss') caster.castTimer += 1.5;
      else caster.reviveTimer += 1.5;
    }
    run.message = `Rolled ${value} · Silence canceled the spell`;
    flash(run,caster,'Silenced','#aedcc2');
  } else {
    castSpell(run,caster,roll,random);
    run.message = `Rolled ${value} · ${ENCOUNTER_DICE[face].name} · ${run.message}`;
  }
  return true;
}

const huskies = new WeakMap();
// Leave room for both sprites, the hero's health bar and attack recoil.
// Positions are anchored at the feet, so less space is needed below the hero.
const leashDistance = 2.65;
const sideGap = 2.48, aboveGap = 2.52, belowGap = 1.88;
// Follower positioning and the fixed-step simulation entry point.
function clearOfHero(dx,dy) {
  return Math.abs(dx) >= sideGap || dy <= -aboveGap || dy >= belowGap;
}

function onFloor(map,x,y) {
  return x >= 0 && y >= 0 && x < SIZE && y < SIZE && map[Math.floor(y)*SIZE+Math.floor(x)];
}

// Pick the nearest free spot along the edge of the hero's footprint.
// Used at spawn, on turns and when a wall blocks a step.
function stepAside({hero,map},pose,x,y) {
  let cost = Infinity, bestX, bestY;
  function consider(dx,dy) {
    const px = hero.x+dx, py = hero.y+dy;
    if (!onFloor(map,px,py)) return;
    const score = (px-x)**2+(py-y)**2 + .5*((px-pose.x)**2+(py-pose.y)**2);
    if (score < cost) {
      cost = score;
      bestX = px;
      bestY = py;
    }
  }
  const dx = Math.max(-sideGap,Math.min(sideGap,x-hero.x));
  const dy = Math.max(-aboveGap,Math.min(belowGap,y-hero.y));
  consider(-sideGap,dy);
  consider(sideGap,dy);
  consider(dx,-aboveGap);
  consider(dx,belowGap);
  // Slide along the wall without snapping to a different tile.
  consider(-sideGap,pose.y-hero.y);
  consider(sideGap,pose.y-hero.y);
  consider(pose.x-hero.x,-aboveGap);
  consider(pose.x-hero.x,belowGap);
  if (cost > 1) {
    for (let i=-2.5;i<=2.5;i+=.5) {
      consider(i,-aboveGap);
      consider(i,belowGap);
      consider(-sideGap,i);
      consider(sideGap,i);
    }
  }
  if (cost < Infinity) {
    pose.x = bestX;
    pose.y = bestY;
  }
}

export function huskyFor(run) {
  const {hero,map} = run;
  const cached = huskies.get(hero);
  if (cached) return cached;
  const facing = hero.facing || 1;
  const pose = {x:hero.x-facing*leashDistance,y:hero.y,facing,walking:false};
  if (!onFloor(map,pose.x,pose.y)) stepAside(run,pose,pose.x,pose.y);
  const trail = [
    {x:pose.x,y:pose.y,distance:-leashDistance},
    {x:hero.x,y:hero.y,distance:0},
  ];
  const husky = {pose,trail};
  huskies.set(hero,husky);
  return husky;
}

function followHusky(run) {
  const {pose,trail} = huskyFor(run);
  const last = trail.at(-1);
  const {x,y} = run.hero;
  const stride = Math.hypot(x-last.x,y-last.y);
  pose.walking = false;
  if (!stride) return;
  const distance = last.distance+stride;
  trail.push({x,y,distance});
  const keep = run.retinue?.length?allyLeash+run.retinue.length*.9:run.mercenary?.enabled?allyLeash+1:run.classId === 'necromancer' ? allyLeash : leashDistance;
  while (trail[1].distance <= distance-keep) trail.shift();
  const point = trailPoint(trail,leashDistance);
  const oldX = pose.x, oldY = pose.y;
  let dx = point.x-oldX;
  let dy = point.y-oldY;
  // When the hero reverses, go around the nearest corner instead of crossing through.
  if (Math.abs(dx) > 2*sideGap-.2 && Math.abs(oldY-y) < belowGap) {
    dy = oldY >= y ? belowGap : -aboveGap;
    dx = 0;
  } else if (Math.abs(dy) > aboveGap+belowGap-.2 && Math.abs(oldX-x) < sideGap) {
    dx = oldX >= x ? sideGap : -sideGap;
    dy = 0;
  }
  const fraction = Math.min(1,.14/(Math.hypot(dx,dy)||1));
  const nextX = oldX+dx*fraction, nextY = oldY+dy*fraction;
  if (clearOfHero(nextX-x,nextY-y) && onFloor(run.map,nextX,nextY)) {
    pose.x = nextX;
    pose.y = nextY;
  } else stepAside(run,pose,nextX,nextY);
  if (Math.abs(pose.x-oldX) > .01) pose.facing = Math.sign(pose.x-oldX);
  pose.walking = Math.abs(oldX-pose.x)+Math.abs(oldY-pose.y) > .001;
}


const allyLeash = leashDistance+1.95;
function trailPoint(trail,offset) {
  const follow = trail.at(-1).distance-offset;
  if (follow <= trail[0].distance) return trail[0];
  let i = 1;
  while (trail[i].distance < follow) i++;
  const behind = trail[i-1], ahead = trail[i];
  const t = (follow-behind.distance)/(ahead.distance-behind.distance);
  return {x:behind.x+(ahead.x-behind.x)*t,y:behind.y+(ahead.y-behind.y)*t};
}

// Keep both followers on the same trail even before a minion is raised.
export function safeStopReached(run) {
  return Number.isSafeInteger(run?.stopAfterBoss) && run.stopAfterBoss>0 &&
    (run.phase==='lost' || (run.floor>run.stopAfterBoss && run.checkpoint?.floor>=run.stopAfterBoss));
}

export function mercHiring(run){return !!(run.mercenary?.hire?.active);}
export function mercenaryGold(run){const m=run.mercenary;return Math.max(0,(m?.hireBudget??0)+run.gold-(m?.hireSpent??0));}
export function mercenaryShopEligible(run){
  const m=run.mercenary;
  return run.phase==='shop'&&!!m?.enabled&&!m.actor&&!mercHiring(run)&&m.shopAttemptFloor!==run.floor&&mercenaryGold(run)>=MERC_HIRE_COST;
}
export function beginMercenaryShopHire(run){
  if(!mercenaryShopEligible(run))return false;
  run.mercenary.shopAttemptFloor=run.floor;
  run.mercenary.hire=newHire();
  return true;
}
function autoHireMercenary(run,random=runRandom(run)){
  for(let n=0;n<32&&mercHiring(run);n++)mercenaryAction(run,run.mercenary.hire.turn==='dealer'?'dealer':run.mercenary.hire.playerTotal<16?'roll':'stand',random);
}
function refreshMercenaryHealth(run){
  const m=run.mercenary;if(!m)return;
  const before=m.hpBonus??0,base=Math.max(1,run.maxHp-before);
  const after=m.actor?.hp&&m.aura==='health'?Math.max(1,Math.round(base*mercenaryAuraRates(run.floor).health)):0;
  if(before!==after){
    const oldMax=run.maxHp;
    run.maxHp=base+after;
    run.hp=run.hp>0?Math.max(1,Math.min(run.maxHp,Math.round(run.hp/oldMax*run.maxHp))):0;
  }
  m.hpBonus=after;
}
function refreshMercenaryStats(run){
  const m=run.mercenary,a=m?.actor;if(!a?.hp)return;
  const updated=mercenaryStats(run.floor,m.bonus);
  const hp=a.maxHp===updated.hp?a.hp:Math.max(1,Math.round(a.hp/a.maxHp*updated.hp));
  Object.assign(a,{maxHp:updated.hp,hp,attack:updated.attack,armor:updated.armor});
  refreshMercenaryHealth(run);
}
function healMercenary(run,rate){
  const a=run.mercenary?.actor;if(!a?.hp||rate<=0)return;
  a.hp=Math.min(a.maxHp,a.hp+Math.round(a.maxHp*rate));
}
function mercAura(run,aura){return !!run.mercenary?.actor?.hp&&run.mercenary.aura===aura;}
export function mercenaryAction(run,action,random=runRandom(run),manual=false){
  if(!['running','shop'].includes(run.phase)||!mercHiring(run))return false;
  const m=run.mercenary;
  if(action==='roll'&&!m.hire.paid){
    if(mercenaryGold(run)<MERC_HIRE_COST){playHire(m.hire,'skip',random);run.message='Not enough gold to hire Nathan';return true;}
    m.hireSpent=(m.hireSpent??0)+MERC_HIRE_COST;m.hire.paid=true;
  }
  playHire(m.hire,action,random,manual);
  if(m.hire.active)return true;
  if(m.hire.outcome==='Win'||(m.hire.outcome!=='Skipped'&&m.favors>0)){
    if(m.hire.outcome!=='Win'){m.favors--;m.hire.outcome='Token';}
    const stats=mercenaryStats(run.floor,m.bonus);
    m.actor={x:run.hero.x,y:run.hero.y,facing:run.hero.facing??1,walking:false,hit:0,hp:stats.hp,maxHp:stats.hp,attack:stats.attack,armor:stats.armor,cooldown:0};
    refreshMercenaryHealth(run);
    m.auraCooldown=0;recoverMercenary(run);
    run.message='Nathan hired · Aura active';
  }else{
    m.retryFloor=run.floor+1;run.message='Nathan not hired · Try at the next shop';
  }
  return true;
}
export function hurtMercenary(run,damage){
  const m=run.mercenary,a=m?.actor;if(!a)return;
  const amount=Math.max(1,Math.round(damage*(1-a.armor)));
  a.hp=Math.max(0,a.hp-amount);a.hit=.18;
  flash(run,a,a.hp?`−${amount}`:'Nathan fell','#efbd7a');
  if(!a.hp){
    m.actor=null;m.retryFloor=run.floor;m.hire=null;
    for(const e of run.enemies){delete e.mercAura;delete e.mercSlow;}
    refreshMercenaryHealth(run);
    run.message='Nathan fell · Rehire at the next shop';
  }
}

export function tick(run,dt,random = runRandom(run)) {
  if (safeStopReached(run)) return run;
  if(run.phase==='running'&&run.mercenary?.enabled){
    const m=run.mercenary;
    if(mercHiring(run)){
      if(run.autoRoll===false)return run;
      autoHireMercenary(run,random);
      return run;
    }
  }
  const next = advanceRun(run,dt,random);
  if (next.phase === 'running') followHusky(next);
  return next;
}

export function simulateOffline(run,seconds,speed=1,stopAtPuzzle=false) {
  if (!run || run.phase!=='running' || run.autoRoll===false ||
      !Number.isFinite(seconds) || seconds<=0 || !Number.isFinite(speed) || speed<=0) {
    return {run,elapsed:0};
  }
  const steps=Math.floor(seconds*speed*60);
  if (!Number.isSafeInteger(steps)) return {run,elapsed:0};
  let elapsed=0;
  while (elapsed<steps && run.phase==='running' && !safeStopReached(run) && !(stopAtPuzzle&&puzzleActive(run))) {
    run=tick(run,1/60);
    elapsed++;
  }
  return {run,elapsed:elapsed/(60*speed)};
}

// Manual use bypasses automatic health thresholds, but never consumes a heal at full HP.
export function canConsumePotion(run,id) {
  return !!(run?.phase==='running' && run.hp>0 && run.potionInventory?.[id]>0 &&
    (id==='ward' || id==='munchie' || (id==='mend' && run.hp<run.maxHp)));
}
export function consumePotion(run,id) {
  if (!canConsumePotion(run,id)) return false;
  const potency=1+(run.perks?.potion??0)/100;
  if (id==='ward') {
    const amount=Math.ceil(run.maxHp*.25*potency);
    grantShield(run,amount);
    run.message=`Amber Ward · +${amount} shield`;
  } else {
    const amount=Math.min(run.maxHp-run.hp,Math.ceil(run.maxHp*potency*(id==='mend'?.30:.15)));
    run.hp+=amount;
    if (id==='munchie') {
      run.munchieAttacks=(run.munchieAttacks??0)+5;
      run.message=`Munchie Mix · +${amount} HP · +10% attack`;
    } else run.message=`Mellow Haze · +${amount} HP`;
  }
  run.potionInventory[id]--;
  if(run.sessionStats) run.sessionStats[id]++;
  // Consume a fresh find first, preserving previously secured/crafted stock.
  if (run.unsecuredPotions?.[id]>0) run.unsecuredPotions[id]--;
  return true;
}
export function activateCraftedPotions(run) {
  if (!run || run.phase!=='running' || run.autoPotion===false) return false;
  if (run.hp<=run.maxHp*.5 && consumePotion(run,'mend')) return true;
  // Wait until the existing shield is completely spent; don't empty a stack at entry.
  if (run.defense<=0 && consumePotion(run,'ward')) return true;
  if (run.hp<=run.maxHp*.65 && !(run.munchieAttacks>0) && consumePotion(run,'munchie')) return true;
  return false;
}

function advanceRun(run,dt,random) {
  if (run.phase !== 'running') return run;
  if (puzzleActive(run)) { advancePuzzle(run,dt); return run; }
  const hero = run.hero;
  if(run.bearTime>0)run.bearTime=Math.max(0,run.bearTime-dt);
  if(run.weaponSurgeTime>0)run.weaponSurgeTime=Math.max(0,run.weaponSurgeTime-dt);
  activateCraftedPotions(run);
  for (const corpse of run.corpses) if (corpse.time > 0) corpse.time -= dt;
  if (run.gearNotice && (run.gearNotice.time -= dt) <= 0) run.gearNotice = null;
  if (run.potionFind && (run.potionFind.time-=dt)<=0) run.potionFind=null;
  if(run.tokenFind&&(run.tokenFind.time-=dt)<=0)run.tokenFind=null;
  if (run.bossNotice && (run.bossNotice.time -= dt) <= 0) run.bossNotice = null;
  if (run.dropNotice && (run.dropNotice.time -= dt) <= 0) run.dropNotice = null;
  if (run.corpseNotice && (run.corpseNotice.time -= dt) <= 0) run.corpseNotice = null;
  advanceAttack(hero,dt);
  hero.walking = false;

  if(hero.stepWait>0)hero.stepWait-=dt;
  hero.hit = Math.max(0,hero.hit-dt);
  run.cooldown = advanceCooldown(run.cooldown,dt);
  if (run.effects.length) {
    let kept = 0;
    for (const effect of run.effects) {
      if ((effect.time -= dt) > 0) run.effects[kept++] = effect;
    }
    run.effects.length = kept;
  }
  const room = run.rooms.find(room => inRoom(hero,room));
  enterRoom(run,room);
  // The doorway approach normally clears the path and sends us past the tonic.
  // Keep this short detour local to the entrance, including after a save reload.
  const tonic = run.floor % BOSS_INTERVAL === 0 && run.arenaLayout === GRAND_ARENA
    && run.roomLayout === ENTRY_ROOMS && room === run.rooms.at(-1) && run.chests[0];
  const gettingTonic = tonic && !tonic.opened && tonic.reward === 'Tonic' && gap(hero,tonic) <= 3;
  if (gettingTonic) {
    hero.approach = null;
    if (run.goal?.target !== tonic) {
      run.goal = {kind:'chest',target:tonic};
      run.path = [tonic];
    }
  }
  if (run.tactics && run.tactics.room !== room?.cell) run.tactics = null;
  if (run.revival && (run.revival.time -= dt) <= 0) run.revival = null;
  if(run.perks?.regen&&room&&run.enemies.some(e=>e.hp&&inRoom(e,room))){
    run.regenTime=(run.regenTime??0)+dt;
    if(run.regenTime>=10){
      run.regenTime-=10;
      run.hp=Math.min(run.maxHp,run.hp+run.perks.regen);
    }
  }
  const protectionBeforeCombat = run.hp + run.defense;
  advanceArrows(run,room,dt,random);
  if (run.phase === 'lost') return run;
  if (run.petPulse>0) run.petPulse-=dt;
  if(hero.reflection){
    hurtHero(run,hero.reflection,run.enemies.find(e=>e.kind==='boss'));
    hero.reflection=0;
    if(run.phase==='lost')return run;
  }
  specialTick(run,room,dt,{flash,hurtHero,onDodge:()=>dodgeProc(run,random)});
  if(run.phase!=='running')return run;
  advancePet(run,room,dt,random);
  if (run.phase!=='running') return run;
  advanceSecondary(run,dt,random);
  if (run.phase!=='running') return run;
  const stations=room&&run.retinue?.length?[]:null;
  if(run.retinue){
    run.retinue=run.retinue.filter(a=>a.hp>0&&(a.role!=='army'||(a.life-=dt)>0));
    for(const a of run.retinue){
      advanceAlly(run,room,dt,random,a,false,stations);
      if(run.phase!=='running')return run;
    }
  }
  advanceAlly(run,room,dt,random,run.ally,false,stations);
  if(run.phase==='running')advanceAlly(run,room,dt,random,run.mercenary?.actor??null,true);
  if (run.phase === 'skill') return run;
  advanceHeroShots(run,room,dt,random);
  if (run.phase !== 'running') return run;
  const caster = run.enemies.find(enemy => (enemy.kind === 'leader' || enemy.kind === 'boss') && enemy.hp && inRoom(enemy,room));
  if (caster?.seated && !run.enemies.some(e => e.kind === 'bossMinion' && e.hp)) {
    caster.seated = false;
    // Evasive champions step off the dais sideways, keeping their combat dash.
    if (isGravecaller(caster) || caster.index === ARCHER_INDEX) {
      const horizontal = caster.x === room.x+.5;
      const side = horizontal ? Math.sign(caster.x-hero.x) : Math.sign(caster.y-hero.y);
      const shift = (side || 1)*2.8;
      caster.reposition = {x:caster.x+(horizontal ? shift : 0),y:caster.y+(horizontal ? 0 : shift)};
    }
    run.message = `${enemyType(caster.index,caster.kind).name} rises from the throne`;
  }
  if(bossType(caster) && !caster.seated){
    if(!caster.begun){
      prepareSpell(run,caster,room,{kind:'opening'},random);
      return run;
    }
    const gate=nextGate(caster);
    if(gate && (caster.hp<=gate || caster.bondBroken || caster.warning!=null)){
      if(caster.warning==null){
        caster.warning=.65;
        caster.nextMove=bossType(caster).moves[caster.stage+1];
        flash(run,caster,caster.nextMove,'#ffbd67');
        run.message=caster.nextMove+' incoming';
      }
      caster.warning-=dt;
      if(caster.warning>0)return run;
      delete caster.warning;
      delete caster.nextMove;
      caster.bondBroken=false;
      caster.stage++;
      caster.hasCast=true;
      run.pendingRoll={kind:'phase',caster:run.enemies.indexOf(caster),room:room.cell,slot:0,faces:['guard','guard']};
      run.phase='encounter';
      run.message=bossType(caster).moves[caster.stage];
      autoResolveBoss(run,random);
      return run;
    }
  }
  const wasSpinning=whirlwindActive(run);
  advanceAdvanced(run,room,dt,random);
  if(run.phase!=="running")return run;
  const spinning=wasSpinning||whirlwindActive(run);
  const attackers = pursue(run,room,dt);
  const nearby = attackers.filter(enemy => gap(enemy,hero) < MELEE_RANGE);
  const firstMinion = caster?.kind === 'leader' && !caster.hasCast
    ? run.enemies.find(enemy => belongsToLeader(enemy,caster) && enemy.index !== ARCHER_INDEX && enemy.hp && inRoom(enemy,room))
    : undefined;
  if (caster?.kind === 'boss') enrageBoss(run,caster);
  const priority = bossType(caster) ? run.enemies.find(e=>e.hp && inRoom(e,room) && (e.kind==='egg'||e.kind==='mirror'))
    : caster?.hasCast ? caster : firstMinion;
  const range = combatClass(run).range;
  const ranged = range && !gettingTonic ? rangedEngagement(run,room,range,priority) : null;
  if (!spinning && !gettingTonic && !hero.approach && !hero.reposition && !ranged && nearby.length) fightMelee(run,nearby,dt,random,priority);
  if (run.phase === 'skill') return run;
  enemyStrikes(run,attackers,dt,random);
  if (run.phase !== 'running') return run;
  const tookDamage = run.hp + run.defense < protectionBeforeCombat;
  // Stop the last tenth of a second of the entry walk for a ready shot.
  // Keep both feet inside, after pursuit starts. Never acquire a new hallway target.
  const entryShot = hero.approach && room && ranged?.target && run.cooldown<=0 &&
    inRoom(ranged.target,room) && wallDistance(hero,room)>=1.5 && gap(hero,hero.approach)<=.48;
  if (ranged && (tookDamage || entryShot)) hero.approach = null;
  if(hero.readRoom>0 && (nearby.length || ranged?.target || run.arrows.length))hero.readRoom-=dt;
  if(!spinning && !gettingTonic)footwork(run,room,nearby,ranged,tookDamage);
  const rangedActed = !hero.approach && !(hero.stun>0) && ranged && actRanged(run,ranged,priority,room,dt,random);
  if (run.phase !== 'running') return run;
  if (caster?.kind === 'boss') bossCast(run,caster,room,dt,random);
  else raiseMinion(run,caster,room,dt,random);
  if (run.phase !== 'running') return run;
  shootArrows(run,room,dt,random);
  if(spinning || hero.stun>0)return run;
  if(!ranged && advanceReposition(hero,dt))return run;
  if (hero.approach) {
    const distance = gap(hero,hero.approach);
    moveToward(hero,hero.approach,dt * 4.8 * (1+(run.perks?.stride??0)/100),distance);
    if (distance <= dt * 4.8 * (1+(run.perks?.stride??0)/100)) hero.approach = null;
    return run;
  }
  if (!gettingTonic && (nearby.length || rangedActed)) return run;
  if (priority) {
    moveToward(hero,priority,dt * 4.8 * (1+(run.perks?.stride??0)/100));
    return run;
  }
  if (!run.goal) plan(run);
  if (!run.goal) return run;
  const {target,kind} = run.goal;
  const distance = gap(hero,target);
  if (kind === 'enemy' && inRoom(target,room)) {
    moveToward(hero,target,Math.min(dt * 4.8 * (1+(run.perks?.stride??0)/100),distance - CHASE_DISTANCE),distance);
  } else if (kind === 'chest' && distance < .48 && run.path.length <= 1) {
    if(target.opened){run.goal=null;run.path=[];return run;}
    if(target.mimic){
      target.mimic=false;
      helper(run,'mimic',target,18+run.floor,{raised:false,cooldown:.3});
      run.goal=null;run.path=[];run.message='Mimic ambush!';
      flash(run,target,'Mimic!','#ff9557');return run;
    }
    target.opened = true;
    run.loot++;
    run.mats++;
    run.ingredients ??={earned:{moonmint:0,emberroot:0},banked:{moonmint:0,emberroot:0}};
    run.ingredients.earned ??={moonmint:0,emberroot:0};
    run.ingredients.earned.moonmint=(run.ingredients.earned.moonmint??0)+1;
    if (run.floor%BOSS_INTERVAL===0) {
      run.ingredients.earned.emberroot=(run.ingredients.earned.emberroot??0)+1;
    }
    run.gold += ((target.reward === 'Gold cache' ? 18 : 5)+(run.perks?.chestGold ?? 0))*(run.perks?.fortune ? 2 : 1);
    if (run.perks?.fortune) gearCue(run,'fortune','Double chest gold',4);
    else if (run.perks?.chestGold) gearCue(run,'chestGold','+'+run.perks.chestGold+' gold',4);
    rollDropWithHaptics(run,'chest',random);
    let reward = target.reward;
    const hasTonic = reward === 'Tonic' || target.extraTonic;
    if (hasTonic) {
      healMercenary(run,mercenaryAuraRates(run.floor).recovery);
      const basePercent = 18 + Math.floor(random()*13);
      const percent = basePercent + (run.perks?.tonic ?? 0);
      const full = run.hp === run.maxHp;
      const rolled = Math.round(run.maxHp*percent/100);
      const amount = full ? Math.min(rolled,Math.max(0,run.maxHp*2-run.defense))
        : Math.min(run.maxHp-run.hp,hero.sick>0?Math.ceil(rolled/2):rolled);
      const unit = full ? 'shield' : 'HP';
      if (full && amount) grantShield(run,amount);
      else if(!full) run.hp += amount;
      const extra = amount - Math.round(run.maxHp*basePercent/100);
      if (extra > 0) gearCue(run,'tonic',`+${extra} extra ${unit}`,5);
      const tonic = full && !amount?'Tonic · Shield full':`Tonic ${percent}% · +${amount} ${unit}`;
      reward = reward === 'Tonic' ? tonic : `${reward} · ${tonic}`;
    }
    if (target.reward === 'Iron charm') run.power += 1;
    flash(run,target,reward,'#ffcf76');
    run.message = hasTonic ? `${reward} · +1 mat` : `Chest opened · ${reward} · +1 mat`;
    const potion=wildPotionAt(run.seed,run.floor,target);
    if (potion) {
      run.potionInventory ??={mend:0,ward:0,munchie:0};
      run.potionInventory[potion]=(run.potionInventory[potion]??0)+1;
      run.unsecuredPotions ??={};
      run.unsecuredPotions[potion]=(run.unsecuredPotions[potion]??0)+1;
      run.potionFind={id:potion,time:3};
      run.message='Rare find · '+POTION_RECIPES[potion].name;
      flash(run,target,'+'+POTION_RECIPES[potion].name,'#d4b7ff');
      emitHapticFeedback('loot');
    }
    run.goal = null;
    run.path = [];
  } else if (kind === 'puzzle' && distance < .48 && run.path.length <= 1) {
    beginPuzzle(run);
  } else if (kind === 'exit' && distance < .45 && run.path.length <= 1) {
    run.exitTime += dt;
    run.message = 'Floor clear · descending';
    if (run.exitTime >= .85) {
      const reward=claimPuzzleReward(run);
      const notice=reward ? 'Puzzle escaped · +'+reward.gold+' gold · +'+reward.mats+' mats' : null;
      if (!workshopType(run.floor)) {
        const next=descend(run);
        if(notice)next.message=notice;
        return next;
      }
      run.phase = 'shop';
      run.message = notice ?? 'Workshop open';
    }
  } else move(run,dt);
  return run;
}
