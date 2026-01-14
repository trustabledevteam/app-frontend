import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Image,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { supabase } from '../lib/supabase';
import FilterModal, { SchemeFilters } from '../components/FilterModal';
import SchemeDetailScreen from '../components/SchemeDetailScreen';

// Debounce hook for search input (no changes needed)
const useDebounce = (value: string, delay: number) => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);
  return debouncedValue;
};

// Helper function to format currency
const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value);
};

export default function SearchSchemesScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isFilterVisible, setFilterVisible] = useState(false);
  const [filters, setFilters] = useState<SchemeFilters>({ chitValue: '', duration: null });
  // --- NEW STATE TO MANAGE THE SELECTED SCHEME ---
  const [selectedScheme, setSelectedScheme] = useState<any | null>(null);

  // --- NEW STATE TO STORE USER'S SCHEMES ---
  const [userSchemeIds, setUserSchemeIds] = useState<Set<string>>(new Set());

  const navigation = useNavigation<any>();

  const debouncedSearchQuery = useDebounce(searchQuery, 500);

  const fetchSchemes = useCallback(async () => {
    setLoading(true);
    let query = supabase.from('schemes').select('*');

    if (debouncedSearchQuery) { query = query.ilike('name', `%${debouncedSearchQuery}%`); }
    if (filters.chitValue) { query = query.eq('chit_value', Number(filters.chitValue)); }
    if (filters.duration) { query = query.eq('duration_months', filters.duration); }
    
    const { data, error } = await query.limit(20);

    if (error) { console.error('Error fetching schemes:', error); }
    else { setResults(data || []); }
    setLoading(false);
  }, [debouncedSearchQuery, filters]);

  useEffect(() => { fetchSchemes(); }, [fetchSchemes]);

  // --- NEW HOOK TO FETCH USER'S SCHEMES ---
  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      const fetchUserEngagements = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data: enrollments, error: enrollError } = await supabase
          .from('scheme_enrollments')
          .select('scheme_id')
          .eq('subscriber_id', user.id);

        const { data: requests, error: reqError } = await supabase
          .from('scheme_join_requests')
          .select('scheme_id')
          .eq('subscriber_id', user.id)
          .in('status', ['PENDING', 'ACCEPTED']);

        if (enrollError || reqError) {
          console.error('Error fetching user engagements:', enrollError || reqError);
          return;
        }

        const schemeIdSet = new Set<string>();
        enrollments?.forEach((e: any) => schemeIdSet.add(e.scheme_id));
        requests?.forEach((r: any) => schemeIdSet.add(r.scheme_id));

        if (mounted) setUserSchemeIds(schemeIdSet);
      };

      fetchUserEngagements();
      return () => { mounted = false; };
    }, [])
  );

  const handleApplyFilters = (newFilters: SchemeFilters) => {
    setFilters(newFilters);
  };

  // --- UPDATED RENDER ITEM TO SHOW ENGAGEMENT STATE ---
  const renderSchemeItem = ({ item }: { item: any }) => {
    const isEngaged = userSchemeIds.has(item.id);

    return (
      <TouchableOpacity 
        style={[styles.schemeCard, isEngaged && { backgroundColor: '#E2E8F0' }]}
        onPress={() => {
          if (!isEngaged) {
            navigation.navigate('SchemeApplication', { schemeId: item.id });
          }
        }}
        disabled={isEngaged}
      >
        <View style={styles.schemeInfo}>
          <Text style={styles.schemeName}>{item.name}</Text>
          <Text style={styles.schemeValue}>
            {`${formatCurrency(item.chit_value)} - ${item.duration_months} months`}
          </Text>
        </View>
        {isEngaged ? (
          <Text style={{ color: '#475569', fontWeight: 'bold' }}>Joined</Text>
        ) : (
          <Image source={require('../../assets/royal_chit.png')} style={styles.schemeLogo} />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* RENDER THE MODAL HERE */}
      <SchemeDetailScreen 
        visible={selectedScheme !== null} 
        onClose={() => setSelectedScheme(null)} 
        scheme={selectedScheme}
      />

      <FilterModal
        visible={isFilterVisible}
        onClose={() => setFilterVisible(false)}
        onApply={handleApplyFilters}
        initialFilters={filters}
      />
      <View style={styles.searchBarContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by chit name"
          placeholderTextColor="#FFFFFF99"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        <TouchableOpacity style={styles.filterButton} onPress={() => setFilterVisible(true)}>
          <Image source={require('../../assets/filter.png')} style={styles.filterIcon} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 20 }} size="large" color="#3B82F6" />
      ) : (
        <FlatList
          data={results}
          renderItem={renderSchemeItem}
          keyExtractor={(item) => item.id.toString()}
          ListHeaderComponent={<Text style={styles.listTitle}>Schemes</Text>}
          ListEmptyComponent={<Text style={styles.noResultsText}>No schemes found.</Text>}
          contentContainerStyle={styles.listContainer}
        />
      )}
    </View>
  );
}

// Styles remain the same
const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 24, backgroundColor: '#FFFFFF' },
  searchBarContainer: { marginTop: 30, marginHorizontal: 24, flexDirection: 'row', alignItems: 'center', backgroundColor: '#0EA5E9', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4 },
  searchInput: { flex: 1, height: 44, color: 'white', fontSize: 16 },
  filterButton: { padding: 8 },
  filterIcon: { width: 24, height: 24, tintColor: 'white' },
  listContainer: { paddingHorizontal: 24, paddingTop: 20 },
  listTitle: { fontSize: 18, fontWeight: 'bold', color: '#1E293B', marginBottom: 16 },
  noResultsText: { textAlign: 'center', marginTop: 40, color: '#64748B' },
  schemeCard: { backgroundColor: '#F0F9FF', borderRadius: 12, padding: 16, marginBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', shadowColor: '#94A3B8', shadowOffset: { width: 0, height: 2, }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 3, },
  schemeInfo: { flex: 1, marginRight: 12, },
  schemeName: { fontSize: 18, color: '#334155', marginBottom: 4, fontWeight: '500', },
  schemeValue: { fontSize: 16, fontWeight: 'bold', color: '#3B82F6', },
  schemeLogo: { width: 50, height: 50, borderRadius: 30, },
});
