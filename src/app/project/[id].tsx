import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuth, useUserId } from '@/context/AuthContext';
import {
  applyToProject,
  decideApplication,
  deleteProject,
  getProject,
  listProjectApplications,
  setProjectStatus,
  withdrawApplication,
} from '@/lib/api';
import { useFocusData } from '@/lib/useData';
import { confirm, showError } from '@/lib/dialogs';
import { matchScore, meetsRequirement } from '@/utils/matching';
import type { Application, Profile } from '@/lib/types';
import { Screen } from '@/components/Screen';
import { Card } from '@/components/Card';
import { Avatar } from '@/components/Avatar';
import { Input } from '@/components/Input';
import { AppButton } from '@/components/AppButton';
import { SectionTitle } from '@/components/SectionTitle';
import { StatusBadge } from '@/components/StatusBadge';
import { ScoreBadge } from '@/components/ProjectCard';
import { ChipRow, SkillChip } from '@/components/SkillChip';
import { EmptyState } from '@/components/EmptyState';
import { ErrorView, Loading } from '@/components/StateViews';
import { colors } from '@/constants/colors';

export default function ProjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = useUserId();
  const { skills } = useAuth();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const { data, error, loading, refreshing, refresh, reload } = useFocusData(
    async () => {
      const [project, applications] = await Promise.all([getProject(id), listProjectApplications(id)]);
      return { project, applications };
    },
    [id],
  );

  async function run(key: string, action: () => Promise<void>, errorTitle: string) {
    setBusy(key);
    try {
      await action();
      await reload();
    } catch (e) {
      showError(e, errorTitle);
    } finally {
      setBusy(null);
    }
  }

  if (loading) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;
  const project = data?.project;
  if (!project) {
    return <EmptyState icon="alert-circle-outline" title="Project not found" message="It may have been deleted." />;
  }

  const applications = data.applications;
  const isOwner = project.owner_id === userId;
  const accepted = applications.filter((a) => a.status === 'accepted');
  const pending = applications.filter((a) => a.status === 'pending');
  const spotsLeft = Math.max(0, project.team_size - 1 - accepted.length);
  const myApplication = applications.find((a) => a.applicant_id === userId);
  const team: Profile[] = [project.owner, ...accepted.map((a) => a.applicant)].filter((p): p is Profile => !!p);

  async function handleDelete() {
    if (!(await confirm('Delete project?', 'This removes the project and all its applications.', 'Delete', true))) return;
    try {
      await deleteProject(project!.id);
      router.back();
    } catch (e) {
      showError(e, 'Could not delete project');
    }
  }

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Card>
        <View style={styles.badges}>
          <View style={styles.categoryPill}>
            <Text style={styles.categoryText}>{project.category}</Text>
          </View>
          <StatusBadge status={project.status} />
          {!isOwner ? <ScoreBadge score={matchScore(skills, project.project_skills)} /> : null}
        </View>
        <Text style={styles.title}>{project.title}</Text>
        {project.description ? <Text style={styles.description}>{project.description}</Text> : null}
        <Text style={styles.meta}>
          Team of {project.team_size} · {spotsLeft} spot{spotsLeft === 1 ? '' : 's'} left
        </Text>
      </Card>

      <SectionTitle>Required skills</SectionTitle>
      {project.project_skills.length === 0 ? (
        <Text style={styles.muted}>No specific skills required — everyone’s welcome.</Text>
      ) : (
        <ChipRow>
          {project.project_skills.map((s) => (
            <SkillChip
              key={s.id}
              name={s.skill_name}
              level={`${s.min_level}+`}
              variant={isOwner ? 'neutral' : meetsRequirement(skills, s) ? 'met' : 'unmet'}
            />
          ))}
        </ChipRow>
      )}

      <SectionTitle>Team ({team.length}/{project.team_size})</SectionTitle>
      {team.map((member) => (
        <Card
          key={member.id}
          style={styles.memberCard}
          onPress={member.id === userId ? undefined : () => router.push({ pathname: '/student/[id]', params: { id: member.id } })}
        >
          <View style={styles.row}>
            <Avatar name={member.full_name} id={member.id} size={36} />
            <Text style={styles.memberName}>
              {member.full_name || 'Student'}
              {member.id === userId ? ' (you)' : ''}
            </Text>
            {member.id === project.owner_id ? <Text style={styles.ownerTag}>Owner</Text> : null}
          </View>
        </Card>
      ))}

      {isOwner ? (
        <>
          <SectionTitle>Pending applications ({pending.length})</SectionTitle>
          {pending.length === 0 ? (
            <Text style={styles.muted}>No pending applications.</Text>
          ) : (
            pending.map((a) => (
              <ApplicantCard
                key={a.id}
                application={a}
                score={matchScore(a.applicant?.user_skills ?? [], project.project_skills)}
                busy={busy === a.id}
                onAccept={() => run(a.id, () => decideApplication(a.id, 'accepted'), 'Could not accept')}
                onReject={() => run(a.id, () => decideApplication(a.id, 'rejected'), 'Could not reject')}
              />
            ))
          )}

          <SectionTitle>Manage</SectionTitle>
          <View style={styles.manage}>
            {project.status === 'open' ? (
              <AppButton
                title="Close project"
                variant="secondary"
                loading={busy === 'status'}
                onPress={() => run('status', () => setProjectStatus(project.id, 'closed'), 'Could not close project')}
              />
            ) : (
              <AppButton
                title="Reopen project"
                variant="secondary"
                loading={busy === 'status'}
                disabled={spotsLeft === 0}
                onPress={() => run('status', () => setProjectStatus(project.id, 'open'), 'Could not reopen project')}
              />
            )}
            <AppButton title="Delete project" variant="danger" onPress={handleDelete} />
          </View>
        </>
      ) : (
        <>
          <SectionTitle>Join this project</SectionTitle>
          {myApplication ? (
            <Card>
              <View style={styles.row}>
                <Text style={styles.applicationText}>
                  {myApplication.status === 'accepted'
                    ? "You're on the team! 🎉"
                    : myApplication.status === 'rejected'
                      ? 'Your application was not accepted.'
                      : 'Your application is waiting for the owner.'}
                </Text>
                <StatusBadge status={myApplication.status} />
              </View>
              {myApplication.status === 'pending' ? (
                <AppButton
                  title="Withdraw application"
                  variant="ghost"
                  small
                  loading={busy === 'withdraw'}
                  onPress={() => run('withdraw', () => withdrawApplication(myApplication.id), 'Could not withdraw')}
                  style={styles.withdraw}
                />
              ) : null}
            </Card>
          ) : project.status === 'open' ? (
            <>
              <Input
                value={message}
                onChangeText={setMessage}
                placeholder="Say why you'd be a great fit (optional)"
                multiline
                maxLength={500}
                accessibilityLabel="Application message"
              />
              <AppButton
                title="Apply to join"
                loading={busy === 'apply'}
                onPress={() =>
                  run(
                    'apply',
                    async () => {
                      await applyToProject(project.id, userId, message);
                      setMessage('');
                    },
                    'Could not apply',
                  )
                }
              />
            </>
          ) : (
            <Text style={styles.muted}>This project is closed and isn’t accepting applications.</Text>
          )}
        </>
      )}
    </Screen>
  );
}

