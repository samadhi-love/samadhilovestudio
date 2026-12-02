import test from 'node:test';import assert from 'node:assert/strict';import {readReply,restartingMessage,withTimeLimit} from '../app/read-reply';
const reply=(body:string,status=200)=>new Response(body,{status,headers:{'Content-Type':'text/plain'}});
test('good data comes back as data',async()=>{assert.deepEqual(await readReply(reply('{"tracks":[]}'),'x'),{tracks:[]});});
test('a web page instead of data gives a plain message, not "Unexpected token"',async()=>{await assert.rejects(readReply(reply('<!DOCTYPE html><h1>502</h1>',502),'Could not load.'),{message:restartingMessage});await assert.rejects(readReply(reply('<html>',200),'Could not load.'),{message:restartingMessage});});
test('the server own error message is kept',async()=>{await assert.rejects(readReply(reply('{"error":"Choose your saved recording."}',400),'x'),{message:'Choose your saved recording.'});});
test('a refusal without a message uses the fallback',async()=>{await assert.rejects(readReply(reply('{}',403),'The station could not update.'),{message:'The station could not update.'});});
test('the time limit cancels a hanging wait',async()=>{const signal=withTimeLimit(20);await new Promise(r=>setTimeout(r,60));assert.equal(signal.aborted,true);const c=new AbortController();const both=withTimeLimit(10_000,c.signal);c.abort();assert.equal(both.aborted,true);});
