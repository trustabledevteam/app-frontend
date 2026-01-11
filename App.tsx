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
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileComplete, setProfileComplete] = useState(false);

  const handleProfileComplete = () => {
    setProfileComplete(true);
  };
  
  // --- THIS IS THE CORRECTED useEffect LOGIC ---
  useEffect(() => {
    // This function checks the profile completeness for a given session.
    const checkProfile = async (currentSession: Session) => {
      const { data: profile } = await supabase
        .from('app_subscribers')
        .select('full_name, phone')
        .eq('id', currentSession.user.id)
        .single();
      
      if (profile && profile.full_name && profile.phone) {
        setProfileComplete(true);
      } else {
        setProfileComplete(false);
      }
    };

    // 1. Initial check when the app loads
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) {
        checkProfile(session); // Check profile if a session exists
      }
      setLoading(false);
    });

    // 2. Listen for auth changes (login/logout)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        // When a user logs IN, re-check their profile completeness.
        setLoading(true); // Show a brief loading indicator
        checkProfile(session).finally(() => setLoading(false));
      } else {
        // When a user logs OUT, reset the state.
        setProfileComplete(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);
  // --- END OF CORRECTION ---

  if (loading) {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'none' }}>
        {session && session.user ? (
            profileComplete ? (
                // USER IS LOGGED IN AND PROFILE IS COMPLETE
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
                // USER IS LOGGED IN BUT PROFILE IS INCOMPLETE
                // --- CORRECTED RENDER PROP SYNTAX ---
                <Stack.Screen name="ProfileSetup">
                    {() => <ProfileSetupScreen onComplete={handleProfileComplete} />}
                </Stack.Screen>
            )
        ) : (
          // USER IS NOT LOGGED IN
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