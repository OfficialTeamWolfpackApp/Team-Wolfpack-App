// Offline rule compatibility rehearsal. Does not deploy or write a candidate file.
import assert from "node:assert/strict";
const newRoots=["partnership2027Private","partnership2027PublicRecognition","partnership2027ApiLimits"];
const existing=["sponsorshipApplications","sponsorshipApplicationLimits"];
const legacy=["profiles","teamMembers","mrsWolfieTeamMembers","sponsors","supporterProfiles","publicSupporterProfiles","officialTeamAccountLinks","memberBadges","officialTeamBadges","memberFeaturedBadges","wolfpackPoints","updates","fights","fighterStatuses","contactEnquiries"];
const own=(o,k)=>Object.hasOwn(o||{},k);
const classify=v=>v===false?"deny":v===true?"allow":typeof v==="string"?"conditional":"absent";
export function reviewCompatibility(data,document,fixture){
 const rules=document?.rules,f=fixture?.rules;
 if(!rules||Array.isArray(rules)||!f||Array.isArray(f))throw Error("INVALID_RULES");
 for(const k of [...newRoots,...existing])assert.equal(f[k]?.[".read"],false),assert.equal(f[k]?.[".write"],false);
 const rootSafe=rules[".read"]===false&&rules[".write"]===false&&!Object.keys(rules).some(k=>k.startsWith("$"));
 const inspect=k=>({path:k,dataPresent:own(data,k),rulePresent:own(rules,k),read:classify(rules[k]?.[".read"]),write:classify(rules[k]?.[".write"])});
 const collisions=newRoots.filter(k=>own(rules,k)||own(data,k));
 const candidate=structuredClone(document);
 if(rootSafe&&!collisions.length)for(const k of newRoots)candidate.rules[k]=structuredClone(f[k]);
 const preserved=Object.keys(rules).every(k=>JSON.stringify(candidate.rules[k])===JSON.stringify(rules[k]));
 const added=Object.keys(candidate.rules).filter(k=>!own(rules,k));
 assert.ok(preserved);
 return {rootSafe,legacy:legacy.map(inspect),existing:existing.map(inspect),newRoots:newRoots.map(inspect),collisions,unchangedExistingRules:preserved,additiveCandidateRoots:added,fixtureRootExcluded:!own(candidate.rules,"legacyCompatibilityFixture")||own(rules,"legacyCompatibilityFixture"),legacyAdminMigrationRequired:true,productionActivationAllowed:false};
}
