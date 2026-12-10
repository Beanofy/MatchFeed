import assert from 'node:assert/strict';
import {formats,settings,start,score} from './engine.mjs';
import {database} from './local.mjs';
import worker from './dist/server/index.js';
const DB=database(':memory:');
async function call(path,p,key=''){const r=await worker.fetch(new Request('https://match.test/api/'+path,{method:p?'POST':'GET',headers:{Authorization:'Bearer '+key},body:p?JSON.stringify(p):undefined}),{DB});return [r.status,await r.json()]}
const [,room]=await call('create',{name:'Test Cup',format:'League'});
for(let i=0;i<2;i++)assert.equal((await call(room.id,{op:'join',rev:i,team:'Club '+i,player:'Friend '+i}))[0],200);
assert.equal((await call(room.id,{op:'start',rev:2}))[0],403);
assert.equal((await call(room.id,{op:'start',rev:2},room.key))[0],200);
assert.equal((await call(room.id,{op:'score',rev:3,id:1,score:[2,0]},room.key))[0],200);
assert.equal((await call(room.id))[1].champion,1);
assert.equal((await call(room.id,{op:'score',rev:4,id:1,score:[0,2]},room.key))[1].champion,2);
for(const format of formats){for(const n of [4,8,12,16,36]){
 const t={teams:Array.from({length:n},(_,i)=>({id:i+1}))};settings(t,{format,name:'Test',groups:2,qualify:2});start(t);
 while(!t.champion){const m=t.matches.find(x=>!x.score);assert.ok(m);score(t,{id:m.id,score:[2,0],winner:m.a})}
 assert.ok(t.teams.some(x=>x.id===t.champion))
}}
console.log('Guest registration, permissions, shared results, corrections and six tournament formats passed.');
