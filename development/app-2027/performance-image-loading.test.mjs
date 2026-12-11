import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
const root=resolve(process.argv[2]||".");
const heroes={"home.html":"team-wolfpack-banner-new.png","pack.html":"pack-banner.jpeg","mrs-wolfie.html":"mrs-wolfie-banner.png","sponsors.html":"sponsors-banner.png","fights.html":"fights-banner.png","merch.html":"merch-banner.png","gallery.html":"gallery/gallery-banner.png.png?v=3"};
const sources={};
for(const [page,src] of Object.entries(heroes)){
 const html=sources[page]=await readFile(resolve(root,page),"utf8");
 const tags=[...html.matchAll(/<img\b[^>]*>/gi)].map(m=>m[0]);
 const critical=tags.filter(t=>t.includes('fetchpriority="high"'));assert.equal(critical.length,1,page);
 assert.ok(critical[0].includes('src="'+src+'"'),page);assert.match(critical[0],/loading="eager"/);assert.match(critical[0],/decoding="async"/);
 assert.ok(tags.find(t=>t.includes('class="app-bar-logo"')&&t.includes('decoding="async"')));
}
const roster=[...sources["pack.html"].matchAll(/<img\b[^>]*class="member-photo"[^>]*>/gi)].map(m=>m[0]);
assert.equal(roster.length,7);assert.equal(roster.filter(t=>t.includes('loading="lazy"')).length,5);assert.ok(roster.every(t=>t.includes('decoding="async"')));
for(const src of ["luke-morgan-electrical-transparent.png","king-clothing-transparent.png"]){const tag=[...sources["sponsors.html"].matchAll(/<img\b[^>]*>/gi)].map(m=>m[0]).find(t=>t.includes('src="'+src+'"'));assert.match(tag,/loading="lazy"/);assert.match(tag,/decoding="async"/)}
assert.match(sources["home.html"],/id="nextFightImage"[\s\S]*?decoding="async"/);
assert.match(sources["fights.html"],/loading="eager"\s+onerror=/);
assert.match(sources["gallery.html"],/loading="lazy" decoding="async"/);
console.log("PASS: seven eager high-priority hero banners, five lower roster photos and two sponsor logos deferred, async decoding and existing fight/gallery loading behavior preserved.");
