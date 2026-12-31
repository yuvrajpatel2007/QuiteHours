import { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useMobile } from '@/context/MobileContext';
import { getMobileSupabase, isMobileSupabaseConfigured } from '@/lib/supabase';

export default function ProfileScreen() {
  const { user, theme, toggleTheme, palette, registerPushNotifications } =
    useMobile();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  async function handleAuth() {
    setAuthMessage(null);
    const supabase = getMobileSupabase();
    if (!supabase) {
      Alert.alert(
        'Supabase Not Configured',
        'Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in your .env file.'
      );
      return;
    }

    if (isSignUp) {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) setAuthMessage(error.message);
      else setAuthMessage('Check your email to verify your account.');
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) setAuthMessage(error.message);
    }
  }

  async function handleLogout() {
    const supabase = getMobileSupabase();
    if (supabase) await supabase.auth.signOut();
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.cream }]}
      contentContainerStyle={styles.content}
    >
      {user ? (
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.title, { color: palette.textPrimary }]}>
            Signed In
          </Text>
          <Text style={{ color: palette.textSecondary, fontSize: 13 }}>
            {user.email}
          </Text>
          <TouchableOpacity
            onPress={handleLogout}
            style={[styles.dangerBtn, { borderColor: palette.danger }]}
          >
            <Text style={{ color: palette.danger, fontWeight: '600' }}>
              Log Out
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.title, { color: palette.textPrimary }]}>
            {isSignUp ? 'Create Account' : 'Sign In to QuiteHours'}
          </Text>
          {!isMobileSupabaseConfigured() && (
            <Text style={{ color: palette.warning, fontSize: 12 }}>
              Supabase env variables are not configured yet.
            </Text>
          )}
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            autoCapitalize="none"
            keyboardType="email-address"
            placeholderTextColor={palette.textSecondary}
            style={[
              styles.input,
              { borderColor: palette.border, color: palette.textPrimary },
            ]}
          />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            secureTextEntry
            placeholderTextColor={palette.textSecondary}
            style={[
              styles.input,
              { borderColor: palette.border, color: palette.textPrimary },
            ]}
          />
          {authMessage ? (
            <Text style={{ color: palette.forest, fontSize: 12 }}>{authMessage}</Text>
          ) : null}
          <TouchableOpacity
            onPress={handleAuth}
            style={[styles.primaryBtn, { backgroundColor: palette.forest }]}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>
              {isSignUp ? 'Sign Up' : 'Sign In'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setIsSignUp((v) => !v)}>
            <Text
              style={{
                color: palette.forest,
                fontSize: 12,
                textAlign: 'center',
                marginTop: 6,
              }}
            >
              {isSignUp
                ? 'Already have an account? Sign In'
                : 'Need an account? Sign Up'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.title, { color: palette.textPrimary }]}>
          App Settings
        </Text>
        <View style={styles.settingRow}>
          <Text style={{ color: palette.textPrimary, fontSize: 14 }}>
            Dark Mode
          </Text>
          <Switch value={theme === 'dark'} onValueChange={toggleTheme} />
        </View>

        <TouchableOpacity
          onPress={async () => {
            const token = await registerPushNotifications();
            Alert.alert(
              'Notifications',
              token
                ? 'Push notifications enabled for this device.'
                : 'Notification permission not granted or running in simulator.'
            );
          }}
          style={[styles.secondaryBtn, { borderColor: palette.forest }]}
        >
          <Text style={{ color: palette.forest, fontWeight: '600', fontSize: 13 }}>
            Enable Push Notifications
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 16 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 10 },
  title: { fontSize: 16, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  primaryBtn: {
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  dangerBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
