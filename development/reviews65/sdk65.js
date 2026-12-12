import {initializeApp as init} from 'firebase/app';
import {getDatabase as get,connectDatabaseEmulator} from 'firebase/database';
export {ref,child,onValue,serverTimestamp,set,remove} from 'firebase/database';
export function initializeApp(){return init({projectId:'demo-pack',databaseURL:'https://demo-pack.firebaseio.com'})}
export function getDatabase(app){const db=get(app);connectDatabaseEmulator(db,'127.0.0.1',9123,{mockUserToken:{sub:window.uid,user_id:window.uid}});return db}
export function getAuth(){return {currentUser:{uid:window.uid}}}
export function onAuthStateChanged(auth,fn){fn(auth.currentUser);window.logout=()=>{auth.currentUser=null;fn(null)}}
export class ReCaptchaEnterpriseProvider{}
export function initializeAppCheck(){}
import {runTransaction as send} from 'firebase/database';
export async function runTransaction(...args){
 if(window.hold)await new Promise(resolve=>window.release=resolve);
 return send(...args);
}
