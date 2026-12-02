// The long bar of the Emotions Index, from its mockup: one bar split into
// each mood's share of the days, in the mood colours. Days with no mood are
// a grey part at the end.
import { StyleSheet, View } from "react-native";
import { COLORS } from "../../theme/colors";

// Takes the summary (from summarizeMoods).
export default function MoodShareBar({ summary }) {
  const parts = summary.rows
    .filter((row) => row.days > 0)
    .map((row) => ({ key: row.mood.key, days: row.days, color: row.mood.ringColor }));
  if (summary.noMoodDays > 0) {
    parts.push({ key: "none", days: summary.noMoodDays, color: COLORS.border });
  }

  return (
    <View style={styles.bar}>
      {parts.map((part) => (
        <View key={part.key} style={[styles.part, { flex: part.days, backgroundColor: part.color }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", gap: 2, height: 8, marginTop: 16, borderRadius: 4, overflow: "hidden" },
  part: { height: 8 },
});
