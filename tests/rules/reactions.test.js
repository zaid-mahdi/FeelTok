// Security rules tests: reacting to posts with the 6 moods. A reaction and
// the post's count must always change together.
const { describe, it, before, beforeEach, after } = require("node:test");
const { assertFails, assertSucceeds } = require("@firebase/rules-unit-testing");
const { deleteDoc, doc, getDocs, collection, increment, setDoc, updateDoc, writeBatch } = require("firebase/firestore");
const { startTestDatabase, seedData, createDatabaseFor } = require("./helpers");

let testEnvironment;
let databaseFor;

// Saves uid's reaction on maya's post and changes the counts by countChanges
// (for example { happy: 1 }), in one batch, like the app does.
function react(db, uid, reaction, countChanges) {
  const batch = writeBatch(db);
  const postRef = doc(db, "posts/maya-post");
  const updates = {};
  for (const [mood, change] of Object.entries(countChanges)) updates[`reactionCounts.${mood}`] = increment(change);
  batch.update(postRef, updates);
  batch.set(doc(db, "posts/maya-post/reactions", uid), { reaction, userId: uid });
  return batch.commit();
}

before(async () => {
  testEnvironment = await startTestDatabase("demo-feeltok-reactions");
  databaseFor = createDatabaseFor(testEnvironment);
});
beforeEach(() => seedData(testEnvironment));
after(() => testEnvironment.cleanup());

describe("Reacting", () => {
  it("anyone can read the reactions of a post", () =>
    assertSucceeds(getDocs(collection(databaseFor(null), "posts/maya-post/reactions"))));
  it("a user can react with a mood, and the count goes up by 1", () =>
    assertSucceeds(react(databaseFor("leo"), "leo", "happy", { happy: 1 })));
  it("a user can react to their own post", () =>
    assertSucceeds(react(databaseFor("maya"), "maya", "love", { love: 1 })));
  it("a reaction without its count is refused", () =>
    assertFails(setDoc(doc(databaseFor("leo"), "posts/maya-post/reactions/leo"), { reaction: "happy", userId: "leo" })));
  it("the count can't go up by more than 1", () =>
    assertFails(react(databaseFor("leo"), "leo", "happy", { happy: 2 })));
  it("the counts can't be changed without a reaction", () =>
    assertFails(updateDoc(doc(databaseFor("leo"), "posts/maya-post"), { "reactionCounts.happy": increment(1) })));
  it("a post type can't be used as a reaction", () =>
    assertFails(react(databaseFor("leo"), "leo", "gratitude", { happy: 1 })));
  it("a user can't react in someone else's name", () =>
    assertFails(react(databaseFor("sam"), "leo", "happy", { happy: 1 })));
  it("a blocked user can't react", () =>
    assertFails(react(databaseFor("bob"), "bob", "happy", { happy: 1 })));
  it("a logged-out visitor can't react", () =>
    assertFails(react(databaseFor(null), "leo", "happy", { happy: 1 })));
});

describe("Switching and removing a reaction", () => {
  it("a user can switch from happy to sad (happy -1, sad +1)", async () => {
    await react(databaseFor("leo"), "leo", "happy", { happy: 1 });
    await assertSucceeds(react(databaseFor("leo"), "leo", "sad", { happy: -1, sad: 1 }));
  });
  it("a user can remove their reaction, and the count goes down by 1", async () => {
    await react(databaseFor("leo"), "leo", "happy", { happy: 1 });
    const db = databaseFor("leo");
    const batch = writeBatch(db);
    batch.delete(doc(db, "posts/maya-post/reactions/leo"));
    batch.update(doc(db, "posts/maya-post"), { "reactionCounts.happy": increment(-1) });
    await assertSucceeds(batch.commit());
  });
  it("a user can't remove someone else's reaction", async () => {
    await react(databaseFor("leo"), "leo", "happy", { happy: 1 });
    await assertFails(deleteDoc(doc(databaseFor("sam"), "posts/maya-post/reactions/leo")));
  });
});
