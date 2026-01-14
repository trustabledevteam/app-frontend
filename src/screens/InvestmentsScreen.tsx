import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, FlatList, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';

// Props to receive navigation functions from HomeScreen
type InvestmentsScreenProps = {
    navigation: any;
    onOpenDrawer: () => void;
    onNavigateToApplications: () => void;
};

const InvestmentCard = ({ item, onView }: { item: any, onView: (schemeId: string) => void }) => (
    <View style={styles.card}>
        <Image source={require('../../assets/royal_chit.png')} style={styles.cardLogo} />
        <View style={styles.cardInfo}>
            <Text style={styles.cardTitle}>{item.schemes.name}</Text>
            <View style={styles.detailsRow}>
                <View>
                    <Text style={styles.detailLabel}>Chit value</Text>
                    <Text style={styles.detailValue}>₹{item.schemes.chit_value}</Text>
                </View>
                <View>
                    <Text style={styles.detailLabel}>Chit group</Text>
                    <Text style={styles.detailValue}>{item.schemes.chit_id || '-'}</Text>
                </View>
            </View>
        </View>
        <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.viewButton} onPress={() => onView(item.schemes.id)}>
                <Text style={styles.buttonText}>View</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.payButton}>
                <Text style={styles.buttonText}>Pay</Text>
            </TouchableOpacity>
        </View>
    </View>
);

export default function InvestmentsScreen({ navigation, onOpenDrawer, onNavigateToApplications }: InvestmentsScreenProps) {
    const [investments, setInvestments] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchInvestments = useCallback(async () => {
        setLoading(true);
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { setLoading(false); return; }
        const { data, error } = await supabase
            .from('scheme_enrollments')
            .select(`
                id,
                ticket_number,
                status,
                schemes (*)
            `)
            .eq('subscriber_id', user.id);

        if (error) {
            console.error('Error fetching investments:', error);
        } else {
            setInvestments(data || []);
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchInvestments();

        // Real-time listener: re-fetch when a new enrollment is added for this user
        const channel = supabase
          .channel('my_enrollments')
          .on('postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'scheme_enrollments' },
            () => fetchInvestments()
          )
          .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, [fetchInvestments]);

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>My Chits</Text>
                <View style={styles.headerIcons}>
                    <TouchableOpacity onPress={onNavigateToApplications}>
                        <Image source={require('../../assets/check-box.png')} style={styles.icon} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={onOpenDrawer}>
                        <Image source={require('../../assets/hamburger.png')} style={styles.icon} />
                    </TouchableOpacity>
                </View>
            </View>

            {loading ? (
                <ActivityIndicator style={{ flex: 1 }} size="large" />
            ) : (
                <FlatList
                    data={investments}
                    renderItem={({ item }) => (
                        <InvestmentCard 
                            item={item} 
                            onView={(schemeId) => navigation.navigate('InvestmentDetail', { schemeId })}
                        />
                    )}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={{ padding: 20 }}
                    ListEmptyComponent={<Text style={styles.emptyText}>You have not joined any chits yet.</Text>}
                />
            )}
        </SafeAreaView>
    );
}
const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: 'white' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20 },
    headerTitle: { fontSize: 24, fontWeight: 'bold' },
    headerIcons: { flexDirection: 'row', gap: 20 },
    icon: { width: 24, height: 24 },
    card: { backgroundColor: '#0EA5E9', borderRadius: 16, padding: 16, marginBottom: 16, flexDirection: 'row' },
    cardLogo: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'white', marginRight: 12 },
    cardInfo: { flex: 1 },
    cardTitle: { color: 'white', fontSize: 18, fontWeight: 'bold' },
    detailsRow: { flexDirection: 'row', gap: 24, marginTop: 8 },
    detailLabel: { color: '#E0F2FE', fontSize: 12 },
    detailValue: { color: 'white', fontSize: 14, fontWeight: 'bold' },
    buttonContainer: { justifyContent: 'space-around' },
    viewButton: { backgroundColor: 'white', paddingHorizontal: 20, paddingVertical: 4, borderRadius: 6, marginBottom: 4 },
    payButton: { backgroundColor: 'white', paddingHorizontal: 20, paddingVertical: 4, borderRadius: 6 },
    buttonText: { color: '#0EA5E9', fontWeight: 'bold' },
    emptyText: { textAlign: 'center', marginTop: 50, color: '#64748B' },
});
