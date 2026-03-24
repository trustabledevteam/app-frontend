import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, FlatList, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiClient } from '../lib/apiClient';

type ApplicationStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED';

// --- CONFIGURATION OBJECT FOR DYNAMIC STYLES ---
const statusConfig = {
    PENDING: { text: 'Pending', icon: require('../../assets/history.png'), color: '#F59E0B' },
    ACCEPTED: { text: 'Accepted', icon: require('../../assets/check-box.png'), color: '#22C55E' },
    REJECTED: { text: 'Rejected', icon: require('../../assets/cross.png'), color: '#EF4444' } // Assuming you have a 'cross.png' icon
};

const StatusTab = ({ label, status, activeTab, onPress }: { label: string, status: ApplicationStatus, activeTab: ApplicationStatus, onPress: (status: ApplicationStatus) => void }) => (
    <TouchableOpacity style={styles.tab} onPress={() => onPress(status)}>
        <Text style={[styles.tabText, activeTab === status && styles.tabTextActive]}>{label}</Text>
        {activeTab === status && <View style={styles.activeTabIndicator} />}
    </TouchableOpacity>
);

// --- APPLICATION CARD IS NOW DYNAMIC ---
const ApplicationCard = ({ item }: { item: any }) => {
    const currentStatus = item.status as ApplicationStatus;
    const config = statusConfig[currentStatus] || statusConfig.PENDING;

    return (
        <View style={styles.card}>
            <Image source={require('../../assets/swirl_chit.png')} style={styles.cardLogo} />
            <View style={styles.cardInfo}>
                <Text style={styles.cardTitle}>{item.schemes?.name || item.scheme?.name || '-'}</Text>
                <Text style={styles.cardValue}>₹{item.schemes?.chit_value || item.scheme?.chit_value || 0} / {item.schemes?.duration_months || item.scheme?.duration_months || 0} months</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: config.color }]}>
                <Image source={config.icon} style={styles.statusIcon} />
                <Text style={styles.statusText}>{config.text}</Text>
            </View>
        </View>
    );
};

// Component no longer needs navigation prop
export default function ApplicationsScreen() {
    const [activeTab, setActiveTab] = useState<ApplicationStatus>('PENDING');
    const [applications, setApplications] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchApplications = useCallback(async () => {
        setLoading(true);
        try {
            const userData = await apiClient.get('/api/auth/user');
            if (!userData || !userData.user) { setLoading(false); return; }
            const data = await apiClient.get(`/api/join-requests/my?subscriberId=${userData.user.id}`);
            setApplications(Array.isArray(data) ? data : data.data || []);
        } catch (error) {
            console.error('Error fetching applications:', error);
        }
        setLoading(false);
    }, []);

    useEffect(() => { fetchApplications(); }, [fetchApplications]);

    const filteredData = applications.filter(app => app.status === activeTab);

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.header}>
                 <Image source={require('../../assets/check-box.png')} style={styles.headerIcon} />
                <Text style={styles.headerTitle}>Applications</Text>
            </View>

            <View style={styles.tabContainer}>
                <StatusTab label="Sent" status="PENDING" activeTab={activeTab} onPress={setActiveTab} />
                <StatusTab label="Accepted" status="ACCEPTED" activeTab={activeTab} onPress={setActiveTab} />
                <StatusTab label="Rejected" status="REJECTED" activeTab={activeTab} onPress={setActiveTab} />
            </View>

            {loading ? (
                <ActivityIndicator style={{marginTop: 50}} size="large" />
            ) : (
                <FlatList
                    data={filteredData}
                    renderItem={({ item }) => <ApplicationCard item={item} />}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 20 }}
                    ListEmptyComponent={<Text style={styles.emptyText}>No applications in this category.</Text>}
                />
            )}
        </SafeAreaView>
    );
}

// --- UPDATED STYLES ---
const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: 'white' },
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 24, paddingBottom: 12 },
    headerIcon: {  width: 28, height: 28, marginRight: 12 },
    headerTitle: {fontSize: 22, fontWeight: 'bold' },
    tabContainer: { flexDirection: 'row', justifyContent: 'space-around', borderBottomWidth: 1, borderBottomColor: '#E2E8F0', marginHorizontal: 20 },
    tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
    tabText: { color: '#64748B', fontSize: 16 },
    tabTextActive: { color: '#3B82F6', fontWeight: 'bold' },
    activeTabIndicator: { height: 3, backgroundColor: '#3B82F6', width: '100%', position: 'absolute', bottom: -1 },
    card: {flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 16, marginTop: 16 },
    cardLogo: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'white', marginRight: 12 },
    cardInfo: { flex: 1 },
    cardTitle: { color: '#1E293B', fontSize: 16, fontWeight: 'bold' },
    cardValue: { color: '#64748B', fontSize: 14 },
    statusBadge: { flexDirection: 'row', alignItems: 'center', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6 },
    statusIcon: { width: 16, height: 16, marginRight: 6, tintColor: 'white' },
    statusText: { fontWeight: '500', color: 'white' },
    emptyText: { textAlign: 'center', marginTop: 50, color: '#64748B' },
});