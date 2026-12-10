// Deployable candidate, disabled by default. Do not deploy without separate approval.
import {onRequest} from "firebase-functions/v2/https";
import {defineSecret} from "firebase-functions/params";
import {initializeApp,getApps} from "firebase-admin/app";
import {getAppCheck} from "firebase-admin/app-check";
import {getDatabaseWithUrl} from "firebase-admin/database";
import {makeFirebasePartnershipApi} from "./firebase-partnership-api.mjs";
import {makeHttpSubmissionHandler} from "./staging-submission-adapter.mjs";
import {makeStagingRuntimeHandler} from "./staging-runtime-handler.mjs";
import {runtimeConfig,STAGING_PROJECT} from "./staging-runtime-config.mjs";
const rateSecret=defineSecret("PARTNERSHIP_RATE_LIMIT_SECRET");
let app;
function stagingApp(){
 if(!runtimeConfig(process.env))throw Error("Staging runtime disabled");
 if(!app)app=getApps().find(a=>a.name==="wolfpack-staging-runtime")||initializeApp({projectId:STAGING_PROJECT},"wolfpack-staging-runtime");
 if(app.options.projectId!==STAGING_PROJECT)throw Error("Staging app mismatch");
 return app;
}
const handler=makeStagingRuntimeHandler({
 readConfig:()=>runtimeConfig(process.env),
 makeApi:c=>makeFirebasePartnershipApi({env:c.serviceEnv,app:stagingApp(),administratorUids:c.administratorUids}),
 makeSubmission:c=>makeHttpSubmissionHandler({readConfig:()=>({allowedOrigins:c.allowedOrigins,databaseURL:c.serviceEnv.PARTNERSHIP_DATABASE_URL,expectedAppId:c.serviceEnv.PARTNERSHIP_EXPECTED_APP_ID}),getDb:url=>getDatabaseWithUrl(url,stagingApp()),verifyAppCheck:t=>getAppCheck(stagingApp()).verifyToken(t),readSecret:()=>rateSecret.value()})
});
export const partnership2027Staging=onRequest({region:"europe-west1",serviceAccount:"partnership-2027-runtime@team-wolfpack-2027-staging.iam.gserviceaccount.com",timeoutSeconds:30,minInstances:0,maxInstances:1,memory:"512MiB",concurrency:4,cors:false,secrets:[rateSecret]},handler);
