import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from './Card';
import { Avatar } from './Avatar';
import { ChipRow, SkillChip } from './SkillChip';
import { colors } from '@/constants/colors';
import type { Profile, UserSkill } from '@/lib/types';

type Props = {
  student: Profile;
  skills?: UserSkill[];
  onPress?: () => void;
  /** Extra content under the header (e.g. swap details or action buttons). */
  children?: ReactNode;
};

export function StudentCard({ student, skills, onPress, children }: Props) {
  const have = skills?.filter((s) => s.type === 'have') ?? [];
  return (
    <Card onPress={onPress}>
      <View style={styles.header}>
        <Avatar name={student.full_name || '?'} id={student.id} />
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {student.full_name || 'Unnamed student'}
          </Text>
          {student.college ? (
            <Text style={styles.college} numberOfLines={1}>
              {student.college}
            </Text>
          ) : null}
        </View>
      </View>
      {have.length > 0 ? (
        <View style={styles.skills}>
          <ChipRow>
            {have.slice(0, 6).map((s) => (
              <SkillChip key={s.id} name={s.skill_name} level={s.level} variant="have" />
            ))}
            {have.length > 6 ? <SkillChip name={`+${have.length - 6} more`} /> : null}
          </ChipRow>
        </View>
      ) : null}
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  info: { flex: 1 },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  college: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  skills: { marginTop: 12 },
});
