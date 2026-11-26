import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useUserId } from '@/context/AuthContext';
import {
  cancelSwapRequest,
  decideApplication,
  decideSwapRequest,
  listReceivedApplications,
  listSentApplications,
  listSwapRequests,
  withdrawApplication,
} from '@/lib/api';
import { useFocusData } from '@/lib/useData';
import { showError } from '@/lib/dialogs';
import type { Application, SwapRequest } from '@/lib/types';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { Card } from '@/components/Card';
import { Avatar } from '@/components/Avatar';
import { AppButton } from '@/components/AppButton';
import { StatusBadge } from '@/components/StatusBadge';
import { SectionTitle } from '@/components/SectionTitle';
import { EmptyState } from '@/components/EmptyState';
import { ErrorView, Loading } from '@/components/StateViews';
import { colors } from '@/constants/colors';

type Tab = 'received' | 'sent';

/** Pending first, then newest. */
const byPendingThenNewest = <T extends { status: string; created_at: string }>(a: T, b: T) =>
  Number(b.status === 'pending') - Number(a.status === 'pending') || b.created_at.localeCompare(a.created_at);

export default function RequestsScreen() {
  const userId = useUserId();
  const [tab, setTab] = useState<Tab>('received');
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data, error, loading, refreshing, refresh, reload } = useFocusData(
    async () => {
      if (!userId) return null;
      const [received, sent, swaps] = await Promise.all([
        listReceivedApplications(userId),
        listSentApplications(userId),
        listSwapRequests(userId),
      ]);
      return { received, sent, swaps };
    },
    [userId],
  );

  async function act(id: string, action: () => Promise<void>) {
    setBusyId(id);
    try {
      await action();
      await reload();
    } catch (e) {
      showError(e, 'Could not update');
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;
  if (!data) return null;

  const applications = (tab === 'received' ? data.received : data.sent).slice().sort(byPendingThenNewest);
  const swaps = data.swaps
    .filter((s) => (tab === 'received' ? s.receiver_id === userId : s.sender_id === userId))
    .sort(byPendingThenNewest);
  const pendingReceived =
    data.received.filter((a) => a.status === 'pending').length +
    data.swaps.filter((s) => s.receiver_id === userId && s.status === 'pending').length;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Segmented
        options={['received', 'sent'] as const}
        value={tab}
        onChange={setTab}
        labels={{ received: pendingReceived ? `Received (${pendingReceived})` : 'Received', sent: 'Sent' }}
      />

      <SectionTitle>{tab === 'received' ? 'Applications to your projects' : 'Your applications'}</SectionTitle>
      {applications.length === 0 ? (
        <Text style={styles.empty}>
          {tab === 'received' ? 'No one has applied to your projects yet.' : "You haven't applied to any projects yet."}
        </Text>
      ) : (
        applications.map((a) => (
          <ApplicationRow
            key={a.id}
            application={a}
            tab={tab}
            busy={busyId === a.id}
            onAccept={() => act(a.id, () => decideApplication(a.id, 'accepted'))}
            onReject={() => act(a.id, () => decideApplication(a.id, 'rejected'))}
            onWithdraw={() => act(a.id, () => withdrawApplication(a.id))}
          />
        ))
      )}

      <SectionTitle>Skill swap requests</SectionTitle>
      {swaps.length === 0 ? (
        <Text style={styles.empty}>
          {tab === 'received' ? 'No swap requests yet.' : "You haven't sent any swap requests yet."}
        </Text>
      ) : (
        swaps.map((s) => (
          <SwapRow
            key={s.id}
            swap={s}
            tab={tab}
            busy={busyId === s.id}
            onAccept={() => act(s.id, () => decideSwapRequest(s.id, 'accepted'))}
            onReject={() => act(s.id, () => decideSwapRequest(s.id, 'rejected'))}
            onCancel={() => act(s.id, () => cancelSwapRequest(s.id))}
          />
        ))
      )}

      {applications.length === 0 && swaps.length === 0 && tab === 'sent' ? (
        <EmptyState icon="paper-plane-outline" title="Nothing sent yet" message="Apply to a project or request a skill swap to see it here." />
      ) : null}
    </Screen>
  );
}

