// Draft only; legal and operational approval required before use.
import {getAgreementTemplate} from './agreement-catalogue.mjs';
const common=Object.freeze([
{id:'parties',text:'The particulars identify the legal parties, authorised representatives and agreed team, fighter or campaign coverage.'},
{id:'duration',text:'The particulars specify the commencement date, fixed or ongoing duration and any agreed review date. An ongoing partnership has no fixed expiry unless subsequently agreed.'},
{id:'cash',text:'Fixed financial commitments, variable contributions and payment dates shall be expressly identified. Variable support does not imply an unspecified minimum or recurring payment. Previously received contributions shall be distinguished from future commitments.'},
{id:'in-kind',text:'Products, clothing, equipment, services and discounts shall be separately described, including agreed quantities, delivery, ownership or loan terms and any agreed valuation. Where no valuation is agreed, the particulars shall say so rather than imply that the items have no value.'},
{id:'benefits',text:'Only selected benefits and agreed quantities, frequency, placements and delivery dates form contractual commitments. Audience reach, sporting outcomes and future opportunities are not guaranteed.'},
{id:'branding',text:'Each party retains ownership of its existing marks. Promotional use requires agreed permission, scope and approval. Exclusivity or main sponsor designation applies only where expressly agreed.'},
{id:'product-safety',text:'Supplied goods and services must meet applicable legal and safety requirements. Product demonstrations and feedback shall be truthful; neither party is required to make misleading claims.'},
{id:'advertising',text:'Promotional content shall comply with applicable advertising disclosure requirements, including disclosure of gifted products or commercial relationships where required.'},
{id:'disruption',text:'If a fight or campaign is postponed or cancelled, the parties shall discuss revised dates, alternative delivery or appropriate adjustments without limiting mandatory rights.'},
{id:'termination',text:'Notice periods, termination rights, outstanding commitments and treatment of supplied goods and continuing branding permissions shall be agreed in the particulars.'},
{id:'existing-relationship',text:'A written proposal does not itself alter an existing verbal or written partnership, payment history or certificate. Any replacement or amendment must be expressly agreed by both parties, including its effective date.'},
{id:'acceptance',text:'Authorised representatives must expressly accept the same complete document version. Certificate artwork, prior payments and viewing a proposal do not constitute signature of this document.'}
].map(Object.freeze));
const specific={
'2027-product-partner':{title:'Product Partnership Agreement',text:'Product recognition, photographs and honest feedback shall follow the agreed product and promotional schedule. Positive reviews are not guaranteed.'},
'2027-service-partner':{title:'Service Partnership Agreement',text:'The parties shall specify the services, availability, booking arrangements, any agreed discounts and promotional listings. Unspecified services are not included.'},
'2027-official-brand-partner':{title:'Official Brand Partnership Agreement',text:'Featured profiles, demonstrations and dedicated promotional content shall follow agreed campaign schedules, permissions and responsibilities.'},
'2027-elite-brand-partner':{title:'Elite Brand Partnership Agreement',text:'Premium recognition, co-branded campaigns and apparel or equipment branding shall be defined in the agreed benefit schedule. Ongoing and variable support, bespoke promotions and whole-team coverage may be specified without creating an unagreed fixed value, exclusivity or minimum contribution.'}
};
export const BRAND_AGREEMENTS=Object.freeze(Object.fromEntries(Object.entries(specific).map(([id,p])=>[id,Object.freeze({...getAgreementTemplate(id),title:p.title,clauses:Object.freeze([...common,Object.freeze({id:'package-specific',text:p.text})]),requiredParticulars:Object.freeze(['legalParties','coverage','duration','contributionSchedule','inKindSchedule','benefitSchedule','brandingPermissions','terminationTerms','existingRelationship','governingLaw','signingRepresentatives'])})])));
