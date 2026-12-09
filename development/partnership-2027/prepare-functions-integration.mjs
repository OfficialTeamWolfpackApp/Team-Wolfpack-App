// Generates a review-only patch from an existing local Functions source directory.
// Never writes to the source directory, never deploys, and never copies credentials.
import fs from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
const args=process.argv.slice(2);
function arg(name){const i=args.indexOf(name);if(i<0||!args[i+1]||args[i+1].startsWith("--"))throw Error("Required: "+name);return args[i+1]}
const source=await fs.realpath(path.resolve(arg("--source")));
const requestedOutput=path.resolve(arg("--out"));
const output=path.join(await fs.realpath(path.dirname(requestedOutput)),path.basename(requestedOutput));
const indexPath=path.join(source,"index.js"),manifestPath=path.join(source,"package.json");
const original=await fs.readFile(indexPath,"utf8"),manifest=JSON.parse(await fs.readFile(manifestPath,"utf8"));
if(manifest.type==="module"||manifest.main!=="index.js"||String(manifest.engines?.node)!=="24")throw Error("Expected existing CommonJS index.js with Node 24; review manually");
if(!manifest.dependencies?.["firebase-admin"]||!manifest.dependencies?.["firebase-functions"])throw Error("Existing Firebase dependencies missing");
for(const name of ["submitSponsorshipApplication","renewSponsorshipAgreement"])if(!new RegExp("exports\\."+name+"\\s*=").test(original))throw Error("Existing export missing: "+name+"; review correct source");
if(original.includes("submitPartnershipApplication2027"))throw Error("2027 export already present; do not overwrite");
if(output===source||output.startsWith(source+path.sep)||source.startsWith(output+path.sep))throw Error("Use a separate, new output directory outside the source");
try{await fs.lstat(output);throw Error("Output already exists; choose a fresh directory")}catch(e){if(e.code!=="ENOENT")throw e}
const dir=path.dirname(fileURLToPath(import.meta.url));
const modules=["application-validation.mjs","submission-handler.mjs","firebase-submission-candidate.mjs","submission-handler.test.mjs","staging-guard.mjs","staging-guard.test.mjs","adapter.mock.test.mjs"];
const patch=original+(original.endsWith("\n")?"":"\n")+"\n// 2027 partnership staging candidate — gated off by default.\nexports.submitPartnershipApplication2027 = require('./partnership-2027/firebase-submission-candidate.mjs').submitPartnershipApplication2027;\n";
await fs.mkdir(path.join(output,"functions","partnership-2027"),{recursive:true});
await fs.writeFile(path.join(output,"functions","index.js"),patch);
for(const file of modules)await fs.copyFile(path.join(dir,file),path.join(output,"functions","partnership-2027",file));
const sha=s=>createHash("sha256").update(s).digest("hex");
await fs.writeFile(path.join(output,"REVIEW-MANIFEST.json"),JSON.stringify({sourceIndexSha256:sha(original),patchedIndexSha256:sha(patch),sourcePackageJsonSha256:sha(await fs.readFile(manifestPath)),newExport:"submitPartnershipApplication2027",originalSourceUnchanged:sha(await fs.readFile(indexPath))===sha(original),deploymentPerformed:false,outputIsReviewPatchOnly:true},null,2));
console.log("Review patch created. No source files or Firebase environment changed. Compare the index and run the isolated tests before integrating into a staging copy.");
