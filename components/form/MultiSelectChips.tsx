import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/context/ThemeContext';

interface Option<T extends string> {
  value: T;
  label: string;
  color?: string;
  textColor?: string;
}

interface MultiSelectChipsProps<T extends string> {
  options: Option<T>[];
  values: T[];
  onChange: (values: T[]) => void;
  allOption?: boolean;
}

export function MultiSelectChips<T extends string>({
  options,
  values,
  onChange,
  allOption = false,
}: MultiSelectChipsProps<T>) {
  const { palette } = useTheme();
  const allSelected = options.length > 0 && options.every((option) => values.includes(option.value));

  function toggle(value: T) {
    onChange(values.includes(value) ? values.filter((existing) => existing !== value) : [...values, value]);
  }

  return (
    <View style={styles.wrap}>
      {options.map((option) => {
        const selected = values.includes(option.value);
        const color = option.color;
        return (
          <Pressable
            key={option.value}
            onPress={() => toggle(option.value)}
            style={[
              styles.chip,
              { backgroundColor: palette.surface, borderColor: palette.border },
              color && !selected && { borderColor: color },
              selected && { backgroundColor: color ?? palette.accent, borderColor: color ?? palette.accent },
            ]}>
            {}
            <Text
              style={[styles.chipText, styles.chipTextSelected, styles.chipTextSizer]}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants">
              {option.label}
            </Text>
            <Text
              style={[
                styles.chipText,
                styles.chipTextOverlay,
                { color: palette.onSurfaceText },
                selected && [styles.chipTextSelected, { color: option.textColor ?? palette.onAccentText }],
              ]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
      {allOption ? (
        <View style={styles.allGroup}>
          <View style={[styles.allDivider, { backgroundColor: palette.border }]} />
          <Pressable
            onPress={() => onChange(allSelected ? [] : options.map((option) => option.value))}
            accessibilityRole="button"
            accessibilityLabel={allSelected ? 'Deselect all event types' : 'Select all event types'}
            style={[
              styles.chip,
              styles.allChip,
              { backgroundColor: palette.secondaryFill },
              allSelected && { backgroundColor: palette.text },
            ]}>
            <Text
              style={[
                styles.chipText,
                styles.allChipText,
                { color: palette.text },
                allSelected && { color: palette.background },
              ]}>
              All
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 6,
    columnGap: 8,
  },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  allGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  allDivider: {
    width: 1,
    alignSelf: 'stretch',
    marginVertical: 4,
  },
  allChip: {
    borderRadius: 6,
    borderColor: 'transparent',
  },
  allChipText: {
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  chipText: {
    fontSize: 14,
  },
  chipTextSelected: {
    fontWeight: '600',
  },
  chipTextSizer: {
    opacity: 0,
  },
  chipTextOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    // Matches the chip's paddingVertical, so the overlay sits exactly
    // where the sizer text does.
    top: 6,
    textAlign: 'center',
  },
});
