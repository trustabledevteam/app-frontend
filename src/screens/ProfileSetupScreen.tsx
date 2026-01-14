import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';

// This component will receive a function to call on successful submission
type ProfileSetupScreenProps = {
  onComplete: () => void;
};

export default function ProfileSetupScreen({ onComplete }: ProfileSetupScreenProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);

  const handleProceed = async () => {
    // 1. Validation
    if (!name.trim()) {
      Alert.alert('Name Required', 'Please enter your full name.');
      return;
    }
    const phoneRegex = /^\d{10}$/;
    if (!phoneRegex.test(phone)) {
      Alert.alert('Invalid Phone Number', 'Please enter a valid 10-digit phone number.');
      return;
    }

    setLoading(true);
    try {
      const res = await supabase.auth.getUser();
      // be defensive: some clients may return { data: null }
      const user = res?.data?.user ?? null;
      if (!user) throw new Error('User not found. Please sign in again.');

      // 2. Upsert into `profiles` table (SQL trigger expects profiles)
      const { data, error } = await supabase
        .from('profiles')
        .upsert({ id: user.id, full_name: name.trim(), phone: phone }, { onConflict: 'id' });

      if (error) throw error;

      // 3. Call the onComplete callback to notify App.tsx (guarded)
      try {
        onComplete && onComplete();
      } catch (err) {
        // non-fatal: log and continue
        // eslint-disable-next-line no-console
        console.warn('onComplete callback threw:', err);
      }

    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to save details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>Almost there!</Text>
        <Text style={styles.subtitle}>Please provide a few more details to continue.</Text>

        <Text style={styles.label}>Full Name</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your full name"
          placeholderTextColor="#FFFFFF99"
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
        />

        <Text style={styles.label}>Phone Number</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your 10-digit phone number"
          placeholderTextColor="#FFFFFF99"
          value={phone}
          onChangeText={setPhone}
          keyboardType="number-pad"
          maxLength={10}
        />
        
        <TouchableOpacity style={styles.button} onPress={handleProceed} disabled={loading}>
          {loading ? <ActivityIndicator color="#0EA5E9" /> : <Text style={styles.buttonText}>Proceed to App</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0EA5E9' },
  container: { flex: 1, justifyContent: 'center', padding: 24 },
  title: { fontSize: 32, fontWeight: 'bold', color: 'white', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 16, color: 'white', textAlign: 'center', marginBottom: 40 },
  label: { fontSize: 14, fontWeight: '500', color: 'white', marginBottom: 8 },
  input: { 
    height: 52, 
    backgroundColor: 'rgba(255, 255, 255, 0.2)', // Kept the same for consistency
    borderRadius: 8, 
    paddingHorizontal: 16, 
    color: 'white', 
    fontSize: 16, 
    marginBottom: 24,
    borderWidth: 1, // Add a subtle border
    borderColor: 'rgba(255, 255, 255, 0.5)', 
  },
  button: { backgroundColor: 'white', paddingVertical: 16, borderRadius: 8, alignItems: 'center', marginTop: 'auto' },
  buttonText: { color: '#0EA5E9', fontSize: 16, fontWeight: 'bold' },
});
