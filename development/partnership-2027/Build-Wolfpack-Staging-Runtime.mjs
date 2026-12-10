// Local packaging only. Never invokes npm, Firebase CLI or any deployment command.
import {mkdir,readFile,writeFile,copyFile,mkdtemp} from "node:fs/promises";
import {join,dirname} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {spawnSync} from "node:child_process";
import assert from "node:assert/strict";
const here=dirname(fileURLToPath(import.meta.url));
const files=["staging-runtime-index.mjs","staging-runtime-config.mjs","staging-runtime-handler.mjs","staging-submission-adapter.mjs","submission-handler.mjs","application-validation.mjs","staging-guard.mjs","firebase-partnership-api.mjs","partnership-api.mjs","api-rate-limit.mjs","firebase-agreement-repository.mjs","agreement-service.mjs","firebase-applicant-tracking.mjs","applicant-tracking-service.mjs","firebase-financial-repository.mjs","financial-service.mjs","firebase-recognition-repository.mjs","recognition-service.mjs","firebase-renewal-repository.mjs","renewal-service.mjs","dashboard-service.mjs","application-review-service.mjs","supporter-history-service.mjs","account-service.mjs","profile-recognition-service.mjs","multi-term-service.mjs","ledger.mjs","recognition.mjs"];
const target=await mkdtemp(join(here,"phase14-staging-runtime-")),functions=join(target,"functions");
await mkdir(functions);
for(const name of files){await copyFile(join(here,name),join(functions,name));const result=spawnSync(process.execPath,["--check",join(functions,name)],{stdio:"inherit"});assert.equal(result.status,0,name)}
const dependencies={};
for(const name of ["firebase-admin","firebase-functions"]){
 const json=JSON.parse(await readFile(join(here,"..","node_modules",name,"package.json"),"utf8"));
 if(!/^\d+\.\d+\.\d+$/.test(json.version))throw Error("Expected installed stable dependency version");
 dependencies[name]=json.version;
}
await writeFile(join(functions,"package.json"),JSON.stringify({name:"team-wolfpack-2027-staging-runtime",private:true,type:"module",main:"staging-runtime-index.mjs",engines:{node:"22"},dependencies},null,2));
await writeFile(join(target,"firebase.json"),JSON.stringify({functions:[{source:"functions",codebase:"wolfpack-2027-staging",runtime:"nodejs22",ignore:["node_modules",".git","*.log",".env*"]}]},null,2));
await writeFile(join(target,"STAGING-ENV-EXAMPLE.txt"),"PARTNERSHIP_RUNTIME_ENABLED=false\nPARTNERSHIP_API_ENABLED=false\nPARTNERSHIP_PUBLIC_SUBMISSIONS_ENABLED=false\nPARTNERSHIP_EXPECTED_PROJECT_ID=team-wolfpack-2027-staging\nPARTNERSHIP_EXPECTED_APP_ID=1:201454842724:web:b88641ecf40f3cba3f4071\nPARTNERSHIP_DATABASE_URL=SET_REVIEWED_STAGING_DATABASE_URL\nPARTNERSHIP_ALLOWED_ORIGINS=https://team-wolfpack-2027-staging.web.app,https://team-wolfpack-2027-staging.firebaseapp.com\nPARTNERSHIP_ADMIN_UIDS=SET_REVIEWED_STAGING_TEST_ADMIN_UID\n");
await writeFile(join(target,"DO-NOT-DEPLOY.txt"),"Staging-only preparation. No deployment authorized. Gates disabled. No credentials, secret values, production configuration or rules. Node 22 and lockfile compatibility must be verified before deployment.\n");
const namespace=await import(pathToFileURL(join(functions,"staging-runtime-index.mjs")).href);
assert.deepEqual(Object.keys(namespace),["partnership2027Staging"]);
console.log("PASS: local isolated staging runtime package built; one export, Node 22 target, exact local dependency versions, disabled gates. No deploy.");
console.log("Candidate folder: "+target);
