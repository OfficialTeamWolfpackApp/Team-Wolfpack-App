// Local adapter smoke test: dependency stubs only, never Firebase or external I/O.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {createRequire} from "node:module";
const here=path.dirname(fileURLToPath(import.meta.url)),tmp=await fs.mkdtemp(path.join(os.tmpdir(),"wolfpack-adapter-"));
const previous={...process.env};
try{
 for(const n of ["firebase-submission-candidate.mjs","submission-handler.mjs","application-validation.mjs","staging-guard.mjs"])await fs.copyFile(path.join(here,n),path.join(tmp,n));
 const mod=async(name,files)=>{const dir=path.join(tmp,"node_modules",name);await fs.mkdir(path.join(dir,"v2"),{recursive:true});await fs.writeFile(path.join(dir,"package.json"),JSON.stringify({name,type:"module",exports:Object.fromEntries(Object.keys(files).map(x=>["./"+x.replace(/\.js$/,""),"./"+x]))}));for(const [n,c] of Object.entries(files))await fs.writeFile(path.join(dir,n),c)};
 await mod("firebase-functions",{"v2/https.js":"export const onRequest=(options,handler)=>({options,handler});","params.js":"export const defineSecret=()=>({value:()=> 'test-secret-only-for-local-mock-123456'});"});
 await mod("firebase-admin",{"app.js":"export const getApps=()=>[];export const initializeApp=()=>({});","app-check.js":"export const getAppCheck=()=>({verifyToken:async token=>{if(token!=='valid')throw Error('invalid');return {appId:'test-app'}}});","database.js":"let current=null;export const ServerValue={TIMESTAMP:{'.sv':'timestamp'}};export const getDatabaseWithUrl=(url)=>{if(url!=='https://demo-wolfpack-2027-default-rtdb.firebaseio.com')throw Error('unsafe mock database');return {ref:p=>({transaction:async fn=>{const next=fn(current);if(next===undefined)return {committed:false};current=next;return {committed:true}},push:async value=>{if(p!=='sponsorshipApplications'||value.status!=='new'||!value.createdAt)throw Error('invalid record')}})}};"});
 const require=createRequire(path.join(tmp,"index.js"));
 const {submitPartnershipApplication2027}=require("./firebase-submission-candidate.mjs");
 assert.equal(submitPartnershipApplication2027.options.region,"europe-west1");
 const run=async({token="valid",origin="http://localhost:8080",body}={})=>{let code,json;const res={set(){return this},status(n){code=n;return this},json(v){json=v;return this},end(){return this}};const good={programme:"business",packageId:"2027-bronze",proposedAmountPence:7500,contactConsent:true,fullName:"Synthetic Applicant",location:"Test",email:"test@example.test",bio:"Test",businessName:"Test company",businessSector:"Test sector"};await submitPartnershipApplication2027.handler({method:"POST",get:header=>({"Origin":origin,"Content-Type":"application/json","X-Firebase-AppCheck":token}[header]||""),rawBody:Buffer.from(JSON.stringify(body||good)),body:body||good},res);return {code,json}};
 process.env.PARTNERSHIP_SUBMISSIONS_ENABLED="false";assert.equal((await run()).code,503);
 Object.assign(process.env,{PARTNERSHIP_SUBMISSIONS_ENABLED:"true",GCLOUD_PROJECT:"demo-wolfpack-2027",GOOGLE_CLOUD_PROJECT:"demo-wolfpack-2027",PARTNERSHIP_EXPECTED_PROJECT_ID:"demo-wolfpack-2027",FUNCTIONS_EMULATOR:"true",FIREBASE_DATABASE_EMULATOR_HOST:"127.0.0.1:9000",PARTNERSHIP_DATABASE_URL:"https://demo-wolfpack-2027-default-rtdb.firebaseio.com",PARTNERSHIP_EXPECTED_APP_ID:"test-app",PARTNERSHIP_ALLOWED_ORIGINS:"http://localhost:8080"});
 assert.equal((await run({origin:"https://wrong.example.test"})).code,403);
 assert.equal((await run({token:"invalid"})).code,401);
 for(let i=0;i<3;i++)assert.equal((await run()).code,201);
 assert.equal((await run()).code,429);
 process.env.PARTNERSHIP_DATABASE_URL="https://team-wolfpack-app-default-rtdb.europe-west1.firebasedatabase.app";assert.equal((await run()).code,503);
 console.log("9 local adapter integration assertions passed (mock SDK; zero live calls).");
}finally{for(const k of Object.keys(process.env))if(!(k in previous))delete process.env[k];Object.assign(process.env,previous);await fs.rm(tmp,{recursive:true,force:true})}
