// Proposal-only recognition catalogue. No badge, role or access permission is awarded here.
export const RECOGNITION=[
  {
    "packageId": "2027-bronze",
    "programme": "business",
    "name": "Bronze Sponsor",
    "badgeId": "partnership_2027_bronze"
  },
  {
    "packageId": "2027-silver",
    "programme": "business",
    "name": "Silver Sponsor",
    "badgeId": "partnership_2027_silver"
  },
  {
    "packageId": "2027-fight-kit",
    "programme": "business",
    "name": "Fight Kit Sponsor",
    "badgeId": "partnership_2027_fight_kit"
  },
  {
    "packageId": "2027-gold",
    "programme": "business",
    "name": "Gold Sponsor",
    "badgeId": "partnership_2027_gold"
  },
  {
    "packageId": "2027-pack-member",
    "programme": "personal",
    "name": "Pack Member",
    "badgeId": "partnership_2027_pack_member"
  },
  {
    "packageId": "2027-loyal-supporter",
    "programme": "personal",
    "name": "Loyal Supporter",
    "badgeId": "partnership_2027_loyal_supporter"
  },
  {
    "packageId": "2027-super-supporter",
    "programme": "personal",
    "name": "Super Supporter",
    "badgeId": "partnership_2027_super_supporter"
  },
  {
    "packageId": "2027-wolfpack-legend",
    "programme": "personal",
    "name": "Wolfpack Legend",
    "badgeId": "partnership_2027_wolfpack_legend"
  },
  {
    "packageId": "2027-creator-connect",
    "programme": "creator",
    "name": "Creator Connect",
    "badgeId": "partnership_2027_creator_connect"
  },
  {
    "packageId": "2027-creator-spotlight",
    "programme": "creator",
    "name": "Creator Spotlight",
    "badgeId": "partnership_2027_creator_spotlight"
  },
  {
    "packageId": "2027-creator-partner",
    "programme": "creator",
    "name": "Creator Partner",
    "badgeId": "partnership_2027_creator_partner"
  },
  {
    "packageId": "2027-media-partner",
    "programme": "creator",
    "name": "Media Partner",
    "badgeId": "partnership_2027_media_partner"
  },
  {
    "packageId": "2027-product-partner",
    "programme": "brand",
    "name": "Product Partner",
    "badgeId": "partnership_2027_product_partner"
  },
  {
    "packageId": "2027-service-partner",
    "programme": "brand",
    "name": "Service Partner",
    "badgeId": "partnership_2027_service_partner"
  },
  {
    "packageId": "2027-official-brand-partner",
    "programme": "brand",
    "name": "Official Brand Partner",
    "badgeId": "partnership_2027_official_brand_partner"
  },
  {
    "packageId": "2027-elite-brand-partner",
    "programme": "brand",
    "name": "Elite Brand Partner",
    "badgeId": "partnership_2027_elite_brand_partner"
  }
];
export const PROGRAMMES={business:"Business Sponsorship",personal:"Individual Supporter",creator:"Content Creator",brand:"Brand Partnership"};
export const CERTIFICATES={business:"Certificate of Sponsorship",personal:"Certificate of Support",creator:"Certificate of Creative Partnership",brand:"Certificate of Brand Partnership"};
export function recognitionDraft(input){
 const item=RECOGNITION.find(x=>x.packageId===input?.packageId&&x.programme===input?.programme);
 if(!item)throw Error("Package does not match programme");
 const text=(v,max,required=true)=>{if(typeof v!=="string"||v.length>max||(required&&!v.trim()))throw Error("Missing or invalid draft information");return v.trim()};
 const date=v=>{if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))throw Error("Invalid date");const d=new Date(v+"T00:00:00Z");if(!Number.isFinite(d.valueOf())||d.toISOString().slice(0,10)!==v)throw Error("Invalid date");return v};
 const start=date(input.start),end=date(input.end);if(end<start)throw Error("End date precedes start date");
 if(input.agreementVerified!==true)throw Error("Confirm the signed agreement has been reviewed");
 const draft={schemaVersion:1,status:"draft",name:text(input.name,150),agreementReference:text(input.agreementReference,100),certificateReference:text(input.certificateReference,100),programme:item.programme,packageId:item.packageId,packageName:item.name,badgeId:item.badgeId,certificateTitle:CERTIFICATES[item.programme],start,end};
 // No contact details, money, agreement notes, profile permissions or user-controlled access roles.
 return {draft,publicProfileProposal:input.publicConsent===true?{status:"draft",displayName:text(input.displayName,100),badgeId:item.badgeId,packageName:item.name,programme:item.programme,validFrom:start,validUntil:end}:null};
}
