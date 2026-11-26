import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors } from '@/constants/colors';

type Variant = 'have' | 'want' | 'met' | 'unmet' | 'neutral';

type Props = {
  name: string;
  level?: string;
  variant?: Variant;
  onRemove?: () => void;
  onPress?: () => void;
};

const VARIANTS: Record<Variant, { bg: string; fg: string }> = {
  have: { bg: colors.primarySoft, fg: colors.primaryDark },
  want: { bg: colors.wantSoft, fg: colors.want },
  met: { bg: colors.successSoft, fg: colors.success },
  unmet: { bg: colors.dangerSoft, fg: colors.danger },
  neutral: { bg: '#F3F4F6', fg: colors.text },
};

export function SkillChip({ name, level, variant = 'neutral', onRemove, onPress }: Props) {
  const v = VARIANTS[variant];
  const content = (
    <>
      {variant === 'met' ? <Ionicons name="checkmark" size={14} color={v.fg} /> : null}
      <Text style={[styles.name, { color: v.fg }]}>{name}</Text>
      {level ? <Text style={[styles.level, { color: v.fg }]}>· {level}</Text> : null}
      {onRemove ? (
        <Pressable
          onPress={onRemove}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${name}`}
          style={styles.remove}
        >
          <Ionicons name="close" size={14} color={v.fg} />
        </Pressable>
      ) : null}
    </>
  );
  if (onPress) {
    return (
      <Pressable onPress={onPress} accessibilityRole="button" style={[styles.chip, { backgroundColor: v.bg }]}>
        {content}
      </Pressable>
    );
  }
  return <View style={[styles.chip, { backgroundColor: v.bg }]}>{content}</View>;
}

export function ChipRow({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  name: { fontSize: 13, fontWeight: '600' },
  level: { fontSize: 12, fontWeight: '500', opacity: 0.85 },
  remove: { marginLeft: 2 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
