import assert from "node:assert/strict";
import {makePartnershipApi,API_ROUTES} from "./partnership-api.mjs";
const calls=[],group=new Proxy({}, {get:(o,m)=>async(ctx,body)=>{calls.push({m,ctx,body});if(body.fail)throw Object.assign(Error("private detail"),{code:body.fail});return {ok:true}}});
let enabled=true,rate=true;
const handler=makePartnershipApi({reserveRequest:async()=>{if(rate==="error")throw Error("Unavailable");return rate},readConfig:()=>enabled?{allowedOrigins:["http://127.0.0.1:8080"],expectedAppId:"test"}:null,services:{history:group,review:group,terms:group,profile:group,account:group,dashboard:group,agreements:group,tracking:group,finance:group,recognition:group,renewals:group},administratorUids:["admin"],verifyIdToken:async(t,r)=>{assert.equal(r,true);if(t==="bad")throw Error("bad");return {uid:t,email_verified:t!=="unverified"}},verifyAppCheck:async t=>({appId:t==="valid"?"test":"wrong"})});
async function request(path,opts={}){
 const headers={Origin:"http://127.0.0.1:8080","Content-Type":"application/json","X-Firebase-AppCheck":"valid",Authorization:"Bearer admin",...opts.headers};
 const body=opts.body??{},req={path,method:"POST",body,rawBody:Buffer.from(JSON.stringify(body)),get:n=>headers[n],...opts.req};
 const result={headers:{}};const res={set(k,v){result.headers[k]=v;return this},status(n){result.status=n;return this},json(x){result.body=x;return this},end(){return this}};
 await handler(req,res);assert.equal(result.headers["Cache-Control"],"no-store");return result;
}
for(const path of API_ROUTES){const r=await request(path);assert.equal(r.status,200,path)}
const path="/v1/finance/create";
for(const [opts,code] of [[{headers:{Origin:"https://bad.test"}},403],[{headers:{Authorization:"Bearer outsider"}},403],[{headers:{Authorization:"Bearer unverified"}},401],[{headers:{Authorization:"Bearer bad"}},401],[{headers:{Authorization:""}},401],[{headers:{"X-Firebase-AppCheck":""}},401],[{headers:{"X-Firebase-AppCheck":"bad"}},401],[{headers:{"Content-Type":"text/plain"}},415],[{req:{method:"GET"}},405],[{req:{rawBody:Buffer.alloc(32769)}},413],[{body:[]},400]]){const n=calls.length;assert.equal((await request(path,opts)).status,code);assert.equal(calls.length,n)}
assert.equal((await request("/v1/unknown")).status,404);
assert.equal((await request(path,{req:{method:"OPTIONS"}})).status,204);
assert.equal((await request("/v1/tracking/own",{headers:{Authorization:"Bearer owner"}})).status,200);
assert.equal((await request("/v1/recognition/public",{headers:{Authorization:""}})).status,200);
assert.equal((await request("/v1/tracking/list",{body:{unexpected:true}})).status,400);
assert.deepEqual((await request(path,{body:{fail:"REVISION_CONFLICT"}})).body,{success:false,error:"REVISION_CONFLICT"});
assert.deepEqual((await request(path,{body:{fail:"private secret"}})).body,{success:false,error:"INTERNAL_ERROR"});
rate=false;let before=calls.length;assert.equal((await request(path)).status,429);assert.equal(calls.length,before);rate="error";assert.equal((await request(path)).status,503);assert.equal(calls.length,before);rate=true;
enabled=false;assert.equal((await request(path)).status,503);
console.log("PASS: all 25 API routes, role gates, verified identity, App Check, CORS, body bounds, no-store, safe errors and disabled gate.");
