import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/colors';

type Props<T extends string> = {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  labels?: Partial<Record<T, string>>;
};

/** A row of options where exactly one is selected (levels, categories, sub-tabs). */
export function Segmented<T extends string>({ options, value, onChange, labels }: Props<T>) {
  return (
    <View style={styles.container} accessibilityRole="tablist">
      {options.map((opt) => {
        const selected = opt === value;
        return (
          <Pressable
            key={opt}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(opt)}
            style={[styles.option, selected && styles.selected]}
          >
            <Text style={[styles.text, selected && styles.selectedText]} numberOfLines={1}>
              {labels?.[opt] ?? opt}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#ECEDF3',
    borderRadius: 12,
    padding: 3,
    marginBottom: 14,
  },
  option: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  selected: {
    backgroundColor: colors.surface,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  text: { fontSize: 14, fontWeight: '500', color: colors.textMuted },
  selectedText: { color: colors.text, fontWeight: '600' },
});
