import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth, useUserId } from '@/context/AuthContext';
import { listStudents, listSwapRequests } from '@/lib/api';
import { useFocusData } from '@/lib/useData';
import { findSwapMatch, type SwapMatch } from '@/utils/matching';
import type { Profile } from '@/lib/types';
import { Screen } from '@/components/Screen';
import { StudentCard } from '@/components/StudentCard';
import { EmptyState } from '@/components/EmptyState';
import { AppButton } from '@/components/AppButton';
import { ChipRow, SkillChip } from '@/components/SkillChip';
import { StatusBadge } from '@/components/StatusBadge';
import { SwapRequestModal } from '@/components/SwapRequestModal';
import { ErrorView, Loading } from '@/components/StateViews';
import { colors } from '@/constants/colors';

export default function SwapScreen() {
  const userId = useUserId();
  const { skills } = useAuth();
  const [target, setTarget] = useState<{ student: Profile; match: SwapMatch } | null>(null);

  const { data, error, loading, refreshing, refresh, reload } = useFocusData(
    async () => {
      if (!userId) return null;
      const [students, requests] = await Promise.all([listStudents(userId), listSwapRequests(userId)]);
      return { students, requests };
    },
    [userId],
  );

  const matches = useMemo(() => {
    if (!data) return [];
    return data.students
      .map((student) => ({ student, match: findSwapMatch(skills, student.user_skills) }))
      .filter((m): m is { student: (typeof data.students)[number]; match: SwapMatch } => m.match !== null)
      .sort((a, b) => b.match.theyTeach.length + b.match.youTeach.length - (a.match.theyTeach.length + a.match.youTeach.length));
  }, [data, skills]);

  /** Latest pending/accepted request between me and this student, if any. */
  function existingRequest(otherId: string) {
    return data?.requests.find(
      (r) =>
        r.status !== 'rejected' &&
        ((r.sender_id === userId && r.receiver_id === otherId) || (r.sender_id === otherId && r.receiver_id === userId)),
    );
  }

  const hasHave = skills.some((s) => s.type === 'have');
  const hasWant = skills.some((s) => s.type === 'want');

  if (loading) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Text style={styles.intro}>
        Students who can teach you something you want to learn — and want to learn something you know.
      </Text>

      {!hasHave || !hasWant ? (
        <EmptyState
          icon="swap-horizontal-outline"
          title={!hasWant ? 'What do you want to learn?' : 'What can you teach?'}
          message="Add skills you have and skills you want to learn to your profile to find swap partners."
        >
          <AppButton title="Edit my skills" onPress={() => router.push('/edit-profile')} />
        </EmptyState>
      ) : matches.length === 0 ? (
        <EmptyState
          icon="hourglass-outline"
          title="No swap matches yet"
          message="As more students join, matches will appear here. Adding more skills helps too."
        />
      ) : (
        matches.map(({ student, match }) => {
          const existing = existingRequest(student.id);
          return (
            <StudentCard
              key={student.id}
              student={student}
              onPress={() => router.push({ pathname: '/student/[id]', params: { id: student.id } })}
            >
              <View style={styles.block}>
                <Text style={styles.blockLabel}>They can teach you</Text>
                <ChipRow>
                  {match.theyTeach.map((s) => (
                    <SkillChip key={s.skill_name} name={s.skill_name} level={s.level} variant="want" />
                  ))}
                </ChipRow>
              </View>
              <View style={styles.block}>
                <Text style={styles.blockLabel}>You can teach them</Text>
                <ChipRow>
                  {match.youTeach.map((s) => (
                    <SkillChip key={s.skill_name} name={s.skill_name} level={s.level} variant="have" />
                  ))}
                </ChipRow>
              </View>
              <View style={styles.footer}>
                {existing ? (
                  <View style={styles.existing}>
                    <Text style={styles.existingText}>
                      {existing.sender_id === userId ? 'Request sent' : 'They sent you a request'}
                    </Text>
                    <StatusBadge status={existing.status} />
                  </View>
                ) : (
                  <AppButton title="Request swap" small onPress={() => setTarget({ student, match })} />
                )}
              </View>
            </StudentCard>
          );
        })
      )}

      <SwapRequestModal
        visible={target !== null}
        senderId={userId}
        receiver={target?.student ?? null}
        match={target?.match ?? null}
        onClose={() => setTarget(null)}
        onSent={() => {
          setTarget(null);
          reload();
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { fontSize: 14, color: colors.textMuted, marginBottom: 16, lineHeight: 20 },
  block: { marginTop: 12 },
  blockLabel: { fontSize: 13, fontWeight: '600', color: colors.textMuted, marginBottom: 6 },
  footer: { marginTop: 14, alignItems: 'flex-start' },
  existing: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  existingText: { fontSize: 14, color: colors.textMuted },
});
