import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {validateApplication} from "./application-validation.mjs";
import {PACKAGES} from "./ledger.mjs";
import {RECOGNITION} from "./recognition.mjs";
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(dir,"../..");
const read=p=>fs.readFile(path.join(root,p),"utf8");
const form=await read("sponsorship-apply.html"),admin=await read("admin-sponsorship-enquiries.html");
const options=JSON.parse(form.match(/const PACKAGE_OPTIONS=(\{[^\n]+\});/)[1]);
const adminCatalogue=JSON.parse(admin.match(/const draftCatalogue=(\{[^\n]+\});/)[1]);
const serverCatalogue=JSON.parse((await fs.readFile(path.join(dir,"application-validation.mjs"),"utf8")).match(/const CATALOGUE = (\{[\s\S]*?\n\});/)[1]);
assert.match(form,/const LIVE_SUBMISSIONS_ENABLED=false;/);assert.match(form,/const SUBMISSION_URL='';/);assert.match(form,/const ENABLED_PROGRAMMES=\[\];/);
const pages={business:"sponsorship-packages.html",personal:"supporter-packages.html",creator:"creator-packages.html",brand:"brand-partner-packages.html"};
const ids=[];
for(const [programme,page] of Object.entries(pages)){
 const html=await read(page);const links=[...html.matchAll(/href="sponsorship-apply\.html\?package=([^"]+)"/g)].map(x=>x[1]);
 assert.equal(options[programme].length,4);assert.deepEqual(links,options[programme].map(p=>p[0]));
 for(const [id,label,fixed,min,basis="annual contribution"] of options[programme]){
  ids.push(id);assert.deepEqual(adminCatalogue[id],serverCatalogue[id]);assert.deepEqual(serverCatalogue[id],{type:programme,fixedPence:fixed===null?null:fixed*100,minPence:min===null?null:min*100,basis});
  assert.equal(PACKAGES[id].type,programme);const recognition=RECOGNITION.find(r=>r.packageId===id);assert.equal(recognition.programme,programme);assert.equal(recognition.name,PACKAGES[id].name);
  const payload={programme,packageId:id,proposedAmountPence:min===null?null:min*100,contactConsent:true,fullName:"Synthetic Applicant",email:"synthetic@example.test",location:"Synthetic location",bio:"Synthetic enquiry",businessName:"Test business",businessSector:"Test sector",creatorName:"Test creator",portfolio:"Test channel",contributionType:"combined"};
  const valid=validateApplication(payload);assert.equal(valid.ok,true,id);assert.equal(valid.record.contributionBasis,basis);
  assert.equal(validateApplication({...payload,contactConsent:false}).ok,false);
  if(min!==null)assert.equal(validateApplication({...payload,proposedAmountPence:min*100-1}).ok,false);
 }
}
assert.equal(new Set(ids).size,16);for(const set of [Object.keys(adminCatalogue),Object.keys(serverCatalogue),Object.keys(PACKAGES),RECOGNITION.map(x=>x.packageId)])assert.deepEqual([...set].sort(),[...ids].sort());
console.log("PASS: all 16 package IDs, amounts, programmes, contribution bases, page links, backend, admin, ledger and recognition catalogues agree.");
console.log("PASS: all 16 form-shaped payloads accepted, consent/minimum checks enforced; public submission gate remains off.");
