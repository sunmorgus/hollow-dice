import assert from 'node:assert/strict';
import {createScreenLock} from '../dist/keep-awake.mjs';
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const changes=[];
const native=createScreenLock(value=>changes.push(value));
for (const state of [false,true,true,false,false,true,false]) native(state);
assert.deepEqual(changes,[true,false,true,false]);
let requests=0, releases=0, grant, drop;
const web=createScreenLock(null,{request(type){
  assert.equal(type,'screen');
  requests++;
  return new Promise(resolve=>{ grant=()=>resolve({
    addEventListener(_,cb){drop=cb;},
    async release(){releases++;}
  }); });
}});
web(true); web(true); web(false); grant(); await tick();
assert.deepEqual([requests,releases],[1,1]);
web(true); grant(); await tick(); web(true,true);
assert.equal(requests,2);
drop(); web(true,true); grant(); await tick(); web(false);
assert.deepEqual([requests,releases],[3,2]);
const denied=createScreenLock(null,{async request(){throw Error('denied');}});
denied(true); await tick(); denied(false);
console.log('Screen lock transitions, delayed requests, release, retry and denial passed.');
