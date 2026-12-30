import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PACKAGES,PROGRAMMES} from '../development/partnership-2027/ledger.mjs';
import {AGREEMENT_CATALOGUE as C,getAgreementTemplate} from '../development/partnership-2027/agreement-catalogue.mjs';
const html=readFileSync(new URL('../admin-partnership-ledger.html',import.meta.url),'utf8');
const original=JSON.parse(html.match(/const templates=(\{[\s\S]*?\n\})\s*;/)[1]);
const checks=[
 ['16 exact package identifiers',()=>assert.deepEqual(Object.keys(C).sort(),Object.keys(PACKAGES).sort())],
 ['four programmes with four packages each',()=>{for(const p of Object.keys(PROGRAMMES))assert.equal(Object.values(C).filter(e=>e.programme===p).length,4)}],
 ['package names and programmes match',()=>{for(const [id,e] of Object.entries(C)){assert.equal(e.packageId,id);assert.equal(e.packageName,PACKAGES[id].name);assert.equal(e.programme,PACKAGES[id].type)}}],
 ['all benefits match existing catalogue exactly',()=>{for(const [id,e] of Object.entries(C))assert.deepEqual(e.benefits,original[id]);assert.equal(Object.values(C).reduce((n,e)=>n+e.benefits.length,0),98)}],
 ['unique stable template references',()=>{const codes={business:'BUS',personal:'IND',creator:'CRE',brand:'BRP'},counts={};assert.equal(new Set(Object.values(C).map(e=>e.templateRef)).size,16);for(const [id,p] of Object.entries(PACKAGES)){counts[p.type]=(counts[p.type]||0)+1;assert.equal(C[id].templateRef,'TWPK-'+codes[p.type]+'-'+String(counts[p.type]).padStart(3,'0'))}}],
 ['draft only, version 1.0',()=>{for(const e of Object.values(C)){assert.equal(e.status,'draft');assert.equal(e.version,'1.0')}}],
 ['immutable catalogue and entries',()=>{assert(Object.isFrozen(C));for(const e of Object.values(C)){assert(Object.isFrozen(e));assert(Object.isFrozen(e.benefits));assert.throws(()=>e.benefits.push('unexpected'),TypeError)}}],
 ['lookup and unknown package rejection',()=>{for(const id of Object.keys(C))assert.equal(getAgreementTemplate(id),C[id]);for(const id of ['unknown','__proto__','constructor',''])assert.throws(()=>getAgreementTemplate(id))}]
];
for(const [name,fn] of checks){fn();console.log('PASS: '+name)}
console.log(checks.length+' checks passed');
