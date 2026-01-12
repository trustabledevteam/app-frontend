import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Image, FlatList, ActivityIndicator, Alert, RefreshControl } from 'react-native';
import { supabase } from '../lib/supabase';
import { useNavigation, useIsFocused } from '@react-navigation/native'; // <-- Import useIsFocused

const formatCurrency = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(value);
const formatDateTime = (dateStr: string, timeStr: string, showNewline = false) => {
    if (!dateStr || !timeStr) return 'Not scheduled';
    const date = new Date(dateStr);
    const [hours, minutes] = timeStr.split(':');
    date.setHours(Number(hours), Number(minutes));
    
    const formattedDate = date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-');
    const formattedTime = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    
    return `${formattedDate}${showNewline ? '\n' : ' '}${formattedTime}`;
};


const AuctionCard = ({ item }: { item: any }) => {
    const navigation = useNavigation<any>();

    const handleParticipate = () => {
        if (!item.next_auction || !item.auction_starttime) {
            Alert.alert("Not Scheduled", "This auction has not been scheduled yet.");
            return;
        }

        const auctionStartTime = new Date(item.next_auction);
        const [hours, minutes] = item.auction_starttime.split(':');
        auctionStartTime.setHours(Number(hours), Number(minutes), 0, 0);

        const auctionEndTime = new Date(auctionStartTime.getTime() + (item.auction_duration || 20) * 60000); // 60000 ms in a minute
        const now = new Date();

        // --- NEW LOGIC FOR CHECKING IF AUCTION IS OVER ---
        if (now > auctionEndTime || hasWinner) {
            const nextAuctionDate = new Date(auctionStartTime);
            nextAuctionDate.setMonth(nextAuctionDate.getMonth() + 1);
            const formattedNextDate = nextAuctionDate.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-');
            
            Alert.alert(
                "Auction Ended", 
                `This auction has concluded. Contact the owner for more details.\n\nNext likely auction date: ${formattedNextDate}`
            );
        } else if (now < auctionStartTime) {
            Alert.alert("Auction Not Yet Started", "Please check back at the scheduled time to participate.");
        } else {
            navigation.navigate('AuctionRoom', { scheme: item });
        }
    };
    // --- UPDATED LOGIC FOR isAuctionOver ---
    // Condition 1: Check if the timer has expired for the *next* auction.
    const hasTimerExpired = item.next_auction ? new Date() > new Date(new Date(item.next_auction).getTime() + (item.auction_duration || 20) * 60000) : false;
    
    // Condition 2: Check if a winner already exists for the *next* auction date.
    // The `auction_winners` array will have a length > 0 if a winner exists.
    const hasWinner = item.auction_winners && item.auction_winners.length > 0;

    const isAuctionOver = hasTimerExpired || hasWinner;
    // --- END OF UPDATED LOGIC ---


    return (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <Image source={require('../../assets/royal_chit.png')} style={styles.cardLogo} />
                <Text style={styles.cardTitle}>{item.name}</Text>
                <Text style={styles.auctionCount}>Auction 1/{item.duration_months}</Text>
            </View>
            <View style={styles.detailsGrid}>
                <View style={styles.detailItem}><Text style={styles.detailLabel}>Scheme name</Text><Text style={styles.detailValue}>{item.name}</Text></View>
                <View style={styles.detailItem}><Text style={styles.detailLabel}>Chit value</Text><Text style={styles.detailValue}>{formatCurrency(item.chit_value)}</Text></View>
                <View style={styles.detailItem}><Text style={styles.detailLabel}>Date and Timing</Text><Text style={styles.detailValue}>{formatDateTime(item.next_auction, item.auction_starttime, true)}</Text></View>
                <View style={styles.detailItem}><Text style={styles.detailLabel}>Chit group</Text><Text style={styles.detailValue}>{item.chit_id || '-'}</Text></View>
            </View>
            <TouchableOpacity 
                style={[styles.participateButton, isAuctionOver && styles.disabledButton]} 
                onPress={handleParticipate}
                disabled={isAuctionOver}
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
    const [refreshing, setRefreshing] = useState(false); // <-- State for pull-to-refresh
    const isFocused = useIsFocused(); // <-- Hook to detect when screen is viewed

    const fetchAuctions = useCallback(async (isRefresh = false) => {
        if (!isRefresh) setLoading(true); // Only show big spinner on initial load
        
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { setLoading(false); return; }

        const { data: approvedRequests, error: requestError } = await supabase.from('scheme_requests').select('scheme_id').eq('subscriber_id', user.id).eq('status', 'APPROVED');
        if (requestError || !approvedRequests || approvedRequests.length === 0) { setLoading(false); return; }

        const schemeIds = approvedRequests.map(req => req.scheme_id);
        const { data, error } = await supabase
            .from('schemes')
            .select(`
                *,
                auction_winners ( id, auction_date )
            `)
            .in('id', schemeIds);

        if (error) { 
            console.error('Error fetching auctions:', error); 
        } else { 
            // Filter the winners to only include the one for the *next* auction date
            const processedData = data.map(scheme => ({
                ...scheme,
                auction_winners: scheme.auction_winners.filter((winner: { auction_date: any; }) => winner.auction_date === scheme.next_auction)
            }));
            setAuctions(processedData || []); 
        }
        
        setLoading(false);
    }, []);

    // --- SOLUTION FOR STALE DATA ---
    useEffect(() => {
        // Fetch data when the screen comes into focus (e.g., navigating back to it)
        if (isFocused) {
            fetchAuctions();
        }
    }, [isFocused, fetchAuctions]); // Re-run when `isFocused` changes

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        fetchAuctions(true).then(() => setRefreshing(false));
    }, [fetchAuctions]);
    // --- END OF SOLUTION ---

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
                    refreshControl={ // <-- Attach pull-to-refresh control
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#0EA5E9" />
                    }
                />
            )}
        </SafeAreaView>
    );
}

// --- UPDATED STYLES TO MATCH NEW REFERENCE IMAGE ---
const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: 'white' },
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 24, paddingBottom: 10 },
    headerIcon: { width: 28, height: 28, tintColor: '#0EA5E9', marginRight: 12 },
    headerTitle: { fontSize: 24, fontWeight: 'bold' },
    card: { backgroundColor: '#0EA5E9', borderRadius: 20, padding: 16, marginBottom: 16, position: 'relative' }, // Removed fixed padding bottom
    cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    cardLogo: { width: 40, height: 40, borderRadius: 20, marginRight: 10 },
    cardTitle: { color: 'white', fontSize: 18, fontWeight: 'bold' },
    auctionCount: { color: '#E0F2FE', marginLeft: 'auto', fontSize: 12 },
    detailsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
    detailItem: { width: '48%', marginBottom: 16 },
    detailLabel: { color: '#E0F2FE', fontSize: 12 },
    detailValue: { color: 'white', fontSize: 16, fontWeight: 'bold' },
    participateButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', borderRadius: 25, paddingHorizontal: 16, paddingVertical: 10, alignSelf: 'center', marginTop: 8 },
    participateIcon: { width: 20, height: 20, marginRight: 8, tintColor: '#1E293B' },
    participateText: { color: '#1E293B', fontWeight: 'bold' },
    emptyText: { textAlign: 'center', marginTop: 50, color: '#64748B' },
    disabledButton: {
        backgroundColor: '#94A3B8', // A grey color to indicate it's disabled
    },
});