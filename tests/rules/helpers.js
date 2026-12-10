// Shared helpers for the security rules tests: starts a test database on the
// Firebase emulator with our firestore.rules, and gives ready-made test users
// and documents. Every test starts from the same data (see seedData).
const fs = require("fs");
const path = require("path");
const { initializeTestEnvironment } = require("@firebase/rules-unit-testing");
const { doc, setDoc, setLogLevel, Timestamp } = require("firebase/firestore");

// Hides the SDK's warning for every refused write: many tests expect a
// refusal, and the warnings would bury the test results.
setLogLevel("silent");

// The reaction counts of a new post: one per user mood, all 0.
const ZERO_COUNTS = { happy: 0, sad: 0, angry: 0, love: 0, surprised: 0, funny: 0 };

// Takes a username and optional values, and returns a user profile.
function createProfile(username, { role = "user", banned = false, mood = null } = {}) {
  return {
    username,
    displayName: username,
    bio: "",
    hasPhoto: false,
    mood,
    moodUpdatedAt: mood ? Timestamp.now() : null,
    role,
    banned,
    createdAt: Timestamp.now(),
  };
}

// Takes an author ID, username and optional values, and returns a saved post.
function createSavedPost(authorId, authorUsername, values = {}) {
  return {
    authorId,
    authorUsername,
    authorHasPhoto: false,
    authorMood: null,
    postType: "gratitude",
    text: "Grateful for slow mornings.",
    imageId: null,
    reactionCounts: { ...ZERO_COUNTS },
    commentCount: 0,
    createdAt: Timestamp.now(),
    ...values,
  };
}

// Starts the test database for one test file. Takes a project ID (each file
// has its own, so files never share data). Returns the test environment.
async function startTestDatabase(projectId) {
  return initializeTestEnvironment({
    projectId,
    firestore: {
      host: "127.0.0.1",
      port: 8080,
      rules: fs.readFileSync(path.join(__dirname, "..", "..", "firestore.rules"), "utf8"),
    },
  });
}

// Empties the test database and writes the starting data, with the rules
// turned off. The test users:
//   maya   - a normal user (mood happy), author of post "maya-post" (1 comment by leo)
//   leo    - a normal user, friends with maya (friendship "leo_maya")
//   sam    - a normal user, not friends with anyone
//   bob    - a blocked user, author of post "bob-post"
//   admin  - an admin
async function seedData(testEnvironment) {
  await testEnvironment.clearFirestore();
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    const writes = [
      ["users/maya", createProfile("maya", { mood: "happy" })],
      ["users/leo", createProfile("leo")],
      ["users/sam", createProfile("sam")],
      ["users/bob", createProfile("bob", { banned: true })],
      ["users/admin", createProfile("theadmin", { role: "admin" })],
      ["usernames/maya", { uid: "maya" }],
      ["usernames/leo", { uid: "leo" }],
      ["usernames/sam", { uid: "sam" }],
      ["posts/maya-post", createSavedPost("maya", "maya", { authorMood: "happy", commentCount: 1 })],
      ["posts/maya-post/comments/leo-comment", { authorId: "leo", authorUsername: "leo", text: "Love this!", createdAt: Timestamp.now() }],
      ["posts/bob-post", createSavedPost("bob", "bob")],
      ["inviteCodes/MAYA22", { ownerId: "maya", usedBy: null, usedAt: null, createdAt: Timestamp.now() }],
      ["inviteCodes/USEDAA", { ownerId: "sam", usedBy: "leo", usedAt: Timestamp.now(), createdAt: Timestamp.now() }],
      ["friendships/leo_maya", { members: ["leo", "maya"], inviteCode: "OLDCDE", createdAt: Timestamp.now() }],
      ["friendships/leo_maya/messages/hello", { senderId: "leo", text: "Hi Maya!", createdAt: Timestamp.now() }],
      ["moodHistory/maya/days/2026-12-01", { day: "2026-12-01", mood: "sad", updatedAt: Timestamp.now() }],
    ];
    for (const [documentPath, data] of writes) await setDoc(doc(db, documentPath), data);
  });
}

// Takes the test environment and returns a function that gives the database
// as seen by a user ID (or by a logged-out visitor when the ID is null).
function createDatabaseFor(testEnvironment) {
  return (uid) =>
    (uid ? testEnvironment.authenticatedContext(uid) : testEnvironment.unauthenticatedContext()).firestore();
}

module.exports = { ZERO_COUNTS, createProfile, createSavedPost, startTestDatabase, seedData, createDatabaseFor };
