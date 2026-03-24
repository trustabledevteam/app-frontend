import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiClient } from '../lib/apiClient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';

type Props = NativeStackScreenProps<RootStackParamList, 'InvestmentDetail'>;

// Reusable component for the four main info boxes
const InfoBox = ({ label, value, iconSource }: { label: string, value: string, iconSource: any }) => (
    <View style={styles.infoBox}>
        <Image source={iconSource} style={styles.infoIcon} />
        <Text style={styles.infoValue}>{value}</Text>
        <Text style={styles.infoLabel}>{label}</Text>
    </View>
);

// Reusable component for the two bottom status boxes
const StatusBox = ({ value, label, iconSource }: { value: string, label: string, iconSource: any }) => (
    <View style={styles.statusBox}>
        <Image source={iconSource} style={styles.statusIcon} />
        <Text style={styles.statusValue}>{value}</Text>
        <Text style={styles.statusLabel}>{label}</Text>
    </View>
);

// Helper functions for formatting data
const formatCurrency = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(value);
const formatDateRange = (start: string, durationMonths: number) => {
    if (!start || !durationMonths) return 'N/A';

    const startDate = new Date(start);

    // Calculate the end date
    const endDate = new Date(startDate);
    endDate.setMonth(startDate.getMonth() + durationMonths);

    // Format the dates for display
    const options: Intl.DateTimeFormatOptions = { month: 'short', day: '2-digit', year: 'numeric' };
    const startStr = startDate.toLocaleDateString('en-GB', options);
    const endStr = endDate.toLocaleDateString('en-GB', options);

    return `${startStr} to\n${endStr}`;
};


export default function InvestmentDetailScreen({ route, navigation }: Props) {
    const { schemeId } = route.params;
    const [scheme, setScheme] = useState<any>(null);
    const [enrollment, setEnrollment] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    // --- UPDATED useEffect TO FETCH FROM API ---
    useEffect(() => {
        const fetchDetails = async () => {
            if (!schemeId) return;

            try {
                const userData = await apiClient.get('/api/auth/user');
                if (!userData || !userData.user) {
                    Alert.alert('Error', 'User not found.');
                    setLoading(false);
                    return;
                }

                // Fetch scheme details and enrollment concurrently
                const [schemeData, enrollmentData] = await Promise.all([
                    apiClient.get(`/api/schemes/${schemeId}`).catch(() => null),
                    apiClient.get(`/api/enrollments?schemeId=${schemeId}&subscriberId=${userData.user.id}`).catch(() => null),
                ]);

                if (schemeData) {
                    setScheme(schemeData);
                } else {
                    Alert.alert('Error', 'Could not fetch scheme details.');
                }

                if (enrollmentData) {
                    // enrollmentData might be an array or single object
                    const enrollmentRecord = Array.isArray(enrollmentData)
                        ? enrollmentData[0]
                        : enrollmentData.data
                            ? enrollmentData.data[0]
                            : enrollmentData;
                    setEnrollment(enrollmentRecord || null);
                }
            } catch (error) {
                console.error('Error fetching investment details:', error);
                Alert.alert('Error', 'Could not fetch details.');
            }

            setLoading(false);
        };
        fetchDetails();
    }, [schemeId]);

    // --- NEW FUNCTION TO HANDLE ADDING A NOMINEE ---
    const handleAddNominee = () => {
        if (!enrollment) {
            Alert.alert('Error', 'Enrollment ID not found. Cannot add nominee.');
            return;
        }

        Alert.alert(
            'Add Nominee',
            'This will open a form to add nominee details for this specific investment.',
            [{ text: 'OK' }]
        );
        // Real implementation might navigate to a nominee form screen:
        // navigation.navigate('AddNominee', { enrollmentId });
    };

    if (loading) {
        return <SafeAreaView style={styles.centered}><ActivityIndicator size="large" color="#0EA5E9" /></SafeAreaView>;
    }

    if (!scheme) {
        return <SafeAreaView style={styles.centered}><Text>Scheme not found.</Text></SafeAreaView>;
    }

   return (
        <SafeAreaView style={styles.safeArea}>
            <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                <Image source={require('../../assets/arrow.png')} style={styles.backIcon} />
            </TouchableOpacity>

            <ScrollView contentContainerStyle={styles.container}>
                <View style={styles.mainCard}>
                    <View style={styles.mainCardTop}>
                        <Image source={require('../../assets/royal_chit.png')} style={styles.mainLogo} />
                        <View style={styles.mainInfo}>
                            <Text style={styles.mainTitle}>{scheme.name}</Text>
                            <Text style={styles.mainValue}>{formatCurrency(scheme.chit_value)}</Text>
                        </View>
                        <View style={styles.divider} />
                        <View style={styles.tenure}>
                            <Text style={styles.tenureLabel}>Tenure</Text>
                            <Text style={styles.tenureValue}>{formatDateRange(scheme.start_date, scheme.duration_months)}</Text>
                        </View>
                    </View>
                    <View style={styles.mainCardBottom}>
                        <Text style={styles.subInfoText}>Duration - {scheme.duration_months} months</Text>
                        <Text style={styles.subInfoText}>PSO number {scheme.pso_number || '-'}</Text>
                    </View>
                </View>

                <View style={styles.infoGrid}>
                    <InfoBox label="Monthly due" value={formatCurrency(scheme.monthly_due)} iconSource={require('../../assets/monthly_due.png')} />
                    <InfoBox label="Total investment" value={scheme.members_count} iconSource={require('../../assets/tot_invest.png')} />
                    <InfoBox label="Group" value={enrollment?.ticket_number ? `TKT-${enrollment.ticket_number}` : (scheme.chit_id || '-')} iconSource={require('../../assets/group.png')} />
                    <InfoBox label="Dividends" value={formatCurrency(0)} iconSource={require('../../assets/pie.png')} />
                </View>

                <TouchableOpacity style={styles.transactionsButton}>
                    <View>
                        <Text style={styles.transactionsTitle}>View transactions</Text>
                        <Text style={styles.transactionsSubtitle}>Track your cash flow</Text>
                    </View>
                    <View style={styles.arrowCircle}>
                       <Image source={require('../../assets/arrow.png')} style={styles.transactionsIcon} />
                    </View>
                </TouchableOpacity>

                <TouchableOpacity style={[styles.transactionsButton, { marginTop: 12 }]} onPress={handleAddNominee}>
                    <View>
                        <Text style={styles.transactionsTitle}>Add / View Nominee</Text>
                        <Text style={styles.transactionsSubtitle}>Secure your investment</Text>
                    </View>
                    <View style={styles.arrowCircle}>
                       <Image source={require('../../assets/arrow.png')} style={styles.transactionsIcon} />
                    </View>
                </TouchableOpacity>

                <View style={styles.statusGrid}>
                    <StatusBox value="06" label="balance installments" iconSource={require('../../assets/pay_rem.png')} />
                    <StatusBox value="Yet to win" label="Auction status" iconSource={require('../../assets/auction_black.png')} />
                </View>

            </ScrollView>
        </SafeAreaView>
    );
}

