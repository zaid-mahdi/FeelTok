// The Emotions Index maths: works out each day's mood from the saved mood
// changes, and counts the days per mood. No Firestore calls here.
import { USER_MOODS } from "../../constants/moods";
import { formatDayKey } from "../../utils/time";

// Takes the saved days ([{ dayKey, moodKey }]) and the user's profile, and
// returns the mood changes as [dayKey, moodKey] pairs, oldest first. The
// profile's current mood is the newest change: users who haven't changed
// their mood since the Emotions Index was added have it only there.
export function collectMoodChanges(savedDays, profile) {
  const changes = new Map(savedDays.map((day) => [day.dayKey, day.moodKey]));
  if (profile?.moodUpdatedAt) {
    changes.set(formatDayKey(profile.moodUpdatedAt.toDate()), profile.mood ?? null);
  }
  return [...changes].sort(([dayKeyA], [dayKeyB]) => (dayKeyA < dayKeyB ? -1 : 1));
}

// Takes the mood changes and the days to show (from getLastDays). Returns the
// days, each with moodKey: the last mood set on or before that day (a mood
// lasts until it is changed), or null for no mood.
export function findDailyMoods(moodChanges, days) {
  let changeIndex = 0;
  let currentMoodKey = null;
  return days.map((day) => {
    while (changeIndex < moodChanges.length && moodChanges[changeIndex][0] <= day.key) {
      currentMoodKey = moodChanges[changeIndex][1];
      changeIndex += 1;
    }
    return { ...day, moodKey: currentMoodKey };
  });
}

// Takes the days shown (with their moods) and returns the summary:
// rows (each mood with its days and percent of all days shown, most days
// first), noMoodDays, and topRow (the mood with the most days, the more
// recent one on a tie; null when no day has a mood).
export function summarizeMoods(dailyMoods) {
  const dayCount = dailyMoods.length;
  const moodKeys = dailyMoods.map((day) => day.moodKey);
  const rows = USER_MOODS.map((mood) => {
    const days = moodKeys.filter((moodKey) => moodKey === mood.key).length;
    const lastDayIndex = moodKeys.lastIndexOf(mood.key);
    return { mood, days, percent: Math.round((days / dayCount) * 100), lastDayIndex };
  });
  rows.sort((rowA, rowB) => rowB.days - rowA.days);

  const mostDays = rows[0].days;
  const topRow = mostDays === 0
    ? null
    : rows
      .filter((row) => row.days === mostDays)
      .reduce((latest, row) => (row.lastDayIndex > latest.lastDayIndex ? row : latest));

  const noMoodDays = moodKeys.filter((moodKey) => moodKey === null).length;
  return { dayCount, rows, noMoodDays, topRow };
}
