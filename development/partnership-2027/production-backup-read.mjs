// Explicit opt-in, read-only, fixed production RTDB endpoints. No restore/deploy operation.
import {mkdir,writeFile,readFile} from "node:fs/promises";
import {resolve,join} from "node:path";
import {randomBytes} from "node:crypto";
import {encryptBackup,decryptBackup,summarize,PROJECT,HOST} from "./production-backup-crypto.mjs";
const max=64*1024*1024;
let access=process.env.WOLFPACK_BACKUP_ACCESS,pass=process.env.WOLFPACK_BACKUP_PASSPHRASE;
delete process.env.WOLFPACK_BACKUP_ACCESS;delete process.env.WOLFPACK_BACKUP_PASSPHRASE;
const fail=code=>{throw Object.assign(Error(code),{code})};
async function get(path){
 if(!["/.json?format=export","/.settings/rules.json"].includes(path))fail("UNAPPROVED_ENDPOINT");
 const res=await fetch(HOST+path,{method:"GET",redirect:"error",headers:{Authorization:"Bearer "+access,"x-goog-user-project":PROJECT},signal:AbortSignal.timeout(120000)});
 if(!res.ok)fail("HTTP_"+res.status);
 const chunks=[];let size=0;
 for await(const chunk of res.body){size+=chunk.length;if(size>max)fail("BACKUP_TOO_LARGE");chunks.push(Buffer.from(chunk))}
 return Buffer.concat(chunks);
}
let database,rules,verified;
try{
 if(process.env.WOLFPACK_BACKUP_CONFIRM!==PROJECT||process.env.FIREBASE_DATABASE_EMULATOR_HOST||process.env.FIREBASE_AUTH_EMULATOR_HOST||!access||!pass)fail("EXPLICIT_PRODUCTION_READ_REQUIRED");
 const destination=resolve(process.argv[2]||"");
 if(!process.argv[2]||!destination.toLowerCase().includes("teamwolfpackprivatebackups"))fail("PRIVATE_DESTINATION_REQUIRED");
 const capturedAt=new Date().toISOString();
 // Separate reads are not an atomic cross-resource snapshot.
 rules=await get("/.settings/rules.json");database=await get("/.json?format=export");
 const report=summarize(database,rules),envelope=encryptBackup({database,rules,passphrase:pass,capturedAt});
 await mkdir(destination,{recursive:true,mode:0o700});
 const file=join(destination,"wolfpack-production-rtdb-"+capturedAt.replace(/[:.]/g,"-")+"-"+randomBytes(4).toString("hex")+".encrypted.json");
 await writeFile(file,JSON.stringify(envelope),{flag:"wx",mode:0o600});
 verified=decryptBackup(JSON.parse(await readFile(file,"utf8")),pass);
 if(!verified.database.equals(database)||!verified.rules.equals(rules))fail("VERIFY_FAILED");
 console.log("PASS: production RTDB data and rules read-only export encrypted and verified locally.");
 console.log("Encrypted file: "+file);
 console.log("Metadata-only compatibility report: "+JSON.stringify(report));
 console.log("No production writes, restoration, Auth export, Storage export or deployment performed.");
}catch(e){const code=typeof e?.code==="string"&&/^[A-Za-z0-9_/-]+$/.test(e.code)?e.code:"LOCAL_BACKUP_FAILED";console.error("STOPPED: "+code);process.exitCode=1}
finally{database?.fill(0);rules?.fill(0);verified?.database.fill(0);verified?.rules.fill(0);access="";pass=""}
