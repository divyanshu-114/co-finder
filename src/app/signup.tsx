import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { AuthForm } from '@/components/AuthForm';
import { Input } from '@/components/Input';
import { AppButton } from '@/components/AppButton';
import { colors } from '@/constants/colors';

export default function SignupScreen() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSignup() {
    if (!fullName.trim()) return setError('Enter your name');
    if (!email.trim()) return setError('Enter your email');
    if (password.length < 6) return setError('Password must be at least 6 characters');

    setLoading(true);
    setError(null);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: fullName.trim() } },
    });
    setLoading(false);
    if (error) return setError(error.message);
    if (!data.session) {
      // email confirmation is switched on in Supabase
      setNotice(
        'Check your inbox and tap the confirmation link. (If it opens a page that won’t load, that’s fine — your email is still confirmed.) Then come back and log in.',
      );
    }
    // with a session, the auth listener switches to the main tabs
  }

  return (
    <AuthForm title="Create your account" subtitle="Find teammates for projects and hackathons.">
      <Input label="Full name" value={fullName} onChangeText={setFullName} placeholder="Asha Verma" autoComplete="name" textContentType="name" />
      <Input
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="you@college.edu"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <Input
        label="Password"
        value={password}
        onChangeText={setPassword}
        placeholder="At least 6 characters"
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        onSubmitEditing={handleSignup}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      <AppButton title="Sign up" onPress={handleSignup} loading={loading} />
      <View style={styles.footer}>
        <Text style={styles.footerText}>Already have an account? </Text>
        <Link href="/login" replace style={styles.link}>
          Log in
        </Link>
      </View>
    </AuthForm>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.danger, marginBottom: 12 },
  notice: { color: colors.success, marginBottom: 12 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  footerText: { color: colors.textMuted, fontSize: 15 },
  link: { color: colors.primary, fontSize: 15, fontWeight: '600' },
});
