import test from 'node:test';import assert from 'node:assert/strict';import {JSDOM} from 'jsdom';
test('volume is remembered, bad values fall back, blocked storage is safe',async()=>{const d=new JSDOM('',{url:'https://studio.test'});Object.assign(globalThis,{window:d.window});const{readSavedVolume,saveVolume}=await import('../app/saved-volume');
 assert.equal(readSavedVolume('v',.8),.8);saveVolume('v',.35);assert.equal(readSavedVolume('v',.8),.35);
 d.window.localStorage.setItem('v','7');assert.equal(readSavedVolume('v',.8),.8);d.window.localStorage.setItem('v','loud');assert.equal(readSavedVolume('v',.8),.8);
 Object.defineProperty(d.window,'localStorage',{get(){throw new Error('blocked');}});assert.equal(readSavedVolume('v',.5),.5);assert.doesNotThrow(()=>saveVolume('v',.2));});
