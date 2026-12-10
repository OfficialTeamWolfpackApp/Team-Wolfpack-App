// Generate staging-only versions of the already tested local preview forms.
import {readFile,writeFile,copyFile,stat} from "node:fs/promises";
import {join,dirname,resolve,basename} from "node:path";
import {fileURLToPath} from "node:url";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
const here=dirname(fileURLToPath(import.meta.url));
const output=resolve(process.argv[2]||join(here,"app-check-staging","public"));
assert.equal(basename(output),"public");assert.equal(basename(dirname(output)),"app-check-staging");assert.ok((await stat(output)).isDirectory());
const names=["admin-centre","financial-panel","recognition-panel","multi-term"];
const login='<div id="login"><label>Staging test email<input id="stageEmail" type="email" autocomplete="username"></label><label>Staging password<input id="stagePassword" type="password" autocomplete="current-password"></label><button type="button" id="enter" disabled>Sign in to staging</button></div><button id="exit" hidden>Sign out and clear</button>';
for(const name of names){
 let html=await readFile(join(here,name+"-preview.html"),"utf8");
 let js=(await readFile(join(here,name+"-preview.mjs"),"utf8")).replace(/\r\n?/g,"\n");
 html=html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/,'<meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="base-uri \'none\'; form-action \'none\'; object-src \'none\'">');
 html=html.replace(/<p class="notice">[\s\S]*?<\/header>/,'<p class="notice">STAGING ONLY — use dedicated test accounts. Management API disabled. No actual payments, signatures, messages or badge awards.</p>'+login+'<p id="sessionStatus" role="status">Loading staging configuration…</p></header>');
 html=html.replaceAll(name+"-preview.mjs","staging-"+name+".mjs");
 for(const n of names)html=html.replaceAll(n+"-preview.html","staging-"+n+".html");
 // Existing form handlers remain; replace only the synthetic transport and session lifecycle.
 const enter=js.split("\n").find(l=>l.startsWith('$("enter").addEventListener("click",()=>{'));
 const exit=js.split("\n").find(l=>l.startsWith('$("exit").addEventListener("click",()=>{'));
 assert.ok(enter&&exit,name+" lifecycle");
 const unwrap=(line,which)=>line.slice(('$("'+which+'").addEventListener("click",()=>{').length,-3);
 let open=unwrap(enter,"enter").replace('identity=$("identity").value;','identity=true;');
 let close=unwrap(exit,"exit");
 // The recognition staging page is administrator-only; the server decides authorization.
 js=js.replace(enter,"function openPanel(){"+open+"}").replace(exit,"function closePanel(){"+close+"}");
 js=js.replace(/async function call\(route,body\)\{[\s\S]*?\n(?=(?:const|function|async function) )/,'async function call(route,body){return session.call(route,body)}\n');
 assert.ok(js.includes("return session.call(route,body)"),name+" transport");
 js=js.replace('const admin=()=>identity==="fixture-admin-2027";','const admin=()=>true;').replace("Certificate preview — synthetic","Certificate review — staging");
 if(name==="multi-term"){
  html=html.replace('<form id="activate"', '<div id="renewalEditor" class="panel"></div><form id="activate"');
  js='import {mountRenewalEditor} from "./staging-renewal-editor.mjs";\n'+js;
  js=js.replace('function clear(){offer=null;', 'function clear(){renewalEditor.clear();offer=null;');
  js=js.replace('if(preview.renewal?.status==="approved_pending_activation")', 'renewalEditor.render(latest,preview);\n if(preview.renewal?.status==="approved_pending_activation")');
  js+='\nconst renewalEditor=mountRenewalEditor($("renewalEditor"),call,()=>run(load,"Renewal refreshed."));\n';
  assert.ok(html.includes('id="renewalEditor"')&&js.includes('renewalEditor.render(latest,preview)'));
 }
 js='import {mountManagementSession} from "./staging-management-session.mjs";\nlet session;\n'+js+'\nsession=await mountManagementSession({open:openPanel,close:closePanel});\n';
 assert.ok(!/fixture-admin|synthetic-valid|127\.0\.0\.1|Bearer |\/api\/v1\//.test(js),name+" synthetic transport remained");
 assert.ok(!/fixture-admin|synthetic-owner|id="identity"/.test(html),name+" synthetic selector remained");
 assert.ok(html.includes('id="stagePassword"')&&html.includes('id="sessionStatus"'));
 await writeFile(join(output,"staging-"+name+".html"),html);await writeFile(join(output,"staging-"+name+".mjs"),js);
 const checked=spawnSync(process.execPath,["--check",join(output,"staging-"+name+".mjs")],{stdio:"inherit"});assert.equal(checked.status,0,name+" generated syntax");
}
for(const n of ["financial-panel-model.mjs","staging-management-session.mjs","staging-client-transport.mjs","staging-renewal-editor.mjs","ledger.mjs"])await copyFile(join(here,n),join(output,n));
for(const n of ["financial-panel-model.mjs","staging-management-session.mjs","staging-client-transport.mjs","staging-renewal-editor.mjs","ledger.mjs"]){const checked=spawnSync(process.execPath,["--check",join(output,n)],{stdio:"inherit"});assert.equal(checked.status,0,n+" syntax")}
console.log("PASS: four authenticated staging management panels generated; synthetic transport removed, API disabled. No deployment.");
