import assert from 'node:assert/strict';
import {REVIEW_STATUSES,nextReviewStatus} from '../development/partnership-2027/agreement-lifecycle.mjs';
const allowed=[
 ['draft','approve','admin','ready_for_review'],['draft','withdraw','admin','withdrawn'],
 ['ready_for_review','issue','admin','sent'],['ready_for_review','withdraw','admin','withdrawn'],['ready_for_review','supersede','admin','superseded'],
 ['sent','view','sponsor','viewed'],['sent','withdraw','admin','withdrawn'],['sent','expire','system','expired'],['sent','supersede','admin','superseded'],
 ['viewed','request_changes','sponsor','changes_requested'],['viewed','accept_for_signing','sponsor','accepted_for_signing'],['viewed','decline','sponsor','declined'],['viewed','withdraw','admin','withdrawn'],['viewed','expire','system','expired'],['viewed','supersede','admin','superseded'],
 ['changes_requested','withdraw','admin','withdrawn'],['changes_requested','supersede','admin','superseded'],
 ['accepted_for_signing','withdraw','admin','withdrawn'],['accepted_for_signing','supersede','admin','superseded'],['accepted_for_signing','expire','system','expired']
];
assert.deepEqual([...REVIEW_STATUSES].sort(),['draft','ready_for_review','sent','viewed','changes_requested','accepted_for_signing','declined','withdrawn','superseded','expired'].sort());
console.log('PASS: exact review status catalogue');
for(const [s,e,r,n] of allowed){assert.equal(nextReviewStatus(s,e,r),n);console.log('PASS: lifecycle '+s+' '+e+' '+r)}
const events=[...new Set(allowed.map(x=>x[1])),'sign','mark_signed','reopen','constructor','__proto__'];
for(const s of REVIEW_STATUSES)for(const e of events)for(const r of ['admin','sponsor','system','anonymous',undefined]){
 if(!allowed.some(a=>a[0]===s&&a[1]===e&&a[2]===r))assert.throws(()=>nextReviewStatus(s,e,r));
}
console.log('PASS: all unlisted event and role combinations rejected');
for(const s of ['signed','fully_signed','active_verbal','constructor','__proto__',null])assert.throws(()=>nextReviewStatus(s,'approve','admin'));
console.log('PASS: invalid and relationship statuses rejected');
