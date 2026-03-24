import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, FlatList, TextInput, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { apiClient } from '../lib/apiClient';
import { io as socketIO } from 'socket.io-client';
import { API_BASE } from '../lib/apiClient';

type Props = NativeStackScreenProps<RootStackParamList, 'AuctionRoom'>;

const formatCurrency = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(value);
const formatTime = (totalSeconds: number) => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

const BidItem = ({ item, isMine }: { item: any, isMine: boolean }) => (
    <View style={[styles.bidItem, isMine ? styles.myBid : styles.theirBid]}>
        <Text style={[styles.bidUser, isMine && { color: 'white' }]}>TKT ID - {item.enrollment?.ticket_number || '...'}</Text>
        <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}}>
            <Text style={[styles.bidAmount, isMine && { color: 'white' }]}>{formatCurrency(item.amount)}</Text>
            <Text style={[styles.bidTime, isMine && { color: '#E0F2FE' }]}>{new Date(item.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</Text>
        </View>
    </View>
);

export default function AuctionRoomScreen({ route, navigation }: Props) {
    const { auction } = route.params;
    const scheme = auction.schemes || auction.scheme;

    const [bids, setBids] = useState<any[]>([]);
    const [bidAmount, setBidAmount] = useState('');
    const [highestBid, setHighestBid] = useState<number | null>(null);
    const [currentUser, setCurrentUser] = useState<any | null>(null);
    const [myEnrollment, setMyEnrollment] = useState<any>(null);
    const [highestBidder, setHighestBidder] = useState<any | null>(null);
    const flatListRef = useRef<FlatList>(null);

    const calculateTimeRemaining = () => {
        const auctionStartTime = new Date(auction.auction_date);
        const auctionEndTime = new Date(auctionStartTime.getTime() + (scheme.auction_duration || 20) * 60000);
        const now = new Date();
        const diffInSeconds = Math.floor((auctionEndTime.getTime() - now.getTime()) / 1000);
        return diffInSeconds > 0 ? diffInSeconds : 0;
    };

    const [timeRemaining, setTimeRemaining] = useState(calculateTimeRemaining());

    const minBid = (scheme.discount_min / 100) * scheme.chit_value;
    const maxBid = (scheme.discount_max / 100) * scheme.chit_value;

    // --- THIS IS THE CORRECTED WINNER DETERMINATION LOGIC ---
    const determineWinner = () => {
        // Stop the timer interval to prevent multiple triggers
        if (timerIdRef.current) clearInterval(timerIdRef.current);

        if (!highestBidder) {
            Alert.alert("Auction Ended", "No bids were placed.", [{ text: 'OK', onPress: () => navigation.goBack() }]);
            return;
        }

        // Calculate the next auction date for the loser screen
        const nextAuctionDate = new Date(auction.auction_date);
        nextAuctionDate.setMonth(nextAuctionDate.getMonth() + 1);
        const formattedNextDate = nextAuctionDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });

        if (highestBidder.enrollment?.subscriber_id === currentUser?.id) {
            navigation.replace('AuctionWinner', { winningAmount: highestBidder.amount });
        } else {
            navigation.replace('AuctionLoser', {
                winnerTicketId: highestBidder.enrollment?.ticket_number,
                winningAmount: highestBidder.amount,
                nextAuctionDate: formattedNextDate
            });
        }
    };

    const timerIdRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        if (timeRemaining <= 0) {
            determineWinner();
            return;
        }
        timerIdRef.current = setInterval(() => { setTimeRemaining(p => p > 0 ? p - 1 : 0); }, 1000);
        return () => {
            if (timerIdRef.current) clearInterval(timerIdRef.current);
        };
    }, [timeRemaining]);
    // --- END OF CORRECTION ---

    useEffect(() => {
        const setupAuction = async () => {
            try {
                const userData = await apiClient.get('/api/auth/user');
                if (!userData || !userData.user) return;
                setCurrentUser(userData.user);

                // 1. Fetch this user's enrollment record for this scheme
                const enrollmentData = await apiClient.get(`/api/enrollments?schemeId=${scheme.id}&subscriberId=${userData.user.id}`);
                const enrollmentRecord = Array.isArray(enrollmentData) ? enrollmentData[0] : enrollmentData.data ? enrollmentData.data[0] : enrollmentData;

                if (!enrollmentRecord) {
                    Alert.alert("Enrollment Error", "Could not verify your enrollment for this auction.");
                    navigation.goBack();
                    return;
                }
                setMyEnrollment(enrollmentRecord);

                // 2. Fetch existing bids for this specific auction
                const bidsData = await apiClient.get(`/api/bids?auctionId=${auction.id}`);
                const bidsList = Array.isArray(bidsData) ? bidsData : bidsData.data || [];

                setBids(bidsList);
                if (bidsList.length > 0) {
                    const maxBidAmount = Math.max(...bidsList.map((b: any) => b.amount));
                    setHighestBid(maxBidAmount);
                    setHighestBidder(bidsList.find((b: any) => b.amount === maxBidAmount));
                }
            } catch (error: any) {
                Alert.alert("Error", error.message || "Could not set up auction room.");
            }
        };

        setupAuction();

        // 3. Subscribe to real-time bids via Socket.io
        const socket = socketIO(API_BASE);
        socket.emit('join_auction', auction.id);

        socket.on('new_bid', (newBid: any) => {
            setBids(currentBids => [...currentBids, newBid]);
            setHighestBid(currentHighest => {
                const newHighest = Math.max(currentHighest || 0, newBid.amount);
                if (newHighest === newBid.amount) {
                    setHighestBidder(newBid);
                }
                return newHighest;
            });

            if (newBid.amount === maxBid) {
                setTimeRemaining(1);
            }
        });

        return () => { socket.disconnect(); };
    }, [auction.id, scheme.id]);

    const handlePlaceBid = async () => {
        const amount = parseFloat(bidAmount);
        if (!myEnrollment) { Alert.alert("Error", "Your enrollment could not be found."); return; }
        if (isNaN(amount) || amount <= 0) { Alert.alert("Invalid Bid", "Please enter a valid amount."); return; }
        if (amount < minBid || amount > maxBid) { Alert.alert("Invalid Amount", `Your bid must be between ${formatCurrency(minBid)} and ${formatCurrency(maxBid)}.`); return; }
        if (highestBid && amount <= highestBid) { Alert.alert("Bid Too Low", "Your bid must be higher than the current highest bid."); return; }

        try {
            await apiClient.post('/api/bids', {
                auction_id: auction.id,
                enrollment_id: myEnrollment.id,
                amount: amount,
                bid_type: 'ONLINE'
            });
            setBidAmount('');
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
                        <InfoItem icon={require('../../assets/bidding.png')} label={`TKT - ${highestBidder?.enrollment?.ticket_number || '-'}`} value={`Current highest bid - ${highestBid ? formatCurrency(highestBid) : 'No bids yet'}`}/>
                    </View>
                </View>

                <FlatList
                    ref={flatListRef}
                    data={bids}
                    renderItem={({ item }) => <BidItem item={item} isMine={item.enrollment?.subscriber_id === currentUser?.id} />}
                    keyExtractor={(item) => item.id}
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