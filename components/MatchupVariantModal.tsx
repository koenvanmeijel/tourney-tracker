import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PokemonIcon } from '@/components/PokemonIcon';
import { MUTED_TEXT_OPACITY } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';
import { formatRecordOrNull } from '@/utils/format';
import { groupRoundCount, type OpponentDeckGroup } from '@/utils/opponentDecks';

interface MatchupVariantModalProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  groups: OpponentDeckGroup[];
  onSelect: (group: OpponentDeckGroup) => void;
  onClose: () => void;
}

export function MatchupVariantModal({ visible, title, subtitle, groups, onSelect, onClose }: MatchupVariantModalProps) {
  const { palette } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, { backgroundColor: palette.backdrop }]} onPress={onClose}>
        <Pressable style={[styles.card, { backgroundColor: palette.surface }]} onPress={(e) => e.stopPropagation()}>
          <Text style={[styles.title, { color: palette.onSurfaceText }]}>{title}</Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: palette.onSurfaceText, opacity: MUTED_TEXT_OPACITY }]}>{subtitle}</Text>
          ) : null}
          <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            {groups.map((group) => {
              const total = groupRoundCount(group);
              return (
                <Pressable
                  key={group.key}
                  onPress={() => onSelect(group)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.option,
                    { backgroundColor: palette.neutralFillSubtle },
                    pressed && styles.pressed,
                  ]}>
                  <View style={styles.sprites}>
                    {group.spritePokemon.map((mon, index) => (
                      <PokemonIcon key={index} name={mon} size={28} />
                    ))}
                  </View>
                  <View style={styles.optionText}>
                    <Text style={[styles.optionLabel, { color: palette.onSurfaceText }]} numberOfLines={2}>
                      {group.label}
                    </Text>
                    <Text style={[styles.optionMeta, { color: palette.accent }]}>
                      {total} round{total === 1 ? '' : 's'} · {formatRecordOrNull(group)}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
          <View style={styles.buttonRow}>
            <Pressable onPress={onClose} hitSlop={8}>
              <Text style={[styles.cancelText, { color: palette.accent }]}>Cancel</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    maxHeight: '75%',
    borderRadius: 16,
    padding: 20,
    gap: 8,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 8,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  list: {
    flexGrow: 0,
    marginTop: 4,
  },
  listContent: {
    gap: 8,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  pressed: {
    opacity: 0.6,
  },
  sprites: {
    flexDirection: 'row',
    gap: 2,
  },
  optionText: {
    flex: 1,
    gap: 2,
  },
  optionLabel: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  optionMeta: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 8,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
