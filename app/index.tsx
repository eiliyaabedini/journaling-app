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
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts } from '../hooks/useFonts';
import { getAllEntries, JournalEntry } from '../lib/database';
import { Colors, Fonts, Spacing } from '../constants/theme';

const { width } = Dimensions.get('window');
const CARD_SIZE = (width - 48) * 0.48; // 48px total horizontal padding, ~48% width for square cards

interface GroupedEntries {
  [year: number]: {
    [month: string]: {
      [day: number]: JournalEntry[];
    };
  };
}

export default function TimelineScreen() {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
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
    return {
      month: date.toLocaleDateString('en-US', { month: 'long' }),
      day: date.getDate(),
      year: date.getFullYear(),
    };
  };

  const getExcerpt = (content: string) => {
    const lines = content.split('\n').filter(line => line.trim());
    const firstTwoLines = lines.slice(0, 2).join(' ');
    return firstTwoLines.length > 60
      ? firstTwoLines.substring(0, 60) + '...'
      : firstTwoLines;
  };

  // Group entries hierarchically: Year → Month → Day
  const groupEntriesHierarchically = (): GroupedEntries => {
    const groups: GroupedEntries = {};

    entries.forEach(entry => {
      const { year, month, day } = formatDate(entry.created_at);

      if (!groups[year]) groups[year] = {};
      if (!groups[year][month]) groups[year][month] = {};
      if (!groups[year][month][day]) groups[year][month][day] = [];

      groups[year][month][day].push(entry);
    });

    return groups;
  };

  if (!fontsLoaded || loading) {
    return (
      <View style={[styles.loadingContainer, darkMode && styles.darkBackground]}>
        <ActivityIndicator size="large" color={Colors.brown} />
      </View>
    );
  }

  const groupedEntries = groupEntriesHierarchically();
  const years = Object.keys(groupedEntries).sort((a, b) => Number(b) - Number(a));

  const bgColor = darkMode ? Colors.charcoal : Colors.cream;
  const textColor = darkMode ? Colors.cream : Colors.charcoal;

  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>
      <StatusBar style={darkMode ? 'light' : 'dark'} />

      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: textColor }]}>Journal</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity style={styles.iconButton}>
            <Ionicons name="search-outline" size={24} color={textColor} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconButton} onPress={() => setDarkMode(!darkMode)}>
            <Ionicons name={darkMode ? 'sunny-outline' : 'moon-outline'} size={24} color={textColor} />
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
            <Text style={[styles.emptyText, { color: textColor }]}>No entries yet</Text>
            <Text style={styles.emptySubtext}>
              Tap the + button to create your first journal entry
            </Text>
          </View>
        ) : (
          <View style={styles.timeline}>
            {/* Vertical axis line - perfectly centered */}
            <View style={[styles.axisLine, { left: width / 2 - 1 }]} />

            {years.map(year => {
              const months = Object.keys(groupedEntries[Number(year)]);

              return (
                <View key={year}>
                  {/* Year marker - centered on axis */}
                  <View style={styles.yearContainer}>
                    <View style={styles.yearNode} />
                    <Text style={styles.yearText}>{year}</Text>
                  </View>

                  {/* Months within year */}
                  {months.map(month => {
                    const days = Object.keys(groupedEntries[Number(year)][month]);

                    return (
                      <View key={`${year}-${month}`}>
                        {/* Month label - italic serif, centered */}
                        <View style={styles.monthContainer}>
                          <Text style={styles.monthText}>{month}</Text>
                        </View>

                        {/* Days within month */}
                        {days.map(day => {
                          const dayEntries = groupedEntries[Number(year)][month][Number(day)];

                          return (
                            <View key={`${year}-${month}-${day}`}>
                              {/* Day node - numeric circle on axis */}
                              <View style={styles.dayContainer}>
                                <View style={styles.dayNode}>
                                  <Text style={styles.dayNumber}>{day}</Text>
                                </View>
                              </View>

                              {/* Entry cards for this day */}
                              <View style={styles.cardsContainer}>
                                {dayEntries.map((entry, index) => {
                                  const images = Array.isArray(entry.images) ? entry.images : [];
                                  const firstImage = images[0];

                                  return (
                                    <TouchableOpacity
                                      key={entry.id}
                                      style={styles.squareCard}
                                      onPress={() => router.push(`/story/${entry.id}`)}
                                      activeOpacity={0.9}
                                    >
                                      {firstImage ? (
                                        <>
                                          <Image
                                            source={{ uri: firstImage }}
                                            style={styles.cardImage}
                                            contentFit="cover"
                                          />
                                          <LinearGradient
                                            colors={['transparent', 'rgba(0,0,0,0.7)']}
                                            style={styles.cardGradient}
                                          />
                                          <View style={styles.cardTextContainer}>
                                            <Text style={styles.cardTitle} numberOfLines={2}>
                                              {entry.title}
                                            </Text>
                                            <Text style={styles.cardExcerpt} numberOfLines={1}>
                                              {getExcerpt(entry.content)}
                                            </Text>
                                          </View>
                                        </>
                                      ) : (
                                        <>
                                          <LinearGradient
                                            colors={[Colors.brown, Colors.charcoal]}
                                            style={styles.cardImage}
                                          />
                                          <View style={styles.cardTextContainer}>
                                            <Text style={styles.cardTitle} numberOfLines={2}>
                                              {entry.title}
                                            </Text>
                                            <Text style={styles.cardExcerpt} numberOfLines={2}>
                                              {getExcerpt(entry.content)}
                                            </Text>
                                          </View>
                                        </>
                                      )}
                                    </TouchableOpacity>
                                  );
                                })}
                              </View>
                            </View>
                          );
                        })}
                      </View>
                    );
                  })}
                </View>
              );
            })}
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
  },
  darkBackground: {
    backgroundColor: Colors.charcoal,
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
    paddingHorizontal: 24,
    paddingTop: 40,
  },
  axisLine: {
    position: 'absolute',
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
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.brown,
    marginBottom: 12,
  },
  yearText: {
    fontFamily: Fonts.serifBold,
    fontSize: 24,
    color: Colors.brown,
    letterSpacing: 2,
    fontWeight: 'bold',
  },
  monthContainer: {
    alignItems: 'center',
    marginVertical: 24,
    zIndex: 9,
  },
  monthText: {
    fontFamily: Fonts.serifItalic,
    fontSize: 18,
    color: Colors.brown,
    letterSpacing: 1,
    fontStyle: 'italic',
  },
  dayContainer: {
    alignItems: 'center',
    marginVertical: 16,
    zIndex: 8,
  },
  dayNode: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.cream,
    borderWidth: 2,
    borderColor: Colors.brown,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dayNumber: {
    fontFamily: Fonts.serif,
    fontSize: 14,
    color: Colors.brown,
    fontWeight: '600',
  },
  cardsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
    gap: 12,
  },
  squareCard: {
    width: CARD_SIZE,
    height: CARD_SIZE,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: Colors.white,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  cardImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  cardGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '50%',
  },
  cardTextContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
  },
  cardTitle: {
    fontFamily: Fonts.serif,
    fontSize: 16,
    color: Colors.white,
    marginBottom: 4,
    lineHeight: 20,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  cardExcerpt: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    color: Colors.white,
    opacity: 0.9,
    lineHeight: 14,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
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
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
});
