// Isolated permission fixture only. This test never uses a production project.
import fs from "node:fs/promises";
import assert from "node:assert/strict";
import {initializeTestEnvironment,assertFails,assertSucceeds} from "@firebase/rules-unit-testing";
const projectId="demo-wolfpack-2027-rules";
if(process.env.FIREBASE_DATABASE_EMULATOR_HOST!=="127.0.0.1:19012"||[process.env.GCLOUD_PROJECT,process.env.GOOGLE_CLOUD_PROJECT].some(p=>p&&p!==projectId))throw Error("Refusing non-isolated emulator. Expected "+projectId+" on 127.0.0.1:19012.");
const rules=await fs.readFile(new URL("./rtdb-rules-fixture.json",import.meta.url),"utf8");
const env=await initializeTestEnvironment({projectId,database:{host:"127.0.0.1",port:19012,rules}});
const url="https://"+projectId+"-default-rtdb.firebaseio.com";
const db=c=>c.database(url);
try{
 await env.clearDatabase();
 await env.withSecurityRulesDisabled(async c=>{
  await db(c).ref("sponsorshipApplications/synthetic").set({status:"new",fullName:"Synthetic",createdAt:1,packageId:"2027-bronze"});
  await db(c).ref("sponsorshipApplicationLimits/fixture").set({expiresAt:1});
  await db(c).ref("partnership2027Private/agreements/fixture").set({status:"draft"});
  await db(c).ref("partnership2027PublicRecognition/fixture").set({status:"draft"});
 });
 const anon=db(env.unauthenticatedContext()),member=db(env.authenticatedContext("fixture-supporter-2027",{email_verified:true})),admin=db(env.authenticatedContext("fixture-admin-2027"));
 for(const c of [anon,member]){
  await assertFails(c.ref("sponsorshipApplications/synthetic").once("value"));
  await assertFails(c.ref("sponsorshipApplications/new").set({status:"new"}));
  await assertFails(c.ref("sponsorshipApplications/synthetic/status").set("approved"));
  await assertFails(c.ref("partnership2027Private/agreements/fixture").once("value"));
  await assertFails(c.ref("partnership2027PublicRecognition/fixture").once("value"));
 }
 const existing=await assertSucceeds(admin.ref("sponsorshipApplications/synthetic").once("value"));assert.equal(existing.val().status,"new");
 await assertFails(admin.ref("sponsorshipApplications/new").set({status:"new"}));
 await assertSucceeds(admin.ref("sponsorshipApplications/synthetic/status").set("approved"));
 await assertFails(admin.ref("sponsorshipApplications/synthetic/status").set("admin"));
 await assertFails(admin.ref("sponsorshipApplications/synthetic/fullName").set("Tampered"));
 await assertFails(admin.ref("sponsorshipApplicationLimits/fixture").once("value"));
 await assertFails(admin.ref("sponsorshipApplicationLimits/fixture").set({expiresAt:2}));
 await assertSucceeds(admin.ref("partnership2027Private/agreements/fixture").once("value"));
 await assertFails(admin.ref("partnership2027Private/agreements/fixture/status").set("signed"));
 await assertFails(admin.ref("partnership2027PublicRecognition/fixture").set({status:"issued"}));
 await assertFails(admin.ref("partnership2027PublicRecognition/fixture").once("value"));
 await assertSucceeds(admin.ref("sponsorshipApplications/synthetic").remove()); // legacy permission: synthetic emulator only
 console.log("All isolated rule assertions passed.");
}finally{await env.cleanup()}
