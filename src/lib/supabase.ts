import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Replace the old process.env lines with these:
const supabaseUrl = 'https://vjrxtdjbtbjoguuhguee.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZqcnh0ZGpidGJqb2d1dWhndWVlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc3ODMyOTYsImV4cCI6MjA4MzM1OTI5Nn0.GsN1ThNEvJB_3Rxhzq6CfxAJrtBhPZgh3EImmJJwYuA';


let supabaseClient: SupabaseClient | any;

if (!supabaseUrl || !supabaseAnonKey) {
  // In development, avoid throwing at module import time so hot-reloads
  // won't crash the app. Provide a degraded client returning harmless
  // defaults. Configure real env vars for full functionality.
  // eslint-disable-next-line no-console
  console.warn('Supabase URL or Anon Key is missing in environment — running in degraded mode.');

  const noopAsync = async () => ({ data: null, error: null, status: 200 });

  const dummyFrom = () => ({
    select: noopAsync,
    insert: noopAsync,
    update: noopAsync,
    upsert: noopAsync,
    delete: noopAsync,
    maybeSingle: async () => ({ data: null, error: null }),
    single: async () => ({ data: null, error: null }),
    order: () => ({ select: noopAsync }),
  });

  const dummy = {
    auth: {
      getSession: async () => ({ data: { session: null } }),
      getUser: async () => ({ data: { user: null } }),
      onAuthStateChange: (_callback: any) => ({ data: { subscription: { unsubscribe: () => {} } } }),
      signOut: async () => ({ error: null }),
      signInWithPassword: async () => ({ error: { message: 'Auth not configured' } }),
      signUp: async () => ({ error: { message: 'Auth not configured' } }),
    },
    from: dummyFrom,
    storage: { from: () => ({ upload: noopAsync }) },
    channel: () => ({ on: () => ({ subscribe: () => {} }) }),
    removeChannel: () => {},
    rpc: async () => ({ data: null, error: null }),
  } as any;

  supabaseClient = dummy;
} else {
  supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
}

export const supabase = supabaseClient as SupabaseClient;
