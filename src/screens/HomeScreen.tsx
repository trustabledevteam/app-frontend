import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import DrawerMenu from '../components/DrawerMenu';
import SearchSchemesScreen from './SearchSchemesScreen';
import ApplicationsScreen from './ApplicationsScreen';
import InvestmentsScreen from './InvestmentsScreen';
import AuctionScreen from './AuctionScreen';

import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { useIsFocused } from '@react-navigation/native';

type ActiveTab = 'Home' | 'investments' | 'Search' | 'Auction' | 'Alerts' | 'Applications';

type HomeScreenProps = NativeStackScreenProps<RootStackParamList, 'Home'> & {
  session: Session;
};

const TabIcon = ({ source, label, isFocused, onPress }: { source: any; label: string; isFocused?: boolean; onPress: () => void; }) => (
  <TouchableOpacity style={styles.tabItem} onPress={onPress}>
    <Image source={source} style={[styles.tabIcon, !isFocused && styles.tabIconInactive]} />
    {isFocused && <Text style={styles.tabLabel}>{label}</Text>}
  </TouchableOpacity>
);

// --- DASHBOARD COMPONENT IS NOW DYNAMIC ---
const Dashboard = ({ username, onOpenDrawer, onNavigateToApplications }: { username: string; onOpenDrawer: () => void; onNavigateToApplications: () => void; }) => {
    
    const [investmentCount, setInvestmentCount] = useState<number | null>(null);
    const isFocused = useIsFocused(); // Hook to re-fetch when tab is focused

    useEffect(() => {
        const fetchInvestmentCount = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            // Fetch the count of approved scheme requests for the current user
            const { count, error } = await supabase
                .from('scheme_join_requests')
                .select('*', { count: 'exact', head: true }) // `head: true` makes it faster
                .eq('subscriber_id', user.id)
                .eq('status', 'ACCEPTED');
            
            if (error) {
                console.error("Error fetching investment count:", error);
            } else {
                setInvestmentCount(count ?? 0);
            }
        };
        
        // Fetch data when the dashboard is visible
        if (isFocused) {
            fetchInvestmentCount();
        }

    }, [isFocused]); // Dependency array includes isFocused

    return (
        <ScrollView contentContainerStyle={styles.container}>
            <View style={styles.header}>
                <View>
                    <Text style={styles.greeting}>Hello {username},</Text>
                    <Text style={styles.subGreeting}>what's up ! How was your day</Text>
                </View>
                <View style={{flexDirection: 'row'}}>
                    <TouchableOpacity onPress={onNavigateToApplications}>
                        <Image source={require('../../assets/check-box.png')} style={styles.iconRequests} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={onOpenDrawer}>
                        <Image source={require('../../assets/hamburger.png')} style={styles.icon} />
                    </TouchableOpacity>
                </View>
            </View>

            {/* --- THIS IS THE DYNAMIC CARD --- */}
            <View style={styles.investedCard}>
                <View style={styles.investedTextContainer}>
                    <Text style={styles.investedTitle}>No of chit funds invested in</Text>
                    {investmentCount === null ? (
                        <ActivityIndicator color="white" style={{alignSelf: 'flex-start', marginTop: 10}}/>
                    ) : (
                        <Text style={styles.investedAmount}>{investmentCount.toString().padStart(2, '0')}</Text>
                    )}
                </View>
                <Image source={require('../../assets/chit_invested.png')} style={styles.investedImage} />
            </View>
            {/* --- END DYNAMIC CARD --- */}

            <View style={styles.dotsContainer}><View style={[styles.dot, styles.dotActive]} /><View style={styles.dot} /></View>
            <View style={styles.content}><View style={styles.remainderCard}><Text style={styles.remainderTitle}>Remainder</Text><TouchableOpacity style={styles.remainderButton}><Text style={styles.remainderButtonText}>Withdraw auction prize</Text><Image source={require('../../assets/arrow.png')} style={styles.arrowIcon} /></TouchableOpacity><TouchableOpacity style={styles.remainderButton}><Text style={styles.remainderButtonText}>Pay your monthly due</Text><Image source={require('../../assets/arrow.png')} style={styles.arrowIcon} /></TouchableOpacity></View><View style={styles.statsColumn}><View style={[styles.statCard, styles.earningsCard]}><Text style={styles.statTitle}>Total Earnings</Text><Text style={styles.statValue}>₹25000</Text></View><View style={[styles.statCard, styles.dueCard]}><Text style={styles.statTitle}>Total pay due</Text><Text style={styles.statValue}>₹0</Text></View></View></View>
        </ScrollView>
    );
};
// --- END OF DASHBOARD COMPONENT UPDATE ---


