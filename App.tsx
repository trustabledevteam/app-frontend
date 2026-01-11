import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { Session } from '@supabase/supabase-js';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import AuctionRoomScreen from './src/screens/AuctionRoomScreen';
import { supabase } from './src/lib/supabase';
import SignInScreen from './src/screens/SignInScreen';
import SignUpScreen from './src/screens/SignUpScreen';
import HomeScreen from './src/screens/HomeScreen';
import InvestmentDetailScreen from './src/screens/InvestmentDetailScreen'; // <-- 1. IMPORT NEW SCREEN
import AuctionWinnerScreen from './src/screens/AuctionWinnerScreen';
import AuctionLoserScreen from './src/screens/AuctionLoserScreen';

// --- 2. UPDATE THE NAVIGATION STACK DEFINITION ---
export type RootStackParamList = {
  SignIn: undefined;
  SignUp: undefined;
  Home: { session: Session };
  InvestmentDetail: { schemeId: string }; // <-- Add this line, it expects a schemeId
  AuctionRoom: { scheme: any }; 
  AuctionWinner: { winningAmount: number };
  AuctionLoser: { winnerTicketId: string, winningAmount: number, nextAuctionDate: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const SplashScreen = () => (
  <View style={styles.splashContainer}>
    <ActivityIndicator size="large" color="#3B82F6" />
  </View>
);

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'none' }}>
        {session && session.user ? (
          <>
            <Stack.Screen name="Home">
              {(props) => <HomeScreen {...props} session={session} />}
            </Stack.Screen>
            {/* --- 3. ADD THE DETAIL SCREEN TO THE LOGGED-IN STACK --- */}
            <Stack.Screen
              name="InvestmentDetail"
              children={(props) => (
                <InvestmentDetailScreen
                  navigation={props.navigation}
                  route={props.route}
                  // Add any additional props required by InvestmentsScreenProps here
                />
              )}
            />
            <Stack.Screen name="AuctionRoom" component={AuctionRoomScreen} /> 
            <Stack.Screen name="AuctionWinner" component={AuctionWinnerScreen} /> 
            <Stack.Screen name="AuctionLoser" component={AuctionLoserScreen} /> 
          </>
        ) : (
          <>
            <Stack.Screen name="SignIn" component={SignInScreen} />
            <Stack.Screen name="SignUp" component={SignUpScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
  },
});