import { FlatList, StyleSheet } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useBooks } from '@/context/books-context';

export default function Favorites() {
  const { books } = useBooks();
  const favorites = books.filter((book) => book.isFavorite);
  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={favorites}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        ListHeaderComponent={<>
          <ThemedText type="subtitle" style={styles.header}>Favorites</ThemedText>
          <ThemedText style={styles.subtitle}>Your saved favorite books in one place</ThemedText>
          <ThemedText type="smallBold" style={styles.count}>Favorite books ({favorites.length})</ThemedText>
        </>}
        renderItem={({ item }) => (
          <ThemedView style={styles.card}>
            <ThemedText style={styles.bookTitle}>{item.title}</ThemedText>
            <ThemedText style={styles.author}>{item.author}</ThemedText>
            <ThemedText style={styles.category}>{item.category}</ThemedText>
          </ThemedView>
        )}
        ListEmptyComponent={<ThemedText style={styles.empty}>No favorites yet. Open My Books and tap Favorite on a book.</ThemedText>}
      />
    </ThemedView>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingBottom: 120 },
  header: { marginTop: 24, marginBottom: 8 },
  subtitle: { fontSize: 17, marginBottom: 25, opacity: 0.65 },
  count: { fontSize: 18, marginBottom: 14 },
  card: { padding: 20, borderRadius: 18, marginBottom: 14, borderWidth: 1, borderColor: 'rgba(150,150,150,0.2)' },
  bookTitle: { fontSize: 22, fontWeight: 'bold' },
  author: { fontSize: 16, marginTop: 6, opacity: 0.7 },
  category: { fontSize: 13, marginTop: 8, opacity: 0.55 },
  empty: { textAlign: 'center', padding: 22, opacity: 0.7 },
});
