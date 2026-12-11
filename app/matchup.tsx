import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View as RNView } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DashboardFilterBar } from '@/components/DashboardFilterBar';
import { EventBand } from '@/components/EventBand';
import { MatchModeToggle } from '@/components/MatchModeToggle';
import { MatchupVariantModal } from '@/components/MatchupVariantModal';
import { PokemonIcon } from '@/components/PokemonIcon';
import { Text, View } from '@/components/Themed';
import { MUTED_TEXT_OPACITY } from '@/constants/Colors';
import { useEvents } from '@/context/EventsContext';
import { useMatchModeSettings } from '@/context/MatchModeSettingsContext';
import { useOverviewFilters } from '@/context/OverviewFiltersContext';
import { useTheme } from '@/context/ThemeContext';
import { EVENT_TYPE_LABELS, type EventTally } from '@/models/types';
import { formatIsoDateForDisplay } from '@/utils/date';
import { filterPlayedEvents } from '@/utils/eventFilters';
import { getRoundResultTheme } from '@/utils/eventTheme';
import { formatDeckLabelOrNull, formatPlacementHeadline, formatRecordOrNull } from '@/utils/format';
import {
  buildMatchupHistory,
  counterpartGroups,
  opponentKeyHasModes,
  type MatchupEventEntry,
  type OwnDeckBreakdown,
} from '@/utils/matchupHistory';
import { isMatchMode, type MatchMode, type OpponentDeckGroup } from '@/utils/opponentDecks';
import { opponentPlaceholder, roundResultLabel } from '@/utils/rounds';

const SCREEN_TITLE = 'Matchup History';
const OWN_DECK_COLLAPSED_LIMIT = 3;

type ResultTheme = ReturnType<typeof getRoundResultTheme>;

function tallyTotal(tally: EventTally): number {
  return tally.wins + tally.losses + tally.ties;
}

function pointsPct(tally: EventTally): number {
  const total = tallyTotal(tally);
  if (total === 0) return 0;
  return Math.round(((tally.wins * 3 + tally.ties) / (total * 3)) * 100);
}

function ResultBar({ tally, resultTheme }: { tally: EventTally; resultTheme: ResultTheme }) {
  const { palette } = useTheme();
  return (
    <RNView style={[styles.barTrack, { backgroundColor: palette.borderSubtle }]}>
      {tally.wins > 0 ? <RNView style={{ flex: tally.wins, backgroundColor: resultTheme.win.background }} /> : null}
      {tally.losses > 0 ? (
        <RNView style={{ flex: tally.losses, backgroundColor: resultTheme.loss.background }} />
      ) : null}
      {tally.ties > 0 ? <RNView style={{ flex: tally.ties, backgroundColor: resultTheme.tie.background }} /> : null}
    </RNView>
  );
}

function OwnDeckRow({
  deck,
  selected,
  dimmed,
  resultTheme,
  onPress,
}: {
  deck: OwnDeckBreakdown;
  selected: boolean;
  dimmed: boolean;
  resultTheme: ResultTheme;
  /** Omitted when there is nothing to focus on (only one deck). */
  onPress?: () => void;
}) {
  const { palette } = useTheme();
  const total = tallyTotal(deck);
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={onPress ? { selected } : undefined}
      style={({ pressed }) => [
        styles.ownDeckRow,
        selected && { backgroundColor: palette.accentTint },
        dimmed && styles.dimmed,
        pressed && styles.pressed,
      ]}>
      <RNView style={styles.rowHeader}>
        <RNView style={styles.spriteRow}>
          {deck.spritePokemon.map((mon, index) => (
            <PokemonIcon key={index} name={mon} size={26} />
          ))}
        </RNView>
        <Text style={[styles.rowLabel, { color: palette.text }]} numberOfLines={1}>
          {deck.label} - {total} round{total === 1 ? '' : 's'}
          <Text style={{ color: palette.accent }}>
            {' '}
            ({formatRecordOrNull(deck)}, {pointsPct(deck)}%)
          </Text>
        </Text>
      </RNView>
      <ResultBar tally={deck} resultTheme={resultTheme} />
    </Pressable>
  );
}

