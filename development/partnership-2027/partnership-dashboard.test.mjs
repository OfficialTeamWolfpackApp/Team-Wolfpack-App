import assert from "node:assert/strict";
import {createDashboardReader} from "./app-check-staging/public/partnership-dashboard.mjs";
const calls=[],client={clear(){},async call(route,body){calls.push([route,body]);if(route==="tracking/list")return [{applicationReference:"one",packageName:"Pack Member",status:"approved",private:"never"}];if(route==="dashboard/list")throw Object.assign(Error("denied"),{code:"REQUEST_FAILED"});return {packageName:"Pack Member",status:"approved",private:"never"}}};
const r=createDashboardReader(client);assert.deepEqual((await r.list("owner")).rows,[{id:"one",label:"Pack Member • approved"}]);assert.equal(JSON.stringify(await r.detail("one","account/detail")).includes("never"),false);
await assert.rejects(r.detail("other","account/detail"),/INVALID_SELECTION/);await assert.rejects(r.detail("one","finance/summary"),/INVALID_SELECTION/);
await assert.rejects(r.list("admin"),/denied/);await assert.rejects(r.detail("one","account/detail"),/INVALID_SELECTION/);
r.clear();await assert.rejects(r.detail("one","profile/badge"),/INVALID_SELECTION/);
const closed=createDashboardReader({clear(){},call(){throw Object.assign(Error("closed"),{code:"CLIENT_DISABLED"})}});await assert.rejects(closed.list("owner"),{code:"CLIENT_DISABLED"});await assert.rejects(closed.list("admin"),{code:"CLIENT_DISABLED"});
console.log("PASS: owner/admin read routing, minimal projections, denied access, stale selection clearing and closed gate. Mock API; no network.");
