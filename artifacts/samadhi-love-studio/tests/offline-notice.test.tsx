import assert from 'node:assert/strict';import test from 'node:test';import React,{act} from 'react';import {JSDOM} from 'jsdom';
test('the offline banner appears when the connection drops and goes away when it returns',async()=>{const d=new JSDOM('<div id="root"></div>',{url:'https://studio.test'});let online=true;Object.defineProperty(d.window.navigator,'onLine',{get:()=>online});
 Object.defineProperty(globalThis,'navigator',{value:d.window.navigator,configurable:true});Object.assign(globalThis,{window:d.window,document:d.window.document,IS_REACT_ACT_ENVIRONMENT:true});
 const {OfflineNotice}=await import('../app/offline-notice');const {createRoot}=await import('react-dom/client');const root=createRoot(document.getElementById('root')!);
 try{await act(async()=>root.render(<OfflineNotice/>));assert.equal(document.querySelector('.offline-notice'),null);
  online=false;await act(async()=>{d.window.dispatchEvent(new d.window.Event('offline'));});assert.match(document.querySelector('.offline-notice')!.textContent!,/offline/);
  online=true;await act(async()=>{d.window.dispatchEvent(new d.window.Event('online'));});assert.equal(document.querySelector('.offline-notice'),null);
 }finally{await act(async()=>root.unmount());d.window.close();}});
