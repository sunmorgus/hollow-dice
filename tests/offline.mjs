import assert from 'node:assert/strict';
import {startRun,snapshot,restore,tick,simulateOffline} from '../dist/game.mjs';

const seed=901;
const initial=startRun(seed,'knight');
initial.autoRoll=true;
let expected=restore(JSON.parse(JSON.stringify(snapshot(initial))));
const resumed=restore(JSON.parse(JSON.stringify(snapshot(initial))));
for(let i=0;i<90;i++) expected=tick(expected,1/60);
const result=simulateOffline(resumed,1.01,1.5);
assert.equal(result.elapsed,1);
assert.deepEqual(snapshot(result.run),snapshot(expected));

const manual=restore(JSON.parse(JSON.stringify(snapshot(initial))));
manual.autoRoll=false;
const stopped=simulateOffline(manual,30,2);
assert.equal(stopped.elapsed,0);
assert.deepEqual(snapshot(stopped.run),snapshot(manual));

assert.equal(simulateOffline(resumed,0,1).elapsed,0);
assert.equal(simulateOffline(resumed,30,0).elapsed,0);
console.log('Offline simulation matches fixed-step gameplay and respects manual pauses');
