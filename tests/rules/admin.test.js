// Security rules tests: what admins can do (block users, delete any post),
// and what they and blocked users can't do.
const { describe, it, before, beforeEach, after } = require("node:test");
const { assertFails, assertSucceeds } = require("@firebase/rules-unit-testing");
const { collection, deleteDoc, doc, getCountFromServer, getDocs, updateDoc } = require("firebase/firestore");
const { startTestDatabase, seedData, createDatabaseFor } = require("./helpers");

let testEnvironment;
let databaseFor;

before(async () => {
  testEnvironment = await startTestDatabase("demo-feeltok-admin");
  databaseFor = createDatabaseFor(testEnvironment);
});
beforeEach(() => seedData(testEnvironment));
after(() => testEnvironment.cleanup());

describe("Admins", () => {
  it("an admin can list all users (Users table)", () =>
    assertSucceeds(getDocs(collection(databaseFor("admin"), "users"))));
  it("an admin can count users (dashboard)", () =>
    assertSucceeds(getCountFromServer(collection(databaseFor("admin"), "users"))));
  it("an admin can block a user", () =>
    assertSucceeds(updateDoc(doc(databaseFor("admin"), "users/maya"), { banned: true })));
  it("an admin can unblock a user", () =>
    assertSucceeds(updateDoc(doc(databaseFor("admin"), "users/bob"), { banned: false })));
  it("an admin can't block themselves", () =>
    assertFails(updateDoc(doc(databaseFor("admin"), "users/admin"), { banned: true })));
  it("an admin can only change banned, not other fields", () =>
    assertFails(updateDoc(doc(databaseFor("admin"), "users/maya"), { banned: true, bio: "changed" })));
  it("an admin can't make someone else an admin", () =>
    assertFails(updateDoc(doc(databaseFor("admin"), "users/maya"), { role: "admin" })));
  it("an admin can delete any post", () =>
    assertSucceeds(deleteDoc(doc(databaseFor("admin"), "posts/maya-post"))));
});

describe("Normal users can't do admin things", () => {
  it("a normal user can't block someone", () =>
    assertFails(updateDoc(doc(databaseFor("sam"), "users/maya"), { banned: true })));
  it("a normal user can't count all users", () =>
    assertFails(getCountFromServer(collection(databaseFor("sam"), "users"))));
});

describe("Blocked users", () => {
  it("a blocked user can still read the feed", () =>
    assertSucceeds(getDocs(collection(databaseFor("bob"), "posts"))));
  it("a blocked user can't delete their own post", () =>
    assertFails(deleteDoc(doc(databaseFor("bob"), "posts/bob-post"))));
  it("a blocked user can't unblock themselves", () =>
    assertFails(updateDoc(doc(databaseFor("bob"), "users/bob"), { banned: false })));
});
