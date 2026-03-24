import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { apiClient } from './src/lib/apiClient';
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
  Home: { session: any };
  ProfileSetup: undefined;
  InvestmentDetail: { schemeId: string };
  AuctionRoom: { scheme: any, auction:any };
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
  const [session, setSession] = useState<any | null>(null);
  const [profileComplete, setProfileComplete] = useState(false);

  const handleProfileComplete = () => {
    setProfileComplete(true);
  };

  useEffect(() => {
    const initializeSession = async () => {
        try {
            const token = await apiClient.getStoredToken();

            if (token) {
                // Verify the token by fetching the current user session
                const userData = await apiClient.get('/api/auth/user');

                if (userData && userData.user) {
                    setSession({ user: userData.user });

                    // Check if profile is complete
                    const profile = await apiClient.get(`/api/profiles/${userData.user.id}`);
                    setProfileComplete(!!(profile && profile.full_name && profile.phone));
                } else {
                    // Token is invalid, clear it
                    await apiClient.clearTokens();
                    setSession(null);
                    setProfileComplete(false);
                }
            } else {
                setSession(null);
                setProfileComplete(false);
            }
        } catch (error) {
            // Token verification failed, clear tokens
            await apiClient.clearTokens();
            setSession(null);
            setProfileComplete(false);
        }

        setLoading(false);
    };

    initializeSession();
  }, []);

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