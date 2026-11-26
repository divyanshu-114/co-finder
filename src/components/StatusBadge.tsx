import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/colors';

const STYLES: Record<string, { bg: string; fg: string; label: string }> = {
  pending: { bg: colors.warningSoft, fg: colors.warning, label: 'Pending' },
  accepted: { bg: colors.successSoft, fg: colors.success, label: 'Accepted' },
  rejected: { bg: colors.dangerSoft, fg: colors.danger, label: 'Rejected' },
  open: { bg: colors.successSoft, fg: colors.success, label: 'Open' },
  closed: { bg: '#F3F4F6', fg: colors.textMuted, label: 'Closed' },
};

export function StatusBadge({ status }: { status: string }) {
  const s = STYLES[status] ?? STYLES.closed;
  return (
    <View style={[styles.badge, { backgroundColor: s.bg }]}>
      <Text style={[styles.text, { color: s.fg }]}>{s.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, alignSelf: 'flex-start' },
  text: { fontSize: 12, fontWeight: '700' },
});
