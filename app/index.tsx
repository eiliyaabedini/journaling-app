import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useFonts } from '../hooks/useFonts';
import { getAllEntries, JournalEntry } from '../lib/database';
import { Colors, Fonts, Spacing } from '../constants/theme';

const { width } = Dimensions.get('window');

export default function TimelineScreen() {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const fontsLoaded = useFonts();
  const router = useRouter();

  const loadEntries = useCallback(async () => {
    try {
      const allEntries = await getAllEntries();
      console.log('Loaded entries:', allEntries.length);
      setEntries(allEntries);
    } catch (error) {
      console.error('Error loading entries:', error);
    }
  }, []);

  useEffect(() => {
    const initialLoad = async () => {
      setLoading(true);
      await loadEntries();
      setLoading(false);
    };

    initialLoad();
  }, [loadEntries]);

  // Refresh entries when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      console.log('Timeline screen focused, reloading entries...');
      loadEntries();
    }, [loadEntries])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadEntries();
    setRefreshing(false);
  }, [loadEntries]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getExcerpt = (content: string) => {
    const lines = content.split('\n').filter(line => line.trim());
    const firstTwoLines = lines.slice(0, 2).join(' ');
    return firstTwoLines.length > 80
      ? firstTwoLines.substring(0, 80) + '...'
      : firstTwoLines;
  };

  const getYear = (dateString: string) => {
    return new Date(dateString).getFullYear();
  };

  const groupEntriesByYear = () => {
    const groups: { [year: number]: JournalEntry[] } = {};
    entries.forEach(entry => {
      const year = getYear(entry.created_at);
      if (!groups[year]) {
        groups[year] = [];
      }
      groups[year].push(entry);
    });
    return groups;
  };

  if (!fontsLoaded || loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.brown} />
      </View>
    );
  }

  const groupedEntries = groupEntriesByYear();
  const years = Object.keys(groupedEntries).sort((a, b) => Number(b) - Number(a));

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Journal</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity style={styles.iconButton}>
            <Ionicons name="search-outline" size={24} color={Colors.charcoal} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconButton}>
            <Ionicons name="moon-outline" size={24} color={Colors.charcoal} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Timeline */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.brown}
            colors={[Colors.brown]}
          />
        }
      >
        {entries.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No entries yet</Text>
            <Text style={styles.emptySubtext}>
              Tap the + button to create your first journal entry
            </Text>
          </View>
        ) : (
          <View style={styles.timeline}>
            {/* Vertical axis line */}
            <View style={styles.axisLine} />

            {years.map(year => (
              <View key={year}>
                {/* Year marker */}
                <View style={styles.yearContainer}>
                  <View style={styles.yearNode} />
                  <Text style={styles.yearText}>{year}</Text>
                </View>

                {/* Entries for this year */}
                {groupedEntries[Number(year)].map((entry, index) => {
                  // Images are already an array in cloud implementation
                  const images = Array.isArray(entry.images) ? entry.images : [];
                  const isLeft = index % 2 === 0;

                  return (
                    <TouchableOpacity
                      key={entry.id}
                      style={[
                        styles.entryCard,
                        isLeft ? styles.entryLeft : styles.entryRight,
                      ]}
                      onPress={() => router.push(`/story/${entry.id}`)}
                    >
                      <View style={styles.entryContent}>
                        {images.length > 0 && (
                          <Image
                            source={{ uri: images[0] }}
                            style={styles.entryThumbnail}
                            contentFit="cover"
                          />
                        )}
                        <View style={styles.entryTextContainer}>
                          <Text style={styles.entryTitle} numberOfLines={2}>
                            {entry.title}
                          </Text>
                          <Text style={styles.entryExcerpt} numberOfLines={2}>
                            {getExcerpt(entry.content)}
                          </Text>
                          <Text style={styles.entryDate}>
                            {formatDate(entry.created_at)}
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push('/create')}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={32} color={Colors.cream} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.cream,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.margin,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: Colors.cream,
  },
  headerTitle: {
    fontFamily: Fonts.serif,
    fontSize: 32,
    color: Colors.charcoal,
    letterSpacing: 0.5,
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 16,
  },
  iconButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.margin,
    paddingTop: 100,
  },
  emptyText: {
    fontFamily: Fonts.serif,
    fontSize: 24,
    color: Colors.gray,
    marginBottom: 8,
  },
  emptySubtext: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: Colors.gray,
    textAlign: 'center',
  },
  timeline: {
    position: 'relative',
    paddingHorizontal: Spacing.margin,
    paddingTop: 40,
  },
  axisLine: {
    position: 'absolute',
    left: '50%',
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: Colors.brown,
    opacity: 0.3,
  },
  yearContainer: {
    alignItems: 'center',
    marginVertical: 40,
    zIndex: 10,
  },
  yearNode: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.brown,
    marginBottom: 8,
  },
  yearText: {
    fontFamily: Fonts.serif,
    fontSize: 20,
    color: Colors.brown,
    letterSpacing: 1,
  },
  entryCard: {
    marginBottom: 24,
    backgroundColor: Colors.white,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  entryLeft: {
    marginRight: width * 0.25,
  },
  entryRight: {
    marginLeft: width * 0.25,
  },
  entryContent: {
    overflow: 'hidden',
  },
  entryThumbnail: {
    width: '100%',
    height: 120,
    backgroundColor: Colors.lightGray,
  },
  entryTextContainer: {
    padding: 16,
  },
  entryTitle: {
    fontFamily: Fonts.serif,
    fontSize: 18,
    color: Colors.charcoal,
    marginBottom: 8,
    lineHeight: 24,
  },
  entryExcerpt: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: Colors.gray,
    marginBottom: 8,
    lineHeight: 18,
  },
  entryDate: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    color: Colors.brown,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  fab: {
    position: 'absolute',
    right: 24,
    bottom: 32,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.brown,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
});
