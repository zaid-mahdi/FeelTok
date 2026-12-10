// Unit tests for the time and text helpers in src/utils/time.js and
// src/utils/text.js ("Posted 2h ago", chat times, the mood history days).
// Run with: npm test
import {
  formatPostedTime,
  formatTimeAgo,
  formatMessageTime,
  formatMessageDay,
  formatDayKey,
  getLastDays,
} from "../../src/utils/time";
import { pluralize } from "../../src/utils/text";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// Takes a JavaScript date and returns a fake Firestore timestamp for it.
function createTimestamp(date) {
  return { toDate: () => date };
}

// Takes a time in milliseconds and returns a fake timestamp that long ago.
function createTimestampAgo(milliseconds) {
  return createTimestamp(new Date(Date.now() - milliseconds));
}

describe("Post time on a post card", () => {
  test("a post still being saved shows 'Posted just now'", () => {
    expect(formatPostedTime(null)).toBe("Posted just now");
  });

  test("minutes, hours and days are shown as 'Posted … ago'", () => {
    expect(formatPostedTime(createTimestampAgo(5 * MINUTE))).toBe("Posted 5m ago");
    expect(formatPostedTime(createTimestampAgo(2 * HOUR))).toBe("Posted 2h ago");
    expect(formatPostedTime(createTimestampAgo(3 * DAY))).toBe("Posted 3d ago");
  });

  test("a post from yesterday shows 'Posted yesterday'", () => {
    expect(formatPostedTime(createTimestampAgo(DAY + HOUR))).toBe("Posted yesterday");
  });

  test("a post older than a week shows its date", () => {
    expect(formatPostedTime(createTimestamp(new Date(2026, 10, 12)))).toBe("Posted on 12 Nov");
  });
});

describe("'Updated …' on the Mood tab", () => {
  test("one and many are written correctly", () => {
    expect(formatTimeAgo(createTimestampAgo(MINUTE))).toBe("1 minute ago");
    expect(formatTimeAgo(createTimestampAgo(2 * HOUR))).toBe("2 hours ago");
  });

  test("pluralize adds an s except for 1", () => {
    expect(pluralize(1, "comment")).toBe("1 comment");
    expect(pluralize(0, "comment")).toBe("0 comments");
    expect(pluralize(3, "comment")).toBe("3 comments");
  });
});

describe("Chat times", () => {
  test("the time under a message has two-digit minutes", () => {
    expect(formatMessageTime(createTimestamp(new Date(2026, 11, 3, 9, 5)))).toBe("9:05");
    expect(formatMessageTime(createTimestamp(new Date(2026, 11, 3, 14, 30)))).toBe("14:30");
  });

  test("the day label says Today, Yesterday or the date", () => {
    expect(formatMessageDay(createTimestamp(new Date()))).toBe("Today");
    expect(formatMessageDay(createTimestampAgo(DAY))).toBe("Yesterday");
    expect(formatMessageDay(createTimestamp(new Date(2026, 10, 12)))).toBe("12 Nov");
  });
});

describe("Mood history days", () => {
  test("a day key is written as YYYY-MM-DD with leading zeros", () => {
    expect(formatDayKey(new Date(2026, 0, 5))).toBe("2026-01-05");
    expect(formatDayKey(new Date(2026, 11, 31))).toBe("2026-12-31");
  });

  test("the last 7 days end today, oldest first, with no gaps", () => {
    const days = getLastDays(7);
    expect(days).toHaveLength(7);
    expect(days[6].key).toBe(formatDayKey(new Date()));
    days.slice(1).forEach((day, index) => {
      expect(day.date.getTime()).toBeGreaterThan(days[index].date.getTime());
    });
  });

  test("the last 30 days work across a month end", () => {
    expect(getLastDays(30)).toHaveLength(30);
    expect(new Set(getLastDays(30).map((day) => day.key)).size).toBe(30);
  });
});