function ApplicationRow({
  application: a,
  tab,
  busy,
  onAccept,
  onReject,
  onWithdraw,
}: {
  application: Application;
  tab: Tab;
  busy: boolean;
  onAccept: () => void;
  onReject: () => void;
  onWithdraw: () => void;
}) {
  const projectTitle = a.project?.title ?? 'Project';
  return (
    <Card onPress={() => router.push({ pathname: '/project/[id]', params: { id: a.project_id } })}>
      <View style={styles.rowHeader}>
        {tab === 'received' && a.applicant ? <Avatar name={a.applicant.full_name} id={a.applicant.id} size={36} /> : null}
        <View style={styles.flex}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {tab === 'received' ? a.applicant?.full_name || 'A student' : projectTitle}
          </Text>
          <Text style={styles.rowSub} numberOfLines={1}>
            {tab === 'received' ? `wants to join ${projectTitle}` : 'Your application'}
          </Text>
        </View>
        <StatusBadge status={a.status} />
      </View>
      {a.message ? <Text style={styles.message}>“{a.message}”</Text> : null}
      {a.status === 'pending' ? (
        <View style={styles.actions}>
          {tab === 'received' ? (
            <>
              <AppButton title="Reject" variant="danger" small onPress={onReject} disabled={busy} style={styles.flex} />
              <AppButton title="Accept" variant="success" small onPress={onAccept} loading={busy} style={styles.flex} />
            </>
          ) : (
            <AppButton title="Withdraw" variant="ghost" small onPress={onWithdraw} loading={busy} />
          )}
        </View>
      ) : null}
    </Card>
  );
}

function SwapRow({
  swap: s,
  tab,
  busy,
  onAccept,
  onReject,
  onCancel,
}: {
  swap: SwapRequest;
  tab: Tab;
  busy: boolean;
  onAccept: () => void;
  onReject: () => void;
  onCancel: () => void;
}) {
  const other = tab === 'received' ? s.sender : s.receiver;
  const otherId = tab === 'received' ? s.sender_id : s.receiver_id;
  // From the viewer's point of view:
  const youTeach = tab === 'received' ? s.want_skill : s.offer_skill;
  const youLearn = tab === 'received' ? s.offer_skill : s.want_skill;
  return (
    <Card onPress={() => router.push({ pathname: '/student/[id]', params: { id: otherId } })}>
      <View style={styles.rowHeader}>
        <Avatar name={other?.full_name ?? '?'} id={otherId} size={36} />
        <View style={styles.flex}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {other?.full_name || 'A student'}
          </Text>
          <Text style={styles.rowSub} numberOfLines={2}>
            You teach <Text style={styles.bold}>{youTeach}</Text> · You learn <Text style={styles.bold}>{youLearn}</Text>
          </Text>
        </View>
        <StatusBadge status={s.status} />
      </View>
      {s.message ? <Text style={styles.message}>“{s.message}”</Text> : null}
      {s.status === 'pending' ? (
        <View style={styles.actions}>
          {tab === 'received' ? (
            <>
              <AppButton title="Reject" variant="danger" small onPress={onReject} disabled={busy} style={styles.flex} />
              <AppButton title="Accept" variant="success" small onPress={onAccept} loading={busy} style={styles.flex} />
            </>
          ) : (
            <AppButton title="Cancel request" variant="ghost" small onPress={onCancel} loading={busy} />
          )}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  empty: { fontSize: 14, color: colors.textMuted, marginBottom: 16 },
  rowHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  rowSub: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  bold: { fontWeight: '700', color: colors.text },
  message: { fontSize: 14, color: colors.text, marginTop: 10, fontStyle: 'italic' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12, justifyContent: 'flex-end' },
});
