import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import vm from "node:vm";
const root=resolve(process.argv[2]||".");
const manifest=JSON.parse(await readFile(resolve(root,"development/app-2027/v47-responsive-assets.json"),"utf8"));
const pages=["home.html","pack.html","mrs-wolfie.html","sponsors.html","fights.html","merch.html","gallery.html"];
const originals=["team-wolfpack-banner-new.png","pack-banner.jpeg","mrs-wolfie-banner.png","sponsors-banner.png","fights-banner.png","merch-banner.png","gallery/gallery-banner.png.png?v=3"];
const sources=Object.fromEntries(await Promise.all(pages.map(async p=>[p,await readFile(resolve(root,p),"utf8")])));
for(let i=0;i<pages.length;i++){
 const pictures=[...sources[pages[i]].matchAll(/<picture\b[\s\S]*?<\/picture>/g)].map(m=>m[0]);
 const banner=pictures.find(p=>p.includes('src="'+originals[i]+'"'));
 assert.ok(banner,pages[i]);assert.match(banner,/type="image\/webp"/);assert.match(banner,/fetchpriority="high"/);assert.match(banner,/width="\d+" height="\d+"/);assert.match(banner,/sizes="100vw"/);
 if(i===1)assert.match(banner,/media="\(max-width: 768px\)"/);
}
assert.equal(manifest.length,16);
for(const item of manifest){
 const path="assets/optimized/v47/"+item.asset;
 assert.ok(Object.values(sources).some(html=>html.includes(path)),path);
 const data=await readFile(resolve(root,path));assert.equal(data.length,item.bytes);assert.equal(data.toString("ascii",0,4),"RIFF");assert.equal(data.toString("ascii",8,12),"WEBP");assert.ok(item.bytes<item.original_bytes);
}
const html=sources["mrs-wolfie.html"];
const start=html.indexOf("// Responsive derivatives are valid only"),end=html.indexOf("profileBanner.src = bannerPath;",start)+"profileBanner.src = bannerPath;".length;
assert.ok(start>=0&&end>start);
const optimizedSource={srcset:"default",removeAttribute(k){delete this[k]}};
const profileBanner={removeAttribute(k){delete this[k]}};
const ctx=vm.createContext({document:{getElementById:()=>optimizedSource},optimizedSource,profileBanner,bannerPath:"custom-banner.png"});
vm.runInContext('{'+html.slice(start,end)+'}',ctx);assert.equal(optimizedSource.srcset,undefined);assert.equal(profileBanner.src,"custom-banner.png");
ctx.bannerPath="mrs-wolfie-banner.png";vm.runInContext('{'+html.slice(start,end)+'}',ctx);assert.match(optimizedSource.srcset,/mrs-wolfie-banner-768.webp/);assert.equal(profileBanner.width,1983);assert.equal(profileBanner.src,"mrs-wolfie-banner.png");
console.log("PASS: seven responsive banners, original fallbacks, 16 verified WebP assets, intrinsic dimensions, and dynamic Mrs Wolfie banner override/reset.");
