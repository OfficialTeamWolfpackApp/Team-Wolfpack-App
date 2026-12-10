import assert from "node:assert/strict";
import {renewalRequest,renewalChoices} from "./staging-renewal-editor.mjs";
import {makeRenewalService} from "./renewal-service.mjs";
const term={termId:"one",agreementId:"WP27-one",packageId:"2027-pack-member",status:"signed",end:"2027-12-31"};let record;
const source={schemaVersion:2027,agreementId:term.agreementId,name:"Synthetic",programme:"personal",packageId:term.packageId,status:"signed",terms:{end:term.end}};
const s=makeRenewalService({verifyAdministrator:async c=>c==="admin"?"admin":null,readAgreement:async()=>source,readRenewal:async()=>record,transactRenewal:async(_,f)=>{const v=f(record);if(!v)return {committed:false};record=v;return {committed:true,value:v}},clock:()=>Date.parse("2027-12-10T12:00:00Z")});
const input={confirmed:true,reason:"Synthetic review",terms:{packageId:"2027-loyal-supporter",cash:"25.00",kind:"0",start:"2028-01-01",end:"2028-12-31",benefits:"Reviewed benefits"}};
const preview=()=>s.preview("admin",{applicationId:"one"});
async function doAction(action,extra={}){const req=renewalRequest(term,await preview(),action,{...input,...extra});return s[req.route.endsWith("create")?"create":"update"]("admin",req.body)}
await doAction("create");await doAction("offer");await assert.rejects(doAction("accept"),/ACCEPTANCE_REQUIRED/);await doAction("accept",{accepted:true,acceptanceReference:"SYN-CONSENT"});await doAction("approve");assert.equal(record.status,"approved_pending_activation");assert.equal(record.terms.cashPence,2500);assert.deepEqual(renewalChoices(term,await preview()),[]);assert.equal(source.packageId,"2027-pack-member");assert.equal(Object.keys(record.history).length,4);
console.log("PASS: renewal UI request contract, annual dates, package change, manual acceptance and audited approval through actual service. No network.");
