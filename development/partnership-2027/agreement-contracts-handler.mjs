import {createAmendmentHandler} from './agreement-amendment-handler.mjs';
import {applyAmendmentSubmission} from './agreement-amendment-transaction.mjs';
import {filterAdminAgreements} from './agreement-admin.mjs';
import {createAdminAmendments} from './agreement-admin-amendments.mjs';

// list/read/transact operate on private agreement aggregates, never ledger rows.
// verifyAdministrator checks revocation and the server-side admin allowlist.
export function createContractsHandler({verifyAdministrator,list,read,transact,clock=Date.now}){
 return async (req,res)=>{
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  const deny=code=>res.status(code).json({error:'Contracts unavailable'});
  if(req.method!=='POST')return deny(405);
  const match=/^Bearer ([A-Za-z0-9._-]{1,8192})$/.exec(req.headers?.authorization);
  if(!match)return deny(401);
  try{
   const identity=await verifyAdministrator(match[1],req.headers['x-firebase-appcheck']);
   const {operation,input}=req.body;
   const project=(records,filters={})=>filterAdminAgreements(records,{...filters,identity,now:clock()});
   project([]);
   if(operation==='load'){
    const {query,programme,status}=input;
    return res.json(project(await list(),{query,programme,status}));
   }
   const {agreementRef,revision}=input;
   if(typeof agreementRef!=='string'||!/^[A-Z0-9][A-Z0-9-]{0,79}$/.test(agreementRef)||
      !Number.isSafeInteger(revision)||revision<1||revision>999999)return deny(400);
   const api=createAdminAmendments({authenticate:async()=>identity,read,transact,clock});
   if(operation==='loadReview'||operation==='saveReview')return res.json(await api[operation](input));
   const {agreement:a}=await read(agreementRef,revision);
   if(a.agreementRef!==agreementRef||a.revision!==revision)return deny(403);
   if(operation==='loadDetail')return res.json(project([a])[0]);
   if(operation==='loadDraftInput'&&a.status==='changes_requested'){
    const {packageId,duration,particulars,benefits,benefitSchedule,contributions}=a;
    return res.json({packageId,duration,particulars,benefits,benefitSchedule,contributions});
   }
   return deny(400);
  }catch{return deny(403)}
 };
}

// Bind POST /api/admin/contracts to this handler on the trusted server.
// root is a server-only RTDB reference separate from the partnership journal.
// Each REF-Dnnn child stores one JSON aggregate so RTDB preserves empty arrays,
// null schedule fields and numeric revision keys. PDF bytes stay in private storage.
export function firebaseContractsHandler({auth,appCheck,admins,root}){
 return createContractsHandler({
  async verifyAdministrator(token,proof){
   await appCheck.verifyToken(proof);
   const user=await auth.verifyIdToken(token,true);
   if(!admins.has(user.uid)||user.email_verified!==true)throw Error('Denied');
   return {uid:user.uid,emailVerified:true,role:'admin'};
  },
  ...contractsStore(root)
 });
}

function contractsStore(root){
 function record(ref,revision){
  return root.child(ref+'-D'+String(revision).padStart(3,'0'));
 }
 function decode(value){
  if(typeof value!=='string')throw Error('Missing agreement');
  return JSON.parse(value);
 }
 return {
  async list(){
   const snapshot=await root.get();
   return Object.values(snapshot.val()??{}).map(value=>decode(value).agreement);
  },
  async read(ref,revision){
   return decode((await record(ref,revision).get()).val());
  },
  async transact(ref,revision,reduce){
   const target=record(ref,revision);
   // A one-shot get does not keep RTDB's transaction cache populated.
   // Hold the listener through retries. Never reconstruct a deleted record.
   let listener;
   try{
    const snapshot=await new Promise((resolve,reject)=>{
     listener=target.on('value',resolve,reject);
    });
    decode(snapshot.val());
    const result=await target.transaction(value=>{
     if(value===null)return;
     // Retry callbacks run on the SDK event loop. Abort on policy conflicts.
     try{return JSON.stringify(reduce(decode(value)))}catch{return undefined}
    },undefined,false);
    if(!result.committed)throw Error('Conflict');
    return decode(result.snapshot.val());
   }finally{
    if(listener)target.off('value',listener);
   }
  }
 };
}

// currentRevision is a trusted server lookup. The transaction separately
// checks the invitation, sponsor, hash and status on the selected record.
export function mountContractsRoutes(router,dependencies){
 const {auth,appCheck,root,currentRevision}=dependencies;
 const store=contractsStore(root);
 router.post('/api/admin/contracts',firebaseContractsHandler(dependencies));
 const submit=createAmendmentHandler({
  verifyIdToken:(token,revoked)=>auth.verifyIdToken(token,revoked),
  async transactCurrent(ref,prepare){
   const revision=await currentRevision(ref);
   if(!Number.isSafeInteger(revision)||revision<1||revision>999999)throw Error('Invalid revision');
   return store.transact(ref,revision,state=>{
    if(state.agreement.revision!==revision)throw Error('Revision conflict');
    return applyAmendmentSubmission(state,prepare(state));
   });
  }
 });
 router.post('/api/sponsor/amendments',async(req,res)=>{
  res.setHeader('Cache-Control','private, no-store');
  try{await appCheck.verifyToken(req.headers['x-firebase-appcheck'])}
  catch{return res.status(403).json({error:'Amendment submission unavailable'})}
  return submit(req,res);
 });
}
