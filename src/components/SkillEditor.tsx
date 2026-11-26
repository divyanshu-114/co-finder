import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Input } from './Input';
import { Segmented } from './Segmented';
import { AppButton } from './AppButton';
import { ChipRow, SkillChip } from './SkillChip';
import { colors } from '@/constants/colors';
import { LEVELS, SKILL_SUGGESTIONS } from '@/constants/options';
import type { Level } from '@/utils/matching';

type Props = {
  /** Called with the skill to add. Return/throw to signal failure; the form clears on success. */
  onAdd: (name: string, level: Level) => Promise<void> | void;
  /** Names already in the list — hidden from suggestions and rejected as duplicates. */
  existing: string[];
  levelLabel?: string;
  placeholder?: string;
  buttonTitle?: string;
};

/** Text field with skill suggestions, a level picker and an Add button. */
export function SkillEditor({ onAdd, existing, levelLabel = 'Level', placeholder = 'e.g. React, Figma, Python', buttonTitle = 'Add skill' }: Props) {
  const [name, setName] = useState('');
  const [level, setLevel] = useState<Level>('Beginner');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const taken = useMemo(() => new Set(existing.map((e) => e.trim().toLowerCase())), [existing]);

  const suggestions = useMemo(() => {
    const q = name.trim().toLowerCase();
    if (!q) return [];
    return SKILL_SUGGESTIONS.filter((s) => s.toLowerCase().includes(q) && !taken.has(s.toLowerCase()) && s.toLowerCase() !== q).slice(0, 6);
  }, [name, taken]);

  async function handleAdd() {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Type a skill name');
      return;
    }
    if (taken.has(trimmed.toLowerCase())) {
      setError('That skill is already on the list');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onAdd(trimmed, level);
      setName('');
      setLevel('Beginner');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add skill');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.container}>
      <Input
        value={name}
        onChangeText={(t) => {
          setName(t);
          setError(null);
        }}
        placeholder={placeholder}
        autoCapitalize="words"
        autoCorrect={false}
        returnKeyType="done"
        onSubmitEditing={handleAdd}
        error={error}
        accessibilityLabel="Skill name"
      />
      {suggestions.length > 0 ? (
        <View style={styles.suggestions}>
          <ChipRow>
            {suggestions.map((s) => (
              <SkillChip key={s} name={s} onPress={() => setName(s)} />
            ))}
          </ChipRow>
        </View>
      ) : null}
      <Text style={styles.label}>{levelLabel}</Text>
      <Segmented options={LEVELS} value={level} onChange={setLevel} />
      <AppButton title={buttonTitle} onPress={handleAdd} loading={saving} variant="secondary" small />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.background, borderRadius: 14, padding: 12, borderWidth: 1, borderColor: colors.border },
  suggestions: { marginTop: -6, marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', color: colors.textMuted, marginBottom: 6 },
});
