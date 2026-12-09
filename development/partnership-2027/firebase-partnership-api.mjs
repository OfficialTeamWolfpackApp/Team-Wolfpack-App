// Staging composition only. No onRequest export, no deployed function.
import {getAuth} from "firebase-admin/auth";
import {getAppCheck} from "firebase-admin/app-check";
import {getDatabaseWithUrl} from "firebase-admin/database";
import {stagingConfiguration} from "./staging-guard.mjs";
import {makePartnershipApi} from "./partnership-api.mjs";
import {makeFirebaseAgreementService} from "./firebase-agreement-repository.mjs";
import {makeFirebaseApplicantTracking} from "./firebase-applicant-tracking.mjs";
import {makeFirebaseFinancialService} from "./firebase-financial-repository.mjs";
import {makeFirebaseRecognitionService} from "./firebase-recognition-repository.mjs";
import {makeFirebaseRenewalService} from "./firebase-renewal-repository.mjs";
export function partnershipApiConfig(env){
 if(env.PARTNERSHIP_API_ENABLED!=="true")return null;
 const config=stagingConfiguration(env);
 if(!config)return null;
 const expected=env.PARTNERSHIP_EXPECTED_PROJECT_ID;
 if(expected!=="team-wolfpack-2027-staging"&&!(expected==="demo-wolfpack-2027-rules"&&env.FUNCTIONS_EMULATOR==="true"&&env.FIREBASE_DATABASE_EMULATOR_HOST==="127.0.0.1:19012"))return null;
 return config;
}
// Explicit SDK app, environment and allowlist supplied by trusted server startup only.
export function makeFirebasePartnershipApi({env,app,administratorUids}){
 const config=partnershipApiConfig(env);
 if(!config||app?.options?.projectId!==env.PARTNERSHIP_EXPECTED_PROJECT_ID)throw Error("Staging API disabled or project mismatch");
 const auth=getAuth(app),check=getAppCheck(app);
 const verifyIdToken=(t)=>auth.verifyIdToken(t,true),verifyAppCheck=t=>check.verifyToken(t);
 return composePartnershipApi({env,app,administratorUids,getDatabaseWithUrl,verifyIdToken,verifyAppCheck,getAuthUser:uid=>auth.getUser(uid)});
}
// Local tests supply synthetic identity only; no deployed code uses this injection.
export function composePartnershipApi(args){
 const config=partnershipApiConfig(args.env);
 if(!config||args.app?.options?.projectId!==args.env.PARTNERSHIP_EXPECTED_PROJECT_ID)throw Error("Staging API disabled or project mismatch");
 const services={agreements:makeFirebaseAgreementService(args),tracking:makeFirebaseApplicantTracking(args),finance:makeFirebaseFinancialService(args),recognition:makeFirebaseRecognitionService(args),renewals:makeFirebaseRenewalService(args)};
 return makePartnershipApi({readConfig:()=>{const current=partnershipApiConfig(args.env);return current&&JSON.stringify(current)===JSON.stringify(config)?current:null},services,verifyIdToken:args.verifyIdToken,verifyAppCheck:args.verifyAppCheck,administratorUids:args.administratorUids});
}
