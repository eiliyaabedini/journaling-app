/**
 * Backend Initialization Provider
 * Initializes Supabase cloud backend before rendering the app
 */

import React, { createContext, useContext, useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet, Text } from 'react-native';
import { initSupabase, getSupabase } from '../lib/supabase';
import { initDatabase } from '../lib/database';
import { Colors, Fonts } from '../constants/theme';

interface AuthContextType {
  isInitialized: boolean;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  isInitialized: false,
  isLoading: true,
});

export const useAuth = () => useContext(AuthContext);

/**
 * Main provider that wraps the app and handles initialization
 */
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    const initialize = async () => {
      try {
        console.log('Initializing cloud backend...');

        // Initialize Supabase storage and database
        await initSupabase();
        await initDatabase();

        setIsInitialized(true);
        console.log('Cloud backend initialized successfully');
      } catch (error) {
        console.error('Error initializing backend:', error);
        setInitError(error instanceof Error ? error.message : 'Unknown error');
        // Still mark as initialized to allow app to function
        setIsInitialized(true);
      }
    };

    initialize();
  }, []);

  const contextValue: AuthContextType = {
    isInitialized,
    isLoading: !isInitialized,
  };

  // Show editorial loading screen while initializing
  if (!isInitialized) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingTitle}>Journal</Text>
        <ActivityIndicator
          size="large"
          color={Colors.brown}
          style={styles.loadingSpinner}
        />
        <Text style={styles.loadingText}>Preparing your stories...</Text>
      </View>
    );
  }

  // Show error warning if initialization had issues
  if (initError) {
    console.warn('Backend initialization warning:', initError);
  }

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.cream,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  loadingTitle: {
    fontFamily: Fonts.serif,
    fontSize: 48,
    color: Colors.brown,
    marginBottom: 40,
    letterSpacing: 2,
  },
  loadingSpinner: {
    marginBottom: 24,
  },
  loadingText: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: Colors.gray,
    textAlign: 'center',
    letterSpacing: 1,
  },
  errorContainer: {
    flex: 1,
    backgroundColor: Colors.cream,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  errorText: {
    fontFamily: Fonts.sans,
    fontSize: 16,
    color: Colors.gray,
    textAlign: 'center',
  },
});
