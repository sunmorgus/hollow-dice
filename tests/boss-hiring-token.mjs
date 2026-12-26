import assert from 'node:assert/strict';
import {bossType} from '../dist/depths.mjs';
import {startRun,generate,tick,bossHiringTokenAt,awardBossHiringToken,BOSS_HIRING_TOKEN_CHANCE,BOSS_INTERVAL,snapshot,restore,leaveShop,mercenaryAction} from '../dist/game.mjs';
import {readProfile,finishRun,forfeitRun} from '../dist/armory.mjs';
import {reserveMercenaryFavors} from '../dist/mercenary.mjs';

const floor=BOSS_INTERVAL;
let hits=0,seed=0;
for(let n=0;n<20000;n++)if(bossHiringTokenAt(n,floor)){hits++;seed=n;}
assert.equal(BOSS_HIRING_TOKEN_CHANCE,.05);
assert(hits>850&&hits<1150);
const p=readProfile(),r={...startRun(seed,'amazon',p),...generate(seed,floor),floor};
const boss=r.enemies.find(e=>e.kind==='boss');
// Put a lethal projectile on the boss and let actual combat process it.
Object.assign(r.hero,{x:boss.x,y:boss.y,stepWait:99});
Object.assign(boss,{seated:false,hp:1,cooldown:99,begun:true,stage:bossType(boss).moves.length-1,open:99});
r.enemies=[boss];r.chests=[];r.cooldown=999;r.petSkill.cooldown=99;
r.shots.push({x:boss.x,y:boss.y,target:0,kind:'bow',hit:{damage:1000}});
let next=tick(r,1/60,()=>.5);
assert.equal(boss.hp,0);assert.equal(next.checkpoint.floor,floor);
assert.equal(next.mercenary.favors,1);assert(next.tokenFind);assert(next.gold>=20);assert(next.drops.length>0);
assert(!awardBossHiringToken(next));
let restored=restore(JSON.parse(JSON.stringify(snapshot(next))));
assert.equal(restored.mercenary.favors,1);assert(!awardBossHiringToken(restored));
forfeitRun(p,restored);assert.equal(p.mercenary.favors,1);
forfeitRun(p,restored);assert.equal(p.mercenary.favors,1);
const held={...startRun(seed,'knight',p),floor};reserveMercenaryFavors(p,held);assert.equal(p.mercenary.favors,0);assert(!awardBossHiringToken(held));
held.phase='lost';finishRun(p,held);assert.equal(p.mercenary.favors,1);
// A merc-enabled run can use a boss drop to cover a failed shop contract.
const q=readProfile({gold:100,mercenary:{enabled:true}});let active={...startRun(seed,'knight',q),floor};
reserveMercenaryFavors(q,active);assert(awardBossHiringToken(active));
active.phase='shop';active=leaveShop(active);mercenaryAction(active,'roll',()=>.999);mercenaryAction(active,'roll',()=>.999);
assert(active.mercenary.actor);assert.equal(active.mercenary.favors,0);
finishRun(q,active);assert.equal(q.mercenary.favors,0);
console.log('Boss token odds, actual boss kill, extra gear/gold, cap, reload, checkpoint refund and shop consumption passed.');
