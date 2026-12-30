import assert from 'node:assert/strict';
import {AGREEMENT_CATALOGUE as C} from '../development/partnership-2027/agreement-catalogue.mjs';
import {buildAgreementDraft as build,getDocumentTemplate as get} from '../development/partnership-2027/agreement-model.mjs';
const fixture=(packageId='2027-elite-brand-partner')=>({packageId,agreementRef:'TWPK-TEST-001',revision:1,duration:{type:'ongoing',start:'2026-09-23',review:'2027-09-23'},particulars:Object.fromEntries(get(packageId).requiredParticulars.filter(k=>!['duration','benefitSchedule'].includes(k)).map(k=>[k,'Synthetic test particulars'])),benefits:[{index:0,schedule:'Agreed test schedule'}]});
const reject=(change)=>assert.throws(()=>build({...fixture(),...change}));
const checks=[
['all 16 packages build',()=>{for(const id of Object.keys(C)){const d=build(fixture(id));assert.equal(d.packageId,id);assert.equal(d.templateRef,C[id].templateRef);assert.deepEqual(d.clauses,get(id).clauses)}}],
['reference and revision',()=>{assert.equal(build(fixture()).documentRef,'TWPK-TEST-001-D001');assert.equal(build({...fixture(),revision:2}).documentRef,'TWPK-TEST-001-D002')}],
['draft only even with injected status',()=>{const d=build({...fixture(),status:'signed',signatureEligible:true});assert.equal(d.status,'draft');assert.equal(d.signatureEligible,false);assert.equal(d.particularsComplete,true)}],
['ongoing no expiry',()=>assert.equal(build(fixture()).duration.end,'')],
['fixed term',()=>assert.equal(build({...fixture(),duration:{type:'fixed',start:'2027-01-01',end:'2027-12-31'}}).duration.end,'2027-12-31')],
['optional review',()=>assert.equal(build({...fixture(),duration:{type:'ongoing',start:'2027-01-01'}}).duration.review,'')],
['unknown packages',()=>{for(const id of ['unknown','__proto__','constructor',''])reject({packageId:id})}],
['invalid references and revisions',()=>{for(const agreementRef of ['','bad ref','../x'])reject({agreementRef});for(const revision of [0,-1,1.5,NaN,1000000,'1'])reject({revision})}],
['invalid calendar dates',()=>{for(const start of ['2027-02-29','2027-04-31','2027-13-01','2027-1-1'])reject({duration:{type:'ongoing',start}})}],
['invalid term boundaries',()=>{for(const duration of [{type:'fixed',start:'2027-02-01',end:'2027-01-01'},{type:'ongoing',start:'2027-01-01',end:'2027-12-31'},{type:'fixed',start:'2027-01-01',end:'2027-12-31',review:'2028-01-01'},{type:'ongoing',start:'2027-01-01',review:'2026-12-31'},{type:'unknown',start:'2027-01-01'}])reject({duration})}],
['benefit selection validation',()=>{for(const benefits of [[{index:0},{index:0}],[{index:-1}],[{index:99}],[{index:0.5}],[{index:'0'}],null])reject({benefits})}],
['canonical benefit titles',()=>{const d=build({...fixture(),benefits:[{index:0,title:'Injected title',schedule:'Test'}]});assert.equal(d.benefits[0].title,C[d.packageId].benefits[0])}],
['missing particulars flagged',()=>{const d=build({...fixture(),particulars:{},benefits:[]});assert.equal(d.particularsComplete,false);assert(d.missingParticulars.includes('legalParties'));assert(d.missingParticulars.includes('benefitSchedule'))}],
['missing schedule flagged',()=>assert(build({...fixture(),benefits:[{index:0}]}).missingParticulars.includes('benefitSchedule'))],
['unknown and invalid particulars rejected',()=>{for(const particulars of [{unexpected:'x'},{duration:'x'},{legalParties:42},{legalParties:'x'.repeat(4001)},JSON.parse('{"__proto__":"x"}')])reject({particulars})}],
['immutable independent snapshots',()=>{const f=fixture(),d=build(f);f.benefits[0].schedule='Changed';assert.equal(d.benefits[0].schedule,'Agreed test schedule');for(const v of [d,d.duration,d.particulars,d.benefits,d.benefits[0],d.clauses,d.clauses[0],d.missingParticulars])assert(Object.isFrozen(v));assert.throws(()=>{d.status='signed'},TypeError)}]
];
for(const [name,fn] of checks){fn();console.log('PASS: '+name)}
console.log(checks.length+' checks passed');