// --- COMPLETELY REVISED STYLES ---
const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: 'white' },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    container: { padding: 20, paddingTop: 80 }, // Add padding top to account for absolute back button

    // --- CORRECTED BACK BUTTON STYLES ---
    backButton: {
        position: 'absolute',
        top: 50,
        left: 20,
        zIndex: 1,
        backgroundColor: 'white',
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 5,
    },
    backIcon: {
        width: 24,
        height: 24,
        transform: [{ rotate: '180deg' }],
        //tintColor: '#0EA5E9'
    },
    // --- END OF CORRECTION ---

    mainCard: { backgroundColor: '#0EA5E9', borderRadius: 16, padding: 16 },
    mainCardTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
    mainLogo: { width: 64, height: 64, borderRadius: 32 },
    mainInfo: { marginLeft: 12, flex: 1 },
    mainTitle: { color: 'white', fontSize: 20, fontWeight: 'bold' },
    mainValue: { color: 'white', fontSize: 18, fontWeight: '500' },
    divider: { height: '100%', width: 1, backgroundColor: '#FFFFFF50', marginHorizontal: 16 },
    tenure: { justifyContent: 'center' },
    tenureLabel: { color: '#E0F2FE', fontSize: 12 },
    tenureValue: { color: 'white', fontSize: 12 },
    mainCardBottom: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4 },
    subInfoText: { color: 'white', fontSize: 12 },

    infoGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginVertical: 20 },
    infoBox: { width: '48%', backgroundColor: '#0EA5E9', borderRadius: 16, padding: 16, marginBottom: 16, alignItems: 'center' },
    infoIcon: { width: 32, height: 32, tintColor: 'white', marginBottom: 8 },
    infoLabel: { color: '#E0F2FE', fontSize: 12 },
    infoValue: { color: 'white', fontSize: 18, fontWeight: 'bold' },

    transactionsButton: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 12, padding: 16 },
    transactionsTitle: { fontSize: 16, fontWeight: 'bold', color: '#1E293B' },
    transactionsSubtitle: { color: '#64748B' },
    arrowCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#1E293B', justifyContent: 'center', alignItems: 'center' },
    transactionsIcon: { width: 20, height: 20},

    statusGrid: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 },
    statusBox: { width: '48%', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 12, padding: 16, alignItems: 'center' },
    statusIcon: { width: 28, height: 28, tintColor: '#64748B', marginBottom: 8 },
    statusValue: { fontSize: 16, fontWeight: 'bold', color: '#1E293B' },
    statusLabel: { color: '#64748B', fontSize: 12 },
});