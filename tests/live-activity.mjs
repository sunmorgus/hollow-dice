import assert from 'node:assert/strict';
import {activitySync} from '../dist/live-activity.mjs';

let state = {floor:1,phase:'combat'}, visible = true, exists = false;
const calls = [];
const bridge = {
  async start() { calls.push('start'); exists=true; return {started:true}; },
  async update() { calls.push('update'); return {updated:exists}; },
  async end() { calls.push('end'); exists=false; }
};
const sync = activitySync(bridge, ()=>state, ()=>visible, ()=>{});
await sync();
await sync();
assert.deepEqual(calls,['start']);
exists=false;
state={...state,floor:2};
await sync();
assert.deepEqual(calls.splice(0),['start','update','start']);
state={...state,hp:3};
await sync();
assert.equal(calls.length,0);
visible=false;
exists=false;
await sync(true);
assert.deepEqual(calls.splice(0),['update']);
visible=true;
await sync(true);
assert.deepEqual(calls.splice(0),['start']);
await sync(true,true);
assert.deepEqual(calls.splice(0),['end','start']);
state=null;
await sync();
assert.deepEqual(calls.splice(0),['end']);

// Defeat during a pending start must clean up the newly created activity.
state={floor:1,phase:'combat'};
const pending=sync();
state=null;
await sync();
await pending;
assert.deepEqual(calls.splice(0),['start','end']);
assert.equal(exists,false);
await activitySync(null,()=>{throw Error('browser snapshot');},()=>true)();
console.log('Live Activity lifecycle checks passed');
