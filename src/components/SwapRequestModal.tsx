import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from './AppButton';
import { Input } from './Input';
import { ChipRow, SkillChip } from './SkillChip';
import { colors } from '@/constants/colors';
import { sendSwapRequest } from '@/lib/api';
import type { SwapMatch } from '@/utils/matching';
import type { Profile } from '@/lib/types';

type Props = {
  visible: boolean;
  senderId: string;
  receiver: Profile | null;
  match: SwapMatch | null;
  onClose: () => void;
  onSent: () => void;
};

/** Pick what you teach and what you learn, add a note, and send. */
export function SwapRequestModal({ visible, senderId, receiver, match, onClose, onSent }: Props) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <View style={styles.sheet}>
          {/* Mounted fresh each time the modal opens, so the form starts clean. */}
          {visible && receiver && match ? (
            <SwapForm senderId={senderId} receiver={receiver} match={match} onClose={onClose} onSent={onSent} />
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function SwapForm({
  senderId,
  receiver,
  match,
  onClose,
  onSent,
}: {
  senderId: string;
  receiver: Profile;
  match: SwapMatch;
  onClose: () => void;
  onSent: () => void;
}) {
  const [offer, setOffer] = useState(match.youTeach[0]?.skill_name ?? '');
  const [want, setWant] = useState(match.theyTeach[0]?.skill_name ?? '');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSend() {
    setSending(true);
    setError(null);
    try {
      await sendSwapRequest({ sender_id: senderId, receiver_id: receiver.id, offer_skill: offer, want_skill: want, message });
      onSent();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send request');
      setSending(false);
    }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Skill swap with {receiver.full_name || 'this student'}</Text>

      <Text style={styles.label}>You teach</Text>
      <ChipRow>
        {match.youTeach.map((s) => (
          <SkillChip
            key={s.skill_name}
            name={s.skill_name}
            variant={offer === s.skill_name ? 'have' : 'neutral'}
            onPress={() => setOffer(s.skill_name)}
          />
        ))}
      </ChipRow>

      <Text style={styles.label}>You learn</Text>
      <ChipRow>
        {match.theyTeach.map((s) => (
          <SkillChip
            key={s.skill_name}
            name={s.skill_name}
            variant={want === s.skill_name ? 'want' : 'neutral'}
            onPress={() => setWant(s.skill_name)}
          />
        ))}
      </ChipRow>

      <View style={{ height: 16 }} />
      <Input
        label="Message (optional)"
        value={message}
        onChangeText={setMessage}
        placeholder="Hi! Want to swap skills? I’m free on weekends."
        multiline
        maxLength={500}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.actions}>
        <AppButton title="Cancel" variant="ghost" onPress={onClose} style={{ flex: 1 }} />
        <AppButton title="Send request" onPress={handleSend} loading={sending} disabled={!offer || !want} style={{ flex: 2 }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 36,
    maxHeight: '85%',
  },
  title: { fontSize: 19, fontWeight: '700', color: colors.text, marginBottom: 8 },
  label: { fontSize: 14, fontWeight: '600', color: colors.textMuted, marginTop: 14, marginBottom: 8 },
  error: { color: colors.danger, marginBottom: 10 },
  actions: { flexDirection: 'row', gap: 10 },
});
