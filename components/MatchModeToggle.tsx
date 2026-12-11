import { Pressable, StyleSheet } from 'react-native';
import { SymbolView } from 'expo-symbols';

import { Badge } from '@/components/Badge';
import { Text } from '@/components/Themed';
import { useTheme } from '@/context/ThemeContext';
import type { MatchMode } from '@/utils/opponentDecks';

const MODE_LABEL: Record<MatchMode, string> = { strict: 'STRICT', relaxed: 'RELAXED' };

export function MatchModeToggle({
  mode,
  onPress,
  accessibilityLabel,
}: {
  mode: MatchMode;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const { palette } = useTheme();

  if (!onPress) {
    return <Badge text={MODE_LABEL[mode]} />;
  }

  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? `${MODE_LABEL[mode]} matching, tap to switch`}
      style={({ pressed }) => [styles.toggle, { backgroundColor: palette.accentTint }, pressed && styles.pressed]}>
      <Text style={[styles.text, { color: palette.accent }]}>{MODE_LABEL[mode]}</Text>
      <SymbolView
        name={{ ios: 'arrow.left.arrow.right', android: 'swap_horiz', web: 'swap_horiz' }}
        tintColor={palette.accent}
        size={12}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.6,
  },
});
