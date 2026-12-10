// Unit tests for the Emotions Index maths in
// src/features/emotionsIndex/emotionsIndex.js: each day's mood, the counts,
// the percentages and the top mood. Run with: npm test
import {
  collectMoodChanges,
  findDailyMoods,
  summarizeMoods,
} from "../../src/features/emotionsIndex/emotionsIndex";

// The week used in the tests (oldest first), like the Happiness Calendar.
const WEEK = [
  "2026-12-01",
  "2026-12-02",
  "2026-12-03",
  "2026-12-04",
  "2026-12-05",
  "2026-12-06",
  "2026-12-07",
].map((key) => ({ key }));

// Takes a list of mood keys (or null) and returns them as days of the week.
function createWeek(moodKeys) {
  return WEEK.map((day, index) => ({ ...day, moodKey: moodKeys[index] }));
}

// Takes a summary and a mood key and returns that mood's row.
function findRow(summary, moodKey) {
  return summary.rows.find((row) => row.mood.key === moodKey);
}

describe("Each day's mood", () => {
  test("a mood lasts until it is changed", () => {
    const changes = [
      ["2026-12-02", "happy"],
      ["2026-12-05", "sad"],
    ];
    const moods = findDailyMoods(changes, WEEK).map((day) => day.moodKey);
    expect(moods).toEqual([null, "happy", "happy", "happy", "sad", "sad", "sad"]);
  });

  test("a mood set before the week still counts from its first day", () => {
    const moods = findDailyMoods([["2026-11-20", "love"]], WEEK).map((day) => day.moodKey);
    expect(moods).toEqual(Array(7).fill("love"));
  });

  test("'Set to no mood' makes the following days no mood", () => {
    const changes = [
      ["2026-12-01", "funny"],
      ["2026-12-03", null],
    ];
    const moods = findDailyMoods(changes, WEEK).map((day) => day.moodKey);
    expect(moods).toEqual(["funny", "funny", null, null, null, null, null]);
  });
});

describe("Mood changes from the history and the profile", () => {
  test("changes are sorted oldest first", () => {
    const savedDays = [
      { dayKey: "2026-12-05", moodKey: "sad" },
      { dayKey: "2026-12-01", moodKey: "happy" },
    ];
    expect(collectMoodChanges(savedDays, null)).toEqual([
      ["2026-12-01", "happy"],
      ["2026-12-05", "sad"],
    ]);
  });

  test("a user from before the Emotions Index gets their current mood from the profile", () => {
    const profile = {
      mood: "angry",
      moodUpdatedAt: { toDate: () => new Date(2026, 11, 2, 10, 0) },
    };
    expect(collectMoodChanges([], profile)).toEqual([["2026-12-02", "angry"]]);
  });
});

describe("The summary (headline and mood list)", () => {
  // The week from the mockup: 4 happy days, and one sad, love and funny day.
  const mockupWeek = createWeek(["happy", "sad", "happy", "love", "happy", "funny", "happy"]);

  test("the mockup week gives 'Mostly happy', 4 of 7 days, 57%", () => {
    const summary = summarizeMoods(mockupWeek);
    expect(summary.topRow.mood.key).toBe("happy");
    expect(summary.topRow.days).toBe(4);
    expect(summary.topRow.percent).toBe(57);
    expect(summary.dayCount).toBe(7);
  });

  test("the other moods show 14% · 1d, and unused moods 0%", () => {
    const summary = summarizeMoods(mockupWeek);
    expect(findRow(summary, "sad")).toMatchObject({ days: 1, percent: 14 });
    expect(findRow(summary, "love")).toMatchObject({ days: 1, percent: 14 });
    expect(findRow(summary, "angry")).toMatchObject({ days: 0, percent: 0 });
  });

  test("the list has all 6 moods, most days first", () => {
    const summary = summarizeMoods(mockupWeek);
    expect(summary.rows).toHaveLength(6);
    expect(summary.rows[0].mood.key).toBe("happy");
    const dayCounts = summary.rows.map((row) => row.days);
    expect(dayCounts).toEqual([...dayCounts].sort((a, b) => b - a));
  });

  test("on a tie, the more recent mood is the top mood", () => {
    const summary = summarizeMoods(createWeek(["sad", "sad", "sad", "happy", "happy", "happy", null]));
    expect(summary.topRow.mood.key).toBe("happy");
  });

  test("days with no mood are counted, and percentages are out of all days", () => {
    const summary = summarizeMoods(createWeek([null, null, null, null, "love", "love", "love"]));
    expect(summary.noMoodDays).toBe(4);
    expect(summary.topRow.percent).toBe(43);
  });

  test("with no mood at all there is no top mood ('No mood yet')", () => {
    const summary = summarizeMoods(createWeek(Array(7).fill(null)));
    expect(summary.topRow).toBeNull();
    expect(summary.noMoodDays).toBe(7);
  });
});
