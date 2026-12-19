"use strict";

const {initializeApp} = require("firebase-admin/app");
const {getDatabase} = require("firebase-admin/database");
const {onValueWritten} = require("firebase-functions/v2/database");
const {syncDirectoryExclusions} = require("./directory-sync");

const emulator = process.env.FUNCTIONS_EMULATOR === "true";

if (emulator) {
  if (process.env.FIREBASE_DATABASE_EMULATOR_HOST !== "127.0.0.1:9000") {
    throw new Error("V121 emulator safety check failed.");
  }

  initializeApp({
    projectId: "demo-team-wolfpack-v121",
    databaseURL: "http://127.0.0.1:9000?ns=demo-team-wolfpack-v121-default-rtdb"
  });
} else {
  initializeApp();
}

const options = {
  instance: emulator
    ? "demo-team-wolfpack-v121-default-rtdb"
    : "team-wolfpack-app-default-rtdb",
  region: emulator ? "us-central1" : "europe-west1",
  maxInstances: 1,
  concurrency: 1,
  retry: true
};

async function synchronise() {
  const result = await syncDirectoryExclusions(getDatabase());
  console.log("V121 directory synchronisation", result);
}

exports.syncOfficialPublicDirectoryV121 = onValueWritten(
  {
    ...options,
    ref: "/officialTeamAccountLinks/{slug}"
  },
  synchronise
);

exports.syncPublicSupporterDirectoryV121 = onValueWritten(
  {
    ...options,
    ref: "/publicSupporterProfiles/{uid}"
  },
  async event => {
    if (event.data.before.exists() === event.data.after.exists()) {
      return;
    }

    await synchronise();
  }
);
