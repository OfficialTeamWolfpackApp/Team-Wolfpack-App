import assert from "node:assert/strict";
import {makeRecognitionService} from "./recognition-service.mjs";
import {RECOGNITION} from "./recognition.mjs";
const records={},agreements={},ledger={schemaVersion:1,transactions:{}};
let now=Date.parse("2027-03-01T12:00:00Z");
const args={verifyAdministrator:async c=>c==="admin"?"admin":null,verifyPublicApp:async c=>c==="public",readAgreement:async id=>agreements[id],readLedger:async()=>ledger,readRecognition:async id=>structuredClone(records[id]),transactRecognition:async(id,fn)=>{const r=fn(structuredClone(records[id]));if(r===undefined)return {committed:false};records[id]=structuredClone(r);return {committed:true,value:r}},clock:()=>now};
const s=makeRecognitionService(args),bad=(p,code)=>assert.rejects(p,e=>e.code===code);
const input=id=>({applicationId:id,confirmEntitlement:true,entitlementReference:"SYN-review",publicConsent:false,reason:"Synthetic entitlement approved"});
for(const [i,p] of RECOGNITION.entries()){
 const id="package-"+i;agreements[id]={schemaVersion:2027,agreementId:"WP27-"+id,status:"signed",name:"Synthetic",programme:p.programme,packageId:p.packageId,terms:{start:"2027-01-01",end:"2027-12-31",cashPence:100,inKindPence:100}};
 ledger.transactions[id]={agreementId:"WP27-"+id,amountPence:100,status:"verified"};
 const r=await s.issue("admin",input(id));assert.equal(r.badgeId,p.badgeId);assert.equal(r.certificateReference,"WP27-CERT-"+id);assert.equal(await s.getPublic("public",{applicationId:id}),null);
}
await bad(s.issue("admin",input("package-0")),"ALREADY_ISSUED");
await bad(s.issue("member",input("package-0")),"UNAUTHORIZED");
await bad(s.getPrivate("member",{applicationId:"package-0"}),"UNAUTHORIZED");
await bad(s.getPublic("invalid",{applicationId:"package-0"}),"UNAUTHORIZED");
const id="package-0",update={applicationId:id,expectedRevision:1,action:"consent",reason:"Approved public name",publicConsent:true,displayName:"Synthetic public",consentReference:"SYN-consent"};
await s.update("admin",update);
assert.deepEqual(await s.getPublic("public",{applicationId:id}),{displayName:"Synthetic public",badgeId:RECOGNITION[0].badgeId,packageName:RECOGNITION[0].name,programme:"business",validFrom:"2027-01-01",validUntil:"2027-12-31"});
await bad(s.update("admin",update),"REVISION_CONFLICT");
ledger.transactions[id].amountPence=0;assert.equal(await s.getPublic("public",{applicationId:id}),null);ledger.transactions[id].amountPence=100;
now=Date.parse("2028-01-01T12:00:00Z");assert.equal(await s.getPublic("public",{applicationId:id}),null);now=Date.parse("2027-03-01T12:00:00Z");
agreements[id].status="ended";assert.equal(await s.getPublic("public",{applicationId:id}),null);agreements[id].status="signed";
await s.update("admin",{applicationId:id,expectedRevision:2,action:"consent",reason:"Withdrawn",publicConsent:false});assert.equal(await s.getPublic("public",{applicationId:id}),null);
await s.update("admin",{applicationId:id,expectedRevision:3,action:"revoke",reason:"Revoked"});assert.equal((await s.getPrivate("admin",{applicationId:id})).status,"revoked");
await bad(s.update("admin",{...update,expectedRevision:4}),"INVALID_TRANSITION");
assert.equal(Object.keys(records[id].history).length,4);
agreements.fresh={...agreements[id],agreementId:"WP27-fresh"};await bad(s.issue("admin",input("fresh")),"CASH_NOT_SETTLED");
await bad(s.issue("admin",{...input("fresh"),confirmEntitlement:false}),"CONFIRMATION_REQUIRED");
// Simulate a refund after the initial read, before the recognition write callback.
const raceId="race";agreements[raceId]={...agreements[id],agreementId:"WP27-"+raceId};
ledger.transactions[raceId]={agreementId:"WP27-"+raceId,amountPence:100,status:"verified"};
const race=makeRecognitionService({...args,transactRecognition:async (id,fn)=>{
 ledger.transactions[id].amountPence=0;
 const value=fn(undefined,{agreement:structuredClone(agreements[id]),ledger:structuredClone(ledger)});
 assert.equal(value,undefined);return {committed:false};
}});
await bad(race.issue("admin",input(raceId)),"CASH_NOT_SETTLED");
assert.equal(records[raceId],undefined);
console.log("PASS: refund between eligibility check and transaction blocks certificate issuance.");
console.log("PASS: all 16 package awards, certificate uniqueness, signed/date/cash entitlement, private access, consent, expiry, withdrawal, revocation and audit.");
