import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Image, FlatList, ActivityIndicator } from 'react-native';
import { supabase } from '../lib/supabase';

// Helper to format currency
const formatCurrency = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(value);

// Helper to format the auction date and time
const formatDateTime = (dateStr: string, timeStr: string) => {
    if (!dateStr || !timeStr) return 'Not scheduled';
    const date = new Date(dateStr);
    const [hours, minutes] = timeStr.split(':');
    date.setHours(Number(hours), Number(minutes));
    
    const formattedDate = date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-');
    const formattedTime = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    
    return `${formattedDate} ${formattedTime}`;
};

const AuctionCard = ({ item }: { item: any }) => (
    <View style={styles.card}>
        {/* Header Section */}
        <View style={styles.cardHeader}>
            <Image source={require('../../assets/royal_chit.png')} style={styles.cardLogo} />
            <Text style={styles.cardTitle}>{item.name}</Text>
            <Text style={styles.auctionCount}>Auction 1/{item.duration}</Text>
        </View>

        {/* Details Grid */}
        <View style={styles.detailsGrid}>
            <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Scheme name</Text>
                <Text style={styles.detailValue}>{item.name}</Text>
            </View>
            <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Chit value</Text>
                <Text style={styles.detailValue}>{formatCurrency(item.chit_value)}</Text>
            </View>
            <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Date and Timing</Text>
                <Text style={styles.detailValue}>{formatDateTime(item.next_auction, item.auction_starttime)}</Text>
            </View>
            <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Chit group</Text>
                <Text style={styles.detailValue}>{item.chit_id || '-'}</Text>
            </View>
        </View>

        {/* Participate Button */}
        <TouchableOpacity style={styles.participateButton}>
            <Image source={require('../../assets/bidding.png')} style={styles.participateIcon} />
            <Text style={styles.participateText}>Participate</Text>
        </TouchableOpacity>
    </View>
);

export default function AuctionScreen() {
    const [auctions, setAuctions] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchAuctions = useCallback(async () => {
        setLoading(true);
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { setLoading(false); return; }

        // Step 1: Get IDs of schemes the user is approved for.
        const { data: approvedRequests, error: requestError } = await supabase
            .from('scheme_requests')
            .select('scheme_id')
            .eq('subscriber_id', user.id)
            .eq('status', 'APPROVED');

        if (requestError || !approvedRequests || approvedRequests.length === 0) {
            setLoading(false);
            return;
        }

        const schemeIds = approvedRequests.map(req => req.scheme_id);

        // Step 2: Fetch details for those schemes. (No longer need to join for owner name).
        const { data, error } = await supabase
            .from('schemes')
            .select('*')
            .in('id', schemeIds);

        if (error) {
            console.error('Error fetching auctions:', error);
        } else {
            setAuctions(data || []);
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchAuctions();
    }, [fetchAuctions]);

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.header}>
                <Image source={require('../../assets/auction_black.png')} style={styles.headerIcon} />
                <Text style={styles.headerTitle}>E-auction</Text>
            </View>
            {loading ? (
                <ActivityIndicator style={{ flex: 1 }} size="large" color="#0EA5E9" />
            ) : (
                <FlatList
                    data={auctions}
                    renderItem={({ item }) => <AuctionCard item={item} />}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={{ padding: 20 }}
                    ListEmptyComponent={<Text style={styles.emptyText}>You have no upcoming auctions.</Text>}
                />
            )}
        </SafeAreaView>
    );
}

// --- COMPLETELY REVISED STYLES ---
const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: 'white' },
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 24, paddingBottom: 10 },
    headerIcon: { width: 28, height: 28, tintColor: '#0EA5E9', marginRight: 12 },
    headerTitle: { fontSize: 24, fontWeight: 'bold' },
    card: { 
        backgroundColor: '#0EA5E9', 
        borderRadius: 20, 
        padding: 16, 
        marginBottom: 16,
        position: 'relative', // Needed for absolute positioning of the button
        paddingBottom: 60, // Add padding at the bottom to make space for the button
    },
    cardHeader: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        marginBottom: 20 
    },
    cardLogo: { 
        width: 40, 
        height: 40, 
        borderRadius: 20, 
        backgroundColor: 'white', 
        marginRight: 10 
    },
    cardTitle: { 
        color: 'white', 
        fontSize: 18, 
        fontWeight: 'bold' 
    },
    auctionCount: { 
        color: '#E0F2FE', 
        marginLeft: 'auto', 
        fontSize: 12 
    },
    detailsGrid: { 
        flexDirection: 'row', 
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    detailItem: { 
        width: '48%', // Use slightly less than 50% to prevent wrapping issues
        marginBottom: 16 
    },
    detailLabel: { 
        color: '#E0F2FE', 
        fontSize: 12 
    },
    detailValue: { 
        color: 'white', 
        fontSize: 16, 
        fontWeight: 'bold' 
    },
    participateButton: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        backgroundColor: 'white', 
        borderRadius: 8, 
        paddingHorizontal: 16, 
        paddingVertical: 10, 
        position: 'absolute', // Position it over other content
        bottom: 16, 
        right: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 5,
    },
    participateIcon: { 
        width: 20, 
        height: 20, 
        marginRight: 8,
        tintColor: '#1E293B',
    },
    participateText: { 
        color: '#1E293B', 
        fontWeight: 'bold' 
    },
    emptyText: { 
        textAlign: 'center', 
        marginTop: 50, 
        color: '#64748B' 
    },
});