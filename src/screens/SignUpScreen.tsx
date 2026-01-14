import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';

// Custom Checkbox Component (no changes needed)
const CustomCheckbox = ({ value, onValueChange, label }: { value: boolean, onValueChange: (val: boolean) => void, label: string }) => (
    <TouchableOpacity onPress={() => onValueChange(!value)} style={styles.checkboxContainer}>
      <View style={[styles.checkbox, value && styles.checkboxChecked]}>
        {value && <Text style={styles.checkmark}>✓</Text>}
      </View>
      <Text style={styles.checkboxLabel}>{label}</Text>
    </TouchableOpacity>
);

type SignUpScreenProps = {
  navigation: {
    navigate: (screen: string) => void;
  };
};

export default function SignUpScreen({ navigation }: SignUpScreenProps) {
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSignUp() {
    if (!email || !password || !username) {
      Alert.alert('Error', 'Please fill in all required fields.');
      return;
    }
    if (!termsAccepted) {
      Alert.alert('Error', 'You must accept the terms and conditions.');
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: email,
      password: password,
      options: {
        data: {
          username: username,
          signup_context: 'SUBSCRIBER_APP' 
        },
      },
    });

    setLoading(false); // Stop loading regardless of outcome

    // --- THIS IS THE CORRECTED LOGIC ---
    if (error) {
      Alert.alert('Sign Up Error', error.message);
    } else {
      await supabase.auth.signOut();
      Alert.alert(
        'Account Created',
        'Your account has been created successfully. Please sign in to continue.',
        [
            { text: 'OK', onPress: () => navigation.navigate('SignIn') }
        ]
      );
    }
    // --- END OF CORRECTION ---
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.mainTitle}>Create an Account</Text>
          <Text style={styles.subtitle}>Create an account to continue</Text>

          <Text style={styles.label}>Email address *</Text>
          <TextInput style={styles.input} placeholder="your@email.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
          
          <Text style={styles.label}>Username</Text>
          <TextInput style={styles.input} placeholder="Username" value={username} onChangeText={setUsername} autoCapitalize="none" />

          <View style={styles.passwordHeader}>
            <Text style={styles.label}>Password *</Text>
          </View>
          <TextInput style={styles.input} placeholder="••••••••" value={password} onChangeText={setPassword} secureTextEntry />

          <CustomCheckbox value={termsAccepted} onValueChange={setTermsAccepted} label="I accept terms and conditions" />

          <TouchableOpacity style={styles.button} onPress={handleSignUp} disabled={loading}>
            {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Sign Up</Text>}
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('SignIn')}>
              <Text style={styles.link}>Login</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

// Styles are unchanged
const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: '#3B82F6' },
    container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
    card: { width: '100%', maxWidth: 400, backgroundColor: '#FFFFFF', borderRadius: 20, padding: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 5, },
    mainTitle: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', marginBottom: 8, color: '#1E293B' },
    subtitle: { fontSize: 16, textAlign: 'center', marginBottom: 24, color: '#64748B' },
    label: { fontSize: 14, fontWeight: '500', marginBottom: 8, color: '#334155' },
    input: { height: 48, borderColor: '#E2E8F0', borderWidth: 1, borderRadius: 8, paddingHorizontal: 16, marginBottom: 16, backgroundColor: '#F8FAFC' },
    passwordHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    checkboxContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
    checkbox: { width: 20, height: 20, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 4, marginRight: 12, justifyContent: 'center', alignItems: 'center' },
    checkboxChecked: { backgroundColor: '#3B82F6', borderColor: '#3B82F6' },
    checkmark: { color: '#FFFFFF', fontSize: 12 },
    checkboxLabel: { fontSize: 14, color: '#334155' },
    button: { backgroundColor: '#93C5FD', paddingVertical: 16, borderRadius: 8, alignItems: 'center', marginBottom: 24, height: 52, justifyContent: 'center' },
    buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
    footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
    footerText: { fontSize: 14, color: '#64748B' },
    link: { fontSize: 14, color: '#3B82F6', fontWeight: 'bold' },
});