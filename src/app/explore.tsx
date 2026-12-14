import axios from 'axios';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

type ApiBook = { key: string; title: string; author_name?: string[]; first_publish_year?: number };
type OpenLibraryResponse = { docs?: ApiBook[] };

export default function Explore() {
  const [books, setBooks] = useState<ApiBook[]>([]);
  const [query, setQuery] = useState('fiction');
  const [submittedQuery, setSubmittedQuery] = useState('fiction');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchBooks = useCallback(async (searchTerm: string) => {
    setLoading(true); setError('');
    try {
      const response = await axios.get<OpenLibraryResponse>('https://openlibrary.org/search.json', {
        params: { q: searchTerm, limit: 20, fields: 'key,title,author_name,first_publish_year' },
        timeout: 15000,
      });
      setBooks(response.data.docs ?? []);
    } catch {
      setError('Unable to load books. Check your internet connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchBooks(submittedQuery); }, [fetchBooks, submittedQuery]);

  const search = () => {
    const clean = query.trim();
    if (clean) setSubmittedQuery(clean);
  };

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={books}
        keyExtractor={(item) => item.key}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={<>
          <ThemedText type="subtitle" style={styles.header}>Explore</ThemedText>
          <ThemedText style={styles.subtitle}>Discover books from the Open Library public API</ThemedText>
          <View style={styles.searchRow}>
            <TextInput value={query} onChangeText={setQuery} onSubmitEditing={search} placeholder="Search books or authors" placeholderTextColor="#888" style={styles.searchInput} returnKeyType="search" />
            <Pressable onPress={search} style={styles.searchButton}><ThemedText style={styles.searchButtonText}>Search</ThemedText></Pressable>
          </View>
          <View style={styles.apiBanner}><ThemedText style={styles.apiBannerText}>OPEN LIBRARY · AXIOS GET REQUEST</ThemedText></View>
          {loading ? <View style={styles.status}><ActivityIndicator size="large" color="#B51F3A" /><ThemedText style={styles.statusText}>Fetching books...</ThemedText></View> : null}
          {error ? <View style={styles.errorBox}><ThemedText style={styles.errorText}>{error}</ThemedText><Pressable onPress={() => fetchBooks(submittedQuery)} style={styles.retryButton}><ThemedText style={styles.retryText}>Try again</ThemedText></Pressable></View> : null}
          {!loading && !error ? <ThemedText type="smallBold" style={styles.resultHeading}>Search results ({books.length})</ThemedText> : null}
        </>}
        renderItem={({ item }) => (
          <ThemedView style={styles.card}>
            <ThemedText style={styles.bookTitle}>{item.title}</ThemedText>
            <ThemedText style={styles.author}>{item.author_name?.slice(0, 2).join(', ') || 'Author not listed'}</ThemedText>
            <ThemedText style={styles.year}>{item.first_publish_year ? `First published: ${item.first_publish_year}` : 'Publication year not listed'}</ThemedText>
          </ThemedView>
        )}
        ListEmptyComponent={!loading && !error ? <ThemedText style={styles.statusText}>No results found. Try another search.</ThemedText> : undefined}
      />
    </ThemedView>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingBottom: 120 },
  header: { marginTop: 24, marginBottom: 6 },
  subtitle: { fontSize: 16, marginBottom: 18, opacity: 0.65 },
  searchRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  searchInput: { flex: 1, borderWidth: 1, borderColor: 'rgba(130,130,130,0.4)', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, color: '#222', backgroundColor: '#fff' },
  searchButton: { backgroundColor: '#B51F3A', paddingHorizontal: 14, justifyContent: 'center', borderRadius: 10 },
  searchButtonText: { color: '#fff', fontWeight: '700' },
  apiBanner: { backgroundColor: 'rgba(181,31,58,0.10)', padding: 12, borderRadius: 10, marginBottom: 18 },
  apiBannerText: { color: '#B51F3A', fontWeight: '700', fontSize: 12 },
  resultHeading: { fontSize: 18, marginBottom: 12 },
  status: { alignItems: 'center', padding: 28, gap: 10 },
  statusText: { textAlign: 'center', opacity: 0.7, padding: 18 },
  errorBox: { borderWidth: 1, borderColor: '#B51F3A', borderRadius: 12, padding: 16, marginBottom: 16 },
  errorText: { color: '#B51F3A', marginBottom: 12 },
  retryButton: { alignSelf: 'flex-start', backgroundColor: '#B51F3A', paddingVertical: 9, paddingHorizontal: 14, borderRadius: 8 },
  retryText: { color: '#fff', fontWeight: '700' },
  card: { padding: 17, borderRadius: 15, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(150,150,150,0.22)' },
  bookTitle: { fontSize: 18, fontWeight: '700' },
  author: { fontSize: 14, marginTop: 6, opacity: 0.75 },
  year: { fontSize: 12, marginTop: 5, opacity: 0.6 },
});
