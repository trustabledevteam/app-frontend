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
import { supabase } from '../lib/supabase';
import FilterModal, { SchemeFilters } from '../components/FilterModal';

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

  const debouncedSearchQuery = useDebounce(searchQuery, 500);

  const fetchSchemes = useCallback(async () => {
    setLoading(true);
    let query = supabase.from('schemes').select('*');

    if (debouncedSearchQuery) {
      query = query.ilike('name', `%${debouncedSearchQuery}%`);
    }
    if (filters.chitValue) {
      query = query.eq('chit_value', Number(filters.chitValue));
    }
    if (filters.duration) {
      query = query.eq('duration', filters.duration);
    }
    
    const { data, error } = await query.limit(20);

    if (error) {
      console.error('Error fetching schemes:', error);
    } else {
      setResults(data || []);
    }
    setLoading(false);
  }, [debouncedSearchQuery, filters]);

  useEffect(() => {
    fetchSchemes();
  }, [fetchSchemes]);

  const handleApplyFilters = (newFilters: SchemeFilters) => {
    setFilters(newFilters);
  };

  // --- THIS IS THE UPDATED RENDERING LOGIC ---
  const renderSchemeItem = ({ item }: { item: any }) => (
    <TouchableOpacity style={styles.schemeCard}>
      {/* Left side with text info */}
      <View style={styles.schemeInfo}>
        <Text style={styles.schemeName}>{item.name}</Text>
        <Text style={styles.schemeValue}>
          {`${formatCurrency(item.chit_value)} - ${item.duration} months`}
        </Text>
      </View>

      {/* Right side with logo */}
      <Image
        // Using a placeholder icon, you can make this dynamic later
        source={require('../../assets/royal_chit.png')}
        style={styles.schemeLogo}
      />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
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

// --- ALL STYLES HAVE BEEN UPDATED AND CLEANED UP ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 24,
    backgroundColor: '#FFFFFF',
  },
  searchBarContainer: {
    marginTop: 30,
    marginHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0EA5E9',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  searchInput: {
    flex: 1,
    height: 44,
    color: 'white',
    fontSize: 16,
  },
  filterButton: {
    padding: 8,
  },
  filterIcon: {
    width: 24,
    height: 24,
    tintColor: 'white',
  },
  listContainer: {
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E293B',
    marginBottom: 16,
  },
  noResultsText: {
    textAlign: 'center',
    marginTop: 40,
    color: '#64748B',
  },
  // New styles for the scheme card
  schemeCard: {
    backgroundColor: '#F0F9FF', // Light blue background
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    // Adding a subtle shadow for depth
    shadowColor: '#94A3B8',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  schemeInfo: {
    flex: 1, // Allows text to wrap if needed
    marginRight: 12,
  },
  schemeName: {
    fontSize: 16,
    color: '#334155',
    marginBottom: 4,
    fontWeight: '500',
  },
  schemeValue: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#3B82F6',
  },
  schemeLogo: {
    width: 60,
    height: 60,
    borderRadius: 30, // Make it a circle
  },
});