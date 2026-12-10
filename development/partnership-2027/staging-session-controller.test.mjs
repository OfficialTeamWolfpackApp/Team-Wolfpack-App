import assert from "node:assert/strict";
import {createSessionReadiness} from "./app-check-staging/public/staging-session-controller.mjs";
const user={emailVerified:true,reload:async()=>{},getIdToken:async()=>"mock-id"},auth={currentUser:user};
const c=createSessionReadiness({auth,appCheck:{},getToken:async()=>({token:"mock-app"})});
assert.deepEqual(await c.check(),{ready:true});user.emailVerified=false;await assert.rejects(c.check(),/EMAIL_VERIFICATION_REQUIRED/);user.emailVerified=true;
auth.currentUser=null;await assert.rejects(c.check(),/AUTH_REQUIRED/);auth.currentUser=user;
let resume;const d=createSessionReadiness({auth,appCheck:{},getToken:()=>new Promise(r=>resume=r)});const p=d.check();await Promise.resolve();await Promise.resolve();d.clear();resume({token:"mock"});await assert.rejects(p,/SESSION_CHANGED/);
console.log("PASS: session readiness, verified-email requirement, sign-out race and no returned tokens. Mock SDK; no network.");
