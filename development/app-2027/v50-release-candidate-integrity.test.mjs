import assert from "node:assert/strict";
import {readFile,access} from "node:fs/promises";
import {resolve} from "node:path";
import {createHash} from "node:crypto";
const root=resolve(process.argv[2]||".");
const manifest=JSON.parse(await readFile(resolve(root,"development/app-2027/v50-release-candidate.json"),"utf8"));
assert.equal(manifest.release,"V50");assert.match(manifest.productionRollback,/^[a-f0-9]{40}$/);assert.match(manifest.releaseCandidate,/^[a-f0-9]{40}$/);assert.notEqual(manifest.productionRollback,manifest.releaseCandidate);
const files=manifest.reviewedFiles;assert.equal(files.length,56);assert.equal(new Set(files.map(f=>f.path)).size,56);
const changed=files.filter(f=>f.changed).map(f=>f.path).sort();
assert.deepEqual(changed,["about.html","billy-burton.html","bry-kelly.html","contact.html","fights.html","greig-sloan.html","home.html","index.html","kelly-mcsporran.html","manifest.json","merch.html","mr-wolfie.html","mrs-wolfie.html","pack.html","richard-davies.html","service-worker.js","socials.html","sponsors.html","sponsorship-apply.html","supporter-profile.html","updates.html","welcome-to-pack.html"]);
for(const f of files){
 assert.equal(f.changed,f.v49Blob!==f.v50Blob,f.path+" scope");
 const bytes=await readFile(resolve(root,f.path));const hash=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
 assert.equal(hash,f.v50Blob,f.path+" differs from reviewed V50 candidate");
}
const read=p=>readFile(resolve(root,p),"utf8"),worker=await read("service-worker.js"),index=await read("index.html"),welcome=await read("welcome-to-pack.html");
assert.match(worker,/team-wolfpack-v50-official2027/);
const shell=worker.match(/const APP_FILES\s*=\s*\[([\s\S]*?)\];/)?.[1];assert.ok(shell);
const paths=[...shell.matchAll(/"(\.\/[^"]*)"/g)].map(m=>m[1]);assert.ok(paths.includes("./index.html")&&paths.includes("./welcome-to-pack.html")&&paths.includes("./home.html"));
for(const p of paths){assert.doesNotMatch(p,/admin-|supporter-account\.html|supporter-profile\.html|member-badges\.html|sponsorship-apply\.html/);await access(resolve(root,p))}
assert.match(index,/href="manifest\.json"/);assert.match(welcome,/href="home\.html" class="guest"/);
assert.equal(files.find(f=>f.path==="icon-192.png").changed,false);
assert.equal(files.find(f=>f.path==="supporter-account.html").changed,false);
assert.equal(files.find(f=>f.path==="admin-login.html").changed,false);
console.log("PASS: V50 exact candidate hashes across 56 reviewed files, 22 approved runtime changes, 34 unchanged V49 files, public-only precache and preserved launch route, icon and account/admin runtime bytes. No deployment.");
