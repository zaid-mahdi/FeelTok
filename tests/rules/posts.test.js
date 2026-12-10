// Security rules tests: creating, reading, editing and deleting posts and
// their photos.
const { describe, it, before, beforeEach, after } = require("node:test");
const { assertFails, assertSucceeds } = require("@firebase/rules-unit-testing");
const { collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc, writeBatch } = require("firebase/firestore");
const { ZERO_COUNTS, startTestDatabase, seedData, createDatabaseFor } = require("./helpers");

let testEnvironment;
let databaseFor;

// Returns the post maya writes on the New post page, with optional changes.
function createMayaPost(values = {}) {
  return {
    authorId: "maya", authorUsername: "maya", authorHasPhoto: false, authorMood: "happy",
    postType: "gratitude", text: "Grateful for slow mornings.", imageId: null,
    reactionCounts: { ...ZERO_COUNTS }, commentCount: 0, createdAt: serverTimestamp(), ...values,
  };
}

// Maya creates a post with a photo: the post and its photo in one batch.
function createPhotoPost(db) {
  const batch = writeBatch(db);
  batch.set(doc(db, "posts/photo-post"), createMayaPost({ imageId: "photo-post" }));
  batch.set(doc(db, "postImages/photo-post"), { ownerId: "maya", data: "base64photo", createdAt: serverTimestamp() });
  return batch.commit();
}

before(async () => {
  testEnvironment = await startTestDatabase("demo-feeltok-posts");
  databaseFor = createDatabaseFor(testEnvironment);
});
beforeEach(() => seedData(testEnvironment));
after(() => testEnvironment.cleanup());

describe("Reading posts", () => {
  it("a logged-out visitor can read the For You feed", () =>
    assertSucceeds(getDocs(collection(databaseFor(null), "posts"))));
  it("a logged-out visitor can read one post", () =>
    assertSucceeds(getDoc(doc(databaseFor(null), "posts/maya-post"))));
});

describe("Creating a post", () => {
  it("a user can create a valid text post", () =>
    assertSucceeds(setDoc(doc(databaseFor("maya"), "posts/new-post"), createMayaPost())));
  it("a user can create a post with a photo (post + photo together)", () =>
    assertSucceeds(createPhotoPost(databaseFor("maya"))));
  it("a logged-out visitor can't post", () =>
    assertFails(setDoc(doc(databaseFor(null), "posts/new-post"), createMayaPost())));
  it("a blocked user can't post", () =>
    assertFails(setDoc(doc(databaseFor("bob"), "posts/new-post"), createMayaPost({ authorId: "bob", authorUsername: "bob", authorMood: null }))));
  it("a user can't post as someone else", () =>
    assertFails(setDoc(doc(databaseFor("sam"), "posts/new-post"), createMayaPost())));
  it("a fake username on the post is refused", () =>
    assertFails(setDoc(doc(databaseFor("maya"), "posts/new-post"), createMayaPost({ authorUsername: "leo" }))));
  it("the mood on the post must be the author's current mood", () =>
    assertFails(setDoc(doc(databaseFor("maya"), "posts/new-post"), createMayaPost({ authorMood: "sad" }))));
  it("a mood can't be used as the post type", () =>
    assertFails(setDoc(doc(databaseFor("maya"), "posts/new-post"), createMayaPost({ postType: "happy" }))));
  it("an unknown post type is refused", () =>
    assertFails(setDoc(doc(databaseFor("maya"), "posts/new-post"), createMayaPost({ postType: "anger" }))));
  it("a post with only spaces is refused", () =>
    assertFails(setDoc(doc(databaseFor("maya"), "posts/new-post"), createMayaPost({ text: "   " }))));
  it("a post over 5,000 characters is refused", () =>
    assertFails(setDoc(doc(databaseFor("maya"), "posts/new-post"), createMayaPost({ text: "x".repeat(5001) }))));
  it("a new post can't start with made-up reaction counts", () =>
    assertFails(setDoc(doc(databaseFor("maya"), "posts/new-post"), createMayaPost({ reactionCounts: { ...ZERO_COUNTS, happy: 100 } }))));
  it("a post saying it has a photo without the photo is refused", () =>
    assertFails(setDoc(doc(databaseFor("maya"), "posts/new-post"), createMayaPost({ imageId: "new-post" }))));
  it("a photo can't be saved without its post", () =>
    assertFails(setDoc(doc(databaseFor("maya"), "postImages/lonely"), { ownerId: "maya", data: "x", createdAt: serverTimestamp() })));
});

describe("Editing a post", () => {
  it("the author can't edit the text (posts can't be edited)", () =>
    assertFails(updateDoc(doc(databaseFor("maya"), "posts/maya-post"), { text: "Changed" })));
  it("an admin can't edit a post either", () =>
    assertFails(updateDoc(doc(databaseFor("admin"), "posts/maya-post"), { text: "Changed" })));
});

describe("Deleting a post", () => {
  it("the author can delete their own post", () =>
    assertSucceeds(deleteDoc(doc(databaseFor("maya"), "posts/maya-post"))));
  it("the author can delete a photo post together with its photo", async () => {
    await createPhotoPost(databaseFor("maya"));
    const db = databaseFor("maya");
    const batch = writeBatch(db);
    batch.delete(doc(db, "posts/photo-post"));
    batch.delete(doc(db, "postImages/photo-post"));
    await assertSucceeds(batch.commit());
  });
  it("a photo post can't be deleted while leaving its photo behind", async () => {
    await createPhotoPost(databaseFor("maya"));
    await assertFails(deleteDoc(doc(databaseFor("maya"), "posts/photo-post")));
  });
  it("a user can't delete someone else's post", () =>
    assertFails(deleteDoc(doc(databaseFor("sam"), "posts/maya-post"))));
  it("deleting a post also removes other people's comments on it", () => {
    const db = databaseFor("maya");
    const batch = writeBatch(db);
    batch.delete(doc(db, "posts/maya-post/comments/leo-comment"));
    batch.delete(doc(db, "posts/maya-post"));
    return assertSucceeds(batch.commit());
  });
});
