// Security rules tests: invite codes, adding and removing friends, and the
// chat between two friends.
const { describe, it, before, beforeEach, after } = require("node:test");
const { assertFails, assertSucceeds } = require("@firebase/rules-unit-testing");
const { collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, where, writeBatch } = require("firebase/firestore");
const { startTestDatabase, seedData, createDatabaseFor } = require("./helpers");

let testEnvironment;
let databaseFor;

// uid uses an invite code: marks the code as used and creates the friendship
// (the two IDs sorted), in one batch, like the app's transaction.
function redeemCode(db, uid, code, ownerId) {
  const members = [uid, ownerId].sort();
  const batch = writeBatch(db);
  batch.update(doc(db, "inviteCodes", code), { usedBy: uid, usedAt: serverTimestamp() });
  batch.set(doc(db, "friendships", members.join("_")), { members, inviteCode: code, createdAt: serverTimestamp() });
  return batch.commit();
}

// Returns a new chat message from uid.
function createMessage(uid, text = "Hey!") {
  return { senderId: uid, text, createdAt: serverTimestamp() };
}

before(async () => {
  testEnvironment = await startTestDatabase("demo-feeltok-friends");
  databaseFor = createDatabaseFor(testEnvironment);
});
beforeEach(() => seedData(testEnvironment));
after(() => testEnvironment.cleanup());

describe("Invite codes", () => {
  it("a user can make an invite code for themselves", () =>
    assertSucceeds(setDoc(doc(databaseFor("sam"), "inviteCodes/SAMXYZ"), { ownerId: "sam", usedBy: null, usedAt: null, createdAt: serverTimestamp() })));
  it("a code with look-alike characters (0, O, 1, I) is refused", () =>
    assertFails(setDoc(doc(databaseFor("sam"), "inviteCodes/SAM0O1"), { ownerId: "sam", usedBy: null, usedAt: null, createdAt: serverTimestamp() })));
  it("a user can't make a code in someone else's name", () =>
    assertFails(setDoc(doc(databaseFor("sam"), "inviteCodes/SAMXYZ"), { ownerId: "maya", usedBy: null, usedAt: null, createdAt: serverTimestamp() })));
  it("a blocked user can't make a code", () =>
    assertFails(setDoc(doc(databaseFor("bob"), "inviteCodes/BOBXYZ"), { ownerId: "bob", usedBy: null, usedAt: null, createdAt: serverTimestamp() })));
  it("a logged-out visitor can't read invite codes", () =>
    assertFails(getDoc(doc(databaseFor(null), "inviteCodes/MAYA22"))));
});

describe("Adding a friend with a code", () => {
  it("a user becomes friends by using someone's unused code", () =>
    assertSucceeds(redeemCode(databaseFor("sam"), "sam", "MAYA22", "maya")));
  it("a user can't use their own code", () =>
    assertFails(redeemCode(databaseFor("maya"), "maya", "MAYA22", "maya")));
  it("a code that was already used is refused", () =>
    assertFails(redeemCode(databaseFor("maya"), "maya", "USEDAA", "sam")));
  it("a friendship can't be created without a real code", () =>
    assertFails(setDoc(doc(databaseFor("sam"), "friendships/maya_sam"), { members: ["maya", "sam"], inviteCode: "NOCODE", createdAt: serverTimestamp() })));
  it("two people who are already friends can't be added again", async () => {
    const db = databaseFor("leo");
    await assertFails(redeemCode(db, "leo", "MAYA22", "maya"));
  });
  it("a blocked user can't add friends", () =>
    assertFails(redeemCode(databaseFor("bob"), "bob", "MAYA22", "maya")));
});

describe("Friend list and removing a friend", () => {
  it("a user can list their own friendships", () =>
    assertSucceeds(getDocs(query(collection(databaseFor("maya"), "friendships"), where("members", "array-contains", "maya")))));
  it("a user can't list other people's friendships", () =>
    assertFails(getDocs(collection(databaseFor("sam"), "friendships"))));
  it("a stranger can't read a friendship", () =>
    assertFails(getDoc(doc(databaseFor("sam"), "friendships/leo_maya"))));
  it("either friend can remove the friendship", () =>
    assertSucceeds(deleteDoc(doc(databaseFor("maya"), "friendships/leo_maya"))));
  it("a stranger can't remove someone's friendship", () =>
    assertFails(deleteDoc(doc(databaseFor("sam"), "friendships/leo_maya"))));
});

describe("Chat between friends", () => {
  it("a friend can read the chat", () =>
    assertSucceeds(getDocs(collection(databaseFor("maya"), "friendships/leo_maya/messages"))));
  it("a friend can send a message", () =>
    assertSucceeds(setDoc(doc(databaseFor("maya"), "friendships/leo_maya/messages/new"), createMessage("maya"))));
  it("a stranger can't read the chat", () =>
    assertFails(getDocs(collection(databaseFor("sam"), "friendships/leo_maya/messages"))));
  it("a stranger can't send a message", () =>
    assertFails(setDoc(doc(databaseFor("sam"), "friendships/leo_maya/messages/new"), createMessage("sam"))));
  it("a message in the other friend's name is refused", () =>
    assertFails(setDoc(doc(databaseFor("maya"), "friendships/leo_maya/messages/new"), createMessage("leo"))));
  it("a message over 500 characters is refused", () =>
    assertFails(setDoc(doc(databaseFor("maya"), "friendships/leo_maya/messages/new"), createMessage("maya", "x".repeat(501)))));
  it("after removing the friend, nobody can send messages", async () => {
    await deleteDoc(doc(databaseFor("maya"), "friendships/leo_maya"));
    await assertFails(setDoc(doc(databaseFor("leo"), "friendships/leo_maya/messages/new"), createMessage("leo")));
  });
  it("removing a friend can delete the chat in the same step", () => {
    const db = databaseFor("maya");
    const batch = writeBatch(db);
    batch.delete(doc(db, "friendships/leo_maya/messages/hello"));
    batch.delete(doc(db, "friendships/leo_maya"));
    return assertSucceeds(batch.commit());
  });
  it("an admin can't read private chats", () =>
    assertFails(getDocs(collection(databaseFor("admin"), "friendships/leo_maya/messages"))));
});
