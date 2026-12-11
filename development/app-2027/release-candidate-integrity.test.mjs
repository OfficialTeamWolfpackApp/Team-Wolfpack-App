import assert from "node:assert/strict";
import {readFile,access} from "node:fs/promises";
import {resolve} from "node:path";
import {createHash} from "node:crypto";
const root=resolve(process.argv[2]||".");
const manifest=JSON.parse(await readFile(resolve(root,"development/app-2027/v49-release-candidate.json"),"utf8"));
assert.equal(manifest.release,"V49");assert.match(manifest.productionRollback,/^[a-f0-9]{40}$/);
assert.match(manifest.releaseCandidate,/^[a-f0-9]{40}$/);assert.notEqual(manifest.productionRollback,manifest.releaseCandidate);
const files=manifest.reviewedFiles;assert.equal(files.length,55);assert.equal(new Set(files.map(f=>f.path)).size,55);
const changed=files.filter(f=>f.changed).map(f=>f.path).sort();
assert.deepEqual(changed,["admin-login.html","icon-192.png","index.html","service-worker.js","sponsorship-apply.html","supporter-account.html","welcome-to-pack.html"]);
for(const f of files){
 assert.equal(f.changed,f.v48Blob!==f.v49Blob,f.path+" release manifest");
 const content=await readFile(resolve(root,f.path));
 const hash=createHash("sha1").update("blob "+content.length+"\0").update(content).digest("hex");
 assert.equal(hash,f.v49Blob,f.path+" differs from approved candidate bytes");
}
const read=p=>readFile(resolve(root,p),"utf8"),worker=await read("service-worker.js"),index=await read("index.html"),welcome=await read("welcome-to-pack.html");
assert.match(worker,/team-wolfpack-v49-integration2027/);
const shell=worker.match(/const APP_FILES\s*=\s*\[([\s\S]*?)\];/)?.[1];assert.ok(shell);
const paths=[...shell.matchAll(/"(\.\/[^"]*)"/g)].map(m=>m[1]);assert.ok(paths.includes("./index.html")&&paths.includes("./welcome-to-pack.html")&&paths.includes("./home.html"));
for(const p of paths){assert.doesNotMatch(p,/admin-|supporter-account\.html|supporter-profile\.html|member-badges\.html|sponsorship-apply\.html/);await access(resolve(root,p))}
assert.match(index,/href="manifest\.json"/);assert.match(index,/window\.location\.assign\("welcome-to-pack\.html"\)/);assert.match(welcome,/href="home\.html" class="guest"/);
console.log("PASS: exact candidate Git blob hashes across 55 files, seven-file release scope, 48 unchanged V48 files, start route and public-only precache dependencies; no deployment.");
