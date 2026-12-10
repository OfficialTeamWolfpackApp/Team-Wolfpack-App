import assert from "node:assert/strict";
import {pence,money} from "./financial-panel-model.mjs";
for(const [v,n] of [["0.01",1],["1.2",120],["100000",10000000],[" 12.34 ",1234]])assert.equal(pence(v),n);
for(const x of ["0","-1","1.001","1e2","100000.01","NaN","",null])assert.throws(()=>pence(x));
assert.equal(money(1234),"£12.34");console.log("PASS: exact integer-pence parsing, invalid amount rejection and GBP display.");
