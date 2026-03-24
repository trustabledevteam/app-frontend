import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Image, FlatList, ActivityIndicator, Alert, RefreshControl } from 'react-native';
import { apiClient } from '../lib/apiClient';
import { useNavigation, useIsFocused } from '@react-navigation/native';

const formatCurrency = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(value);

// This helper now takes a single timestamp
const formatDateTime = (dateTimeStr: string, showNewline = false) => {
    if (!dateTimeStr) return 'Not scheduled';
    const date = new Date(dateTimeStr);

    const formattedDate = date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-');
    const formattedTime = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

    return `${formattedDate}${showNewline ? '\n' : ' '}${formattedTime}`;
};

const AuctionCard = ({ item }: { item: any }) => {
    const navigation = useNavigation<any>();
    const scheme = item.schemes || item.scheme; // The nested scheme object

    const handleParticipate = () => {
        if (!item.auction_date) {
            Alert.alert("Not Scheduled", "This auction has not been scheduled yet.");
            return;
        }

        const auctionStartTime = new Date(item.auction_date);
        const auctionEndTime = new Date(auctionStartTime.getTime() + (scheme.auction_duration || 20) * 60000);
        const now = new Date();
        const hasWinner = item.winner_enrollment_id !== null; // Check if a winner is already recorded

        if (now > auctionEndTime || hasWinner) {
            Alert.alert("Auction Ended", "This auction has already concluded.");
        } else if (now < auctionStartTime) {
            Alert.alert("Auction Not Yet Started", "Please check back at the scheduled time.");
        } else {
            // --- THIS IS THE KEY FIX ---
            // Pass the entire `item` (the auction object) to the auction room.
            navigation.navigate('AuctionRoom', { auction: item });
            // --- END OF FIX ---
        }
    };

    const isAuctionOver = new Date() > new Date(new Date(item.auction_date).getTime() + (scheme.auction_duration || 20) * 60000);

    return (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <Image source={require('../../assets/royal_chit.png')} style={styles.cardLogo} />
                <Text style={styles.cardTitle}>{scheme.name}</Text>
                <Text style={styles.auctionCount}>Auction {item.auction_number}/{scheme.duration_months}</Text>
            </View>
            <View style={styles.detailsGrid}>
                <View style={styles.detailItem}><Text style={styles.detailLabel}>Scheme name</Text><Text style={styles.detailValue}>{scheme.name}</Text></View>
                <View style={styles.detailItem}><Text style={styles.detailLabel}>Chit value</Text><Text style={styles.detailValue}>{formatCurrency(scheme.chit_value)}</Text></View>
                <View style={styles.detailItem}><Text style={styles.detailLabel}>Date and Timing</Text><Text style={styles.detailValue}>{formatDateTime(item.auction_date, true)}</Text></View>
                <View style={styles.detailItem}><Text style={styles.detailLabel}>Chit group</Text><Text style={styles.detailValue}>{scheme.chit_id || '-'}</Text></View>
            </View>
            <TouchableOpacity
                style={[styles.participateButton, isAuctionOver && styles.disabledButton]}
                onPress={handleParticipate}
                disabled={isAuctionOver || item.status !== 'UPCOMING'}
            >
                <Image source={require('../../assets/bidding.png')} style={styles.participateIcon} />
                <Text style={styles.participateText}>{isAuctionOver ? 'Auction Ended' : 'Participate'}</Text>
            </TouchableOpacity>
        </View>
    );
};


export default function AuctionScreen() {
    const [auctions, setAuctions] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const isFocused = useIsFocused();

    // --- THIS IS THE NEW, CORRECTED DATA FETCHING LOGIC ---
    const fetchAuctions = useCallback(async (isRefresh = false) => {
        if (!isRefresh) setLoading(true);

        try {
            const userData = await apiClient.get('/api/auth/user');
            if (!userData || !userData.user) { setLoading(false); return; }

            const approvedRequests = await apiClient.get(`/api/join-requests/my?subscriberId=${userData.user.id}&status=ACCEPTED`);
            const requestList = Array.isArray(approvedRequests) ? approvedRequests : approvedRequests.data || [];

            if (requestList.length === 0) { setLoading(false); setAuctions([]); return; }

            const schemeIds = requestList.map((req: any) => req.scheme_id);

            // Fetch auctions for all user's schemes
            const allAuctions: any[] = [];
            for (const schemeId of schemeIds) {
                try {
                    const auctionData = await apiClient.get(`/api/auctions?schemeId=${schemeId}`);
                    const auctionList = Array.isArray(auctionData) ? auctionData : auctionData.data || [];
                    allAuctions.push(...auctionList);
                } catch (e) {
                    // Skip errors for individual scheme auction fetches
                }
            }

            // Filter to only UPCOMING and get earliest per scheme
            const upcomingAuctions = allAuctions.filter(a => a.status === 'UPCOMING');
            upcomingAuctions.sort((a, b) => new Date(a.auction_date).getTime() - new Date(b.auction_date).getTime());

            const earliestAuctions = new Map<string, any>();
            upcomingAuctions.forEach(auction => {
                if (!earliestAuctions.has(auction.scheme_id)) {
                    earliestAuctions.set(auction.scheme_id, auction);
                }
            });

            const uniqueNextAuctions = Array.from(earliestAuctions.values());
            setAuctions(uniqueNextAuctions);
        } catch (error) {
            console.error('Error fetching auctions:', error);
        }

        setLoading(false);
    }, []);

    useEffect(() => {
        if (isFocused) {
            fetchAuctions();
        }
    }, [isFocused, fetchAuctions]);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        fetchAuctions(true).then(() => setRefreshing(false));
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
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#0EA5E9" />
                    }
                />
            )}
        </SafeAreaView>
    );
}

// ... (Styles are unchanged)
const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: 'white' },
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 24, paddingBottom: 10 },
    headerIcon: { width: 28, height: 28, tintColor: '#0EA5E9', marginRight: 12 },
    headerTitle: { fontSize: 24, fontWeight: 'bold' },
    card: { backgroundColor: '#0EA5E9', borderRadius: 20, padding: 16, marginBottom: 16, position: 'relative' },
    cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    cardLogo: { width: 40, height: 40, borderRadius: 20, marginRight: 10 },
    cardTitle: { color: 'white', fontSize: 18, fontWeight: 'bold' },
    auctionCount: { color: '#E0F2FE', marginLeft: 'auto', fontSize: 12 },
    detailsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
    detailItem: { width: '48%', marginBottom: 16 },
    detailLabel: { color: '#E0F2FE', fontSize: 12 },
    detailValue: { color: 'white', fontSize: 16, fontWeight: 'bold' },
    participateButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', borderRadius: 25, paddingHorizontal: 16, paddingVertical: 10, alignSelf: 'center', marginTop: 8 },
    participateIcon: { width: 20, height: 20, marginRight: 8, tintColor: 'black' },
    participateText: { color: '#1E293B', fontWeight: 'bold' },
    emptyText: { textAlign: 'center', marginTop: 50, color: '#64748B' },
    disabledButton: { backgroundColor: '#94A3B8' },
});