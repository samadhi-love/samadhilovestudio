// Creative Director tests: the real route and Home box, with the sign-in, storage and AI provider stubbed (no real calls).
import {build} from "esbuild";
import {fileURLToPath} from "node:url";
import {mkdirSync,writeFileSync} from "node:fs";
import path from "node:path";
import {spawnSync} from "node:child_process";
const root=fileURLToPath(new URL("../",import.meta.url)),work=path.join(root,"work","director-tests");mkdirSync(work,{recursive:true});
const stub=path.join(work,"stubs.mjs");
writeFileSync(stub,`
const store=new Map();
export const __stub={signedIn:true,key:"test-key",sent:[],provider:async()=>new Response("no provider",{status:500}),
  reset(){store.clear();this.sent=[];this.signedIn=true;this.key="test-key";},
  count(){const v=[...store.values()][0];return v?JSON.parse(v).count:0;},
  setCount(n){store.set("helper-usage/owner-1/"+new Date().toISOString().slice(0,10)+".json",JSON.stringify({count:n}));}};
globalThis.fetch=async(url,init)=>String(url).startsWith("https://api.anthropic.com/")?__stub.provider(url,init):new Response("unexpected network call",{status:599});
export const privateWorkspace=async()=>__stub.signedIn?{id:"owner-1"}:null;
export const serverStorage={get ANTHROPIC_API_KEY(){return __stub.key;},BUCKET:{
  async get(k){const v=store.get(k);return v?{json:async()=>JSON.parse(v)}:null;},
  async put(k,v){store.set(k,String(v));}}};
export const privateHeaders={"cache-control":"no-store"};
export const readBoundedText=req=>req.text();
export const recoverableRoute=fn=>fn;
`);
const plugin={name:"director-stubs",setup(b){
  b.onResolve({filter:/^director-stubs$|studio-access$|server\/storage$|^\.\.\/store$|request-errors$/},a=>{
    if(a.path==="director-stubs"||a.importer.includes(`${path.sep}api${path.sep}studio${path.sep}director${path.sep}`)||a.importer.includes("/api/studio/director/"))return{path:stub};
    return undefined;});
}};
await build({entryPoints:[path.join(root,"tests/director.test.tsx")],bundle:true,jsx:"automatic",platform:"node",format:"esm",packages:"external",plugins:[plugin],outfile:path.join(work,"tests.mjs")});
const result=spawnSync(process.execPath,["--test",path.join(work,"tests.mjs")],{stdio:"inherit"});process.exitCode=result.status??1;
