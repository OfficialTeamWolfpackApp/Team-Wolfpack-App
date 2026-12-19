"use strict";

const fs = require("node:fs");
const assert = require("node:assert/strict");

const {
    initializeTestEnvironment,
    assertSucceeds,
    assertFails
} = require("@firebase/rules-unit-testing");

const {
    ref,
    get,
    set,
    remove,
    update
} = require("firebase/database");

async function main() {

    const env = await initializeTestEnvironment({
        projectId: "demo-team-wolfpack-v121",
        database: {
            host: "127.0.0.1",
            port: 9000,
            rules: fs.readFileSync(
                "../database.v121.rules.json",
                "utf8"
            )
        }
    });

    let passed = 0;

    async function check(name, fn) {
        await fn();
        passed++;
        console.log("PASS: " + name);
    }

    try {

        const publicDb = env.unauthenticatedContext().database();

        const supporterDb = env.authenticatedContext(
            "TestSupporter01",
            {email_verified: true}
        ).database();

        const officialDb = env.authenticatedContext(
            "TestOfficial001",
            {
                email_verified: true,
                officialMember: true
            }
        ).database();

        const adminDb = env.authenticatedContext(
            "TestAdmin00001",
            {
                email_verified: true,
                admin: true
            }
        ).database();

        const indexPath = "officialDirectoryExclusions";

        await env.withSecurityRulesDisabled(async context => {
            await set(ref(context.database(), indexPath), {
                ready: true
            });
        });

        await check("Public visitor can read exclusion index", async () => {
            const snap = await assertSucceeds(
                get(ref(publicDb, indexPath))
            );
            assert.equal(snap.val().ready, true);
        });

        const users = [
            ["Public visitor", publicDb],
            ["Registered supporter", supporterDb],
            ["Official member", officialDb],
            ["Client-side administrator", adminDb]
        ];

        for (const [name, db] of users) {

            await check(name + " cannot replace exclusion index", async () => {
                await assertFails(
                    set(ref(db, indexPath), {ready: false})
                );
            });

            await check(name + " cannot modify exclusion flags", async () => {
                await assertFails(
                    set(ref(db, indexPath + "/excluded/TestFake001"), true)
                );
            });

            await check(name + " cannot delete exclusion index", async () => {
                await assertFails(
                    remove(ref(db, indexPath))
                );
            });

            await check(name + " cannot bypass rules using root update", async () => {
                await assertFails(
                    update(ref(db), {
                        [indexPath + "/ready"]: false
                    })
                );
            });
        }

        await check("Public visitor cannot read private account links", async () => {
            await assertFails(
                get(ref(publicDb, "officialTeamAccountLinks"))
            );
        });

        await check("Supporter cannot read private account links", async () => {
            await assertFails(
                get(ref(supporterDb, "officialTeamAccountLinks"))
            );
        });

        await check("Official member cannot read private account links", async () => {
            await assertFails(
                get(ref(officialDb, "officialTeamAccountLinks"))
            );
        });

        await check("Public visitor cannot read database root", async () => {
            await assertFails(get(ref(publicDb)));
        });

        await check("Public visitor cannot read private supporter records", async () => {
            await assertFails(
                get(ref(publicDb, "supporterProfiles"))
            );
        });

        await check("Privileged backend access can update exclusion index", async () => {
            await env.withSecurityRulesDisabled(async context => {
                await set(
                    ref(context.database(), indexPath),
                    {
                        ready: true,
                        excluded: {TestOfficial001: true}
                    }
                );
            });
        });

        await check("Public visitor can read updated exclusion flag", async () => {
            const snap = await assertSucceeds(
                get(ref(publicDb, indexPath))
            );

            assert.equal(snap.val().ready, true);
            assert.equal(snap.val().excluded.TestOfficial001, true);
        });

        console.log(
            "\nTOTAL SECURITY ASSERTIONS PASSED: " + passed
        );

    } finally {
        await env.cleanup();
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});