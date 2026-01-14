import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { Session } from '@supabase/supabase-js';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { supabase } from './src/lib/supabase';
import SignInScreen from './src/screens/SignInScreen';
import SignUpScreen from './src/screens/SignUpScreen';
import HomeScreen from './src/screens/HomeScreen';
import InvestmentDetailScreen from './src/screens/InvestmentDetailScreen';
import AuctionRoomScreen from './src/screens/AuctionRoomScreen';
import AuctionWinnerScreen from './src/screens/AuctionWinnerScreen';
import AuctionLoserScreen from './src/screens/AuctionLoserScreen';
import ProfileSetupScreen from './src/screens/ProfileSetupScreen';
import SchemeApplicationScreen from './src/screens/SchemeApplicationScreen';

export type RootStackParamList = {
  SignIn: undefined;
  SignUp: undefined;
  Home: { session: Session };
  ProfileSetup: undefined; 
  InvestmentDetail: { schemeId: string };
  AuctionRoom: { scheme: any }; 
  AuctionWinner: { winningAmount: number };
  AuctionLoser: { winnerTicketId: string, winningAmount: number, nextAuctionDate: string };
  SchemeApplication: { schemeId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const SplashScreen = () => (
  <View style={styles.splashContainer}>
    <ActivityIndicator size="large" color="#3B82F6" />
  </View>
);

export default function App() {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profileComplete, setProfileComplete] = useState(false);

  const handleProfileComplete = () => {
    setProfileComplete(true);
  };
  
  useEffect(() => {
    // --- THIS IS THE FINAL AND MOST ROBUST LOGIC ---

    const initializeSession = async () => {
        // 1. Manually refresh the session. This forces a network call.
        // If the stored token is invalid (e.g., server was restarted),
        // it will return { data: { session: null } }.
        const { data: { session: refreshedSession }, error } = await supabase.auth.refreshSession();

        // 2. Check the profile ONLY IF the refreshed session is valid.
        if (refreshedSession) {
            setSession(refreshedSession);
            const { data: profile } = await supabase
                .from('app_subscribers')
                .select('full_name, phone')
                .eq('id', refreshedSession.user.id)
                .single();
            
            setProfileComplete(!!(profile && profile.full_name && profile.phone));
        } else {
            // If refresh fails or returns null, clear everything.
            setSession(null);
            setProfileComplete(false);
        }

        setLoading(false);
    };

    // Run the robust initialization on first app load.
    initializeSession();

    // The onAuthStateChange listener is still important for real-time
    // events like signing in or signing out AFTER the app has loaded.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        // When auth state changes, we can trust the session object it provides.
        // Re-run the profile check with the new session.
        if (session) {
            setSession(session);
            const checkProfile = async () => {
                const { data: profile } = await supabase
                    .from('app_subscribers')
                    .select('full_name, phone')
                    .eq('id', session.user.id)
                    .single();
                setProfileComplete(!!(profile && profile.full_name && profile.phone));
            };
            checkProfile();
        } else {
            setSession(null);
            setProfileComplete(false);
        }
    });

    return () => subscription.unsubscribe();
  }, []);
  // --- END OF FINAL LOGIC ---

  if (loading) {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'none' }}>
        {session && session.user ? (
            profileComplete ? (
                // STATE 1: Logged In & Profile Complete -> Show Main App
                <>
                    <Stack.Screen name="Home">
                      {(props) => <HomeScreen {...props} session={session} />}
                    </Stack.Screen>
                    <Stack.Screen name="InvestmentDetail" component={InvestmentDetailScreen}/>
                    <Stack.Screen name="SchemeApplication" component={SchemeApplicationScreen} />
                    <Stack.Screen name="AuctionRoom" component={AuctionRoomScreen} /> 
                    <Stack.Screen name="AuctionWinner" component={AuctionWinnerScreen} /> 
                    <Stack.Screen name="AuctionLoser" component={AuctionLoserScreen} /> 
                </>
            ) : (
                // STATE 2: Logged In & Profile Incomplete -> Force Profile Setup
                <Stack.Screen name="ProfileSetup">
                    {() => <ProfileSetupScreen onComplete={handleProfileComplete} />}
                </Stack.Screen>
            )
        ) : (
          // STATE 3: Not Logged In -> Show Auth Flow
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