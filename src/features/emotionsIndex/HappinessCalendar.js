// The Happiness Calendar, from the Emotions Index mockup: the last 7 days in
// a row, each a circle with that day's mood emoji (a grey "?" for no mood),
// and the weekday under it. Today has a purple ring.
import { StyleSheet, Text, View } from "react-native";
import { findMood } from "../../constants/moods";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { formatWeekday } from "../../utils/time";

const CIRCLE_SIZE = 38;

// Takes the 7 days (oldest first, each with date and moodKey).
export default function HappinessCalendar({ days }) {
  return (
    <View style={styles.row}>
      {days.map((day, index) => {
        const mood = findMood(day.moodKey);
        const isToday = index === days.length - 1;
        const label = isToday ? "Today" : formatWeekday(day.date);
        return (
          <View
            key={day.key}
            style={styles.day}
            accessibilityLabel={`${label}: ${mood ? mood.label : "no mood"}`}
          >
            <View
              style={[
                styles.circle,
                { backgroundColor: mood ? mood.tintColor : COLORS.inputBackground },
                isToday && styles.circleToday,
              ]}
            >
              {mood ? (
                <Text style={styles.emoji}>{mood.emoji}</Text>
              ) : (
                <Text style={styles.noMoodMark}>?</Text>
              )}
            </View>
            <Text style={[styles.label, isToday && styles.labelToday]}>{label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", marginTop: 16 },
  day: { alignItems: "center" },
  circle: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  circleToday: { borderWidth: 2, borderColor: COLORS.purple },
  emoji: { fontSize: 19 },
  noMoodMark: { fontFamily: FONTS.headingExtraBold, fontSize: 16, color: COLORS.grey },
  label: { marginTop: 6, fontFamily: FONTS.semiBold, fontSize: 11, lineHeight: 14, color: COLORS.grey },
  labelToday: { color: COLORS.purple },
});
