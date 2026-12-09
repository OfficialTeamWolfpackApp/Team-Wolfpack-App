// Staging-only configuration. Refuse production and unexpected database targets.
export function stagingConfiguration(env){
 const enabled=env.PARTNERSHIP_SUBMISSIONS_ENABLED==="true";
 const project=env.GCLOUD_PROJECT||env.GOOGLE_CLOUD_PROJECT||"";
 const expectedProject=env.PARTNERSHIP_EXPECTED_PROJECT_ID||"";
 const databaseURL=env.PARTNERSHIP_DATABASE_URL||"";
 const appId=env.PARTNERSHIP_EXPECTED_APP_ID||"";
 const origins=(env.PARTNERSHIP_ALLOWED_ORIGINS||"").split(",").map(s=>s.trim()).filter(Boolean);
 if(!enabled||!project||project!==expectedProject||project==="team-wolfpack-app"||!appId||!origins.length)return null;
 if(env.GCLOUD_PROJECT&&env.GOOGLE_CLOUD_PROJECT&&env.GCLOUD_PROJECT!==env.GOOGLE_CLOUD_PROJECT)return null;
 const emulator=env.FUNCTIONS_EMULATOR==="true";
 if(emulator){if(!project.startsWith("demo-")||!/^127\.0\.0\.1:[1-9]\d{0,4}$/.test(env.FIREBASE_DATABASE_EMULATOR_HOST||"")||databaseURL!=="https://"+project+"-default-rtdb.firebaseio.com")return null}
 else {if(env.FIREBASE_DATABASE_EMULATOR_HOST||project.startsWith("demo-")||!["https://"+project+"-default-rtdb.firebaseio.com","https://"+project+"-default-rtdb.europe-west1.firebasedatabase.app"].includes(databaseURL))return null;}
 if(origins.some(x=>{try{const u=new URL(x);return u.origin!==x||(!emulator&&u.protocol!=="https:")||(!["https:","http:"].includes(u.protocol));}catch{return true}}))return null;
 return {databaseURL,expectedAppId:appId,allowedOrigins:origins};
}
