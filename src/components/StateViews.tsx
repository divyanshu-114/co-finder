import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { AppButton } from './AppButton';
import { colors } from '@/constants/colors';

export function Loading() {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.center}>
      <Text style={styles.title}>Couldn’t load this</Text>
      <Text style={styles.message}>{message}</Text>
      {onRetry ? <AppButton title="Try again" onPress={onRetry} variant="secondary" small /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.background },
  title: { fontSize: 17, fontWeight: '600', color: colors.text },
  message: { fontSize: 14, color: colors.textMuted, textAlign: 'center', marginVertical: 10 },
});
