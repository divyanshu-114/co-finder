import { StyleSheet, Text, View } from 'react-native';
import { Card } from './Card';
import { ChipRow, SkillChip } from './SkillChip';
import { StatusBadge } from './StatusBadge';
import { colors } from '@/constants/colors';
import { meetsRequirement, type Skill } from '@/utils/matching';
import type { Project } from '@/lib/types';

type Props = {
  project: Project;
  onPress: () => void;
  /** Viewer's skills — when given, chips show met/unmet. */
  mySkills?: Skill[];
  score?: number;
  showStatus?: boolean;
};

export function ProjectCard({ project, onPress, mySkills, score, showStatus }: Props) {
  return (
    <Card onPress={onPress}>
      <View style={styles.header}>
        <View style={styles.categoryPill}>
          <Text style={styles.categoryText}>{project.category}</Text>
        </View>
        {score !== undefined ? <ScoreBadge score={score} /> : null}
        {showStatus ? <StatusBadge status={project.status} /> : null}
      </View>
      <Text style={styles.title} numberOfLines={2}>
        {project.title}
      </Text>
      {project.description ? (
        <Text style={styles.description} numberOfLines={2}>
          {project.description}
        </Text>
      ) : null}
      {project.project_skills.length > 0 ? (
        <ChipRow>
          {project.project_skills.map((s) => (
            <SkillChip
              key={s.id}
              name={s.skill_name}
              level={s.min_level}
              variant={mySkills ? (meetsRequirement(mySkills, s) ? 'met' : 'unmet') : 'neutral'}
            />
          ))}
        </ChipRow>
      ) : null}
      <Text style={styles.meta}>
        {project.owner?.full_name ? `by ${project.owner.full_name} · ` : ''}Team of {project.team_size}
      </Text>
    </Card>
  );
}

export function ScoreBadge({ score }: { score: number }) {
  const color = score >= 75 ? colors.success : score >= 40 ? colors.warning : colors.textMuted;
  const bg = score >= 75 ? colors.successSoft : score >= 40 ? colors.warningSoft : '#F3F4F6';
  return (
    <View style={[styles.score, { backgroundColor: bg }]} accessibilityLabel={`${score} percent match`}>
      <Text style={[styles.scoreText, { color }]}>{score}% match</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  categoryPill: { backgroundColor: colors.primarySoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  categoryText: { color: colors.primaryDark, fontSize: 12, fontWeight: '700' },
  title: { fontSize: 17, fontWeight: '700', color: colors.text, marginBottom: 4 },
  description: { fontSize: 14, color: colors.textMuted, lineHeight: 20, marginBottom: 10 },
  meta: { fontSize: 13, color: colors.textMuted, marginTop: 10 },
  score: { marginLeft: 'auto', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  scoreText: { fontSize: 12, fontWeight: '700' },
});
