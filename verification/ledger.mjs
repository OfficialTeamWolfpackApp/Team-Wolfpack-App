// Private, browser-local manual payment ledger. No Firebase or payment provider access.
export const PACKAGES={
  "2027-bronze": {
    "type": "business",
    "name": "Bronze Sponsor"
  },
  "2027-silver": {
    "type": "business",
    "name": "Silver Sponsor"
  },
  "2027-fight-kit": {
    "type": "business",
    "name": "Fight Kit Sponsor"
  },
  "2027-gold": {
    "type": "business",
    "name": "Gold Sponsor"
  },
  "2027-pack-member": {
    "type": "personal",
    "name": "Pack Member"
  },
  "2027-loyal-supporter": {
    "type": "personal",
    "name": "Loyal Supporter"
  },
  "2027-super-supporter": {
    "type": "personal",
    "name": "Super Supporter"
  },
  "2027-wolfpack-legend": {
    "type": "personal",
    "name": "Wolfpack Legend"
  },
  "2027-creator-connect": {
    "type": "creator",
    "name": "Creator Connect"
  },
  "2027-creator-spotlight": {
    "type": "creator",
    "name": "Creator Spotlight"
  },
  "2027-creator-partner": {
    "type": "creator",
    "name": "Creator Partner"
  },
  "2027-media-partner": {
    "type": "creator",
    "name": "Media Partner"
  },
  "2027-product-partner": {
    "type": "brand",
    "name": "Product Partner"
  },
  "2027-service-partner": {
    "type": "brand",
    "name": "Service Partner"
  },
  "2027-official-brand-partner": {
    "type": "brand",
    "name": "Official Brand Partner"
  },
  "2027-elite-brand-partner": {
    "type": "brand",
    "name": "Elite Brand Partner"
  }
};
export const PROGRAMMES={business:"Business sponsorship",personal:"Individual supporter",creator:"Content creator",brand:"Brand partnership"};
const fail=message=>{throw new Error(message)};
const clean=(v,max,required=false)=>{if(typeof v!=="string"||v.length>max||(required&&!v.trim()))fail("Missing or invalid text");return v.trim()};
const amount=(v,negative=false)=>{if(!Number.isSafeInteger(v)||Math.abs(v)>10000000||(!negative&&v<0))fail("Invalid contribution in pence");return v};
export function dateValid(v){if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+"T00:00:00Z");return Number.isFinite(d.valueOf())&&d.toISOString().slice(0,10)===v}
const date=v=>{if(!dateValid(v))fail("Invalid date");return v};
const oneOf=(v,choices)=>{if(!choices.includes(v))fail("Invalid status");return v};
export function agreement(input){
 const id=clean(input.id,100,true),name=clean(input.name,150,true),programme=oneOf(input.programme,Object.keys(PROGRAMMES)),packageId=clean(input.packageId,100,true);
 if(!Object.hasOwn(PACKAGES,packageId)||PACKAGES[packageId].type!==programme)fail("Package does not match programme");
 const durationType=oneOf(input.durationType??"fixed",["fixed","ongoing"]);
 const start=date(input.start),end=durationType==="ongoing"?(input.end===""||input.end==null?"":fail("Ongoing agreements cannot have an end date")):date(input.end);
 if(end&&end<start)fail("End date cannot precede start date");
 const reviewDate=input.reviewDate==null||input.reviewDate===""?"":date(input.reviewDate);
 if(reviewDate&&(reviewDate<start||(end&&reviewDate>end)))fail("Review date must be within the agreement");
 const cashCommitmentType=oneOf(input.cashCommitmentType??"fixed",["fixed","variable"]);
 const inKindCommitmentType=oneOf(input.inKindCommitmentType??"fixed",["fixed","variable"]);
 const record={id,name,programme,packageId,cashPence:amount(input.cashPence),inKindPence:amount(input.inKindPence),start,end,agreementStatus:oneOf(input.agreementStatus,["draft","signed","ended","cancelled","active_verbal"]),renewalStatus:oneOf(input.renewalStatus,["not_contacted","contacted","renewed","not_renewing","ongoing"])};
 if(durationType==="fixed"&&record.renewalStatus==="ongoing")fail("Ongoing renewal requires ongoing duration");
 if(durationType==="ongoing")record.durationType=durationType;
 if(reviewDate)record.reviewDate=reviewDate;
 if(cashCommitmentType!=="fixed")record.cashCommitmentType=cashCommitmentType;
 if(inKindCommitmentType!=="fixed")record.inKindCommitmentType=inKindCommitmentType;
 return record;
}
export function transaction(input){
 const amountPence=amount(input.amountPence,true);if(amountPence===0)fail("Payment or refund cannot be zero");
 return {id:clean(input.id,100,true),agreementId:clean(input.agreementId,100,true),date:date(input.date),amountPence,reference:clean(input.reference,100,true),status:oneOf(input.status,["pending","verified","rejected"])};
}
export function validateLedger(raw){
 if(!raw||raw.schemaVersion!==1||!Array.isArray(raw.agreements)||!Array.isArray(raw.transactions)||raw.agreements.length>1000||raw.transactions.length>5000)fail("Invalid ledger file");
 const agreements=raw.agreements.map(agreement),transactions=raw.transactions.map(transaction);
 const ids=new Set(agreements.map(x=>x.id));if(ids.size!==agreements.length)fail("Duplicate agreement reference");
 if(new Set(transactions.map(x=>x.id)).size!==transactions.length)fail("Duplicate payment identifier");
 if(transactions.some(t=>!ids.has(t.agreementId)))fail("Payment references an unknown agreement");
 const refs=new Set();for(const t of transactions){const key=t.reference.toLowerCase();if(refs.has(key))fail("Duplicate payment reference");refs.add(key);}
 return {schemaVersion:1,agreements,transactions};
}
export function ukToday(now=new Date()){const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/London",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);const pick=k=>parts.find(p=>p.type===k).value;return pick("year")+"-"+pick("month")+"-"+pick("day")}
export function renewalAlert(a,today){date(today);if(a.durationType==="ongoing")return "Not applicable";if(a.agreementStatus!=="signed"||["renewed","not_renewing"].includes(a.renewalStatus))return "Not applicable";const days=(Date.parse(a.end+"T00:00:00Z")-Date.parse(today+"T00:00:00Z"))/86400000;return days<0?"Expired":days<=30?"Due within 30 days":"Not due"}
export function reviewAlert(a,today){
 date(today);
 if(!a.reviewDate||!["signed","active_verbal"].includes(a.agreementStatus))return "Not applicable";
 const days=(Date.parse(a.reviewDate+"T00:00:00Z")-Date.parse(today+"T00:00:00Z"))/86400000;
 return days<0?"Review overdue":days<=30?"Review within 30 days":"Not due";
}
export function figures(a,transactions,today){
 const received=transactions.filter(t=>t.agreementId===a.id&&t.status==="verified").reduce((sum,t)=>sum+t.amountPence,0);
 const active=["signed","active_verbal"].includes(a.agreementStatus);
 const outstanding=active?Math.max(0,a.cashPence-received):null;
 const paymentStatus=!active?"Not signed":received>a.cashPence?(a.cashCommitmentType==="variable"?"Additional contribution":"Overpaid"):a.cashPence===0&&received===0?"No cash due":outstanding===0?"Paid":received<=0?"Unpaid":"Part paid";
 return {received,outstanding,paymentStatus,renewal:renewalAlert(a,today),review:reviewAlert(a,today)};
}
export function summary(ledger,today){
 const result={signed:0,verbal:0,cashAgreed:0,verbalCashAgreed:0,cashReceived:0,outstanding:0,verbalOutstanding:0,inKindAgreed:0,verbalInKindAgreed:0,due:0,expired:0,reviewsDue:0,reviewsOverdue:0,pendingPayments:0};
 for(const a of ledger.agreements){
  const f=figures(a,ledger.transactions,today);
  result.cashReceived+=f.received;
  if(a.agreementStatus==="signed"){result.signed++;result.cashAgreed+=a.cashPence;result.outstanding+=f.outstanding;result.inKindAgreed+=a.inKindPence;}
  if(a.agreementStatus==="active_verbal"){result.verbal++;result.verbalCashAgreed+=a.cashPence;result.verbalOutstanding+=f.outstanding;result.verbalInKindAgreed+=a.inKindPence;}
  if(f.renewal==="Due within 30 days")result.due++;
  if(f.renewal==="Expired")result.expired++;
  if(f.review==="Review within 30 days")result.reviewsDue++;
  if(f.review==="Review overdue")result.reviewsOverdue++;
 }
 result.pendingPayments=ledger.transactions.filter(t=>t.status==="pending").length;return result;
}
