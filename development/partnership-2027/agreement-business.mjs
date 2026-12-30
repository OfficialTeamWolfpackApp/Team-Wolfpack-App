// Draft wording for review; not approved for sending or signing.
import {getAgreementTemplate} from './agreement-catalogue.mjs';
const common=Object.freeze([
 {id:'parties',text:'The parties shall identify their legal names, addresses and authorised representatives in the agreement particulars.'},
 {id:'duration',text:'The partnership begins on the agreed start date and continues for the fixed term or on an ongoing basis as specified in the particulars.'},
 {id:'contributions',text:'Cash, goods and services are payable or deliverable only as expressly specified in the agreed contribution schedule. Variable support does not create an unspecified minimum payment obligation.'},
 {id:'benefits',text:'Team Wolfpack shall deliver the selected benefits in the agreed schedule. Quantities, placement, frequency and deadlines must be expressly agreed. Audience reach, sporting results and ticket availability are not guaranteed.'},
 {id:'branding',text:'Each party retains ownership of its branding. Use of the other party’s marks requires permission and is limited to agreed promotional purposes. Neither party may imply an endorsement beyond the agreed scope.'},
 {id:'disruption',text:'If a fight is postponed, cancelled or affected by injury or event restrictions, the parties shall discuss reasonable alternative delivery, revised dates or an appropriate adjustment to undelivered benefits.'},
 {id:'advertising',text:'The parties shall comply with applicable advertising disclosure requirements and shall not require misleading promotional claims.'},
 {id:'termination',text:'Notice periods, termination rights, remedies for breach and treatment of outstanding contributions or undelivered benefits must be agreed in the particulars. Mandatory legal rights remain unaffected.'},
 {id:'changes',text:'Changes to agreed terms require recorded acceptance by both parties. A revised proposal does not replace an existing agreement until accepted.'},
 {id:'acceptance',text:'The agreement is ready for execution only after the parties have reviewed the complete particulars, schedules and terms and their authorised representatives have expressly accepted the same document version.'}
].map(Object.freeze));
const specific={
 '2027-bronze':{title:'Bronze Sponsorship Agreement',text:'Shared announcements, app logo display and recognition shall follow the agreed promotional schedule; no exclusive placement is implied.'},
 '2027-silver':{title:'Silver Sponsorship Agreement',text:'The sponsor shall supply approved business details and artwork. Dedicated profile content, selected posters and promotional posts shall be specified in the benefit schedule.'},
 '2027-fight-kit':{title:'Fight Kit Sponsorship Agreement',text:'Kit branding requires agreed artwork, placement, dimensions and production deadlines, subject to applicable event rules and organiser approval. Alternative delivery shall be discussed if the agreed kit cannot be used.'},
 '2027-gold':{title:'Gold Sponsorship Agreement',text:'Premium placement and priority promotion shall be defined in the benefit schedule. Ticket opportunities do not guarantee admission or complimentary tickets unless expressly agreed.'}
};
export const BUSINESS_AGREEMENTS=Object.freeze(Object.fromEntries(Object.entries(specific).map(([id,p])=>{
 const base=getAgreementTemplate(id);
 return [id,Object.freeze({...base,title:p.title,clauses:Object.freeze([...common,Object.freeze({id:'package-specific',text:p.text})]),requiredParticulars:Object.freeze(['legalParties','duration','contributionSchedule','benefitSchedule','brandingPermissions','terminationTerms','governingLaw','signingRepresentatives'])})];
})));
