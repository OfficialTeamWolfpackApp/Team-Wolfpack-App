// DEMO REHEARSAL ONLY. Not a production backup or restore tool.
import {createHash,timingSafeEqual} from "node:crypto";
export const DEMO_PROJECT="demo-wolfpack-2027-rules";
export const SCOPED_PATHS=Object.freeze(["sponsorshipApplications","sponsorshipApplicationLimits","partnership2027Private","partnership2027PublicRecognition"]);
const fail=code=>{throw Object.assign(Error(code),{code})};
export function assertDemo(env,project){
 if(project!==DEMO_PROJECT||env.GCLOUD_PROJECT!==DEMO_PROJECT||env.GOOGLE_CLOUD_PROJECT!==DEMO_PROJECT||env.FIREBASE_DATABASE_EMULATOR_HOST!=="127.0.0.1:19012")fail("DEMO_ONLY");
}
function canonical(value){
 if(value===null||typeof value==="string"||typeof value==="boolean"||(typeof value==="number"&&Number.isFinite(value)))return JSON.stringify(value);
 if(Array.isArray(value))return "["+value.map(canonical).join(",")+"]";
 if(!value||typeof value!=="object"||Object.getPrototypeOf(value)!==Object.prototype)fail("INVALID_BACKUP");
 const keys=Object.keys(value).sort();
 if(keys.some(k=>["__proto__","constructor","prototype"].includes(k)))fail("INVALID_BACKUP");
 return "{"+keys.map(k=>JSON.stringify(k)+":"+canonical(value[k])).join(",")+"}";
}
const digest=o=>createHash("sha256").update(canonical(o)).digest("hex");
function scope(data){
 if(!data||typeof data!=="object"||Array.isArray(data)||Object.keys(data).length!==SCOPED_PATHS.length||SCOPED_PATHS.some(k=>!Object.hasOwn(data,k)))fail("INVALID_SCOPE");
 return data;
}
export function makeFixtureBackup(data,at){
 scope(data);if(!Number.isSafeInteger(at)||at<1)fail("INVALID_BACKUP");
 const payload={schemaVersion:1,project:DEMO_PROJECT,kind:"synthetic-recovery-fixture",createdAt:at,data};
 return {...payload,sha256:digest(payload)};
}
export function validateFixtureBackup(raw){
 if(!raw||typeof raw!=="object"||Array.isArray(raw)||Object.keys(raw).length!==6||raw.schemaVersion!==1||raw.project!==DEMO_PROJECT||raw.kind!=="synthetic-recovery-fixture"||!Number.isSafeInteger(raw.createdAt)||raw.createdAt<1||typeof raw.sha256!=="string"||!/^[a-f0-9]{64}$/.test(raw.sha256))fail("INVALID_BACKUP");
 scope(raw.data);
 const {sha256,...payload}=raw,actual=digest(payload);
 if(!timingSafeEqual(Buffer.from(actual,"hex"),Buffer.from(sha256,"hex")))fail("INTEGRITY_MISMATCH");
 return structuredClone(raw.data);
}
