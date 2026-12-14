import { useMemo, useState } from 'react';
import {
  ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, TextInput, View,
} from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BookRecord, useBooks } from '@/context/books-context';

export default function Books() {
  const { books, loading, saving, firebaseConfigured, firebaseConnected, firebaseError, addBook, updateBook, deleteBook, toggleFavorite } = useBooks();
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const filteredBooks = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return books;
    return books.filter((book) => [book.title, book.author, book.category].some((value) => value.toLowerCase().includes(query)));
  }, [books, search]);

  const clearForm = () => {
    setTitle(''); setAuthor(''); setCategory(''); setEditingId(null);
  };

  const submit = async () => {
    if (!title.trim() || !author.trim() || !category.trim()) {
      Alert.alert('Missing information', 'Please enter the book title, author and category.');
      return;
    }
    try {
      const data = { title: title.trim(), author: author.trim(), category: category.trim() };
      if (editingId) await updateBook(editingId, data);
      else await addBook(data);
      clearForm();
      Alert.alert(
        'Saved',
        firebaseConnected
          ? 'Your book has been saved to Firestore.'
          : firebaseConfigured
            ? 'Your book has been queued for Firestore sync.'
            : 'Your book has been saved on this device. Add Firebase settings to enable cloud sync.',
      );
    } catch (error) {
      console.error(error);
      const message = error instanceof Error ? error.message : 'Check your connection and Firebase configuration.';
      Alert.alert('Save failed', `The book could not be saved. ${message}`);
    }
  };

  const startEdit = (book: BookRecord) => {
    setEditingId(book.id); setTitle(book.title); setAuthor(book.author); setCategory(book.category);
  };

  const confirmDelete = (book: BookRecord) => Alert.alert('Delete book', `Delete "${book.title}"?`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => deleteBook(book.id).catch(() => Alert.alert('Delete failed', 'Could not delete this record.')) },
  ]);

  const renderBook = ({ item }: { item: BookRecord }) => (
    <ThemedView style={styles.bookCard}>
      <View style={styles.bookInfo}>
        <ThemedText type="smallBold" style={styles.category}>{item.category.toUpperCase()}</ThemedText>
        <ThemedText style={styles.bookTitle}>{item.title}</ThemedText>
        <ThemedText style={styles.author}>{item.author}</ThemedText>
      </View>
      <View style={styles.actions}>
        <Pressable onPress={() => toggleFavorite(item.id).catch(() => Alert.alert('Update failed', 'Could not update favorite status.'))} style={[styles.actionButton, styles.favoriteButton]}>
          <ThemedText style={styles.actionText}>{item.isFavorite ? '♥ Saved' : '♡ Favorite'}</ThemedText>
        </Pressable>
        <Pressable onPress={() => startEdit(item)} style={[styles.actionButton, styles.editButton]}><ThemedText style={styles.actionText}>Edit</ThemedText></Pressable>
        <Pressable onPress={() => confirmDelete(item)} style={[styles.actionButton, styles.deleteButton]}><ThemedText style={styles.actionText}>Delete</ThemedText></Pressable>
      </View>
    </ThemedView>
  );

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={filteredBooks}
        keyExtractor={(item) => item.id}
        renderItem={renderBook}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <>
            <ThemedText type="subtitle" style={styles.header}>My Books</ThemedText>
            <ThemedText style={styles.subtitle}>Manage your personal book collection</ThemedText>
            <ThemedView style={styles.statusBanner}>
              <ThemedText style={styles.statusText}>
                {firebaseConnected
                  ? '● Firestore cloud sync enabled'
                  : firebaseError
                    ? `● Firestore connection issue — ${firebaseError}`
                    : firebaseConfigured
                      ? '● Connecting to Firestore...'
                      : '● Device storage mode — Firebase setup required for cloud sync'}
              </ThemedText>
            </ThemedView>
            <ThemedView style={styles.formCard}>
              <ThemedText type="smallBold" style={styles.formHeading}>{editingId ? 'Update book record' : 'Add a new book'}</ThemedText>
              <TextInput value={title} onChangeText={setTitle} placeholder="Book title" placeholderTextColor="#888" style={styles.input} returnKeyType="next" />
              <TextInput value={author} onChangeText={setAuthor} placeholder="Author name" placeholderTextColor="#888" style={styles.input} returnKeyType="next" />
              <TextInput value={category} onChangeText={setCategory} placeholder="Category (e.g. Fiction)" placeholderTextColor="#888" style={styles.input} onSubmitEditing={submit} />
              <View style={styles.formActions}>
                <Pressable disabled={saving} onPress={submit} style={[styles.primaryButton, saving && styles.disabled]}>
                  {saving ? <ActivityIndicator color="#fff" /> : <ThemedText style={styles.primaryButtonText}>{editingId ? 'Save changes' : 'Add book'}</ThemedText>}
                </Pressable>
                {editingId ? <Pressable onPress={clearForm} style={styles.cancelButton}><ThemedText>Cancel</ThemedText></Pressable> : null}
              </View>
            </ThemedView>
            <ThemedText type="smallBold" style={styles.sectionHeading}>Your collection ({filteredBooks.length})</ThemedText>
            <TextInput value={search} onChangeText={setSearch} placeholder="Search title, author or category" placeholderTextColor="#888" style={styles.searchInput} />
            {loading ? <ActivityIndicator style={{ marginVertical: 16 }} color="#B51F3A" /> : null}
          </>
        }
        ListEmptyComponent={!loading ? <ThemedText style={styles.emptyText}>No books found. Add a book or change your search.</ThemedText> : undefined}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { padding: 20, paddingBottom: 130 },
  header: { marginTop: 24, marginBottom: 6 },
  subtitle: { fontSize: 16, marginBottom: 14, opacity: 0.65 },
  statusBanner: { padding: 11, borderRadius: 10, marginBottom: 14, backgroundColor: 'rgba(181,31,58,0.10)' },
  statusText: { color: '#B51F3A', fontSize: 12, fontWeight: '700' },
  formCard: { padding: 16, borderRadius: 16, marginBottom: 22, borderWidth: 1, borderColor: 'rgba(150,150,150,0.25)' },
  formHeading: { fontSize: 17, marginBottom: 12 },
  input: { borderWidth: 1, borderColor: 'rgba(130,130,130,0.4)', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, marginBottom: 10, color: '#222', backgroundColor: '#fff' },
  formActions: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 2 },
  primaryButton: { backgroundColor: '#B51F3A', paddingVertical: 13, paddingHorizontal: 18, borderRadius: 10, minWidth: 110, alignItems: 'center' },
  primaryButtonText: { color: '#fff', fontWeight: '700' },
  disabled: { opacity: 0.6 },
  cancelButton: { padding: 10 },
  sectionHeading: { fontSize: 18, marginBottom: 10 },
  searchInput: { borderWidth: 1, borderColor: 'rgba(130,130,130,0.4)', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, marginBottom: 14, color: '#222', backgroundColor: '#fff' },
  bookCard: { padding: 15, borderRadius: 15, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(150,150,150,0.22)', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  bookInfo: { flex: 1 },
  category: { opacity: 0.65, fontSize: 11 },
  bookTitle: { fontSize: 18, fontWeight: '700', marginTop: 4 },
  author: { fontSize: 14, marginTop: 3, opacity: 0.7 },
  actions: { gap: 6 },
  actionButton: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8, alignItems: 'center', minWidth: 78 },
  favoriteButton: { backgroundColor: '#7A5260' },
  editButton: { backgroundColor: '#E8A83E' },
  deleteButton: { backgroundColor: '#B51F3A' },
  actionText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  emptyText: { textAlign: 'center', opacity: 0.65, paddingVertical: 24 },
});
