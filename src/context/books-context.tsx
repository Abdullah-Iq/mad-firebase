import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  updateDoc,
} from 'firebase/firestore';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Alert } from 'react-native';
import { db, isFirebaseConfigured } from '@/config/firebase';

const STORAGE_KEY = '@cherry/books-v2';
const COLLECTION_NAME = 'books';

export type BookRecord = {
  id: string;
  title: string;
  author: string;
  category: string;
  isFavorite: boolean;
  createdAt: number;
};

type BookInput = Pick<BookRecord, 'title' | 'author' | 'category'>;
type BooksContextValue = {
  books: BookRecord[];
  loading: boolean;
  saving: boolean;
  firebaseConfigured: boolean;
  firebaseConnected: boolean;
  firebaseError: string | null;
  addBook: (input: BookInput) => Promise<void>;
  updateBook: (id: string, input: BookInput) => Promise<void>;
  deleteBook: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
};

const starterBooks: BookRecord[] = [
  { id: 'seed-1', title: 'Harry Potter', author: 'J.K. Rowling', category: 'Fiction', isFavorite: false, createdAt: 1 },
  { id: 'seed-2', title: 'The Hobbit', author: 'J.R.R. Tolkien', category: 'Fantasy', isFavorite: false, createdAt: 2 },
  { id: 'seed-3', title: 'Atomic Habits', author: 'James Clear', category: 'Self Development', isFavorite: true, createdAt: 3 },
];

const BooksContext = createContext<BooksContextValue | undefined>(undefined);

export function BooksProvider({ children }: { children: React.ReactNode }) {
  const [books, setBooks] = useState<BookRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [firebaseConnected, setFirebaseConnected] = useState(false);
  const [firebaseError, setFirebaseError] = useState<string | null>(null);

  // Load the on-device cache immediately. The provider lives above the tab
  // navigator, so switching tabs does not reset this state or form screens.
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (!active) return;
        if (saved) {
          const parsed = JSON.parse(saved) as BookRecord[];
          setBooks(Array.isArray(parsed) ? parsed : starterBooks);
        } else {
          setBooks(starterBooks);
        }
      })
      .catch(() => {
        if (active) setBooks(starterBooks);
      })
      .finally(() => {
        if (active && !isFirebaseConfigured) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  // Firestore is the source of truth whenever credentials are configured.
  useEffect(() => {
    if (!db) {
      return;
    }

    let settled = false;
    const timeoutId = setTimeout(() => {
      if (!settled) {
        setLoading(false);
        setFirebaseError('Could not reach Cloud Firestore backend. Check your internet connection.');
      }
    }, 12000);

    const unsubscribe = onSnapshot(
      collection(db, COLLECTION_NAME),
      (snapshot) => {
        settled = true;
        clearTimeout(timeoutId);
        const remoteBooks: BookRecord[] = snapshot.docs.map((item) => {
          const data = item.data();
          return {
            id: item.id,
            title: String(data.title ?? ''),
            author: String(data.author ?? ''),
            category: String(data.category ?? ''),
            isFavorite: Boolean(data.isFavorite),
            createdAt: Number(data.createdAt ?? 0),
          };
        }).sort((a, b) => b.createdAt - a.createdAt);
        setBooks(remoteBooks);
        if (!snapshot.metadata.fromCache) {
          setFirebaseConnected(true);
          setFirebaseError(null);
        }
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(remoteBooks)).catch(() => {});
        setLoading(false);
      },
      (error) => {
        settled = true;
        clearTimeout(timeoutId);
        console.warn('Firestore listener error:', error);
        setFirebaseConnected(false);
        setFirebaseError(error.message || 'Could not sync with Firestore.');
        setLoading(false);
        Alert.alert(
          'Firebase connection problem',
          `Could not sync with Firestore (${error.code || 'unknown'}): ${error.message || 'Check your Firebase configuration and Firestore security rules.'}`,
        );
      },
    );
    return () => {
      clearTimeout(timeoutId);
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (isFirebaseConfigured) return;
    if (!loading) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(books)).catch(() => {});
  }, [books, loading]);

  const addBook = useCallback(async (input: BookInput) => {
    setSaving(true);
    try {
      const record = {
        ...input,
        isFavorite: false,
        createdAt: Date.now(),
      };
      if (db) {
        await addDoc(collection(db, COLLECTION_NAME), record);
      } else {
        const localRecord: BookRecord = { ...record, id: `local-${Date.now()}` };
        setBooks((current) => [localRecord, ...current]);
      }
    } finally {
      setSaving(false);
    }
  }, []);

  const updateBook = useCallback(async (id: string, input: BookInput) => {
    setSaving(true);
    try {
      if (db && !id.startsWith('seed-') && !id.startsWith('local-')) {
        await updateDoc(doc(db, COLLECTION_NAME, id), input);
      } else {
        setBooks((current) => current.map((book) => book.id === id ? { ...book, ...input } : book));
      }
    } finally {
      setSaving(false);
    }
  }, []);

  const deleteBook = useCallback(async (id: string) => {
    if (db && !id.startsWith('seed-') && !id.startsWith('local-')) {
      await deleteDoc(doc(db, COLLECTION_NAME, id));
    } else {
      setBooks((current) => current.filter((book) => book.id !== id));
    }
  }, []);

  const toggleFavorite = useCallback(async (id: string) => {
    const selected = books.find((book) => book.id === id);
    if (!selected) return;
    const nextValue = !selected.isFavorite;
    if (db && !id.startsWith('seed-') && !id.startsWith('local-')) {
      await updateDoc(doc(db, COLLECTION_NAME, id), { isFavorite: nextValue });
    } else {
      setBooks((current) => current.map((book) => book.id === id ? { ...book, isFavorite: nextValue } : book));
    }
  }, [books]);

  const value = useMemo(() => ({
    books,
    loading,
    saving,
    firebaseConfigured: isFirebaseConfigured,
    firebaseConnected,
    firebaseError,
    addBook,
    updateBook,
    deleteBook,
    toggleFavorite,
  }), [books, loading, saving, firebaseConnected, firebaseError, addBook, updateBook, deleteBook, toggleFavorite]);

  return <BooksContext.Provider value={value}>{children}</BooksContext.Provider>;
}

export function useBooks() {
  const context = useContext(BooksContext);
  if (!context) throw new Error('useBooks must be used inside BooksProvider');
  return context;
}
