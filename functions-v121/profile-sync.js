"use strict";

const OFFICIAL_SLUGS = new Set([
  "mr-wolfie",
  "mrs-wolfie",
  "greig-sloan",
  "bry-kelly",
  "billy-burton",
  "kelly-mcsporran",
  "richard-davies"
]);

function getLinkedUids(links = {}) {
  return new Set(
    Object.entries(links)
      .filter(([slug, uid]) =>
        OFFICIAL_SLUGS.has(slug) &&
        typeof uid === "string" &&
        uid.trim().length > 0
      )
      .map(([, uid]) => uid)
  );
}

function findDuplicateProfiles(links = {}, profiles = {}) {
  const linkedUids = getLinkedUids(links);

  return Object.keys(profiles)
    .filter(uid => linkedUids.has(uid));
}

module.exports = {
  getLinkedUids,
  findDuplicateProfiles
};
