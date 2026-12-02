// The Emotions Index card, from its mockups: how a user has felt over the
// last 7 or 30 days. Shown on the Mood tab (narrow) and on the admin user
// page (wide: the headline, calendar and bar on the left, the moods on the
// right).
import { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import ErrorText from "../../components/ErrorText";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { summarizeMoods } from "./emotionsIndex";
import HappinessCalendar from "./HappinessCalendar";
import MoodShareBar from "./MoodShareBar";
import MoodShareRow from "./MoodShareRow";
import RangeSwitch from "./RangeSwitch";
import TopMoodBanner from "./TopMoodBanner";
import useEmotionsIndex from "./useEmotionsIndex";

// Takes the user's ID and profile, the subtitle under the title, and isWide
// (the admin page layout). The Happiness Calendar shows only for 7 days.
export default function EmotionsIndexCard({ uid, profile, subtitle, isWide = false }) {
  const [range, setRange] = useState(7);
  const { dailyMoods, isLoading, errorMessage } = useEmotionsIndex(uid, profile);

  let content;
  if (errorMessage) content = <ErrorText message={errorMessage} />;
  else if (isLoading || !dailyMoods) {
    content = <ActivityIndicator color={COLORS.purple} style={styles.spinner} />;
  } else {
    const shownDays = dailyMoods.slice(-range);
    const summary = summarizeMoods(shownDays);
    const overview = (
      <>
        <TopMoodBanner summary={summary} />
        {range === 7 && <HappinessCalendar days={shownDays} />}
        <MoodShareBar summary={summary} />
      </>
    );
    const moodRows = summary.rows.map((row) => (
      <MoodShareRow key={row.mood.key} row={row} isWide={isWide} />
    ));
    content = isWide ? (
      <View style={styles.wideBody}>
        <View style={styles.wideColumn}>{overview}</View>
        <View style={styles.wideColumn}>{moodRows}</View>
      </View>
    ) : (
      <>
        {overview}
        <View style={styles.rows}>{moodRows}</View>
      </>
    );
  }

  return (
    <View style={[styles.card, isWide && styles.cardWide]}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={[styles.title, isWide && styles.titleWide]}>Emotions Index</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>
        <RangeSwitch selectedRange={range} onRangePress={setRange} />
      </View>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 18, borderRadius: 20, backgroundColor: COLORS.white },
  cardWide: { padding: 20, marginBottom: 20, borderWidth: 1, borderColor: COLORS.border },
  header: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
  headerText: { flex: 1, marginRight: 8 },
  title: { fontFamily: FONTS.headingBold, fontSize: 20, lineHeight: 28, color: COLORS.ink },
  titleWide: { fontSize: 17, lineHeight: 24 },
  subtitle: { fontFamily: FONTS.medium, fontSize: 13, lineHeight: 18, color: COLORS.grey },
  spinner: { marginVertical: 24 },
  rows: { marginTop: 4 },
  wideBody: { flexDirection: "row", gap: 32 },
  wideColumn: { flex: 1 },
});
