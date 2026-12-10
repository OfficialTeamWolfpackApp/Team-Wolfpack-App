import {readFile,stat} from "node:fs/promises";
import {decryptBackup} from "./production-backup-crypto.mjs";
import {reviewCompatibility} from "./production-compatibility.mjs";
let b,pass;
try{
 const file=process.argv[2];if(!file||!file.toLowerCase().endsWith(".encrypted.json")||(await stat(file)).size>270*1024*1024)throw Error("INVALID_BACKUP");
 const parts=[];let count=0;for await(const c of process.stdin){count+=c.length;if(count>4096)throw Error("INVALID_INPUT");parts.push(c)}
 pass=Buffer.concat(parts).toString("utf8").replace(/\r?\n$/,"");
 const envelope=JSON.parse(await readFile(file,"utf8"));b=decryptBackup(envelope,pass);
 const f=JSON.parse(await readFile(new URL("./rtdb-api-only-fixture.json",import.meta.url),"utf8"));
 const result=reviewCompatibility(JSON.parse(b.database.toString("utf8")),JSON.parse(b.rules.toString("utf8")),f);
 console.log("Snapshot date: "+new Date(envelope.capturedAt).toISOString());
 console.log("Metadata-only compatibility: "+JSON.stringify(result));
 console.log("PASS: offline rule comparison completed. No raw records, rules, candidate file or network calls. Production activation blocked.");
}catch{console.error("STOPPED: offline review could not complete; check backup path and passphrase.");process.exitCode=1}
finally{b?.database.fill(0);b?.rules.fill(0);pass=""}
