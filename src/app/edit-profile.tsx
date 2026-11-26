import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth, useUserId } from '@/context/AuthContext';
import { addSkill, removeSkill, updateProfile } from '@/lib/api';
import { showError } from '@/lib/dialogs';
import { Screen } from '@/components/Screen';
import { Input } from '@/components/Input';
import { AppButton } from '@/components/AppButton';
import { SectionTitle } from '@/components/SectionTitle';
import { SkillEditor } from '@/components/SkillEditor';
import { ChipRow, SkillChip } from '@/components/SkillChip';
import { Loading } from '@/components/StateViews';
import { colors } from '@/constants/colors';
import type { Profile, UserSkill } from '@/lib/types';
import type { Level } from '@/utils/matching';

export default function EditProfileScreen() {
  const { profile } = useAuth();
  // Wait for the profile so the form starts with the saved values.
  if (!profile) return <Loading />;
  return <EditProfileForm profile={profile} />;
}

function EditProfileForm({ profile }: { profile: Profile }) {
  const userId = useUserId();
  const { skills, refreshMe } = useAuth();
  const [fullName, setFullName] = useState(profile.full_name);
  const [college, setCollege] = useState(profile.college);
  const [bio, setBio] = useState(profile.bio);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    if (!fullName.trim()) return setError('Name is required');
    setSaving(true);
    setError(null);
    try {
      await updateProfile(userId, { full_name: fullName.trim(), college: college.trim(), bio: bio.trim() });
      await refreshMe();
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save');
    } finally {
      setSaving(false);
    }
  }

  async function handleAdd(type: 'have' | 'want', name: string, level: Level) {
    await addSkill(userId, name, level, type);
    await refreshMe();
  }

  async function handleRemove(skill: UserSkill) {
    try {
      await removeSkill(skill.id);
      await refreshMe();
    } catch (e) {
      showError(e, 'Could not remove skill');
    }
  }

  const have = skills.filter((s) => s.type === 'have');
  const want = skills.filter((s) => s.type === 'want');

  return (
    <Screen>
      <SectionTitle>About you</SectionTitle>
      <Input label="Full name" value={fullName} onChangeText={setFullName} placeholder="Your name" />
      <Input label="College" value={college} onChangeText={setCollege} placeholder="e.g. IIT Delhi" />
      <Input label="Bio" value={bio} onChangeText={setBio} placeholder="What are you into? What are you building?" multiline maxLength={300} />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <AppButton title="Save profile" onPress={handleSave} loading={saving} />

      <SectionTitle>Skills I have</SectionTitle>
      <Text style={styles.help}>Used to match you with projects and swap partners.</Text>
      <SkillChips skills={have} variant="have" onRemove={handleRemove} />
      <SkillEditor
        existing={have.map((s) => s.skill_name)}
        levelLabel="Your level"
        onAdd={(name, level) => handleAdd('have', name, level)}
      />

      <SectionTitle>Skills I want to learn</SectionTitle>
      <Text style={styles.help}>The level is how good you’d like your teacher to be (at least).</Text>
      <SkillChips skills={want} variant="want" onRemove={handleRemove} />
      <SkillEditor
        existing={want.map((s) => s.skill_name)}
        levelLabel="Teacher's minimum level"
        placeholder="e.g. Guitar, Machine Learning"
        onAdd={(name, level) => handleAdd('want', name, level)}
      />
    </Screen>
  );
}

function SkillChips({ skills, variant, onRemove }: { skills: UserSkill[]; variant: 'have' | 'want'; onRemove: (s: UserSkill) => void }) {
  if (skills.length === 0) return null;
  return (
    <View style={styles.chips}>
      <ChipRow>
        {skills.map((s) => (
          <SkillChip key={s.id} name={s.skill_name} level={s.level} variant={variant} onRemove={() => onRemove(s)} />
        ))}
      </ChipRow>
    </View>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.danger, marginBottom: 12 },
  help: { fontSize: 13, color: colors.textMuted, marginTop: -4, marginBottom: 10 },
  chips: { marginBottom: 12 },
});
