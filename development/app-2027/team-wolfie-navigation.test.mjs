import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
const root=resolve(process.argv[2]||".");
const [home,pack,profile]=await Promise.all(["home.html","pack.html","mrs-wolfie.html"].map(n=>readFile(resolve(root,n),"utf8")));
const app="https://officialteamwolfpackapp.github.io/Mrs-Wolfie/index.html";
function section(html,id){const s=[...html.matchAll(/<section\b[^>]*>[\s\S]*?<\/section>/g)].map(m=>m[0]).find(s=>s.includes('aria-labelledby="'+id+'"'));assert.ok(s,id);return s}
function links(s){return [...s.matchAll(/<a href="([^"]+)"/g)].map(m=>m[1])}
const quick=section(home,"homeQuickAccessTitle"),team=section(pack,"teamWolfieHubTitle"),fighter=section(profile,"wolfieProfileHubTitle");
assert.ok(links(quick).includes("mrs-wolfie.html"));
assert.deepEqual(links(team),["mrs-wolfie.html",app]);
assert.deepEqual(links(fighter),["#wolfieUpcomingTitle","#wolfieHistoryTitle","pack.html","sponsors.html",app]);
for(const id of ["wolfieUpcomingTitle","wolfieHistoryTitle"])assert.equal([...profile.matchAll(new RegExp('id="'+id+'"','g'))].length,1);
for(const s of [quick,team,fighter])assert.match(s,/target="_blank" rel="noopener noreferrer"/);
assert.match(profile,/id="firebaseUpcomingFights"/);assert.match(profile,/id="firebasePastFights"/);
assert.match(pack,/href="greig-sloan.html"/);
for(const html of [pack,profile]){assert.match(html,/min-height:44px/);assert.match(html,/\.wolfie-integration-links a:focus-visible/)}
console.log("PASS: Team Wolfie navigation, internal anchors, safe external links, existing fight containers and accessible control styles (static).");
