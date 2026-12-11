import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
const dir=resolve(process.argv[2]||".");
const read=n=>readFile(resolve(dir,n),"utf8");
const [profile,sponsors,apply,comparison,account]=await Promise.all(["mrs-wolfie.html","sponsors.html","sponsorship-apply.html","sponsorship-application.html","supporter-account.html"].map(read));
const section=profile.match(/<section class="wolfie-integration wolfie-partnerships"[\s\S]*?<\/section>/)?.[0];assert.ok(section);
const categories=["sponsorship-packages.html","supporter-packages.html","creator-packages.html","brand-partner-packages.html"];
assert.deepEqual([...section.matchAll(/<a href="([^"]+)"/g)].map(m=>m[1]),[...categories,"sponsorship-application.html","sponsors.html","supporter-account.html"]);
assert.match(section,/Packages are proposed and subject to agreement/);assert.match(section,/no online payment or submission/);assert.match(section,/A profile account is separate/);
assert.match(sponsors,/href="mrs-wolfie.html#wolfiePartnershipTitle"/);assert.match(profile,/id="wolfiePartnershipTitle"/);
const packages=[];
for(const page of categories){const html=await read(page);const ids=[...html.matchAll(/href="sponsorship-apply\.html\?package=([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,4);packages.push(...ids)}
assert.equal(new Set(packages).size,16);for(const id of packages)assert.ok(comparison.includes(id),id);
assert.match(apply,/const LIVE_SUBMISSIONS_ENABLED=false;/);assert.match(apply,/const SUBMISSION_URL='';/);assert.match(apply,/const ENABLED_PROGRAMMES=\[\]/);
assert.match(account,/MY WOLFPACK/);
assert.doesNotMatch(section,/<form|<script|<button/);
console.log("PASS: all four programme routes, sixteen existing package references, reciprocal profile link, account separation, and disabled online submissions.");
