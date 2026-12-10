import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const read=async name=>JSON.parse(await readFile(new URL(name,import.meta.url),"utf8"));
const fixture=await read("rtdb-api-only-fixture.json");
delete fixture.rules.legacyCompatibilityFixture;
const candidate=await read("staging-2027-database.rules.json");
assert.deepEqual(candidate,fixture);
function check(node){for(const [key,v] of Object.entries(node)){if(key===".read"||key===".write")assert.equal(v,false);else if(key===".indexOn"){assert.ok(Array.isArray(v)&&v.every(s=>typeof s==="string"))}else {assert.ok(!key.startsWith(".")&&!key.startsWith("$")&&v&&typeof v==="object"&&!Array.isArray(v));check(v)}}}
assert.equal(candidate.rules[".read"],false);assert.equal(candidate.rules[".write"],false);check(candidate.rules);
console.log("PASS: staging rules candidate preserves tested API-only indexes, denies all direct client access, excludes legacy emulator grants. No deployment or network calls.");
