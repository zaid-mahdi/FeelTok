// Security rules tests: the daily mood history behind the Emotions Index and
// the Happiness Calendar. It is private: only the user and admins read it.
const { describe, it, before, beforeEach, after } = require("node:test");
const { assertFails, assertSucceeds } = require("@firebase/rules-unit-testing");
const { collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch } = require("firebase/firestore");
const { startTestDatabase, seedData, createDatabaseFor } = require("./helpers");

let testEnvironment;
let databaseFor;

// Returns a day document: the date (also its ID) and the last mood of that day.
function createDay(day, mood) {
  return { day, mood, updatedAt: serverTimestamp() };
}

// The two queries the app runs: the days shown, and the last day before them.
function fetchDaysShown(db, uid) {
  return getDocs(query(collection(db, "moodHistory", uid, "days"), where("day", ">=", "2026-11-04")));
}
function fetchDayBefore(db, uid) {
  return getDocs(query(collection(db, "moodHistory", uid, "days"), where("day", "<", "2026-12-03"), orderBy("day", "desc"), limit(1)));
}

before(async () => {
  testEnvironment = await startTestDatabase("demo-feeltok-moodhistory");
  databaseFor = createDatabaseFor(testEnvironment);
});
beforeEach(() => seedData(testEnvironment));
after(() => testEnvironment.cleanup());

describe("Reading the mood history", () => {
  it("a user can read their own days (the app's queries)", async () => {
    await assertSucceeds(fetchDaysShown(databaseFor("maya"), "maya"));
    await assertSucceeds(fetchDayBefore(databaseFor("maya"), "maya"));
  });
  it("an admin can read a user's history (Emotions Index on the user page)", () =>
    assertSucceeds(fetchDaysShown(databaseFor("admin"), "maya")));
  it("a friend can't read it (friends only see the current mood)", () =>
    assertFails(fetchDaysShown(databaseFor("leo"), "maya")));
  it("a friend can't read one day either", () =>
    assertFails(getDoc(doc(databaseFor("leo"), "moodHistory/maya/days/2026-12-01"))));
  it("a logged-out visitor can't read it", () =>
    assertFails(fetchDaysShown(databaseFor(null), "maya")));
});

describe("Saving a day", () => {
  it("a user can save today's mood", () =>
    assertSucceeds(setDoc(doc(databaseFor("maya"), "moodHistory/maya/days/2026-12-03"), createDay("2026-12-03", "happy"))));
  it("a second change on the same day replaces the first", async () => {
    await setDoc(doc(databaseFor("maya"), "moodHistory/maya/days/2026-12-03"), createDay("2026-12-03", "happy"));
    await assertSucceeds(setDoc(doc(databaseFor("maya"), "moodHistory/maya/days/2026-12-03"), createDay("2026-12-03", "sad")));
  });
  it("a user can save no mood (Set to no mood)", () =>
    assertSucceeds(setDoc(doc(databaseFor("maya"), "moodHistory/maya/days/2026-12-03"), createDay("2026-12-03", null))));
  it("saving a mood writes the profile and the day together", () => {
    const db = databaseFor("maya");
    const batch = writeBatch(db);
    batch.update(doc(db, "users/maya"), { mood: "funny", moodUpdatedAt: serverTimestamp() });
    batch.set(doc(db, "moodHistory/maya/days/2026-12-03"), createDay("2026-12-03", "funny"));
    return assertSucceeds(batch.commit());
  });
  it("a post type can't be saved as a mood", () =>
    assertFails(setDoc(doc(databaseFor("maya"), "moodHistory/maya/days/2026-12-03"), createDay("2026-12-03", "gratitude"))));
  it("a day ID that isn't a date is refused", () =>
    assertFails(setDoc(doc(databaseFor("maya"), "moodHistory/maya/days/today"), createDay("today", "happy"))));
  it("the day field must match the ID", () =>
    assertFails(setDoc(doc(databaseFor("maya"), "moodHistory/maya/days/2026-12-03"), createDay("2026-12-02", "happy"))));
  it("extra fields are refused", () =>
    assertFails(setDoc(doc(databaseFor("maya"), "moodHistory/maya/days/2026-12-03"), { ...createDay("2026-12-03", "happy"), note: "x" })));
  it("a made-up time is refused (the server's time is required)", () =>
    assertFails(setDoc(doc(databaseFor("maya"), "moodHistory/maya/days/2026-12-03"), { day: "2026-12-03", mood: "happy", updatedAt: Timestamp.fromDate(new Date(2020, 1, 1)) })));
  it("a user can't write someone else's history", () =>
    assertFails(setDoc(doc(databaseFor("leo"), "moodHistory/maya/days/2026-12-03"), createDay("2026-12-03", "sad"))));
  it("an admin can't change a user's history", () =>
    assertFails(updateDoc(doc(databaseFor("admin"), "moodHistory/maya/days/2026-12-01"), { mood: "angry" })));
  it("a blocked user can't save days", () =>
    assertFails(setDoc(doc(databaseFor("bob"), "moodHistory/bob/days/2026-12-03"), createDay("2026-12-03", "happy"))));
});

describe("Deleting the history (delete account)", () => {
  it("a user can delete their own days", () =>
    assertSucceeds(deleteDoc(doc(databaseFor("maya"), "moodHistory/maya/days/2026-12-01"))));
  it("another user can't delete them", () =>
    assertFails(deleteDoc(doc(databaseFor("leo"), "moodHistory/maya/days/2026-12-01"))));
  it("an admin can't delete them", () =>
    assertFails(deleteDoc(doc(databaseFor("admin"), "moodHistory/maya/days/2026-12-01"))));
});
