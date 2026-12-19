"use strict";

const {getLinkedUids} = require("./profile-sync");

function buildDirectoryExclusions(links = {}, profiles = {}) {
  const linkedUids = getLinkedUids(links || {});

  const excluded = Object.fromEntries(
    Object.keys(profiles || {})
      .filter(uid => linkedUids.has(uid))
      .map(uid => [uid, true])
  );

  return {
    ready: true,
    excluded
  };
}

module.exports = {
  buildDirectoryExclusions
};
