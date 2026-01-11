import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';

type Props = NativeStackScreenProps<RootStackParamList, 'AuctionLoser'>;

const formatCurrency = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(value);

export default function AuctionLoserScreen({ route, navigation }: Props) {
    const { winnerTicketId, winningAmount, nextAuctionDate } = route.params;

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.container}>
                <Text style={styles.title}>Something big awaits !</Text>
                <Text style={styles.subtitle}>Winner of this auction</Text>

                <View style={styles.card}>
                    <Text style={styles.cardTitle}>TKT - {winnerTicketId}</Text>
                    <View style={styles.amountRow}>
                        <Text style={styles.amountLabel}>Winning amount</Text>
                        <Text style={styles.amountValue}>{formatCurrency(winningAmount)}</Text>
                    </View>
                </View>

                <Text style={styles.nextAuctionText}>Next auction on {nextAuctionDate}</Text>

                <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                    <Text style={styles.backButtonText}>Back to Auctions</Text>
                </TouchableOpacity>

                <Image 
                    source={require('../../assets/high_five.png')} // Assuming you have a team illustration
                    style={styles.illustration}
                />
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: '#0EA5E9' },
    container: { flex: 1, padding: 24, alignItems: 'center' },
    title: { fontSize: 32, fontWeight: 'bold', color: 'white', marginTop: 40, textAlign: 'center' },
    subtitle: { fontSize: 16, color: 'white', marginBottom: 24 },
    card: { backgroundColor: 'white', borderRadius: 12, padding: 16, width: '100%', alignItems: 'flex-start', marginBottom: 16 },
    cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#1E293B' },
    amountRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
    amountLabel: { fontSize: 16, color: '#0EA5E9', fontWeight: 'bold', marginRight: 8 },
    amountValue: { fontSize: 16, fontWeight: 'bold', color: '#1E293B' },
    nextAuctionText: { color: 'white', fontSize: 14, fontWeight: '500', marginBottom: 32 },
    backButton: { borderWidth: 1, borderColor: 'white', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 },
    backButtonText: { color: 'white', fontWeight: '500' },
    illustration: { position: 'absolute', bottom: 0, width: '100%', height: '50%', resizeMode: 'contain' },
});