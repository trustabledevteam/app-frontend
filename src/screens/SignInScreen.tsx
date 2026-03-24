import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator, // Import ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiClient } from '../lib/apiClient';

type SignInScreenProps = {
  navigation: {
    navigate: (screen: string) => void;
  };
};

export default function SignInScreen({ navigation }: SignInScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false); // Add loading state

  async function handleSignIn() {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter both email and password.');
      return;
    }
    setLoading(true);
    try {
      const data = await apiClient.post('/api/auth/login', { email, password });

      if (data.session) {
        await apiClient.saveTokens(data.session.access_token, data.session.refresh_token);
      }
      // After saving tokens, the app will need to re-check auth state.
      // A simple approach: reload the app or trigger a state update in App.tsx.
      // For now, the user may need to restart or the App.tsx useEffect will pick it up.
    } catch (error: any) {
      Alert.alert('Sign In Error', error.message);
    }
    setLoading(false);
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.logo}>TRUSTABLE</Text>
          <Text style={styles.title}>Login to your account</Text>

          <Text style={styles.label}>Email</Text>
          <TextInput style={styles.input} placeholder="example@email.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />

          <Text style={styles.label}>Password</Text>
          <TextInput style={styles.input} placeholder="••••••••" value={password} onChangeText={setPassword} secureTextEntry />

          <TouchableOpacity>
             <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.button} onPress={handleSignIn} disabled={loading}>
            {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Sign In</Text>}
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('SignUp')}>
              <Text style={styles.link}>Create Account</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

// Styles remain the same, just a slight modification for the button
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#3B82F6' },
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
  card: { width: '100%', maxWidth: 400, backgroundColor: '#FFFFFF', borderRadius: 20, padding: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 5 },
  logo: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', marginBottom: 8, color: '#1E293B' },
  title: { fontSize: 16, textAlign: 'center', marginBottom: 24, color: '#64748B' },
  label: { fontSize: 14, fontWeight: '500', marginBottom: 8, color: '#334155' },
  input: { height: 48, borderColor: '#E2E8F0', borderWidth: 1, borderRadius: 8, paddingHorizontal: 16, marginBottom: 16, backgroundColor: '#F8FAFC' },
  forgotPasswordText: { textAlign: 'right', color: '#3B82F6', fontSize: 14, fontWeight: '500', marginBottom: 24 },
  button: { backgroundColor: '#3B82F6', paddingVertical: 16, borderRadius: 8, alignItems: 'center', marginBottom: 24, height: 52, justifyContent: 'center' },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  footerText: { fontSize: 14, color: '#64748B' },
  link: { fontSize: 14, color: '#3B82F6', fontWeight: 'bold' },
});