import assert from 'node:assert/strict';
import {validateApplication} from './application-validation.mjs';
const rows=[
  {
    "programme": "business",
    "packageId": "2027-bronze",
    "fixed": 75,
    "min": 75
  },
  {
    "programme": "business",
    "packageId": "2027-silver",
    "fixed": 150,
    "min": 150
  },
  {
    "programme": "business",
    "packageId": "2027-fight-kit",
    "fixed": 300,
    "min": 300
  },
  {
    "programme": "business",
    "packageId": "2027-gold",
    "fixed": null,
    "min": 500
  },
  {
    "programme": "personal",
    "packageId": "2027-pack-member",
    "fixed": 10,
    "min": 10
  },
  {
    "programme": "personal",
    "packageId": "2027-loyal-supporter",
    "fixed": 25,
    "min": 25
  },
  {
    "programme": "personal",
    "packageId": "2027-super-supporter",
    "fixed": 50,
    "min": 50
  },
  {
    "programme": "personal",
    "packageId": "2027-wolfpack-legend",
    "fixed": 100,
    "min": 100
  },
  {
    "programme": "creator",
    "packageId": "2027-creator-connect",
    "fixed": 20,
    "min": 20
  },
  {
    "programme": "creator",
    "packageId": "2027-creator-spotlight",
    "fixed": 50,
    "min": 50
  },
  {
    "programme": "creator",
    "packageId": "2027-creator-partner",
    "fixed": 100,
    "min": 100
  },
  {
    "programme": "creator",
    "packageId": "2027-media-partner",
    "fixed": null,
    "min": null
  },
  {
    "programme": "brand",
    "packageId": "2027-product-partner",
    "fixed": null,
    "min": 50
  },
  {
    "programme": "brand",
    "packageId": "2027-service-partner",
    "fixed": null,
    "min": 100
  },
  {
    "programme": "brand",
    "packageId": "2027-official-brand-partner",
    "fixed": null,
    "min": 250
  },
  {
    "programme": "brand",
    "packageId": "2027-elite-brand-partner",
    "fixed": null,
    "min": 500
  }
];
for(const {programme,packageId,fixed,min} of rows){
 const base={programme,packageId,proposedAmountPence:min===null?null:min*100,contactConsent:true,fullName:'Test Person',location:'Test',email:'test@example.com',bio:'Test enquiry',businessName:'Test business',businessSector:'Test sector',creatorName:'Test channel',portfolio:'Test platform',contributionType:'combined',status:'approved',badges:['admin']};
 const r=validateApplication(base);assert.ok(r.ok,packageId);assert.equal(r.record.status,'new');assert.ok(!Object.hasOwn(r.record,'badges'));
 assert.ok(!validateApplication({...base,contactConsent:false}).ok);
 assert.ok(!validateApplication({...base,programme:'invalid'}).ok);
 assert.ok(!validateApplication({...base,proposedAmountPence:-1}).ok);
 if(min!==null)assert.ok(!validateApplication({...base,proposedAmountPence:min*100-1}).ok);
 if(fixed!==null)assert.ok(!validateApplication({...base,proposedAmountPence:fixed*100+1}).ok);
}
assert.ok(!validateApplication({programme:'business',packageId:'__proto__'}).ok);
console.log('All 16 application package validation scenarios passed.');
