// Draft server-side application contract. Not a deployed Firebase function.
// Import into the actual submission backend only after security review.
const CATALOGUE = {
  "2027-bronze": {
    "type": "business",
    "fixedPence": 7500,
    "minPence": 7500,
    "basis": "annual contribution"
  },
  "2027-silver": {
    "type": "business",
    "fixedPence": 15000,
    "minPence": 15000,
    "basis": "annual contribution"
  },
  "2027-fight-kit": {
    "type": "business",
    "fixedPence": 30000,
    "minPence": 30000,
    "basis": "annual contribution"
  },
  "2027-gold": {
    "type": "business",
    "fixedPence": null,
    "minPence": 50000,
    "basis": "annual contribution"
  },
  "2027-pack-member": {
    "type": "personal",
    "fixedPence": 1000,
    "minPence": 1000,
    "basis": "annual contribution"
  },
  "2027-loyal-supporter": {
    "type": "personal",
    "fixedPence": 2500,
    "minPence": 2500,
    "basis": "annual contribution"
  },
  "2027-super-supporter": {
    "type": "personal",
    "fixedPence": 5000,
    "minPence": 5000,
    "basis": "annual contribution"
  },
  "2027-wolfpack-legend": {
    "type": "personal",
    "fixedPence": 10000,
    "minPence": 10000,
    "basis": "annual contribution"
  },
  "2027-creator-connect": {
    "type": "creator",
    "fixedPence": 2000,
    "minPence": 2000,
    "basis": "annual contribution"
  },
  "2027-creator-spotlight": {
    "type": "creator",
    "fixedPence": 5000,
    "minPence": 5000,
    "basis": "annual contribution"
  },
  "2027-creator-partner": {
    "type": "creator",
    "fixedPence": 10000,
    "minPence": 10000,
    "basis": "annual contribution"
  },
  "2027-media-partner": {
    "type": "creator",
    "fixedPence": null,
    "minPence": null,
    "basis": "bespoke agreement"
  },
  "2027-product-partner": {
    "type": "brand",
    "fixedPence": null,
    "minPence": 5000,
    "basis": "product value"
  },
  "2027-service-partner": {
    "type": "brand",
    "fixedPence": null,
    "minPence": 10000,
    "basis": "service value"
  },
  "2027-official-brand-partner": {
    "type": "brand",
    "fixedPence": null,
    "minPence": 25000,
    "basis": "annual value"
  },
  "2027-elite-brand-partner": {
    "type": "brand",
    "fixedPence": null,
    "minPence": 50000,
    "basis": "annual value"
  }
};
const FIELDS={fullName:100,businessName:120,email:254,telephone:40,location:100,website:300,businessSector:150,displayName:100,socialHandle:150,creatorName:120,portfolio:300,contributionType:20,preferredStart:10,bio:1500,message:1500};
export function validateApplication(input){
 if(!input||typeof input!=='object'||Array.isArray(input))return {ok:false,error:'INVALID_FIELDS'};
 const {programme,packageId,proposedAmountPence,contactConsent}=input;
 const rule=typeof packageId==='string'&&Object.hasOwn(CATALOGUE,packageId)?CATALOGUE[packageId]:null;
 if(!rule||rule.type!==programme||contactConsent!==true)return {ok:false,error:'INVALID_FIELDS'};
 if(proposedAmountPence===null){if(rule.minPence!==null)return {ok:false,error:'INVALID_AMOUNT'};}
 else if(!Number.isSafeInteger(proposedAmountPence)||proposedAmountPence<0||proposedAmountPence>10000000||(rule.minPence!==null&&proposedAmountPence<rule.minPence)||(rule.fixedPence!==null&&proposedAmountPence!==rule.fixedPence))return {ok:false,error:'INVALID_AMOUNT'};
 const details={};
 for(const [key,max] of Object.entries(FIELDS)){const value=input[key]??'';if(typeof value!=='string'||value.length>max)return {ok:false,error:'INVALID_FIELDS'};details[key]=value.trim();}
 if(details.fullName.length<2||!details.location||!details.bio||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email))return {ok:false,error:'INVALID_FIELDS'};
 if(details.website){try{if(new URL(details.website).protocol!=='https:')return {ok:false,error:'INVALID_FIELDS'};}catch{return {ok:false,error:'INVALID_FIELDS'};}}
 if(details.preferredStart){if(!/^\d{4}-\d{2}-\d{2}$/.test(details.preferredStart))return {ok:false,error:'INVALID_FIELDS'};const date=new Date(details.preferredStart+'T00:00:00Z');if(isNaN(date.valueOf())||date.toISOString().slice(0,10)!==details.preferredStart)return {ok:false,error:'INVALID_FIELDS'};}
 if(programme==='business'&&(!details.businessName||!details.businessSector))return {ok:false,error:'INVALID_FIELDS'};
 if(programme==='creator'&&(!details.creatorName||!details.portfolio))return {ok:false,error:'INVALID_FIELDS'};
 if(programme==='brand'&&(!details.businessName||!['financial','product','service','combined'].includes(details.contributionType)))return {ok:false,error:'INVALID_FIELDS'};
 const fieldsByProgramme={business:['businessName','businessSector'],personal:['displayName','socialHandle'],creator:['creatorName','portfolio'],brand:['businessName','contributionType']};
 const conditional=['businessName','businessSector','displayName','socialHandle','creatorName','portfolio','contributionType'];
 for(const key of conditional)if(!fieldsByProgramme[programme].includes(key))delete details[key];
 // Never accept client-supplied status, roles, badges, timestamps or payment verification.
 return {ok:true,record:{schemaVersion:2027,type:programme,packageId,sponsorshipInterest:packageId,contributionBasis:rule.basis,proposedAmountPence,contactConsent:true,...details,status:'new'}};
}
