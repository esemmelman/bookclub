import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const code = fs.readFileSync(new URL('./Code.gs',import.meta.url),'utf8');
const sent=[], states=[], store=new Map();
const ctx=vm.createContext({
  MailApp:{getRemainingDailyQuota:()=>10,sendEmail:msg=>sent.push(msg)},
  LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>store.get(k),setProperty:(k,v)=>store.set(k,v)})},
  Utilities:{base64EncodeWebSafe:x=>x,computeDigest:(_,x)=>x,DigestAlgorithm:{}}
});
vm.runInContext(code,ctx);
let id='one';
ctx.queue=({action})=>action==='pending'?[{id,email:'reader@example.invalid'}]:states.push(action);
ctx.sendConfirmations();
ctx.sendConfirmations();
id='two';
ctx.sendConfirmations();
assert.equal(sent.length,1);
assert.equal(sent[0].to,'reader@example.invalid');
assert.match(sent[0].body,/The Latecomer/);
assert.deepEqual(states,['sent','sent','duplicate']);
assert.ok(sent[0].body.includes('Our selection this month is'));
assert.ok(sent[0].body.includes('We look forward to you being part of the group!'));
