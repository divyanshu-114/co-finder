import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuth, useUserId } from '@/context/AuthContext';
import { getStudent, listProjectsByOwner, listSwapRequests } from '@/lib/api';
import { useFocusData } from '@/lib/useData';
import { findSwapMatch } from '@/utils/matching';
import { Screen } from '@/components/Screen';
import { Card } from '@/components/Card';
import { Avatar } from '@/components/Avatar';
import { AppButton } from '@/components/AppButton';
import { SectionTitle } from '@/components/SectionTitle';
import { SkillList } from '@/components/SkillList';
import { ChipRow, SkillChip } from '@/components/SkillChip';
import { StatusBadge } from '@/components/StatusBadge';
import { ProjectCard } from '@/components/ProjectCard';
import { SwapRequestModal } from '@/components/SwapRequestModal';
import { EmptyState } from '@/components/EmptyState';
import { ErrorView, Loading } from '@/components/StateViews';
import { colors } from '@/constants/colors';

export default function StudentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = useUserId();
  const { skills } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);

  const { data, error, loading, refreshing, refresh, reload } = useFocusData(
    async () => {
      const [student, projects, swaps] = await Promise.all([
        getStudent(id),
        listProjectsByOwner(id),
        userId ? listSwapRequests(userId) : Promise.resolve([]),
      ]);
      return { student, projects, swaps };
    },
    [id, userId],
  );

  if (loading) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;
  const student = data?.student;
  if (!student) return <EmptyState icon="person-outline" title="Student not found" />;

  const isMe = student.id === userId;
  const match = isMe ? null : findSwapMatch(skills, student.user_skills);
  const existing = data.swaps.find(
    (r) =>
      r.status !== 'rejected' &&
      ((r.sender_id === userId && r.receiver_id === student.id) || (r.sender_id === student.id && r.receiver_id === userId)),
  );
  const openProjects = data.projects.filter((p) => p.status === 'open');

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Card>
        <View style={styles.header}>
          <Avatar name={student.full_name || '?'} id={student.id} size={64} />
          <View style={styles.flex}>
            <Text style={styles.name}>{student.full_name || 'Unnamed student'}</Text>
            {student.college ? <Text style={styles.muted}>{student.college}</Text> : null}
          </View>
        </View>
        {student.bio ? <Text style={styles.bio}>{student.bio}</Text> : null}
      </Card>

      {match ? (
        <Card style={styles.swapCard}>
          <Text style={styles.swapTitle}>You can swap skills!</Text>
          <Text style={styles.swapLabel}>They can teach you</Text>
          <ChipRow>
            {match.theyTeach.map((s) => (
              <SkillChip key={s.skill_name} name={s.skill_name} level={s.level} variant="want" />
            ))}
          </ChipRow>
          <Text style={styles.swapLabel}>You can teach them</Text>
          <ChipRow>
            {match.youTeach.map((s) => (
              <SkillChip key={s.skill_name} name={s.skill_name} level={s.level} variant="have" />
            ))}
          </ChipRow>
          <View style={styles.swapFooter}>
            {existing ? (
              <View style={styles.row}>
                <Text style={styles.muted}>{existing.sender_id === userId ? 'Request sent' : 'They sent you a request'}</Text>
                <StatusBadge status={existing.status} />
              </View>
            ) : (
              <AppButton title="Request swap" small onPress={() => setModalOpen(true)} />
            )}
          </View>
        </Card>
      ) : null}

      <SectionTitle>Skills</SectionTitle>
      <SkillList skills={student.user_skills} type="have" emptyText="No skills listed yet." />

      <SectionTitle>Wants to learn</SectionTitle>
      <SkillList skills={student.user_skills} type="want" emptyText="Nothing listed yet." />

      {openProjects.length > 0 ? (
        <>
          <SectionTitle>Open projects</SectionTitle>
          {openProjects.map((p) => (
            <ProjectCard
              key={p.id}
              project={p}
              mySkills={isMe ? undefined : skills}
              onPress={() => router.push({ pathname: '/project/[id]', params: { id: p.id } })}
            />
          ))}
        </>
      ) : null}

      <SwapRequestModal
        visible={modalOpen}
        senderId={userId}
        receiver={student}
        match={match}
        onClose={() => setModalOpen(false)}
        onSent={() => {
          setModalOpen(false);
          reload();
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontSize: 20, fontWeight: '800', color: colors.text },
  muted: { fontSize: 14, color: colors.textMuted, marginTop: 2 },
  bio: { fontSize: 15, color: colors.text, marginTop: 14, lineHeight: 21 },
  swapCard: { backgroundColor: colors.wantSoft, borderColor: colors.wantSoft },
  swapTitle: { fontSize: 16, fontWeight: '800', color: colors.want },
  swapLabel: { fontSize: 13, fontWeight: '600', color: colors.textMuted, marginTop: 12, marginBottom: 6 },
  swapFooter: { marginTop: 14, alignItems: 'flex-start' },
});
