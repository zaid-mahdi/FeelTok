// Mood history service: the Firestore calls for the daily mood history behind
// the Emotions Index and the Happiness Calendar. Each day is one document,
// moodHistory/{uid}/days/{2026-12-03}, with the user's last mood of that day.
// The date is also saved as the day field, so the days can be sorted newest
// first (Firestore can't sort document IDs that way).
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { db } from "../../lib/firebase";
import { formatDayKey } from "../../utils/time";

// Takes a user ID and returns the reference to their days.
function getDaysRef(uid) {
  return collection(db, "moodHistory", uid, "days");
}

// Takes a day ("2026-12-03") and a mood key (or null) and returns the data of
// that day's document.
function createDay(dayKey, moodKey) {
  return { day: dayKey, mood: moodKey, updatedAt: serverTimestamp() };
}

// Adds the day documents of a mood change to a batch (saveMood in
// profileService.js commits it together with the profile). Takes the batch,
// the user's profile before the change and the new mood key (or null).
export function addMoodDaysToBatch(batch, profile, newMoodKey) {
  const daysRef = getDaysRef(profile.uid);
  const todayKey = formatDayKey(new Date());

  // The old mood is saved on the day it was set too. Users from before the
  // Emotions Index have no days saved yet, so their old mood isn't lost.
  if (profile.moodUpdatedAt) {
    const oldDayKey = formatDayKey(profile.moodUpdatedAt.toDate());
    if (oldDayKey !== todayKey) {
      batch.set(doc(daysRef, oldDayKey), createDay(oldDayKey, profile.mood ?? null));
    }
  }
  batch.set(doc(daysRef, todayKey), createDay(todayKey, newMoodKey));
}

// Takes a user ID and the first day to show ("2026-11-04"). Returns the saved
// days from that day on, plus the last saved day before it (its mood lasts
// into the first days shown), each as { dayKey, moodKey }.
export async function fetchMoodDays(uid, firstDayKey) {
  const daysRef = getDaysRef(uid);
  const [shownDays, dayBefore] = await Promise.all([
    getDocs(query(daysRef, where("day", ">=", firstDayKey))),
    getDocs(query(daysRef, where("day", "<", firstDayKey), orderBy("day", "desc"), limit(1))),
  ]);
  return [...dayBefore.docs, ...shownDays.docs].map((snapshot) => ({
    dayKey: snapshot.id,
    moodKey: snapshot.data().mood ?? null,
  }));
}

// Takes a user ID and returns the references of all their saved days (to
// delete them with the account).
export async function fetchAllMoodDayRefs(uid) {
  const snapshot = await getDocs(getDaysRef(uid));
  return snapshot.docs.map((daySnapshot) => daySnapshot.ref);
}
