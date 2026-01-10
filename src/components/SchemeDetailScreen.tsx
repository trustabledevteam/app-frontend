import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  SafeAreaView,
  Image,
  ScrollView
} from 'react-native';

// Props for the component
type SchemeDetailScreenProps = {
  visible: boolean;
  onClose: () => void;
  scheme: any | null; // The selected scheme data
};

// Reusable component for each detail item in the grid
const DetailItem = ({ label, value, valueColor = '#3B82F6' }: { label: string; value: string; valueColor?: string }) => (
  <View style={styles.detailItem}>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={[styles.detailValue, { color: valueColor }]}>{value}</Text>
  </View>
);

// Helper functions for formatting
const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(value);
};

const formatDate = (dateString: string) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-');
};

const formatDurationRange = (start: string, end: string) => {
    if (!start || !end) return '-';
    const startDate = new Date(start);
    const endDate = new Date(end);
    const startStr = startDate.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
    const endStr = endDate.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
    return `${startStr} - ${endStr}`;
};


export default function SchemeDetailScreen({ visible, onClose, scheme }: SchemeDetailScreenProps) {
  if (!scheme) {
    return null; // Don't render anything if no scheme is selected
  }

  return (
    <Modal
      animationType="slide"
      transparent={false}
      visible={visible}
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.backButton}>
              <Image source={require('../../assets/arrow.png')} style={styles.backIcon} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Chit details</Text>
          </View>

          {/* Main Details Card */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Image source={require('../../assets/royal_chit.png')} style={styles.schemeLogo} />
              <View>
                <Text style={styles.schemeName}>{scheme.name}</Text>
                {/* Location removed as requested */}
              </View>
            </View>

            <View style={styles.detailsGrid}>
              <DetailItem label="Duration" value={formatDurationRange(scheme.start_date, scheme.end_date)} />
              <DetailItem label="Start date" value={formatDate(scheme.start_date)} />
              <DetailItem label="End date" value={formatDate(scheme.end_date)} />

              <DetailItem label="Total members" value={`${scheme.duration} members`} />
              <DetailItem label="Monthly due" value={formatCurrency(scheme.monthly_due)} />
              <DetailItem label="Chit Group" value="-" />

              <DetailItem label="PSO number" value={scheme.pso_number || '-'} />
              <DetailItem label="Foreman commision" value={`${scheme.foreman_commission || 0}%`} />
            </View>
          </View>

          {/* Accordions (UI Only) */}
          <TouchableOpacity style={styles.accordion}>
            <Text style={styles.accordionTitle}>Terms & Conditions</Text>
            <Image source={require('../../assets/arrow.png')} style={styles.accordionIcon} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.accordion}>
            <Text style={styles.accordionTitle}>Chit explanation</Text>
            <Image source={require('../../assets/arrow.png')} style={styles.accordionIcon} />
          </TouchableOpacity>

        </ScrollView>
        {/* Footer Buttons */}
        <View style={styles.footer}>
            <TouchableOpacity style={styles.chatButton}>
                <Text style={styles.chatButtonText}>Chat with owner</Text>
                <Image source={require('../../assets/message.png')} style={styles.chatIcon} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.joinButton}>
                <Text style={styles.joinButtonText}>Join</Text>
                <Image source={require('../../assets/newchit_black.png')} style={styles.joinIcon} />
            </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: 'white' },
    container: { padding: 20, paddingBottom: 100 },
    header: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    backButton: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 20, width: 40, height: 40, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
    backIcon: { width: 20, height: 20, transform: [{ rotate: '180deg' }] },
    headerTitle: { fontSize: 22, fontWeight: 'bold' },
    card: { backgroundColor: '#F0F9FF', borderRadius: 12, padding: 16, marginBottom: 16 },
    cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    schemeLogo: { width: 60, height: 60, borderRadius: 30, marginRight: 12 },
    schemeName: { fontSize: 18, fontWeight: 'bold' },
    detailsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
    detailItem: { width: '33%', marginBottom: 16 },
    detailLabel: { fontSize: 14, color: '#64748B', marginBottom: 4 },
    detailValue: { fontSize: 16, fontWeight: 'bold' },
    accordion: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F8FAFC', padding: 16, borderRadius: 12, marginBottom: 12 },
    accordionTitle: { fontSize: 16, fontWeight: '500' },
    accordionIcon: { width: 20, height: 20, transform: [{ rotate: '90deg' }] },
    footer: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', padding: 20, gap: 12, backgroundColor: 'white', borderTopWidth: 1, borderTopColor: '#F1F5F9' },
    chatButton: { flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#0EA5E9', paddingVertical: 14, borderRadius: 8, gap: 8 },
    chatButtonText: { color: 'white', fontWeight: 'bold' },
    chatIcon: { width: 18, height: 18, tintColor: 'white' },
    joinButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#CBD5E1', paddingVertical: 14, borderRadius: 8, gap: 8 },
    joinButtonText: { fontWeight: 'bold' },
    joinIcon: { width: 18, height: 18, tintColor: '#0EA5E9' },
});