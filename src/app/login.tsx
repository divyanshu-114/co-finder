import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { AuthForm } from '@/components/AuthForm';
import { Input } from '@/components/Input';
import { AppButton } from '@/components/AppButton';
import { colors } from '@/constants/colors';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!email.trim() || !password) {
      setError('Enter your email and password');
      return;
    }
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (error) setError(error.message);
    // on success the auth listener switches to the main tabs
  }

  return (
    <AuthForm title="Welcome back" subtitle="Log in to find teammates and swap skills.">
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
        placeholder="Your password"
        secureTextEntry
        autoComplete="password"
        textContentType="password"
        onSubmitEditing={handleLogin}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <AppButton title="Log in" onPress={handleLogin} loading={loading} />
      <View style={styles.footer}>
        <Text style={styles.footerText}>New to CoFinder? </Text>
        <Link href="/signup" replace style={styles.link}>
          Create an account
        </Link>
      </View>
    </AuthForm>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.danger, marginBottom: 12 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  footerText: { color: colors.textMuted, fontSize: 15 },
  link: { color: colors.primary, fontSize: 15, fontWeight: '600' },
});
