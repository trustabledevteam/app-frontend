import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';

type Props = NativeStackScreenProps<RootStackParamList, 'AuctionWinner'>;

const formatCurrency = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(value);

export default function AuctionWinnerScreen({ route, navigation }: Props) {
    const { winningAmount } = route.params;

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.container}>
                <Text style={styles.title}>Congratulations !</Text>
                <Text style={styles.subtitle}>You have won the auction</Text>

                <View style={styles.card}>
                    <Text style={styles.cardTitle}>TKT - 01</Text>
                    <View style={styles.amountRow}>
                        <Text style={styles.amountLabel}>Winning amount</Text>
                        <Text style={styles.amountValue}>{formatCurrency(winningAmount)}</Text>
                    </View>
                </View>

                <TouchableOpacity style={styles.button}>
                    <Text style={styles.buttonText}>Claim the amount</Text>
                </TouchableOpacity>

                <Image 
                    source={require('../../assets/welcome.png')} // Assuming you have a winner illustration
                    style={styles.illustration}
                />
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: '#0EA5E9' },
    container: { flex: 1, padding: 24, alignItems: 'center' },
    title: { fontSize: 32, fontWeight: 'bold', color: 'white', marginTop: 40 },
    subtitle: { fontSize: 16, color: 'white', marginBottom: 24 },
    card: { backgroundColor: 'white', borderRadius: 12, padding: 16, width: '100%', alignItems: 'flex-start', marginBottom: 16 },
    cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#1E293B' },
    amountRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
    amountLabel: { fontSize: 16, color: '#0EA5E9', fontWeight: 'bold', marginRight: 8 },
    amountValue: { fontSize: 16, fontWeight: 'bold', color: '#1E293B' },
    button: { borderWidth: 1, borderColor: 'white', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 },
    buttonText: { color: 'white', fontWeight: '500' },
    illustration: { position: 'absolute', bottom: 0, width: '120%', height: '50%', resizeMode: 'contain' },
});