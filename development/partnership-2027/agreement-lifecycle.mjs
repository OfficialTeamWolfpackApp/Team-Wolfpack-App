// Pure transition policy. Caller must authenticate actors and persist atomically.
// No ledger relationship changes, signatures, invitations or database writes.
const transitions=Object.freeze({
 draft:Object.freeze({approve:['admin','ready_for_review'],withdraw:['admin','withdrawn']}),
 ready_for_review:Object.freeze({issue:['admin','sent'],withdraw:['admin','withdrawn'],supersede:['admin','superseded']}),
 sent:Object.freeze({view:['sponsor','viewed'],withdraw:['admin','withdrawn'],expire:['system','expired'],supersede:['admin','superseded']}),
 viewed:Object.freeze({request_changes:['sponsor','changes_requested'],accept_for_signing:['sponsor','accepted_for_signing'],decline:['sponsor','declined'],withdraw:['admin','withdrawn'],expire:['system','expired'],supersede:['admin','superseded']}),
 changes_requested:Object.freeze({withdraw:['admin','withdrawn'],supersede:['admin','superseded']}),
 accepted_for_signing:Object.freeze({withdraw:['admin','withdrawn'],supersede:['admin','superseded'],expire:['system','expired']}),
 declined:Object.freeze({}),withdrawn:Object.freeze({}),superseded:Object.freeze({}),expired:Object.freeze({})
});
export const REVIEW_STATUSES=Object.freeze(Object.keys(transitions));
export function nextReviewStatus(status,event,actorRole){
 if(!Object.hasOwn(transitions,status)||!Object.hasOwn(transitions[status],event))throw Error('Invalid review transition');
 const [role,next]=transitions[status][event];
 if(actorRole!==role)throw Error('Review transition not permitted');
 return next;
}