function EventEntryCard({ entry, resultTheme }: { entry: MatchupEventEntry; resultTheme: ResultTheme }) {
  const { palette } = useTheme();
  const router = useRouter();
  const { event } = entry;
  const placement = formatPlacementHeadline(event.placement, event.placementTotal);
  const details = [formatIsoDateForDisplay(event.date), EVENT_TYPE_LABELS[event.eventType], event.location]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      style={({ pressed }) => [styles.eventCard, { backgroundColor: palette.surface }, pressed && styles.pressed]}
      onPress={() => router.push({ pathname: '/event/[id]', params: { id: String(event.id) } })}
      accessibilityRole="button">
      <EventBand
        eventType={event.eventType}
        deckName={event.deckName}
        deckPokemon={event.deckPokemon}
        prizeTier={event.prizeTier}
      />
      <RNView style={styles.eventBody}>
        <Text style={[styles.eventDetails, { color: palette.onSurfaceText }]} numberOfLines={2}>
          {details}
        </Text>
        {placement ? <Text style={[styles.eventPlacement, { color: palette.onSurfaceText }]}>{placement}</Text> : null}
      </RNView>
      <RNView style={styles.roundsBlock}>
        {entry.rounds.map((round, index) => {
          const theme = resultTheme[round.result];
          const opponent = formatDeckLabelOrNull(round.opponentDeckName, round.opponentDeckPokemon);
          return (
            <RNView
              key={round.id}
              style={[styles.roundRow, { backgroundColor: theme.background }, index > 0 && styles.roundRowDivider]}>
              <Text style={[styles.roundNumber, { color: theme.text }]}>R{round.roundNumber}</Text>
              <RNView style={styles.spriteRow}>
                {round.opponentDeckPokemon.slice(0, 2).map((mon, monIndex) => (
                  <PokemonIcon key={monIndex} name={mon} size={30} />
                ))}
              </RNView>
              <Text style={[styles.roundOpponent, { color: theme.text }]} numberOfLines={1}>
                {opponent ?? opponentPlaceholder(round.result)}
              </Text>
              <Text style={[styles.roundResult, { color: theme.text }]} numberOfLines={1} adjustsFontSizeToFit>
                {roundResultLabel(round.result, round.games)}
              </Text>
            </RNView>
          );
        })}
      </RNView>
    </Pressable>
  );
}

