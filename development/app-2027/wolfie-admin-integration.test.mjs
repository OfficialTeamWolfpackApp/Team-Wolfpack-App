import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
const dir=resolve(process.argv[2]||".");
const read=n=>readFile(resolve(dir,n),"utf8");
const dashboard=await read("admin-dashboard.html"),fights=await read("admin-fights.html");
const section=dashboard.slice(dashboard.indexOf('<section id="admin-mrs-wolfie"'),dashboard.indexOf("<!-- SYSTEM -->"));
assert.ok(section);
const routes=["admin-mrs-wolfie-fights.html","admin-mrs-wolfie-updates.html","admin-mrs-wolfie.html","admin-mrs-wolfie-profiles.html","admin-profiles.html","admin-fights.html","admin-fighter-status.html"];
for(const route of routes){assert.ok(section.includes('href="'+route+'"'),route);assert.match(await read(route),/onAuthStateChanged/)}
assert.match(await read("admin-mrs-wolfie-fights.html"),/mrsWolfieFights/);
assert.match(section,/href="#admin-sponsors"/);assert.match(section,/href="#admin-notifications"/);assert.match(section,/href="mrs-wolfie.html"/);assert.match(section,/target="_blank" rel="noopener noreferrer"/);
assert.match(dashboard,/\.dashboard\s*\{\s*display:none/);assert.match(dashboard,/dashboard.classList.add\(\s*"show"/);assert.match(dashboard,/dashboard.classList.remove\(\s*"show"/);
assert.match(fights,/id="managerContent"\s+style="display:none;"/);
assert.match(fights,/href="admin-mrs-wolfie-fights.html"/);assert.match(fights,/not this legacy fight editor/);
assert.match(section,/No notification is sent by opening these links/);
console.log("PASS: existing authenticated management routes, dedicated published fight source guidance, related tools and retained visibility gates (static).");
