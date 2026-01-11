import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, FlatList, TextInput, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { supabase } from '../lib/supabase';
import { Session } from '@supabase/supabase-js';

type Props = NativeStackScreenProps<RootStackParamList, 'AuctionRoom'>;

const formatCurrency = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(value);
const formatTime = (totalSeconds: number) => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

const BidItem = ({ item, isMine }: { item: any, isMine: boolean }) => (
    <View style={[styles.bidItem, isMine ? styles.myBid : styles.theirBid]}>
        <Text style={[styles.bidUser, isMine && { color: 'white' }]}>TKT ID - {item.ticket_id || '01'}</Text>
        <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}}>
            <Text style={[styles.bidAmount, isMine && { color: 'white' }]}>{formatCurrency(item.bid_amount)}</Text>
            <Text style={[styles.bidTime, isMine && { color: '#E0F2FE' }]}>{new Date(item.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</Text>
        </View>
    </View>
);

export default function AuctionRoomScreen({ route, navigation }: Props) {
    const { scheme } = route.params;
    
    const [bids, setBids] = useState<any[]>([]);
    const [bidAmount, setBidAmount] = useState('');
    const [highestBid, setHighestBid] = useState<number | null>(null);
    const [currentUser, setCurrentUser] = useState<Session['user'] | null>(null);
    const flatListRef = useRef<FlatList>(null);

    const calculateTimeRemaining = () => {
        const auctionStartTime = new Date(scheme.next_auction);
        const [hours, minutes] = scheme.auction_starttime.split(':');
        auctionStartTime.setHours(Number(hours), Number(minutes), 0, 0);
        const auctionEndTime = new Date(auctionStartTime.getTime() + (scheme.auction_duration || 20) * 60000);
        const now = new Date();
        const diffInSeconds = Math.floor((auctionEndTime.getTime() - now.getTime()) / 1000);
        return diffInSeconds > 0 ? diffInSeconds : 0;
    };
    
    const [timeRemaining, setTimeRemaining] = useState(calculateTimeRemaining());
    
    const minBid = (scheme.discount_min / 100) * scheme.chit_value;
    const maxBid = (scheme.discount_max / 100) * scheme.chit_value;

    const determineWinner = async () => {
        // --- UPDATED WINNER/LOSER LOGIC ---
        const { data: winnerData, error } = await supabase.rpc('finalize_auction', { p_scheme_id: scheme.id });
    
        if (error) { Alert.alert("Error", "Could not determine the winner."); navigation.goBack(); return; }
        if (!winnerData || winnerData.length === 0) { Alert.alert("Auction Ended", "No bids were placed."); navigation.goBack(); return; }
    
        const winner = winnerData[0];

        // Calculate next auction date
        const nextAuctionDate = new Date(scheme.next_auction);
        nextAuctionDate.setMonth(nextAuctionDate.getMonth() + 1);
        const formattedNextDate = nextAuctionDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
    
        if (winner.winner_id === currentUser?.id) {
            navigation.replace('AuctionWinner', { winningAmount: winner.winning_amount });
        } else {
            navigation.replace('AuctionLoser', {
                winnerTicketId: winner.ticket_id,
                winningAmount: winner.winning_amount,
                nextAuctionDate: formattedNextDate
            });
        }
    };
    
    // Countdown Timer
    useEffect(() => {
        if (timeRemaining <= 0) {
            determineWinner();
            return;
        }
        const timerId = setInterval(() => { setTimeRemaining(p => p > 0 ? p - 1 : 0); }, 1000);
        return () => clearInterval(timerId);
    }, [timeRemaining]);

    // --- THIS useEffect WAS MISSING IN YOUR CODE ---
    // Fetch initial data and subscribe to real-time updates
    useEffect(() => {
        const setupAuction = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            setCurrentUser(user);

            const { data, error } = await supabase.from('auction_bids').select('*').eq('scheme_id', scheme.id).order('created_at', { ascending: true });
            if (error) { Alert.alert("Error", "Could not fetch existing bids."); }
            else {
                setBids(data);
                if (data.length > 0) {
                    setHighestBid(Math.max(...data.map(b => b.bid_amount)));
                }
            }
        };

        setupAuction();

        const channel = supabase.channel(`auction:${scheme.id}`)
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'auction_bids', filter: `scheme_id=eq.${scheme.id}` },
                (payload) => {
                    const newBid = payload.new;
                    setBids(currentBids => [...currentBids, newBid]);
                    setHighestBid(currentHighest => Math.max(currentHighest || 0, newBid.bid_amount));
                    
                    // --- REAL-TIME MAX BID CHECK ---
                    if (newBid.bid_amount === maxBid) {
                        setTimeRemaining(1); // Force auction to end on the next tick
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [scheme.id]);
    // --- END OF MISSING CODE ---

    const handlePlaceBid = async () => {
        const amount = parseFloat(bidAmount);
        if (isNaN(amount) || amount <= 0) { Alert.alert("Invalid Bid", "Please enter a valid amount."); return; }
        if (amount < minBid || amount > maxBid) { Alert.alert("Invalid Amount", `Your bid must be between ${formatCurrency(minBid)} and ${formatCurrency(maxBid)}.`); return; }
        if (highestBid && amount <= highestBid) { Alert.alert("Bid Too Low", "Your bid must be higher than the current highest bid."); return; }

        try {
            const { error } = await supabase.from('auction_bids').insert({ /* ... */ });
            if (error) throw error;
            setBidAmount('');
            // NOTE: The real-time check now handles the early finish for all users, not just the bidder.
        } catch (error: any) {
            Alert.alert("Error Placing Bid", error.message);
        }
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                <View style={styles.header}>
                    <Image source={require('../../assets/auction_black.png')} style={styles.headerIcon} />
                    <Text style={styles.headerTitle}>E-auction</Text>
                </View>

                <View style={styles.infoBar}>
                    <Text style={styles.schemeTitle}>{scheme.name} - {formatCurrency(scheme.chit_value)}</Text>
                    <View style={styles.infoGrid}>
                        <InfoItem icon={require('../../assets/Group 3.png')} label="Group number" value={scheme.chit_id || '-'} />
                        <InfoItem icon={require('../../assets/history.png')} label="Time remaining" value={formatTime(timeRemaining)} />
                        <InfoItem icon={require('../../assets/bidding.png')} label="TKT - 1" value={`Current highest bid - ${highestBid ? formatCurrency(highestBid) : 'No bids yet'}`} />
                    </View>
                </View>
                
                <FlatList
                    ref={flatListRef}
                    data={bids}
                    renderItem={({ item }) => <BidItem item={item} isMine={item.subscriber_id === currentUser?.id} />}
                    keyExtractor={(item, index) => item.id || index.toString()}
                    contentContainerStyle={styles.bidsContainer}
                    onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                />

                <View style={styles.footer}>
                    <Text style={styles.footerTitle}>Place your bid amount</Text>
                    <View style={styles.inputContainer}>
                        <TextInput style={styles.input} placeholder="Enter amount" keyboardType="number-pad" value={bidAmount} onChangeText={setBidAmount} />
                        <TouchableOpacity style={styles.bidButton} onPress={handlePlaceBid}>
                            <Image source={require('../../assets/auction_black.png')} style={styles.bidIcon} />
                        </TouchableOpacity>
                    </View>
                    <View style={styles.rangeContainer}>
                        <Text style={styles.rangeText}>Min - {formatCurrency(minBid)}</Text>
                        <Text style={styles.rangeText}>Max - {formatCurrency(maxBid)}</Text>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const InfoItem = ({ icon, label, value }: { icon: any, label: string, value: string }) => ( <View style={styles.infoItem}><Image source={icon} style={styles.infoItemIcon} /><View><Text style={styles.infoItemLabel}>{label}</Text><Text style={styles.infoItemValue}>{value}</Text></View></View> );

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
    header: { flexDirection: 'row', alignItems: 'center', padding: 20 },
    headerIcon: { width: 28, height: 28, tintColor: '#0EA5E9', marginRight: 12 },
    headerTitle: { fontSize: 24, fontWeight: 'bold' },
    infoBar: { backgroundColor: '#0EA5E9', padding: 16 },
    schemeTitle: { color: 'white', textAlign: 'center', fontSize: 18, fontWeight: 'bold', marginBottom: 16 },
    infoGrid: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    infoItem: { flexDirection: 'row', alignItems: 'center' },
    infoItemIcon: { width: 14, height: 14, tintColor: 'white', marginRight: 6 },
    infoItemLabel: { color: '#E0F2FE', fontSize: 12 },
    infoItemValue: { color: 'white', fontSize: 14, fontWeight: 'bold' },
    bidsContainer: { padding: 20 },
    bidItem: { borderRadius: 12, padding: 12, marginBottom: 10, maxWidth: '70%' },
    myBid: { backgroundColor: '#0EA5E9', alignSelf: 'flex-end' },
    theirBid: { backgroundColor: 'white', alignSelf: 'flex-start', borderWidth: 1, borderColor: '#E2E8F0' },
    bidUser: { fontSize: 12, fontWeight: 'bold', color: '#64748B', marginBottom: 4 },
    bidAmount: { fontSize: 16, fontWeight: 'bold', color: '#1E293B' },
    bidTime: { fontSize: 12, color: '#94A3B8' },
    footer: { backgroundColor: '#0EA5E9', padding: 16, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: 30 },
    footerTitle: { color: 'white', marginBottom: 8 },
    inputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', borderRadius: 12 },
    input: { flex: 1, height: 52, paddingHorizontal: 16, fontSize: 16 },
    bidButton: { backgroundColor: '#1E293B', padding: 14, borderRadius: 12, margin: 4 },
    bidIcon: { width: 24, height: 24, tintColor: 'white' },
    rangeContainer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
    rangeText: { color: 'white', fontSize: 12 },
});