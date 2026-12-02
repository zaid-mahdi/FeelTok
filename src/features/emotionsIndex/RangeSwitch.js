// The "7 days / 30 days" switch of the Emotions Index, from its mockup.
import { Pressable, StyleSheet, Text, View } from "react-native";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";

const RANGES = [7, 30];

// Takes the selected number of days (7 or 30) and a function called with the
// number of days the user taps.
export default function RangeSwitch({ selectedRange, onRangePress }) {
  return (
    <View style={styles.switch} role="radiogroup">
      {RANGES.map((range) => {
        const isSelected = range === selectedRange;
        return (
          <Pressable
            key={range}
            onPress={() => onRangePress(range)}
            role="radio"
            aria-checked={isSelected}
            accessibilityLabel={`${range} days`}
            style={[styles.option, isSelected && styles.optionSelected]}
          >
            <Text style={[styles.text, isSelected && styles.textSelected]}>{range} days</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  switch: {
    flexDirection: "row",
    padding: 4,
    borderRadius: 999,
    backgroundColor: COLORS.inputBackground,
  },
  option: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  optionSelected: { backgroundColor: COLORS.purple },
  text: { fontFamily: FONTS.semiBold, fontSize: 13, lineHeight: 18, color: COLORS.grey },
  textSelected: { color: COLORS.white },
});
