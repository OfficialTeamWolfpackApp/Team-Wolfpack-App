"use strict";

const {buildDirectoryExclusions} = require("./directory-exclusions");

async function readDirectoryState(database) {
  const [links, profiles] = await Promise.all([
    database.ref("officialTeamAccountLinks").get(),
    database.ref("publicSupporterProfiles").get()
  ]);

  return buildDirectoryExclusions(
    links.val() || {},
    profiles.val() || {}
  );
}

function signature(state) {
  return JSON.stringify(
    Object.keys(state.excluded || {}).sort()
  );
}

async function syncDirectoryExclusions(database) {
  const exclusionsRef = database.ref("officialDirectoryExclusions");

  for (let attempt = 0; attempt < 5; attempt++) {
    const before = await readDirectoryState(database);

    await exclusionsRef.set(before);

    const after = await readDirectoryState(database);

    if (signature(before) === signature(after)) {
      return {
        success: true,
        excludedCount: Object.keys(before.excluded).length
      };
    }
  }

  throw new Error("Directory changed during synchronisation.");
}

module.exports = {
  syncDirectoryExclusions
};
