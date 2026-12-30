import assert from 'node:assert/strict';
import {AGREEMENT_CATALOGUE as C} from '../development/partnership-2027/agreement-catalogue.mjs';
import {BUSINESS_AGREEMENTS as B} from '../development/partnership-2027/agreement-business.mjs';
import {PERSONAL_AGREEMENTS as P} from '../development/partnership-2027/agreement-personal.mjs';
import {CREATOR_AGREEMENTS as R} from '../development/partnership-2027/agreement-creator.mjs';
import {BRAND_AGREEMENTS as D} from '../development/partnership-2027/agreement-brand.mjs';
const A={...B,...P,...R,...D};
const checks=[
['exact coverage of 16 packages',()=>assert.deepEqual(Object.keys(A).sort(),Object.keys(C).sort())],
['four packages per programme',()=>{for(const [group,type] of [[B,'business'],[P,'personal'],[R,'creator'],[D,'brand']]){assert.equal(Object.keys(group).length,4);for(const e of Object.values(group))assert.equal(e.programme,type)}}],
['all 98 benefits unchanged',()=>{for(const [id,e] of Object.entries(A))assert.deepEqual(e.benefits,C[id].benefits);assert.equal(Object.values(A).reduce((n,e)=>n+e.benefits.length,0),98)}],
['catalogue metadata preserved',()=>{for(const [id,e] of Object.entries(A))for(const k of ['packageId','programme','packageName','templateRef','version','status'])assert.equal(e[k],C[id][k])}],
['draft only',()=>{for(const e of Object.values(A))assert.equal(e.status,'draft')}],
['unique titles and references',()=>{for(const k of ['title','templateRef'])assert.equal(new Set(Object.values(A).map(e=>e[k])).size,16)}],
['clauses complete and unique',()=>{for(const e of Object.values(A)){assert(e.clauses.length>=10);assert.equal(new Set(e.clauses.map(c=>c.id)).size,e.clauses.length);for(const c of e.clauses)assert(c.id&&c.text.trim().length>20);assert(e.clauses.some(c=>c.id==='package-specific'))}}],
['required particulars',()=>{for(const e of Object.values(A)){for(const k of ['legalParties','duration','contributionSchedule','benefitSchedule','governingLaw','signingRepresentatives'])assert(e.requiredParticulars.includes(k));assert.equal(new Set(e.requiredParticulars).size,e.requiredParticulars.length)}}],
['immutable templates',()=>{for(const g of [B,P,R,D]){assert(Object.isFrozen(g));for(const e of Object.values(g)){for(const v of [e,e.benefits,e.clauses,e.requiredParticulars,...e.clauses])assert(Object.isFrozen(v));assert.throws(()=>e.clauses.push({}),TypeError)}}}],
['business event and branding protections',()=>{for(const e of Object.values(B))for(const k of ['branding','disruption','termination','acceptance'])assert(e.clauses.some(c=>c.id===k))}],
['personal privacy and consumer protections',()=>{for(const e of Object.values(P))for(const k of ['recognition','consumer-rights','privacy'])assert(e.clauses.some(c=>c.id===k))}],
['creator content rights and permissions',()=>{for(const e of Object.values(R))for(const k of ['rights','permissions','access','disclosure'])assert(e.clauses.some(c=>c.id===k))}],
['brand variable support and existing relationship protections',()=>{for(const e of Object.values(D))for(const k of ['cash','in-kind','existing-relationship','acceptance'])assert(e.clauses.some(c=>c.id===k))}],
['elite package supports ongoing whole-team arrangements',()=>{const e=D['2027-elite-brand-partner'];assert.match(e.clauses.find(c=>c.id==='package-specific').text,/whole-team/);assert.match(e.clauses.find(c=>c.id==='duration').text,/no fixed expiry/);assert.match(e.clauses.find(c=>c.id==='existing-relationship').text,/does not itself alter/)}]
];
for(const [name,fn] of checks){fn();console.log('PASS: '+name)}
console.log(checks.length+' checks passed');
