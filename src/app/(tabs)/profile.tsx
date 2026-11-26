import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth, useUserId } from '@/context/AuthContext';
import { listProjectsByOwner } from '@/lib/api';
import { useFocusData } from '@/lib/useData';
import { confirm } from '@/lib/dialogs';
import { Screen } from '@/components/Screen';
import { Card } from '@/components/Card';
import { Avatar } from '@/components/Avatar';
import { AppButton } from '@/components/AppButton';
import { SectionTitle } from '@/components/SectionTitle';
import { SkillList } from '@/components/SkillList';
import { ProjectCard } from '@/components/ProjectCard';
import { colors } from '@/constants/colors';

export default function ProfileScreen() {
  const userId = useUserId();
  const { profile, skills, session, signOut, refreshMe } = useAuth();
  const { data: projects, refreshing, refresh } = useFocusData(
    async () => {
      if (!userId) return [];
      const [mine] = await Promise.all([listProjectsByOwner(userId), refreshMe()]);
      return mine;
    },
    [userId, refreshMe],
  );

  async function handleSignOut() {
    if (await confirm('Log out?', 'You can log back in any time.', 'Log out', true)) await signOut();
  }

  const name = profile?.full_name || 'Your name';

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Card>
        <View style={styles.header}>
          <Avatar name={name} id={userId || 'me'} size={64} />
          <View style={styles.flex}>
            <Text style={styles.name}>{name}</Text>
            {profile?.college ? <Text style={styles.muted}>{profile.college}</Text> : null}
            <Text style={styles.muted}>{session?.user.email}</Text>
          </View>
        </View>
        {profile?.bio ? <Text style={styles.bio}>{profile.bio}</Text> : null}
        <AppButton title="Edit profile & skills" variant="secondary" small onPress={() => router.push('/edit-profile')} style={styles.edit} />
      </Card>

      <SectionTitle>Skills I have</SectionTitle>
      <SkillList skills={skills} type="have" emptyText="Add skills you can bring to a team." />

      <SectionTitle>Skills I want to learn</SectionTitle>
      <SkillList skills={skills} type="want" emptyText="Add skills you'd like to learn through a swap." />

      <SectionTitle right={<AppButton title="New" small variant="ghost" onPress={() => router.push('/project/new')} />}>
        My projects
      </SectionTitle>
      {projects && projects.length > 0 ? (
        projects.map((p) => (
          <ProjectCard
            key={p.id}
            project={p}
            showStatus
            onPress={() => router.push({ pathname: '/project/[id]', params: { id: p.id } })}
          />
        ))
      ) : (
        <Text style={styles.muted}>You haven’t created any projects yet.</Text>
      )}

      <AppButton title="Log out" variant="danger" onPress={handleSignOut} style={styles.logout} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  name: { fontSize: 20, fontWeight: '800', color: colors.text },
  muted: { fontSize: 14, color: colors.textMuted, marginTop: 2 },
  bio: { fontSize: 15, color: colors.text, marginTop: 14, lineHeight: 21 },
  edit: { marginTop: 14 },
  logout: { marginTop: 32 },
});
