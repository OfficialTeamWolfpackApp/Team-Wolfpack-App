import {initializeApp} from 'firebase-admin/app';
import {getDatabase} from 'firebase-admin/database';
import {onRequest} from 'firebase-functions/v2/https';
import {lookup} from './model.mjs';
initializeApp({databaseURL:"https://team-wolfpack-app-default-rtdb.europe-west1.firebasedatabase.app"});
export const verifyCertificate=onRequest({region:"europe-west1",cors:"https://app.officialteamwolfpack.com",invoker:"public",maxInstances:2,concurrency:8,timeoutSeconds:15},async(req,res)=>{
 res.set("Cache-Control","private, no-store");
 const key=req.body?.key;
 if(req.method!=="POST"||typeof key!=="string"||!/^[0-9a-f]{32}$/.test(key))return res.status(400).json({status:"Unknown"});
 try{
  const data=(await getDatabase().ref("privateLedger2027").get()).val()||{};
  return res.json(await lookup(data,key))
 }catch{return res.status(503).json({status:"Unavailable"})}
});
