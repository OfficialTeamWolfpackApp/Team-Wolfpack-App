"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  findDuplicateProfiles
} = require("./profile-sync");

test("Richard Davies duplicate is identified", () => {
  assert.deepEqual(
    findDuplicateProfiles(
      {"richard-davies": "richard-uid"},
      {"richard-uid": {name: "Richard Davies"}}
    ),
    ["richard-uid"]
  );
});

test("All seven official accounts are identified", () => {
  const slugs = [
    "mr-wolfie", "mrs-wolfie", "greig-sloan",
    "bry-kelly", "billy-burton",
    "kelly-mcsporran", "richard-davies"
  ];

  const links = Object.fromEntries(
    slugs.map((slug, i) => [slug, `uid-${i}`])
  );

  const profiles = Object.fromEntries(
    slugs.map((slug, i) => [`uid-${i}`, {name: slug}])
  );

  assert.equal(
    findDuplicateProfiles(links, profiles).length, 7
  );
});

test("Genuine supporters remain unaffected", () => {
  assert.deepEqual(
    findDuplicateProfiles(
      {"richard-davies": "official-uid"},
      {"supporter-uid": {name: "Supporter"}}
    ),
    []
  );
});

test("Matching names do not cause false duplicates", () => {
  assert.deepEqual(
    findDuplicateProfiles(
      {"richard-davies": "official-uid"},
      {"different-uid": {name: "Richard Davies"}}
    ),
    []
  );
});

test("Unlinked accounts are no longer duplicates", () => {
  assert.deepEqual(
    findDuplicateProfiles(
      {},
      {"richard-uid": {name: "Richard Davies"}}
    ),
    []
  );
});

test("Unknown official profile slugs are ignored", () => {
  assert.deepEqual(
    findDuplicateProfiles(
      {"unknown-member": "uid"},
      {"uid": {name: "Supporter"}}
    ),
    []
  );
});

test("Empty database records are handled safely", () => {
  assert.deepEqual(findDuplicateProfiles({}, {}), []);
});
