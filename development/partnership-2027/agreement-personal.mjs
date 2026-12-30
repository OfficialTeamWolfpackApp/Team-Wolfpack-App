// Draft only: consumer terms require legal review before publication.
import {getAgreementTemplate} from './agreement-catalogue.mjs';
const common=Object.freeze([
 {id:'parties',text:'The agreement particulars identify the legal parties and their contact details.'},
 {id:'duration',text:'The agreed start date, fixed or ongoing duration and renewal arrangements shall be specified before acceptance.'},
 {id:'contributions',text:'The particulars shall specify the total price or agreed contribution, payment schedule, any delivery charges and whether contributions are fixed or variable. No unspecified minimum contribution is implied.'},
 {id:'recognition',text:'Public recognition is optional. The supporter may choose private recognition without forfeiting other agreed benefits. Publication of names, photographs or profiles requires appropriate permission.'},
 {id:'benefits',text:'Only selected benefits in the agreed schedule are promised. Digital and physical rewards, quantities and delivery arrangements shall be specified before acceptance.'},
 {id:'disruption',text:'If a fight or promotional activity is postponed or cancelled, the parties shall discuss alternative delivery or appropriate remedies, without limiting statutory rights.'},
 {id:'consumer-rights',text:'Applicable statutory consumer rights remain unaffected. Before acceptance, Team Wolfpack shall provide applicable cancellation information, refund arrangements and required pre-contract information. No blanket waiver of cancellation rights applies.'},
 {id:'privacy',text:'Personal information shall be handled in accordance with applicable data protection law and the applicable privacy notice.'},
 {id:'changes',text:'Changes to agreed terms require recorded acceptance by both parties and do not remove accrued statutory rights.'},
 {id:'acceptance',text:'The parties must review the complete terms and schedules and expressly accept the same document version. Any required age or representative authority checks must be completed before acceptance.'}
].map(Object.freeze));
const specific={
 '2027-pack-member':{title:'Pack Member Supporter Agreement',text:'Digital badge, certificate and supporter recognition shall be delivered as selected. Public supporter wall listing is optional.'},
 '2027-loyal-supporter':{title:'Loyal Supporter Agreement',text:'Thank-you messages, shared posters and behind-the-scenes updates shall follow the agreed schedule and privacy preferences.'},
 '2027-super-supporter':{title:'Super Supporter Agreement',text:'The selected signed photograph and personalised graphic shall have agreed format, quantity and delivery arrangements. Public shout-outs require permission.'},
 '2027-wolfpack-legend':{title:'Wolfpack Legend Supporter Agreement',text:'The selected signed keepsake and personalised video shall have agreed delivery arrangements. Priority ticket enquiries do not guarantee admission or free tickets.'}
};
export const PERSONAL_AGREEMENTS=Object.freeze(Object.fromEntries(Object.entries(specific).map(([id,p])=>[id,Object.freeze({...getAgreementTemplate(id),title:p.title,clauses:Object.freeze([...common,Object.freeze({id:'package-specific',text:p.text})]),requiredParticulars:Object.freeze(['legalParties','duration','contributionSchedule','benefitSchedule','recognitionPreferences','deliveryTerms','consumerCancellationInformation','privacyNotice','governingLaw','signingRepresentatives'])})])));
