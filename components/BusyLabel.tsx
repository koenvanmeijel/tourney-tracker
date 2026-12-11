import { ActivityIndicator, StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';

interface BusyLabelProps {
  label: string;
  /** Whole percentage 0–100, or null when the step can't report progress. */
  percent: number | null;
  color: string;
  textStyle?: StyleProp<TextStyle>;
}

/** Button content for a long-running step: a native spinner (keeps turning
 * even while JS is busy compressing) plus the label and, when known, a
 * percentage. */
export function BusyLabel({ label, percent, color, textStyle }: BusyLabelProps) {
  return (
    <View style={styles.row}>
      <ActivityIndicator size="small" color={color} />
      <Text style={[textStyle, { color }]}>
        {label}
        {percent != null ? ` ${percent}%` : ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
