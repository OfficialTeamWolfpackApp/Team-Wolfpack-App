import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
// Server-only primitives. Never log or persist the plaintext token.
export function hashInvitationToken(token){
 if(typeof token!=='string'||token.length!==64||!/^[a-f0-9]{64}$/.test(token))throw new Error('Invalid invitation token');
 return createHash('sha256').update(Buffer.from(token,'hex')).digest('hex');
}
export function createInvitationToken(){
 const token=randomBytes(32).toString('hex');
 return Object.freeze({token,tokenHash:hashInvitationToken(token)});
}
export function matchesInvitationToken(token,expectedHash){
 if(typeof expectedHash!=='string'||expectedHash.length!==64||!/^[a-f0-9]{64}$/.test(expectedHash))return false;
 try{return timingSafeEqual(Buffer.from(hashInvitationToken(token),'hex'),Buffer.from(expectedHash,'hex'))}catch{return false}
}
