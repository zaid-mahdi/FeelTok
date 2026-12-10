// Security rules tests: adding and deleting comments. A comment and the
// post's comment count must always change together.
const { describe, it, before, beforeEach, after } = require("node:test");
const { assertFails, assertSucceeds } = require("@firebase/rules-unit-testing");
const { collection, doc, getDocs, increment, serverTimestamp, setDoc, updateDoc, writeBatch } = require("firebase/firestore");
const { startTestDatabase, seedData, createDatabaseFor } = require("./helpers");

let testEnvironment;
let databaseFor;

// Adds a comment by uid on maya's post and adds 1 to the count, in one batch.
function addComment(db, uid, values = {}) {
  const batch = writeBatch(db);
  batch.set(doc(db, "posts/maya-post/comments/new-comment"), {
    authorId: uid, authorUsername: uid, text: "So kind!", createdAt: serverTimestamp(), ...values,
  });
  batch.update(doc(db, "posts/maya-post"), { commentCount: increment(1) });
  return batch.commit();
}

// Deletes leo's comment on maya's post and takes 1 from the count, in one batch.
function deleteLeoComment(db) {
  const batch = writeBatch(db);
  batch.delete(doc(db, "posts/maya-post/comments/leo-comment"));
  batch.update(doc(db, "posts/maya-post"), { commentCount: increment(-1) });
  return batch.commit();
}

before(async () => {
  testEnvironment = await startTestDatabase("demo-feeltok-comments");
  databaseFor = createDatabaseFor(testEnvironment);
});
beforeEach(() => seedData(testEnvironment));
after(() => testEnvironment.cleanup());

describe("Adding comments", () => {
  it("a logged-out visitor can read comments", () =>
    assertSucceeds(getDocs(collection(databaseFor(null), "posts/maya-post/comments"))));
  it("a user can comment, and the count goes up by 1", () =>
    assertSucceeds(addComment(databaseFor("sam"), "sam")));
  it("a comment without its count is refused", () =>
    assertFails(setDoc(doc(databaseFor("sam"), "posts/maya-post/comments/new-comment"), {
      authorId: "sam", authorUsername: "sam", text: "Hi", createdAt: serverTimestamp(),
    })));
  it("a comment in someone else's name is refused", () =>
    assertFails(addComment(databaseFor("sam"), "leo")));
  it("a comment over 500 characters is refused", () =>
    assertFails(addComment(databaseFor("sam"), "sam", { text: "x".repeat(501) })));
  it("a comment with only spaces is refused", () =>
    assertFails(addComment(databaseFor("sam"), "sam", { text: "   " })));
  it("a blocked user can't comment", () =>
    assertFails(addComment(databaseFor("bob"), "bob")));
  it("a logged-out visitor can't comment", () =>
    assertFails(addComment(databaseFor(null), "sam")));
  it("the comment count can't jump by more than 1", () =>
    assertFails(updateDoc(doc(databaseFor("sam"), "posts/maya-post"), { commentCount: 10 })));
});

describe("Deleting comments", () => {
  it("the author can delete their own comment, and the count goes down by 1", () =>
    assertSucceeds(deleteLeoComment(databaseFor("leo"))));
  it("another user can't delete the comment", () =>
    assertFails(deleteLeoComment(databaseFor("sam"))));
  it("the post's author can't delete other people's comments", () =>
    assertFails(deleteLeoComment(databaseFor("maya"))));
  it("an admin can delete any comment", () =>
    assertSucceeds(deleteLeoComment(databaseFor("admin"))));
});
