import {build} from "esbuild";
import {mkdirSync} from "node:fs";
import {spawnSync} from "node:child_process";
mkdirSync("work/song-video-tests",{recursive:true});
await build({entryPoints:["tests/song-video.test.tsx"],bundle:true,jsx:"automatic",platform:"node",format:"esm",packages:"external",outfile:"work/song-video-tests/song-video.mjs"});
const result=spawnSync(process.execPath,["--test","work/song-video-tests/song-video.mjs"],{stdio:"inherit"});
process.exitCode=result.status??1;