function ApplicantCard({
  application: a,
  score,
  busy,
  onAccept,
  onReject,
}: {
  application: Application;
  score: number;
  busy: boolean;
  onAccept: () => void;
  onReject: () => void;
}) {
  return (
    <Card onPress={() => router.push({ pathname: '/student/[id]', params: { id: a.applicant_id } })}>
      <View style={styles.row}>
        <Avatar name={a.applicant?.full_name ?? '?'} id={a.applicant_id} size={36} />
        <Text style={styles.memberName}>{a.applicant?.full_name || 'Student'}</Text>
        <ScoreBadge score={score} />
      </View>
      {a.message ? <Text style={styles.applicationMessage}>“{a.message}”</Text> : null}
      <View style={styles.actions}>
        <AppButton title="Reject" variant="danger" small onPress={onReject} disabled={busy} style={styles.flex} />
        <AppButton title="Accept" variant="success" small onPress={onAccept} loading={busy} style={styles.flex} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  badges: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  categoryPill: { backgroundColor: colors.primarySoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  categoryText: { color: colors.primaryDark, fontSize: 12, fontWeight: '700' },
  title: { fontSize: 22, fontWeight: '800', color: colors.text },
  description: { fontSize: 15, color: colors.text, marginTop: 8, lineHeight: 22 },
  meta: { fontSize: 14, color: colors.textMuted, marginTop: 12 },
  muted: { fontSize: 14, color: colors.textMuted, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  memberCard: { paddingVertical: 12 },
  memberName: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  ownerTag: { fontSize: 12, fontWeight: '700', color: colors.primary },
  manage: { gap: 10 },
  applicationText: { flex: 1, fontSize: 15, color: colors.text },
  applicationMessage: { fontSize: 14, color: colors.text, fontStyle: 'italic', marginTop: 10 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  withdraw: { marginTop: 8, alignSelf: 'flex-start' },
});
