import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View as RNView } from 'react-native';
import { SymbolView } from 'expo-symbols';

import { DateRangeDialog, type DateRange } from '@/components/DateRangeDialog';
import { FormTextInput } from '@/components/form/FormTextInput';
import { MultiSelectChips } from '@/components/form/MultiSelectChips';
import { Text, View } from '@/components/Themed';
import { MUTED_TEXT_OPACITY } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';
import type { EventType } from '@/models/types';
import { formatIsoDateForDisplay, toIsoDateString } from '@/utils/date';
import { getEventTypeOptions } from '@/utils/eventTheme';

// Pokémon's first release date (27 February 1996, Japan)
const DEFAULT_DATE_FROM = '1996-02-27';

export function DashboardFilterBar({
  typeFilters,
  onTypeFiltersChange,
  deckQuery,
  onDeckQueryChange,
  dateRange,
  onDateRangeChange,
  onClear,
  active,
  collapsible = false,
}: {
  typeFilters: EventType[];
  onTypeFiltersChange: (value: EventType[]) => void;
  deckQuery: string;
  onDeckQueryChange: (value: string) => void;
  dateRange: DateRange | null;
  onDateRangeChange: (value: DateRange | null) => void;
  onClear: () => void;
  active: boolean;
  /** Hide event type and date behind a "Filters" toggle, like the timeline. */
  collapsible?: boolean;
}) {
  const { palette, themeId } = useTheme();
  const typeFilterOptions = useMemo(() => getEventTypeOptions(themeId), [themeId]);
  const [dateDialogOpen, setDateDialogOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const dateLabel = dateRange
    ? `${formatIsoDateForDisplay(dateRange.from)} – ${formatIsoDateForDisplay(dateRange.to)}`
    : 'Date';

  const dateButton = (
    <Pressable
      style={[
        styles.dateButton,
        collapsible && styles.dateButtonCollapsible,
        { backgroundColor: palette.surface, borderColor: palette.border },
        dateRange && { backgroundColor: palette.accent, borderColor: palette.accent },
      ]}
      onPress={() => setDateDialogOpen(true)}>
      <SymbolView
        name={{ android: 'calendar_today' }}
        tintColor={dateRange ? palette.onAccentText : palette.accent}
        size={16}
      />
      <Text
        style={[
          styles.dateButtonText,
          { color: palette.accent },
          dateRange && { color: palette.onAccentText },
        ]}>
        {dateLabel}
      </Text>
    </Pressable>
  );

  const dateDialog = (
    <DateRangeDialog
      visible={dateDialogOpen}
      from={dateRange?.from ?? DEFAULT_DATE_FROM}
      to={dateRange?.to ?? toIsoDateString(new Date())}
      hasActiveRange={dateRange != null}
      onApply={(from, to) => {
        onDateRangeChange({ from, to });
        setDateDialogOpen(false);
      }}
      onClear={() => {
        onDateRangeChange(null);
        setDateDialogOpen(false);
      }}
      onClose={() => setDateDialogOpen(false)}
    />
  );

  if (collapsible) {
    return (
      <View style={[styles.filterBar, styles.filterBarCollapsible, { borderBottomColor: palette.borderSubtle }]}>
        <RNView style={styles.searchRow}>
          <FormTextInput
            style={styles.searchInput}
            value={deckQuery}
            onChangeText={onDeckQueryChange}
            placeholder="Search by deck or Pokémon"
          />
          <Pressable
            style={[
              styles.filtersToggle,
              { backgroundColor: palette.surface, borderColor: palette.border },
              active && { backgroundColor: palette.accent, borderColor: palette.accent },
            ]}
            onPress={() => setFiltersOpen((open) => !open)}
            accessibilityRole="button"
            accessibilityState={{ expanded: filtersOpen }}>
            <SymbolView name={{ android: 'tune' }} tintColor={active ? palette.onAccentText : palette.accent} size={18} />
            <Text
              style={[styles.filtersToggleText, { color: palette.accent }, active && { color: palette.onAccentText }]}>
              Filters
            </Text>
            <SymbolView
              name={{ android: filtersOpen ? 'expand_less' : 'expand_more' }}
              tintColor={active ? palette.onAccentText : palette.accent}
              size={18}
            />
          </Pressable>
        </RNView>

        {filtersOpen ? (
          <RNView style={styles.expandedFilters}>
            <RNView style={styles.filterHeaderRow}>
              <Text style={[styles.filterLabel, { color: palette.text }]}>Event type</Text>
              <Pressable onPress={onClear} disabled={!active} style={!active && styles.filterClearHidden}>
                <Text style={[styles.filterClearAll, { color: palette.accent }]}>Clear all</Text>
              </Pressable>
            </RNView>
            <MultiSelectChips options={typeFilterOptions} values={typeFilters} onChange={onTypeFiltersChange} allOption />
            {dateButton}
          </RNView>
        ) : null}

        {dateDialog}
      </View>
    );
  }

  return (
    <View style={[styles.filterBar, { borderBottomColor: palette.borderSubtle }]}>
      <RNView style={styles.searchRow}>
        <FormTextInput
          style={styles.searchInput}
          value={deckQuery}
          onChangeText={onDeckQueryChange}
          placeholder="Search by deck or Pokémon"
        />
        {dateButton}
        <Pressable onPress={onClear} disabled={!active} hitSlop={8}>
          <Text style={[styles.filterClear, { color: palette.accent }, !active && styles.filterClearDisabled]}>
            Clear
          </Text>
        </Pressable>
      </RNView>

      <MultiSelectChips options={typeFilterOptions} values={typeFilters} onChange={onTypeFiltersChange} allOption />

      {dateDialog}
    </View>
  );
}

const styles = StyleSheet.create({
  filterBar: {
    padding: 16,
    paddingBottom: 12,
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  dateButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  filterClear: {
    fontSize: 13,
    fontWeight: '600',
  },
  filterClearDisabled: {
    opacity: MUTED_TEXT_OPACITY,
  },
  filterBarCollapsible: {
    gap: 12,
  },
  filtersToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  filtersToggleText: {
    fontSize: 14,
    fontWeight: '600',
  },
  expandedFilters: {
    gap: 10,
  },
  filterHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: -4,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '700',
    opacity: MUTED_TEXT_OPACITY,
    textTransform: 'uppercase',
  },
  filterClearAll: {
    fontSize: 14,
    fontWeight: '600',
  },
  filterClearHidden: {
    opacity: 0,
  },
  dateButtonCollapsible: {
    alignSelf: 'flex-start',
  },
});
