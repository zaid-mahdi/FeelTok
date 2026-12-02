// The headline of the Emotions Index, from its mockup: the mood with the most
// days ("Mostly happy", "4 of 7 days this week · 57%"), or "No mood yet".
import { StyleSheet, Text, View } from "react-native";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import MoodEmojiCircle from "../profile/MoodEmojiCircle";

// Takes the summary (from summarizeMoods).
export default function TopMoodBanner({ summary }) {
  const { topRow, dayCount } = summary;
  const period = dayCount === 7 ? "this week" : `in the last ${dayCount} days`;

  return (
    <View style={[styles.banner, { backgroundColor: topRow ? topRow.mood.tintColor : COLORS.inputBackground }]}>
      {topRow ? (
        <MoodEmojiCircle mood={topRow.mood} size={44} />
      ) : (
        <View style={styles.noMoodCircle}>
          <Text style={styles.noMoodMark}>?</Text>
        </View>
      )}
      <View style={styles.text}>
        <Text style={styles.title}>
          {topRow ? `Mostly ${topRow.mood.key}` : "No mood yet"}
        </Text>
        <Text style={styles.caption}>
          {topRow
            ? `${topRow.days} of ${dayCount} days ${period} · ${topRow.percent}%`
            : "Pick a mood above to start your Emotions Index."}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 16 },
  noMoodCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.border,
  },
  noMoodMark: { fontFamily: FONTS.headingExtraBold, fontSize: 20, color: COLORS.grey },
  text: { flex: 1, marginLeft: 12 },
  title: { fontFamily: FONTS.headingBold, fontSize: 17, lineHeight: 24, color: COLORS.ink },
  caption: { fontFamily: FONTS.medium, fontSize: 12, lineHeight: 16, color: COLORS.grey },
});
