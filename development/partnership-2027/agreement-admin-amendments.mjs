import {prepareAmendmentReview} from './agreement-amendment-review.mjs';
import {reserveAmendmentRevision} from './agreement-amendment-transaction.mjs';

// Server only. authenticate verifies the session and administrator entitlement.
// transact must retry the reducer on conflict and return the committed aggregate.
export function createAdminAmendments({authenticate,read,transact,clock=Date.now}){
 async function authorize(){
  const id=await authenticate();
  if(id?.role!=='admin'||id.emailVerified!==true||typeof id.uid!=='string'||!id.uid)throw Error('Access denied');
  return id;
 }
 function inspect(state,key){
  const a=state.agreement;
  if(a.status!=='changes_requested'||a.agreementRef!==key.agreementRef||a.revision!==key.revision||
     !a.sponsorUid||!/^[a-f0-9]{64}$/.test(a.documentHash))throw Error('Agreement conflict');
  const matches=Object.entries(state.requests).filter(([,r])=>
   ['agreementRef','revision','documentHash','sponsorUid'].every(k=>r[k]===a[k]));
  if(matches.length!==1)throw Error('Request conflict');
  const [[id,request]]=matches;
  const review=state.reviews?.[id];
  if(id!==request.requestId||!/^[a-f0-9]{32}$/.test(id)||request.status!==(review?'reviewed':'submitted'))
   throw Error('Request conflict');
  const version=review?.version??(review?1:0);
  const reserved=state.revisions?.[String(a.revision+1)];
  const phase=reserved?'reserved':!review?'submitted':
   review.decisions.some(d=>d.decision==='discuss')?'discussion':'reviewed';
  return {request,review,phase,version};
 }
 function view(state,key){
  const {request,review,phase,version}=inspect(state,key);
  return {requestId:request.requestId,version,phase,
   items:request.items.map(({category,description})=>({category,description})),
   decisions:review?.decisions.map(({index,decision,note})=>({index,decision,note}))??[]};
 }
 return {
  async loadReview(key){
   await authorize();
   return view(await read(key.agreementRef,key.revision),key);
  },
  async saveReview(key){
   const identity=await authorize();
   const result=await transact(key.agreementRef,key.revision,state=>{
    const {request,review,phase,version}=inspect(state,key);
    const id=request.requestId,now=clock();
    if(key.requestId!==id||key.version!==version||phase==='reserved')throw Error('Refresh required');
    if(key.action==='revise'&&phase==='reviewed'){
     return reserveAmendmentRevision({...state,revisions:state.revisions??{}},
      {identity,now,requestId:id,draftInput:key.draftInput});
    }
    if(key.action!=='review'||phase==='reviewed'||(review&&now<review.reviewedAt))throw Error('Review conflict');
    const next=prepareAmendmentReview({agreement:state.agreement,identity,now,
     request:{...request,status:'submitted'}},{decisions:key.decisions});
    if(review){
     for(const prior of review.decisions){
      const d=next.decisions[prior.index];
      if(prior.decision!=='discuss'&&(prior.decision!==d.decision||prior.note!==d.note))
       throw Error('Final decision changed');
     }
    }
    return {...state,requests:{...state.requests,[id]:{...request,status:next.nextRequestStatus}},
     reviews:{...state.reviews,[id]:{...next,version:version+1}},
     ...(review?{reviewHistory:{...state.reviewHistory,[id]:[...(state.reviewHistory?.[id]??[]),review]}}:{})};
   });
   return view(result,key);
  }
 };
}
