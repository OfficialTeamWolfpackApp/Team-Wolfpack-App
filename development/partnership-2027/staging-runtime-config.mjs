// Exact staging project and app only; never accept demo/production in real export.
export const STAGING_PROJECT="team-wolfpack-2027-staging";
export const STAGING_APP="1:201454842724:web:b88641ecf40f3cba3f4071";
const origins=new Set(["https://"+STAGING_PROJECT+".web.app","https://"+STAGING_PROJECT+".firebaseapp.com"]);
export function runtimeConfig(env){
 if(env.PARTNERSHIP_RUNTIME_ENABLED!=="true"||env.GCLOUD_PROJECT!==STAGING_PROJECT||(env.GOOGLE_CLOUD_PROJECT&&env.GOOGLE_CLOUD_PROJECT!==STAGING_PROJECT)||env.FUNCTIONS_EMULATOR==="true"||env.FIREBASE_DATABASE_EMULATOR_HOST||env.FIREBASE_AUTH_EMULATOR_HOST)return null;
 if(env.PARTNERSHIP_EXPECTED_PROJECT_ID!==STAGING_PROJECT||env.PARTNERSHIP_EXPECTED_APP_ID!==STAGING_APP)return null;
 if(!["https://"+STAGING_PROJECT+"-default-rtdb.firebaseio.com","https://"+STAGING_PROJECT+"-default-rtdb.europe-west1.firebasedatabase.app"].includes(env.PARTNERSHIP_DATABASE_URL))return null;
 const allowedOrigins=(env.PARTNERSHIP_ALLOWED_ORIGINS||"").split(",").map(s=>s.trim()).filter(Boolean);
 if(!allowedOrigins.length||allowedOrigins.some(o=>!origins.has(o)))return null;
 const administratorUids=(env.PARTNERSHIP_ADMIN_UIDS||"").split(",").map(s=>s.trim()).filter(Boolean);
 if(!administratorUids.length||administratorUids.length>10||administratorUids.some(u=>!/^[A-Za-z0-9_-]{1,128}$/.test(u)))return null;
 return {allowedOrigins,administratorUids,apiEnabled:env.PARTNERSHIP_API_ENABLED==="true",submissionEnabled:env.PARTNERSHIP_PUBLIC_SUBMISSIONS_ENABLED==="true",serviceEnv:{GCLOUD_PROJECT:STAGING_PROJECT,GOOGLE_CLOUD_PROJECT:STAGING_PROJECT,PARTNERSHIP_EXPECTED_PROJECT_ID:STAGING_PROJECT,PARTNERSHIP_EXPECTED_APP_ID:STAGING_APP,PARTNERSHIP_DATABASE_URL:env.PARTNERSHIP_DATABASE_URL,PARTNERSHIP_ALLOWED_ORIGINS:allowedOrigins.join(","),PARTNERSHIP_API_ENABLED:env.PARTNERSHIP_API_ENABLED,PARTNERSHIP_SUBMISSIONS_ENABLED:"true"}};
}
