import { useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import { useAuth, useUserId } from '@/context/AuthContext';
import { listOpenProjects, listStudents } from '@/lib/api';
import { useFocusData } from '@/lib/useData';
import { levelValue, matchScore, type Level } from '@/utils/matching';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { Input } from '@/components/Input';
import { ProjectCard } from '@/components/ProjectCard';
import { StudentCard } from '@/components/StudentCard';
import { EmptyState } from '@/components/EmptyState';
import { ErrorView, Loading } from '@/components/StateViews';
import { colors } from '@/constants/colors';
import { LEVELS } from '@/constants/options';

type Mode = 'projects' | 'students';
const ANY = 'Any';
type LevelFilter = Level | typeof ANY;

export default function ExploreScreen() {
  const userId = useUserId();
  const { skills } = useAuth();
  const [mode, setMode] = useState<Mode>('projects');
  const [projectQuery, setProjectQuery] = useState('');
  const [skillQuery, setSkillQuery] = useState('');
  const [minLevel, setMinLevel] = useState<LevelFilter>(ANY);

  const { data, error, loading, refreshing, refresh, reload } = useFocusData(
    async () => {
      if (!userId) return null;
      const [projects, students] = await Promise.all([listOpenProjects(), listStudents(userId)]);
      return { projects, students };
    },
    [userId],
  );

  // Projects whose title or any required skill contains the search text.
  const projects = useMemo(() => {
    const q = projectQuery.trim().toLowerCase();
    return (data?.projects ?? [])
      .filter(
        (p) =>
          !q ||
          p.title.toLowerCase().includes(q) ||
          p.project_skills.some((s) => s.skill_name.toLowerCase().includes(q)),
      )
      .map((p) => ({ project: p, score: matchScore(skills, p.project_skills) }));
  }, [data, projectQuery, skills]);

  // Students who have a skill matching the search at the chosen level or above.
  const students = useMemo(() => {
    const q = skillQuery.trim().toLowerCase();
    return (data?.students ?? []).filter((st) => {
      if (!q && minLevel === ANY) return true;
      return st.user_skills.some(
        (s) =>
          s.type === 'have' &&
          (!q || s.skill_name.toLowerCase().includes(q)) &&
          (minLevel === ANY || levelValue(s.level) >= levelValue(minLevel)),
      );
    });
  }, [data, skillQuery, minLevel]);

  if (loading) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Segmented
        options={['projects', 'students'] as const}
        value={mode}
        onChange={setMode}
        labels={{ projects: 'Projects', students: 'Students' }}
      />

      {mode === 'projects' ? (
        <>
          <Input
            value={projectQuery}
            onChangeText={setProjectQuery}
            placeholder="Search by title or skill"
            autoCorrect={false}
            clearButtonMode="while-editing"
            accessibilityLabel="Search projects"
          />
          <Text style={styles.count}>
            {projects.length} open project{projects.length === 1 ? '' : 's'}
          </Text>
          {projects.length === 0 ? (
            <EmptyState icon="search-outline" title="No projects found" message="Try a different title or skill." />
          ) : (
            projects.map(({ project, score }) => (
              <ProjectCard
                key={project.id}
                project={project}
                score={project.owner_id === userId ? undefined : score}
                mySkills={project.owner_id === userId ? undefined : skills}
                onPress={() => router.push({ pathname: '/project/[id]', params: { id: project.id } })}
              />
            ))
          )}
        </>
      ) : (
        <>
          <Input
            value={skillQuery}
            onChangeText={setSkillQuery}
            placeholder="Skill, e.g. Figma"
            autoCorrect={false}
            clearButtonMode="while-editing"
            accessibilityLabel="Search students by skill"
          />
          <Text style={styles.label}>Minimum level</Text>
          <Segmented options={[ANY, ...LEVELS] as const} value={minLevel} onChange={setMinLevel} />
          <Text style={styles.count}>
            {students.length} student{students.length === 1 ? '' : 's'}
          </Text>
          {students.length === 0 ? (
            <EmptyState icon="people-outline" title="No students found" message="Try another skill or a lower level." />
          ) : (
            students.map((st) => (
              <StudentCard
                key={st.id}
                student={st}
                skills={st.user_skills}
                onPress={() => router.push({ pathname: '/student/[id]', params: { id: st.id } })}
              />
            ))
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600', color: colors.textMuted, marginBottom: 6 },
  count: { fontSize: 13, color: colors.textMuted, marginBottom: 10 },
});
