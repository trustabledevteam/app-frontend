import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  SafeAreaView,
  TextInput,
  Image
} from 'react-native';

// Define the shape of the filters
export type SchemeFilters = {
  chitValue: string;
  duration: number | null;
};

// Props for the component
type FilterModalProps = {
  visible: boolean;
  onClose: () => void;
  onApply: (filters: SchemeFilters) => void;
  initialFilters: SchemeFilters;
};

const DURATION_OPTIONS = [12, 24, 36, 48, 60];

export default function FilterModal({ visible, onClose, onApply, initialFilters }: FilterModalProps) {
  const [chitValue, setChitValue] = useState(initialFilters.chitValue);
  const [duration, setDuration] = useState(initialFilters.duration);

  // Sync state if initial filters change from parent
  useEffect(() => {
    setChitValue(initialFilters.chitValue);
    setDuration(initialFilters.duration);
  }, [initialFilters]);

  const handleApply = () => {
    onApply({ chitValue, duration });
    onClose();
  };

  const handleClear = () => {
    setChitValue('');
    setDuration(null);
    onApply({ chitValue: '', duration: null }); // Apply cleared filters immediately
    onClose();
  };

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Search by filter</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>X</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            <Text style={styles.label}>Chit Value</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., 50000"
              keyboardType="numeric"
              value={chitValue}
              onChangeText={setChitValue}
            />

            <Text style={styles.label}>Duration</Text>
            <View style={styles.durationContainer}>
              {DURATION_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.durationButton,
                    duration === option && styles.durationButtonSelected,
                  ]}
                  onPress={() => setDuration(option)}
                >
                  <Text style={[styles.durationText, duration === option && styles.durationTextSelected]}>
                    {option} Months
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.footer}>
            <TouchableOpacity style={[styles.actionButton, styles.clearButton]} onPress={handleClear}>
              <Text style={[styles.actionButtonText, styles.clearButtonText]}>Clear filters</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionButton, styles.applyButton]} onPress={handleApply}>
              <Text style={styles.actionButtonText}>Apply</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'flex-end' },
    modalContainer: { height: '60%', backgroundColor: 'white', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    headerTitle: { fontSize: 18, fontWeight: 'bold' },
    closeButton: { backgroundColor: '#F1F5F9', width: 30, height: 30, borderRadius: 15, justifyContent: 'center', alignItems: 'center' },
    closeButtonText: { fontWeight: 'bold' },
    content: { flex: 1 },
    label: { fontSize: 16, fontWeight: '500', color: '#334155', marginBottom: 8, marginTop: 16 },
    input: { height: 48, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 12 },
    durationContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    durationButton: { paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#F1F5F9', borderRadius: 20 },
    durationButtonSelected: { backgroundColor: '#3B82F6' },
    durationText: { color: '#334155' },
    durationTextSelected: { color: 'white' },
    footer: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingTop: 10 },
    actionButton: { flex: 1, paddingVertical: 14, borderRadius: 8, alignItems: 'center' },
    clearButton: { backgroundColor: '#E0F2FE' },
    applyButton: { backgroundColor: '#0EA5E9' },
    actionButtonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
    clearButtonText: { color: '#0EA5E9' },
});