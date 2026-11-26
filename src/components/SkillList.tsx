import { StyleSheet, Text } from 'react-native';
import { ChipRow, SkillChip } from './SkillChip';
import { colors } from '@/constants/colors';
import type { UserSkill } from '@/lib/types';

/** Skills of one type ("have" or "want"), with an empty message. */
export function SkillList({ skills, type, emptyText }: { skills: UserSkill[]; type: 'have' | 'want'; emptyText: string }) {
  const list = skills.filter((s) => s.type === type);
  if (list.length === 0) return <Text style={styles.empty}>{emptyText}</Text>;
  return (
    <ChipRow>
      {list.map((s) => (
        <SkillChip key={s.id} name={s.skill_name} level={s.level} variant={type} />
      ))}
    </ChipRow>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 14, color: colors.textMuted },
});