export default function HomeScreen({ session, navigation }: HomeScreenProps) {
  // ... (The rest of the HomeScreen component is unchanged)
  const [isDrawerVisible, setDrawerVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('Home');
  const username = session.user?.user_metadata?.username || 'Subscriber';
  const isHomeScreenFocused = useIsFocused();

  async function handleSignOut() {
    const { error } = await supabase.auth.signOut();
    if (error) { Alert.alert('Error signing out', error.message); }
  }
  
  const renderContent = () => {
      switch (activeTab) {
          case 'Home':
            return <Dashboard username={username} onOpenDrawer={() => setDrawerVisible(true)} onNavigateToApplications={() => setActiveTab('Applications')} />;
          case 'Search':
            return <SearchSchemesScreen />;
          case 'Applications':
            return <ApplicationsScreen />;
          case 'investments':
            return <InvestmentsScreen 
                        navigation={navigation} 
                        onOpenDrawer={() => setDrawerVisible(true)} 
                        onNavigateToApplications={() => setActiveTab('Applications')} 
                    />;
          case 'Auction':
            return <AuctionScreen />;
          case 'Alerts':
            return <View style={styles.placeholder}><Text>Content for {activeTab}</Text></View>;
          default:
            return <Dashboard username={username} onOpenDrawer={() => setDrawerVisible(true)} onNavigateToApplications={() => setActiveTab('Applications')} />;
      }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <DrawerMenu visible={isDrawerVisible} onClose={() => setDrawerVisible(false)} onLogout={handleSignOut} />
      {renderContent()}
      {isHomeScreenFocused && (
        <View style={styles.tabBarContainer}>
          <View style={styles.tabBar}>
              <TabIcon source={require('../../assets/home_black.png')} label="Home" isFocused={activeTab === 'Home'} onPress={() => setActiveTab('Home')} />
              <TabIcon source={require('../../assets/fund_black.png')} label="investments" isFocused={activeTab === 'investments'} onPress={() => setActiveTab('investments')} />
              <TouchableOpacity style={styles.plusButton} onPress={() => setActiveTab('Search')}>
                  <Image source={require('../../assets/newchit_black.png')} style={[styles.plusIconImage, activeTab === 'Search' && styles.plusIconActive]} />
              </TouchableOpacity>
              <TabIcon source={require('../../assets/auction_black.png')} label="Auction" isFocused={activeTab === 'Auction'} onPress={() => setActiveTab('Auction')} />
              <TabIcon source={require('../../assets/notification_black.png')} label="Alerts" isFocused={activeTab === 'Alerts'} onPress={() => setActiveTab('Alerts')} />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

// ... (Styles are unchanged)
const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: '#FFFFFF' }, container: { padding: 24, paddingBottom: 120, backgroundColor: '#F8FAFC'}, header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }, greeting: { paddingTop: 24, fontSize: 24, fontWeight: 'bold', color: '#1E293B' }, subGreeting: { fontSize: 16, color: '#64748B' }, iconRequests: { top:10, width: 24, height: 24, tintColor: '#334155', marginRight: 16}, icon: { top: 10, width: 20, height: 20, tintColor: '#334155'}, investedCard: { flexDirection: 'row', backgroundColor: '#0EA5E9', borderRadius: 20, paddingHorizontal: 24, paddingVertical: 20, alignItems: 'center', justifyContent: 'space-between' }, investedTextContainer: { flex: 1 }, investedTitle: { color: 'white', fontSize: 18, fontWeight: '600' }, investedAmount: { color: 'white', fontSize: 52, fontWeight: 'bold' }, investedImage: { width: 100, height: 100, resizeMode: 'contain' }, dotsContainer: { flexDirection: 'row', justifyContent: 'center', marginVertical: 16 }, dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#E2E8F0', marginHorizontal: 5 }, dotActive: { backgroundColor: '#22D3EE' }, content: { flexDirection: 'row', gap: 20 }, remainderCard: { flex: 2, backgroundColor: '#0EA5E9', borderRadius: 20, padding: 20 }, remainderTitle: { color: 'white', fontSize: 18, fontWeight: 'bold', marginBottom: 16 }, remainderButton: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'white', borderRadius: 12, paddingVertical: 16, paddingHorizontal: 12, marginBottom: 12 }, remainderButtonText: { color: '#334155', fontWeight: '500', fontSize: 12 }, arrowIcon: { left: 5, width: 16, height: 16 }, statsColumn: { flex: 1.5, gap: 20 }, statCard: { flex: 1, borderRadius: 20, padding: 20, justifyContent: 'center' }, earningsCard: { backgroundColor: '#22C55E' }, dueCard: { backgroundColor: '#3B82F6' }, statTitle: { color: 'white', fontSize: 12, fontWeight: 'bold' }, statValue: { color: 'white', fontSize: 18, fontWeight: 'bold' }, tabBarContainer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'transparent', paddingHorizontal: 24, paddingBottom: 24, paddingTop: 12, }, tabBar: { flexDirection: 'row', height: 75, backgroundColor: 'white', borderRadius: 25, justifyContent: 'space-evenly', alignItems: 'center', shadowColor: '#94A3B8', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 10, elevation: 8 }, tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center' }, tabIcon: { width: 28, height: 28, tintColor: '#0EA5E9' }, tabIconInactive: { tintColor: '#94A3B8' }, tabLabel: { fontSize: 12, color: '#0EA5E9', fontWeight: '600', marginTop: 4 }, plusButton: { width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', marginHorizontal: 8 }, plusIconImage: { width: 28, height: 28, tintColor: '#94A3B8' }, plusIconActive: { tintColor: '#0EA5E9'}, placeholder: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8FAFC'},
});