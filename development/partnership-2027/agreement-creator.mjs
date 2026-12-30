// Draft only; legal and operational approval required before use.
import {getAgreementTemplate} from './agreement-catalogue.mjs';
const common=Object.freeze([
{id:'parties',text:'The particulars identify the legal parties, authorised representatives and relevant creator accounts.'},
{id:'duration',text:'The agreed start date, fixed or ongoing duration and review arrangements shall be specified before acceptance.'},
{id:'contributions',text:'Cash, services, content and other contributions shall be specified in the agreed schedule, including any fees, expenses and payment dates. No unspecified minimum contribution is implied.'},
{id:'deliverables',text:'The parties shall agree selected deliverables, platforms, quantities, deadlines, approval arrangements and responsible parties. Audience reach and engagement are not guaranteed.'},
{id:'rights',text:'Ownership of existing materials remains with their respective owners. Ownership of commissioned content and any licence, permitted platforms, duration, territory and editing rights must be expressly agreed before publication.'},
{id:'permissions',text:'Each party shall obtain necessary permissions for materials it supplies. Recording and publication of identifiable participants, interviews and behind-the-scenes material require appropriate permissions and applicable event approval.'},
{id:'disclosure',text:'Promotional content shall comply with applicable advertising disclosure requirements. Neither party shall require misleading claims.'},
{id:'access',text:'Event access, interviews and filming opportunities are subject to agreed arrangements, participant consent, safety requirements and organiser restrictions.'},
{id:'disruption',text:'If a fight or collaboration is postponed or cancelled, the parties shall discuss revised dates, alternative deliverables or appropriate adjustments without limiting mandatory rights.'},
{id:'termination',text:'Notice periods, termination rights, outstanding fees, content removal and continuing licence rights shall be specified in the particulars. Mandatory rights remain unaffected.'},
{id:'acceptance',text:'Changes require recorded mutual acceptance. Authorised representatives must expressly accept the same complete document version before execution.'}
].map(Object.freeze));
const specific={
'2027-creator-connect':{title:'Creator Connect Agreement',text:'Creator listings, profile links and shared announcements shall use approved details and the agreed promotional schedule.'},
'2027-creator-spotlight':{title:'Creator Spotlight Agreement',text:'Promotional graphics, shout-outs and selected content promotion shall follow agreed formats and approvals. Collaboration opportunities do not guarantee additional commissions.'},
'2027-creator-partner':{title:'Creator Partner Agreement',text:'Collaborative videos, interviews with Mrs Wolfie and behind-the-scenes opportunities require agreed schedules, participant consent and event permissions.'},
'2027-media-partner':{title:'Media Partner Agreement',text:'Joint campaigns, photography, videography and co-branded content require agreed production responsibilities, usage rights, approvals and delivery schedules. Exclusivity applies only if expressly agreed.'}
};
export const CREATOR_AGREEMENTS=Object.freeze(Object.fromEntries(Object.entries(specific).map(([id,p])=>[id,Object.freeze({...getAgreementTemplate(id),title:p.title,clauses:Object.freeze([...common,Object.freeze({id:'package-specific',text:p.text})]),requiredParticulars:Object.freeze(['legalParties','duration','contributionSchedule','benefitSchedule','contentRights','approvalProcess','accessPermissions','terminationTerms','governingLaw','signingRepresentatives'])})])));
