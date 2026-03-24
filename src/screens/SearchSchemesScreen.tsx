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
import { apiClient } from '../lib/apiClient';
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
    try {
      const params = new URLSearchParams();
      if (debouncedSearchQuery) params.append('search', debouncedSearchQuery);
      if (filters.chitValue) params.append('chitValue', filters.chitValue);
      if (filters.duration) params.append('duration', filters.duration.toString());

      const queryString = params.toString();
      const data = await apiClient.get(`/api/schemes${queryString ? '?' + queryString : ''}`);
      setResults(Array.isArray(data) ? data : data.schemes || data.data || []);
    } catch (error) {
      console.error('Error fetching schemes:', error);
    }
    setLoading(false);
  }, [debouncedSearchQuery, filters]);

  useEffect(() => { fetchSchemes(); }, [fetchSchemes]);

  // --- NEW HOOK TO FETCH USER'S SCHEMES ---
  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      const fetchUserEngagements = async () => {
        try {
          const userData = await apiClient.get('/api/auth/user');
          if (!userData || !userData.user) return;
          const userId = userData.user.id;

          const [enrollments, requests] = await Promise.all([
            apiClient.get(`/api/enrollments?subscriberId=${userId}`),
            apiClient.get(`/api/join-requests/my?subscriberId=${userId}`),
          ]);

          const schemeIdSet = new Set<string>();
          const enrollmentList = Array.isArray(enrollments) ? enrollments : enrollments.data || [];
          const requestList = Array.isArray(requests) ? requests : requests.data || [];

          enrollmentList.forEach((e: any) => schemeIdSet.add(e.scheme_id));
          requestList.filter((r: any) => r.status === 'PENDING' || r.status === 'ACCEPTED')
            .forEach((r: any) => schemeIdSet.add(r.scheme_id));

          if (mounted) setUserSchemeIds(schemeIdSet);
        } catch (error) {
          console.error('Error fetching user engagements:', error);
        }
      };

      fetchUserEngagements();
      return () => { mounted = false; };
    }, [])
  );

  const handleApplyFilters = (newFilters: SchemeFilters) => {
    setFilters(newFilters);
  };

  // --- UPDATED RENDER ITEM TO BE PRESSABLE ---
  const renderSchemeItem = ({ item }: { item: any }) => (
    <TouchableOpacity style={styles.schemeCard} onPress={() => setSelectedScheme(item)}>
      <View style={styles.schemeInfo}>
        <Text style={styles.schemeName}>{item.name}</Text>
        <Text style={styles.schemeValue}>
          {`${formatCurrency(item.chit_value)} - ${item.duration_months} months`}
        </Text>
      </View>
      <Image source={require('../../assets/royal_chit.png')} style={styles.schemeLogo} />
    </TouchableOpacity>
  );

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