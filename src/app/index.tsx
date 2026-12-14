import { FlatList, Pressable, StyleSheet } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useBooks } from '@/context/books-context';

export default function HomeScreen() {
  const { books, toggleFavorite } = useBooks();
  const popular = books.slice(0, 5);
  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={popular}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        ListHeaderComponent={<>
          <ThemedText type="title" style={styles.header}>Cherry</ThemedText>
          <ThemedText style={styles.subtitle}>Your personal world of books</ThemedText>
          <ThemedView style={styles.featuredCard}>
            <ThemedText style={styles.featuredLabel}>Your collection</ThemedText>
            <ThemedText style={styles.featuredTitle}>{books.length} books</ThemedText>
            <ThemedText style={styles.featuredDesc}>Add, organize and keep track of the books you love.</ThemedText>
          </ThemedView>
          <ThemedText style={styles.sectionTitle}>Your Books</ThemedText>
        </>}
        renderItem={({ item }) => (
          <ThemedView style={styles.listItem}>
            <ThemedView style={{ flex: 1 }}>
              <ThemedText style={styles.listText}>{item.title}</ThemedText>
              <ThemedText style={styles.author}>{item.author}</ThemedText>
            </ThemedView>
            <Pressable onPress={() => toggleFavorite(item.id)} style={styles.heartButton}>
              <ThemedText style={styles.heart}>{item.isFavorite ? '♥' : '♡'}</ThemedText>
            </Pressable>
          </ThemedView>
        )}
        ListEmptyComponent={<ThemedText style={styles.empty}>Your collection is empty. Add your first book in My Books.</ThemedText>}
      />
    </ThemedView>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingBottom: 120 },
  header: { marginTop: 25, marginBottom: 8 },
  subtitle: { fontSize: 18, marginBottom: 28, opacity: 0.65 },
  featuredCard: { padding: 20, borderRadius: 18, marginBottom: 26, borderWidth: 1, borderColor: 'rgba(150,150,150,0.2)' },
  featuredLabel: { fontSize: 15, marginBottom: 7, opacity: 0.6 },
  featuredTitle: { fontSize: 25, fontWeight: 'bold', marginBottom: 7 },
  featuredDesc: { fontSize: 16, lineHeight: 23, opacity: 0.8 },
  sectionTitle: { fontSize: 23, fontWeight: 'bold', marginBottom: 15 },
  listItem: { padding: 16, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: 'rgba(150,150,150,0.2)', flexDirection: 'row', alignItems: 'center' },
  listText: { fontSize: 18 },
  author: { fontSize: 13, opacity: 0.65, marginTop: 3 },
  heartButton: { padding: 8 },
  heart: { fontSize: 25, color: '#B51F3A' },
  empty: { padding: 20, opacity: 0.7 },
});
