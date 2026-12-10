// Offline only; never sends backup contents or credentials to any service.
import {readFile} from "node:fs/promises";
import {decryptBackup} from "./production-backup-crypto.mjs";
let pass=process.env.WOLFPACK_BACKUP_REVIEW_PASSPHRASE;delete process.env.WOLFPACK_BACKUP_REVIEW_PASSPHRASE;
let data;
try{
 if(!pass||!process.argv[2])throw Error("Backup filename and passphrase required");
 data=decryptBackup(JSON.parse(await readFile(process.argv[2],"utf8")),pass);
 const db=JSON.parse(data.database.toString("utf8"))||{},r=JSON.parse(data.rules.toString("utf8")).rules;
 const grant=v=>v===true?"public":v===false?"denied":typeof v==="string"?"conditional":"absent";
 const paths=["memberBadges","officialTeamBadges","memberFeaturedBadges","wolfpackPoints","badgeMemberRecords","officialTeamAccountLinks","supporterProfiles","publicSupporterProfiles"];
 console.log("PASS: encrypted backup independently reopened and verified offline.");
 console.log("Badge-path metadata only: "+JSON.stringify(paths.map(path=>({path,dataPresent:Object.hasOwn(db,path),rulePresent:Object.hasOwn(r,path),rootRead:grant(r[path]?.[".read"]),rootWrite:grant(r[path]?.[".write"])}))));
}catch{console.error("STOPPED: offline backup review failed. Check the chosen file and passphrase.");process.exitCode=1}
finally{data?.database.fill(0);data?.rules.fill(0);pass=""}
