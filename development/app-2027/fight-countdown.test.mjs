import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import vm from "node:vm";
const dir=resolve(process.argv[2]||"."),source=await readFile(resolve(dir,"wolfpack-home-countdown.js"),"utf8"),home=await readFile(resolve(dir,"home.html"),"utf8");
let now=Date.parse("2027-03-27T12:00:00Z"),next=0;const timers=new Map(),elements=new Map();
class FixedDate extends Date{constructor(...args){super(...(args.length?args:[now]))}static now(){return now}}
const element=id=>{if(!elements.has(id))elements.set(id,{hidden:true,textContent:""});return elements.get(id)};
const window={},sandbox={window,document:{getElementById:element},Date:FixedDate,Intl,setInterval:fn=>{timers.set(++next,fn);return next},clearInterval:id=>timers.delete(id)};
vm.runInNewContext(source,sandbox,{timeout:1000});
const set=(date,status="UPCOMING",extra={})=>window.wolfpackSetCountdownFight({date,status,fighterName:"Mrs Wolfie",opponent:"Synthetic",...extra});
const box=element("wolfpackCountdown"),note=element("wolfpackCountdownNote"),units=()=>["Days","Hours","Minutes","Seconds"].map(k=>element("wolfpackCountdown"+k).textContent);
set("2027-03-28");assert.equal(box.hidden,false);assert.deepEqual(units(),["00","12","00","00"]);assert.equal(timers.size,1);
now=Date.parse("2027-03-28T00:00:00Z");[...timers.values()][0]();assert.deepEqual(units(),["00","00","00","00"]);assert.equal(timers.size,0);assert.match(note.textContent,/Fight date reached/);
set("2027-03-28");assert.equal(box.hidden,false);assert.equal(timers.size,0);
set("2027-03-27");assert.equal(box.hidden,true);
for(const date of ["TBA","2027-02-30","2027-04-10junk","2027-04-10T99:00:00Z"]) {set(date);assert.equal(box.hidden,true,date)}
set("2027-04-10","POSTPONED");assert.equal(box.hidden,true);
set("2027-04-10","UPCOMING",{dateTba:true});assert.equal(box.hidden,true);
now=Date.parse("2027-07-01T22:00:00Z");set("2027-07-02");assert.deepEqual(units(),["00","01","00","00"]);
now=Date.parse("2027-10-30T22:00:00Z");set("2027-10-31");assert.deepEqual(units(),["00","01","00","00"]);
now=Date.parse("2027-10-31T22:00:00Z");set("2027-11-01");assert.deepEqual(units(),["00","02","00","00"]);
const start=home.indexOf("function isPastHomeFightDate(f)"),end=home.indexOf("function updateHomepageFights()",start);assert.ok(start>=0&&end>start);
const result=vm.runInNewContext(home.slice(start,end)+"\n[isPastHomeFightDate({date:'2027-10-30'}),isPastHomeFightDate({date:'2027-10-31'}),isPastHomeFightDate({date:'TBA'}),isPastHomeFightDate({date:'2027-02-30'})]",{Date:FixedDate,Intl},{timeout:1000});
assert.deepEqual(Array.from(result),[true,false,false,false]);
console.log("PASS: UK midnight/DST, fight-day zero, past dates, postponed/TBA/invalid inputs, one timer and stale upcoming filtering. Synthetic clock; no Firebase.");