export default function MatchupHistoryScreen() {
  const { palette, themeId } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ key?: string; mode?: string }>();
  const { events, loading } = useEvents();
  const { matchMode: defaultMode } = useMatchModeSettings();
  const { typeFilters, setTypeFilters, deckQuery, setDeckQuery, dateRange, setDateRange } = useOverviewFilters();
  const [focusedDeckKey, setFocusedDeckKey] = useState<string | null>(null);
  const [ownDecksExpanded, setOwnDecksExpanded] = useState(false);
  const [variantPickerOpen, setVariantPickerOpen] = useState(false);

  const opponentKey = params.key ?? '';
  const mode: MatchMode = params.mode && isMatchMode(params.mode) ? params.mode : defaultMode;
  const [ownDeckMode, setOwnDeckMode] = useState<MatchMode>('relaxed');

  const filtersActive = typeFilters.length > 0 || deckQuery.trim().length > 0 || dateRange != null;

  function clearFilters() {
    setTypeFilters([]);
    setDeckQuery('');
    setDateRange(null);
  }

  const playedEvents = useMemo(
    () => filterPlayedEvents(events, { typeFilters, deckQuery, dateRange }),
    [events, typeFilters, deckQuery, dateRange]
  );
  const allPlayedEvents = useMemo(
    () => filterPlayedEvents(events, { typeFilters: [], deckQuery: '', dateRange: null }),
    [events]
  );
  const history = useMemo(
    () => buildMatchupHistory(playedEvents, opponentKey, mode, ownDeckMode),
    [playedEvents, opponentKey, mode, ownDeckMode]
  );
  const allTimeHistory = useMemo(
    () => buildMatchupHistory(allPlayedEvents, opponentKey, mode),
    [allPlayedEvents, opponentKey, mode]
  );
  const opponent = history.opponent ?? allTimeHistory.opponent;
  const screenTitle = opponent ? `${SCREEN_TITLE} vs. ${opponent.label}` : SCREEN_TITLE;

  const canFocus = history.byOwnDeck.length > 1;
  const activeFocus =
    canFocus && focusedDeckKey && history.byOwnDeck.some((deck) => deck.key === focusedDeckKey) ? focusedDeckKey : null;
  const ownDecksCollapsible = history.byOwnDeck.length > OWN_DECK_COLLAPSED_LIMIT;
  const visibleOwnDecks = ownDecksExpanded
    ? history.byOwnDeck
    : history.byOwnDeck.filter(
        (deck, index) => index < OWN_DECK_COLLAPSED_LIMIT || deck.key === activeFocus
      );
  const hiddenOwnDeckCount = history.byOwnDeck.length - visibleOwnDecks.length;
  const visibleEntries = activeFocus
    ? history.entries.filter((entry) => entry.ownDeck.key === activeFocus)
    : history.entries;

  const resultTheme = getRoundResultTheme(themeId);
  const total = tallyTotal(history.tally);

  const opponentCanToggle = opponentKeyHasModes(opponentKey);
  const counterparts = useMemo(() => {
    if (!opponentCanToggle) return [];
    const filtered = counterpartGroups(playedEvents, opponentKey, mode);
    return filtered.length > 0 ? filtered : counterpartGroups(allPlayedEvents, opponentKey, mode);
  }, [opponentCanToggle, playedEvents, allPlayedEvents, opponentKey, mode]);
  const otherMode: MatchMode = mode === 'strict' ? 'relaxed' : 'strict';

  function switchOpponent(group: OpponentDeckGroup) {
    setVariantPickerOpen(false);
    setFocusedDeckKey(null);
    router.setParams({ key: group.key, mode: otherMode });
  }

  function toggleOpponentMode() {
    if (counterparts.length === 1) {
      switchOpponent(counterparts[0]);
    } else if (counterparts.length > 1) {
      setVariantPickerOpen(true);
    }
  }

  function toggleOwnDeckMode() {
    setOwnDeckMode((current) => (current === 'strict' ? 'relaxed' : 'strict'));
    setFocusedDeckKey(null);
  }

  if (loading) {
    return (
      <>
        <Stack.Screen options={{ title: SCREEN_TITLE }} />
        <View style={styles.loadingContainer}>
          <Text style={{ color: palette.text }}>Loading…</Text>
        </View>
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: screenTitle }} />
      <View style={styles.screen}>
        <DashboardFilterBar
          typeFilters={typeFilters}
          onTypeFiltersChange={setTypeFilters}
          deckQuery={deckQuery}
          onDeckQueryChange={setDeckQuery}
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          onClear={clearFilters}
          active={filtersActive}
          collapsible
        />
        <ScrollView
          style={{ backgroundColor: palette.background }}
          contentContainerStyle={[styles.container, { paddingBottom: 32 + insets.bottom }]}>
          <View style={[styles.card, { backgroundColor: palette.surface }]}>
            <RNView style={styles.opponentHeader}>
              <RNView style={styles.spriteRow}>
                {(opponent?.sprites ?? []).map((mon, index) => (
                  <PokemonIcon key={index} name={mon} size={40} />
                ))}
              </RNView>
              <RNView style={styles.opponentTitleCol}>
                <Text style={[styles.opponentLabel, { color: palette.text }]} numberOfLines={2}>
                  vs. {opponent?.label ?? 'Unknown opponent'}
                </Text>
                <Text style={[styles.mutedText, { color: palette.text, opacity: MUTED_TEXT_OPACITY }]}>
                  {total > 0
                    ? `${total} round${total === 1 ? '' : 's'} · ${formatRecordOrNull(history.tally)} · ${pointsPct(history.tally)}%`
                    : 'No rounds'}
                </Text>
              </RNView>
              <MatchModeToggle
                mode={mode}
                onPress={opponentCanToggle && counterparts.length > 0 ? toggleOpponentMode : undefined}
                accessibilityLabel={`Opponent grouped ${mode}, tap to switch to ${otherMode}`}
              />
            </RNView>
            {total > 0 ? <ResultBar tally={history.tally} resultTheme={resultTheme} /> : null}
          </View>

          {history.entries.length === 0 ? (
            <Text style={[styles.mutedText, styles.emptyText, { color: palette.text, opacity: MUTED_TEXT_OPACITY }]}>
              {filtersActive
                ? 'No rounds against this deck match the current filters.'
                : 'No rounds recorded against this deck.'}
            </Text>
          ) : (
            <>
              <View style={[styles.card, { backgroundColor: palette.surface }]}>
                <RNView style={styles.sectionTitleRow}>
                  <Text style={styles.sectionTitle}>By my deck</Text>
                  <MatchModeToggle
                    mode={ownDeckMode}
                    onPress={toggleOwnDeckMode}
                    accessibilityLabel={`My decks grouped ${ownDeckMode}, tap to switch`}
                  />
                </RNView>
                <RNView style={styles.ownDeckList}>
                  {visibleOwnDecks.map((deck) => (
                    <OwnDeckRow
                      key={deck.key}
                      deck={deck}
                      selected={deck.key === activeFocus}
                      dimmed={activeFocus != null && deck.key !== activeFocus}
                      resultTheme={resultTheme}
                      onPress={canFocus ? () => setFocusedDeckKey(deck.key === activeFocus ? null : deck.key) : undefined}
                    />
                  ))}
                </RNView>
                {ownDecksCollapsible ? (
                  <Pressable
                    onPress={() => setOwnDecksExpanded((current) => !current)}
                    hitSlop={12}
                    accessibilityRole="button"
                    accessibilityLabel={ownDecksExpanded ? 'Show fewer decks' : `Show ${hiddenOwnDeckCount} more decks`}
                    accessibilityState={{ expanded: ownDecksExpanded }}
                    style={({ pressed }) => [styles.expandButton, pressed && styles.pressed]}>
                    <SymbolView
                      name={{
                        ios: ownDecksExpanded ? 'chevron.up' : 'chevron.down',
                        android: ownDecksExpanded ? 'expand_less' : 'expand_more',
                        web: ownDecksExpanded ? 'expand_less' : 'expand_more',
                      }}
                      tintColor={palette.accent}
                      size={26}
                    />
                  </Pressable>
                ) : null}
              </View>

              <RNView style={styles.historySection}>
                <Text style={[styles.sectionTitle, { color: palette.text }]}>
                  History ({visibleEntries.length} event{visibleEntries.length === 1 ? '' : 's'})
                </Text>
                {visibleEntries.map((entry) => (
                  <EventEntryCard key={entry.event.id} entry={entry} resultTheme={resultTheme} />
                ))}
              </RNView>
            </>
          )}
        </ScrollView>
      </View>

      <MatchupVariantModal
        visible={variantPickerOpen}
        title={mode === 'relaxed' ? 'Choose a variant' : 'Choose a group'}
        subtitle={
          mode === 'relaxed'
            ? undefined
            : "This deck's Pokémon were tagged in different orders, so it falls under more than one lead Pokémon."
        }
        groups={counterparts}
        onSelect={switchOpponent}
        onClose={() => setVariantPickerOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  container: {
    padding: 20,
    gap: 20,
  },
  card: {
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  opponentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  opponentTitleCol: {
    flex: 1,
    gap: 2,
  },
  opponentLabel: {
    fontSize: 18,
    fontWeight: '700',
  },
  mutedText: {
    fontSize: 13,
  },
  emptyText: {
    textAlign: 'center',
    lineHeight: 20,
  },
  hintText: {
    fontSize: 12,
    marginTop: -6,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  expandButton: {
    alignSelf: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  ownDeckList: {
    gap: 6,
  },
  ownDeckRow: {
    gap: 6,
    padding: 8,
    marginHorizontal: -8,
    borderRadius: 10,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowLabel: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '600',
  },
  spriteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  barTrack: {
    flexDirection: 'row',
    height: 14,
    borderRadius: 7,
    overflow: 'hidden',
  },
  dimmed: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.7,
  },
  historySection: {
    gap: 12,
  },
  eventCard: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  eventBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  eventDetails: {
    flex: 1,
    fontSize: 13.5,
  },
  eventPlacement: {
    fontSize: 16,
    fontWeight: '700',
  },
  roundsBlock: {
    overflow: 'hidden',
  },
  roundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    gap: 8,
  },
  roundRowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(0,0,0,0.18)',
  },
  roundNumber: {
    width: 32,
    fontSize: 15,
    fontWeight: '700',
  },
  roundOpponent: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  roundResult: {
    width: 58,
    textAlign: 'right',
    fontSize: 15,
    fontWeight: '700',
  },
});
