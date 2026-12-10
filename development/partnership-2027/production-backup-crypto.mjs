// Local encrypted backup envelope; no database or network operations here.
import {randomBytes,scryptSync,createCipheriv,createDecipheriv,createHash} from "node:crypto";
export const PROJECT="team-wolfpack-app";
export const HOST="https://team-wolfpack-app-default-rtdb.europe-west1.firebasedatabase.app";
const LIMIT=64*1024*1024;
const hash=b=>createHash("sha256").update(b).digest("hex");
const fail=code=>{throw Object.assign(Error(code),{code})};
function validate(raw,kind){
 if(!Buffer.isBuffer(raw)||!raw.length||raw.length>LIMIT)fail("BACKUP_SIZE");
 let value;try{value=JSON.parse(raw.toString("utf8"))}catch{fail("INVALID_JSON")}
 if(kind==="rules"&&(!value||typeof value!=="object"||!value.rules||typeof value.rules!=="object"||Array.isArray(value.rules)))fail("INVALID_RULES");
 if(kind==="data"&&value!==null&&(typeof value!=="object"||Array.isArray(value)))fail("INVALID_DATABASE_ROOT");
 return value;
}
const derive=(pass,salt)=>{if(typeof pass!=="string"||pass.length<16||pass.length>1024)fail("PASSPHRASE_LENGTH");return scryptSync(pass,salt,32,{N:32768,r:8,p:1,maxmem:64*1024*1024})};
export function encryptBackup({database,rules,passphrase,capturedAt=new Date().toISOString()}){
 validate(database,"data");validate(rules,"rules");
 const salt=randomBytes(16),iv=randomBytes(12),key=derive(passphrase,salt);
 const meta={format:"wolfpack-rtdb-backup-v1",project:PROJECT,host:HOST,capturedAt,salt:salt.toString("base64"),iv:iv.toString("base64")};
 const payload=Buffer.from(JSON.stringify({database:database.toString("base64"),rules:rules.toString("base64"),databaseSha256:hash(database),rulesSha256:hash(rules)}));
 try{const cipher=createCipheriv("aes-256-gcm",key,iv);cipher.setAAD(Buffer.from(JSON.stringify(meta)));const ciphertext=Buffer.concat([cipher.update(payload),cipher.final()]);return {...meta,tag:cipher.getAuthTag().toString("base64"),ciphertext:ciphertext.toString("base64")}}finally{key.fill(0);payload.fill(0)}
}
export function decryptBackup(envelope,passphrase){
 if(!envelope||Object.keys(envelope).length!==8||envelope.format!=="wolfpack-rtdb-backup-v1"||envelope.project!==PROJECT||envelope.host!==HOST||typeof envelope.capturedAt!=="string"||typeof envelope.ciphertext!=="string"||envelope.ciphertext.length>LIMIT*4)fail("INVALID_ENVELOPE");
 const {tag,ciphertext,...meta}=envelope,salt=Buffer.from(meta.salt||"","base64"),iv=Buffer.from(meta.iv||"","base64"),authTag=Buffer.from(tag||"","base64");
 if(salt.length!==16||iv.length!==12||authTag.length!==16)fail("INVALID_ENVELOPE");
 const key=derive(passphrase,salt);let plain;
 try{const cipher=createDecipheriv("aes-256-gcm",key,iv);cipher.setAAD(Buffer.from(JSON.stringify(meta)));cipher.setAuthTag(authTag);plain=Buffer.concat([cipher.update(Buffer.from(ciphertext,"base64")),cipher.final()]);const p=JSON.parse(plain.toString("utf8"));const database=Buffer.from(p.database,"base64"),rules=Buffer.from(p.rules,"base64");if(hash(database)!==p.databaseSha256||hash(rules)!==p.rulesSha256)fail("INTEGRITY_MISMATCH");validate(database,"data");validate(rules,"rules");return {database,rules}}finally{key.fill(0);plain?.fill(0)}
}
export function summarize(database,rules){
 const data=validate(database,"data"),r=validate(rules,"rules").rules;
 const legacy=["profiles","teamMembers","mrsWolfieTeamMembers","sponsors","supporterProfiles","publicSupporterProfiles","officialTeamAccountLinks","badgeMemberRecords","memberFeaturedBadges","updates","fights","fighterStatuses","contactEnquiries"];
 const partnership=["sponsorshipApplications","sponsorshipApplicationLimits","partnership2027Private","partnership2027PublicRecognition","partnership2027ApiLimits"];
 return {dataRootCount:Object.keys(data||{}).length,ruleRootCount:Object.keys(r).filter(k=>!k.startsWith(".")).length,rootReadDenied:r[".read"]===false,rootWriteDenied:r[".write"]===false,rootWildcard:Object.keys(r).some(k=>k.startsWith("$")),legacy:legacy.map(k=>({path:k,dataPresent:Object.hasOwn(data||{},k),rulePresent:Object.hasOwn(r,k)})),partnership:partnership.map(k=>({path:k,dataPresent:Object.hasOwn(data||{},k),rulePresent:Object.hasOwn(r,k)}))};
}
