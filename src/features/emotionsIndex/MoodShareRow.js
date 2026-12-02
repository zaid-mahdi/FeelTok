// One mood's line in the Emotions Index, from its mockup: the emoji, the mood
// name, a bar as long as its share, and "57% · 4d".
import { StyleSheet, Text, View } from "react-native";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { pluralize } from "../../utils/text";

// Takes the row (from summarizeMoods) and isWide (the admin page writes
// "3 days" instead of "3d").
export default function MoodShareRow({ row, isWide = false }) {
  const { mood, days, percent } = row;
  const dayText = isWide ? pluralize(days, "day") : `${days}d`;

  return (
    <View style={styles.row} accessibilityLabel={`${mood.label}: ${percent}%, ${pluralize(days, "day")}`}>
      <View style={[styles.emojiCircle, { backgroundColor: mood.tintColor }]}>
        <Text style={styles.emoji}>{mood.emoji}</Text>
      </View>
      <Text style={[styles.name, isWide && styles.nameWide]}>{mood.label}</Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${percent}%`, backgroundColor: mood.ringColor }]} />
      </View>
      <Text style={[styles.share, isWide && styles.shareWide]}>{percent}% · {dayText}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", marginTop: 12 },
  emojiCircle: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  emoji: { fontSize: 14 },
  name: { width: 84, marginLeft: 10, fontFamily: FONTS.headingBold, fontSize: 14, lineHeight: 20, color: COLORS.ink },
  nameWide: { width: 90 },
  track: { flex: 1, height: 8, borderRadius: 4, backgroundColor: COLORS.inputBackground, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4 },
  share: { width: 72, textAlign: "right", fontFamily: FONTS.semiBold, fontSize: 12, lineHeight: 16, color: COLORS.grey },
  shareWide: { width: 96 },
});
