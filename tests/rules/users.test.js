// Security rules tests: sign up, profiles, usernames and profile photos.
const { describe, it, before, beforeEach, after } = require("node:test");
const { assertFails, assertSucceeds } = require("@firebase/rules-unit-testing");
const { collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc, writeBatch } = require("firebase/firestore");
const { startTestDatabase, seedData, createDatabaseFor } = require("./helpers");

let testEnvironment;
let databaseFor;

// Returns the profile a new user writes when signing up.
function createNewProfile(username, values = {}) {
  return {
    username, displayName: username, bio: "", hasPhoto: false, mood: null,
    moodUpdatedAt: null, role: "user", banned: false, createdAt: serverTimestamp(), ...values,
  };
}

// Signs up as uid: the profile and the username in one batch (like the app).
function signUp(db, uid, username, profileValues = {}) {
  const batch = writeBatch(db);
  batch.set(doc(db, "users", uid), createNewProfile(username, profileValues));
  batch.set(doc(db, "usernames", username), { uid });
  return batch.commit();
}

// Changes maya's username in one batch: claim the new one, give up the old one.
function changeUsername(db, newUsername) {
  const batch = writeBatch(db);
  batch.set(doc(db, "usernames", newUsername), { uid: "maya" });
  batch.delete(doc(db, "usernames", "maya"));
  batch.update(doc(db, "users", "maya"), { username: newUsername, displayName: newUsername });
  return batch.commit();
}

before(async () => {
  testEnvironment = await startTestDatabase("demo-feeltok-users");
  databaseFor = createDatabaseFor(testEnvironment);
});
beforeEach(() => seedData(testEnvironment));
after(() => testEnvironment.cleanup());

describe("Sign up", () => {
  it("a new user can create their profile and username together", () =>
    assertSucceeds(signUp(databaseFor("newbie"), "newbie", "new_user")));
  it("a username that is already taken is refused", () =>
    assertFails(signUp(databaseFor("newbie"), "newbie", "maya")));
  it("nobody can sign up as an admin", () =>
    assertFails(signUp(databaseFor("newbie"), "newbie", "sneaky", { role: "admin" })));
  it("a new profile with extra fields is refused", () =>
    assertFails(signUp(databaseFor("newbie"), "newbie", "sneaky", { isVerified: true })));
  it("a username with capital letters or spaces is refused", () =>
    assertFails(signUp(databaseFor("newbie"), "newbie", "Bad Name")));
  it("a profile can't be created without claiming the username", () =>
    assertFails(setDoc(doc(databaseFor("newbie"), "users/newbie"), createNewProfile("newbie"))));
  it("nobody can create a profile for someone else", () =>
    assertFails(signUp(databaseFor("sam"), "newbie", "newbie")));
});

describe("Reading profiles", () => {
  it("a logged-out visitor can read one profile", () =>
    assertSucceeds(getDoc(doc(databaseFor(null), "users/maya"))));
  it("anyone can check whether a username is taken", () =>
    assertSucceeds(getDoc(doc(databaseFor(null), "usernames/maya"))));
  it("a normal user can't list all users", () =>
    assertFails(getDocs(collection(databaseFor("sam"), "users"))));
  it("a logged-out visitor can't list all users", () =>
    assertFails(getDocs(collection(databaseFor(null), "users"))));
});

describe("Editing my profile", () => {
  it("a user can change their bio", () =>
    assertSucceeds(updateDoc(doc(databaseFor("maya"), "users/maya"), { bio: "Coffee and kind words." })));
  it("a bio longer than 150 characters is refused", () =>
    assertFails(updateDoc(doc(databaseFor("maya"), "users/maya"), { bio: "x".repeat(151) })));
  it("a user can change their mood to one of the 6 moods", () =>
    assertSucceeds(updateDoc(doc(databaseFor("maya"), "users/maya"), { mood: "funny", moodUpdatedAt: serverTimestamp() })));
  it("a post type can't be used as a mood", () =>
    assertFails(updateDoc(doc(databaseFor("maya"), "users/maya"), { mood: "gratitude" })));
  it("a user can't make themselves an admin", () =>
    assertFails(updateDoc(doc(databaseFor("maya"), "users/maya"), { role: "admin" })));
  it("a blocked user can't unblock themselves", () =>
    assertFails(updateDoc(doc(databaseFor("bob"), "users/bob"), { banned: false })));
  it("a user can't edit someone else's profile", () =>
    assertFails(updateDoc(doc(databaseFor("sam"), "users/maya"), { bio: "hacked" })));
  it("hasPhoto can't be set to true without a photo", () =>
    assertFails(updateDoc(doc(databaseFor("maya"), "users/maya"), { hasPhoto: true })));
  it("a user can save a profile photo together with hasPhoto", () => {
    const db = databaseFor("maya");
    const batch = writeBatch(db);
    batch.set(doc(db, "profileImages/maya"), { data: "base64photo", updatedAt: serverTimestamp() });
    batch.update(doc(db, "users/maya"), { hasPhoto: true });
    return assertSucceeds(batch.commit());
  });
  it("a user can't save a photo as someone else", () =>
    assertFails(setDoc(doc(databaseFor("sam"), "profileImages/maya"), { data: "x", updatedAt: serverTimestamp() })));
});

describe("Changing the username", () => {
  it("a user can swap to a free username in one step", () =>
    assertSucceeds(changeUsername(databaseFor("maya"), "maya_k")));
  it("a user can't take a username that belongs to someone else", () =>
    assertFails(changeUsername(databaseFor("maya"), "leo")));
  it("a user can't give away someone else's username", () =>
    assertFails(deleteDoc(doc(databaseFor("maya"), "usernames/leo"))));
});

describe("Deleting my account", () => {
  it("a user can delete their own profile", () =>
    assertSucceeds(deleteDoc(doc(databaseFor("sam"), "users/sam"))));
  it("a user can't delete someone else's profile", () =>
    assertFails(deleteDoc(doc(databaseFor("sam"), "users/maya"))));
});
