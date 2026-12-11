import type { EventRecord, EventTally, RoundRecord } from '@/models/types';
import {
  deckIdentity,
  groupOpponentRounds,
  groupRoundCount,
  opponentIdentity,
  type GroupIdentity,
  type MatchMode,
  type OpponentDeckGroup,
} from '@/utils/opponentDecks';
import { roundHasOpponent, tallyableResult } from '@/utils/rounds';

/** Key used for your own deck when an event has no deck name or Pokémon. */
export const UNKNOWN_DECK_KEY = 'unknown';

export interface MatchupEventEntry {
  event: EventRecord;
  /** Your own deck in this event, grouped with the same strict/relaxed rule. */
  ownDeck: GroupIdentity;
  /** Only the rounds of this event played against the matchup's opponent. */
  rounds: RoundRecord[];
  tally: EventTally;
}

export interface OwnDeckBreakdown extends EventTally {
  key: string;
  label: string;
  spritePokemon: string[];
  eventCount: number;
}

export interface MatchupHistory {
  /** Identity of the opponent (label and sprites from the first matching round). */
  opponent: GroupIdentity | null;
  entries: MatchupEventEntry[];
  tally: EventTally;
  byOwnDeck: OwnDeckBreakdown[];
}

function addToTally(tally: EventTally, round: RoundRecord) {
  const result = tallyableResult(round.result);
  if (result === 'win') tally.wins += 1;
  else if (result === 'loss') tally.losses += 1;
  else if (result === 'tie') tally.ties += 1;
}

export function ownDeckIdentity(event: EventRecord, mode: MatchMode): GroupIdentity {
  return (
    deckIdentity(event.deckPokemon, event.deckName, mode) ?? { key: UNKNOWN_DECK_KEY, label: 'Unknown deck', sprites: [] }
  );
}

function isOpponentRound(round: RoundRecord): boolean {
  return roundHasOpponent(round.result) && tallyableResult(round.result) != null;
}

/** Every round against the opponent identified by `opponentKey` (grouped with
 * `mode`), grouped per event (newest first) and broken down by the deck you
 * played (grouped with `ownDeckMode`). Uses the same round eligibility as
 * groupOpponentRounds so the totals match the dashboard. */
export function buildMatchupHistory(
  events: EventRecord[],
  opponentKey: string,
  mode: MatchMode,
  ownDeckMode: MatchMode = mode
): MatchupHistory {
  let opponent: GroupIdentity | null = null;
  const entries: MatchupEventEntry[] = [];
  const tally: EventTally = { wins: 0, losses: 0, ties: 0 };
  const ownDecks = new Map<string, OwnDeckBreakdown>();

  const sorted = [...events].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

  for (const event of sorted) {
    const rounds = event.rounds.filter((round) => {
      if (!isOpponentRound(round)) return false;
      return opponentIdentity(round, mode)?.key === opponentKey;
    });
    if (rounds.length === 0) continue;

    const ownDeck = ownDeckIdentity(event, ownDeckMode);
    const entryTally: EventTally = { wins: 0, losses: 0, ties: 0 };
    for (const round of rounds) {
      addToTally(entryTally, round);
      addToTally(tally, round);
      if (!opponent) opponent = opponentIdentity(round, mode);
    }
    entries.push({ event, ownDeck, rounds, tally: entryTally });

    let breakdown = ownDecks.get(ownDeck.key);
    if (!breakdown) {
      breakdown = {
        key: ownDeck.key,
        label: ownDeck.label,
        spritePokemon: ownDeck.sprites,
        wins: 0,
        losses: 0,
        ties: 0,
        eventCount: 0,
      };
      ownDecks.set(ownDeck.key, breakdown);
    }
    breakdown.wins += entryTally.wins;
    breakdown.losses += entryTally.losses;
    breakdown.ties += entryTally.ties;
    breakdown.eventCount += 1;
  }

  // Most rounds first, then the best points % (win 3, tie 1, matching the %
  // shown on each row), then alphabetical.
  const roundCount = (deck: EventTally) => deck.wins + deck.losses + deck.ties;
  const pointsShare = (deck: EventTally) => {
    const total = roundCount(deck);
    return total > 0 ? (deck.wins * 3 + deck.ties) / (total * 3) : 0;
  };
  const byOwnDeck = Array.from(ownDecks.values()).sort(
    (a, b) =>
      roundCount(b) - roundCount(a) || pointsShare(b) - pointsShare(a) || a.label.localeCompare(b.label)
  );

  return { opponent, entries, tally, byOwnDeck };
}

/** Name-only opponents (no Pokémon tagged) group the same in both modes. */
export function opponentKeyHasModes(opponentKey: string): boolean {
  return opponentKey.startsWith('pokemon:');
}

/** The groups this opponent maps to in the other mode, most played first:
 * from strict, the relaxed group(s) of its rounds' lead Pokémon (more than one
 * when the tags were entered in different orders); from relaxed, every strict
 * variant recorded under that lead Pokémon. */
export function counterpartGroups(events: EventRecord[], opponentKey: string, mode: MatchMode): OpponentDeckGroup[] {
  const otherMode: MatchMode = mode === 'strict' ? 'relaxed' : 'strict';
  const counterpartKeys = new Set<string>();
  for (const event of events) {
    for (const round of event.rounds) {
      if (!isOpponentRound(round) || opponentIdentity(round, mode)?.key !== opponentKey) continue;
      const counterpart = opponentIdentity(round, otherMode);
      if (counterpart) counterpartKeys.add(counterpart.key);
    }
  }
  return groupOpponentRounds(events, otherMode)
    .filter((group) => counterpartKeys.has(group.key))
    .sort((a, b) => groupRoundCount(b) - groupRoundCount(a) || a.label.localeCompare(b.label));
}
