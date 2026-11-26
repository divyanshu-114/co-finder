import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useUserId } from '@/context/AuthContext';
import { createProject } from '@/lib/api';
import { Screen } from '@/components/Screen';
import { Input } from '@/components/Input';
import { Segmented } from '@/components/Segmented';
import { AppButton } from '@/components/AppButton';
import { SectionTitle } from '@/components/SectionTitle';
import { SkillEditor } from '@/components/SkillEditor';
import { ChipRow, SkillChip } from '@/components/SkillChip';
import { colors } from '@/constants/colors';
import { CATEGORIES, type Category } from '@/constants/options';
import type { Level } from '@/utils/matching';

const MIN_TEAM = 2;
const MAX_TEAM = 20;

export default function NewProjectScreen() {
  const userId = useUserId();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category>('Hackathon');
  const [teamSize, setTeamSize] = useState(4);
  const [skills, setSkills] = useState<{ skill_name: string; min_level: Level }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleCreate() {
    if (!title.trim()) return setError('Give your project a title');
    setSaving(true);
    setError(null);
    try {
      const id = await createProject(userId, { title, description, category, team_size: teamSize, skills });
      router.replace({ pathname: '/project/[id]', params: { id } });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create project');
      setSaving(false);
    }
  }

  return (
    <Screen>
      <Input label="Title" value={title} onChangeText={setTitle} placeholder="e.g. Smart India Hackathon team" maxLength={100} />
      <Input
        label="Description"
        value={description}
        onChangeText={setDescription}
        placeholder="What are you building? Who are you looking for?"
        multiline
        maxLength={1000}
      />

      <Text style={styles.label}>Category</Text>
      <Segmented options={CATEGORIES} value={category} onChange={setCategory} />

      <Text style={styles.label}>Team size (including you)</Text>
      <View style={styles.stepper}>
        <StepButton icon="remove" label="Fewer members" disabled={teamSize <= MIN_TEAM} onPress={() => setTeamSize((n) => n - 1)} />
        <Text style={styles.stepValue} accessibilityLabel={`Team size ${teamSize}`}>
          {teamSize}
        </Text>
        <StepButton icon="add" label="More members" disabled={teamSize >= MAX_TEAM} onPress={() => setTeamSize((n) => n + 1)} />
      </View>

      <SectionTitle>Required skills</SectionTitle>
      <Text style={styles.help}>Students are matched by how many of these they meet.</Text>
      {skills.length > 0 ? (
        <View style={styles.chips}>
          <ChipRow>
            {skills.map((s) => (
              <SkillChip
                key={s.skill_name}
                name={s.skill_name}
                level={`${s.min_level}+`}
                onRemove={() => setSkills((list) => list.filter((x) => x !== s))}
              />
            ))}
          </ChipRow>
        </View>
      ) : null}
      <SkillEditor
        existing={skills.map((s) => s.skill_name)}
        levelLabel="Minimum level"
        buttonTitle="Add required skill"
        onAdd={(name, level) => setSkills((list) => [...list, { skill_name: name, min_level: level }])}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}
      <AppButton title="Create project" onPress={handleCreate} loading={saving} style={styles.submit} />
    </Screen>
  );
}

function StepButton({ icon, label, disabled, onPress }: { icon: 'add' | 'remove'; label: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.stepButton, disabled && { opacity: 0.4 }]}
    >
      <Ionicons name={icon} size={22} color={colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 6 },
  help: { fontSize: 13, color: colors.textMuted, marginTop: -4, marginBottom: 10 },
  chips: { marginBottom: 12 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 14 },
  stepButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  stepValue: { fontSize: 22, fontWeight: '700', color: colors.text, minWidth: 30, textAlign: 'center' },
  error: { color: colors.danger, marginTop: 14 },
  submit: { marginTop: 20 },
});
