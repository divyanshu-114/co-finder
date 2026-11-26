import { useMemo } from 'react';
import { StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import { useAuth, useUserId } from '@/context/AuthContext';
import { listOpenProjects } from '@/lib/api';
import { useFocusData } from '@/lib/useData';
import { matchScore } from '@/utils/matching';
import { Screen } from '@/components/Screen';
import { ProjectCard } from '@/components/ProjectCard';
import { EmptyState } from '@/components/EmptyState';
import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { ErrorView, Loading } from '@/components/StateViews';
import { colors } from '@/constants/colors';

export default function HomeScreen() {
  const userId = useUserId();
  const { profile, skills } = useAuth();
  const { data, error, loading, refreshing, refresh, reload } = useFocusData(listOpenProjects, []);

  // Recommended = open projects by other students, best match first.
  const recommended = useMemo(() => {
    if (!data) return [];
    return data
      .filter((p) => p.owner_id !== userId)
      .map((p) => ({ project: p, score: matchScore(skills, p.project_skills) }))
      .sort((a, b) => b.score - a.score || b.project.created_at.localeCompare(a.project.created_at));
  }, [data, skills, userId]);

  const firstName = profile?.full_name.split(' ')[0];
  const hasSkills = skills.some((s) => s.type === 'have');

  if (loading) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  return (
        <Screen refreshing={refreshing} onRefresh={refresh}>
          <Text style={styles.greeting}>{firstName ? `Hi, ${firstName} 👋` : 'Hi there 👋'}</Text>
          <Text style={styles.subtitle}>Projects that match your skills</Text>

          {!hasSkills ? (
            <Card style={styles.banner}>
              <Text style={styles.bannerTitle}>Add your skills to get better matches</Text>
              <Text style={styles.bannerText}>Your match score is based on the skills on your profile.</Text>
              <AppButton title="Add skills" small onPress={() => router.push('/edit-profile')} style={styles.bannerButton} />
            </Card>
          ) : null}

          {recommended.length === 0 ? (
            <EmptyState icon="rocket-outline" title="No open projects yet" message="Be the first — start a project and find your team.">
              <AppButton title="Create a project" onPress={() => router.push('/project/new')} />
            </EmptyState>
          ) : (
            recommended.map(({ project, score }) => (
              <ProjectCard
                key={project.id}
                project={project}
                score={score}
                mySkills={skills}
                onPress={() => router.push({ pathname: '/project/[id]', params: { id: project.id } })}
              />
            ))
          )}
        </Screen>
  );
}

const styles = StyleSheet.create({
  greeting: { fontSize: 24, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 15, color: colors.textMuted, marginTop: 4, marginBottom: 16 },
  banner: { backgroundColor: colors.primarySoft, borderColor: colors.primarySoft },
  bannerTitle: { fontSize: 15, fontWeight: '700', color: colors.primaryDark },
  bannerText: { fontSize: 14, color: colors.primaryDark, marginTop: 4, opacity: 0.85 },
  bannerButton: { marginTop: 12, alignSelf: 'flex-start' },
});
