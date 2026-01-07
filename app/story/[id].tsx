import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { Pager, PagerRef } from '../../components/Pager';
import { getEntry, JournalEntry, paginateContent, JournalPage } from '../../lib/database';
import { Colors, Fonts, Spacing } from '../../constants/theme';

export default function StoryScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [entry, setEntry] = useState<JournalEntry | null>(null);
  const [pages, setPages] = useState<JournalPage[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const pagerRef = useRef<PagerRef>(null);

  useEffect(() => {
    const loadEntry = async () => {
      try {
        if (!id) return;
        const entryData = await getEntry(String(id));
        if (entryData) {
          setEntry(entryData);
          // Images are already an array in cloud implementation
          const images = Array.isArray(entryData.images) ? entryData.images : [];
          const paginatedPages = paginateContent(entryData.content, images);
          setPages(paginatedPages);
        }
      } catch (error) {
        console.error('Error loading entry:', error);
      } finally {
        setLoading(false);
      }
    };

    loadEntry();
  }, [id]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
    }).toUpperCase();
  };

  const renderTextPage = (pageContent: string, isFirstPage: boolean) => {
    const firstChar = pageContent.charAt(0);
    const restOfText = pageContent.substring(1);

    return (
      <View style={styles.page}>
        <View style={styles.textPage}>
          {isFirstPage && entry && (
            <>
              <Text style={styles.dateLabel}>{formatDate(entry.created_at)}</Text>
              <Text style={styles.pageTitle}>{entry.title}</Text>
              <View style={styles.divider} />
            </>
          )}

          <View style={styles.textContent}>
            {isFirstPage && (
              <Text style={styles.dropCap}>{firstChar}</Text>
            )}
            <Text style={styles.bodyText}>
              {isFirstPage ? restOfText : pageContent}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const renderImagePage = (imageUris: string[]) => {
    const imageCount = imageUris.length;

    if (imageCount === 1) {
      return (
        <View style={styles.page}>
          <View style={styles.imagePage}>
            {entry && (
              <View style={styles.imageDateBadge}>
                <Text style={styles.imageDateText}>
                  {formatDate(entry.created_at).split(' ')[0]} {formatDate(entry.created_at).split(' ')[1]}
                </Text>
              </View>
            )}
            <Image
              source={{ uri: imageUris[0] }}
              style={styles.fullImage}
              contentFit="cover"
            />
            {entry && (
              <>
                <View style={styles.imageTitleOverlay}>
                  <Text style={styles.imageTitle}>{entry.title}</Text>
                  <View style={styles.divider} />
                </View>
              </>
            )}
          </View>
        </View>
      );
    }

    if (imageCount === 2) {
      return (
        <View style={styles.page}>
          <View style={styles.imagePage}>
            {entry && (
              <View style={styles.imageDateBadge}>
                <Text style={styles.imageDateText}>
                  {formatDate(entry.created_at).split(' ')[0]} {formatDate(entry.created_at).split(' ')[1]}
                </Text>
              </View>
            )}
            <View style={styles.gridRow}>
              <Image
                source={{ uri: imageUris[0] }}
                style={styles.halfImage}
                contentFit="cover"
              />
            </View>
            <View style={styles.gridRow}>
              <Image
                source={{ uri: imageUris[1] }}
                style={styles.halfImage}
                contentFit="cover"
              />
            </View>
          </View>
        </View>
      );
    }

    if (imageCount === 3) {
      return (
        <View style={styles.page}>
          <View style={styles.imagePage}>
            {entry && (
              <View style={styles.imageDateBadge}>
                <Text style={styles.imageDateText}>
                  {formatDate(entry.created_at).split(' ')[0]} {formatDate(entry.created_at).split(' ')[1]}
                </Text>
              </View>
            )}
            <View style={styles.gridRow}>
              <Image
                source={{ uri: imageUris[0] }}
                style={styles.largeImage}
                contentFit="cover"
              />
            </View>
            <View style={[styles.gridRow, styles.smallRow]}>
              <Image
                source={{ uri: imageUris[1] }}
                style={styles.quarterImage}
                contentFit="cover"
              />
              <Image
                source={{ uri: imageUris[2] }}
                style={styles.quarterImage}
                contentFit="cover"
              />
            </View>
          </View>
        </View>
      );
    }

    // 4 or more images
    return (
      <View style={styles.page}>
        <View style={styles.imagePage}>
          {entry && (
            <View style={styles.imageDateBadge}>
              <Text style={styles.imageDateText}>
                {formatDate(entry.created_at).split(' ')[0]} {formatDate(entry.created_at).split(' ')[1]}
              </Text>
            </View>
          )}
          <View style={styles.gridRow}>
            <Image
              source={{ uri: imageUris[0] }}
              style={styles.quarterImage}
              contentFit="cover"
            />
            <Image
              source={{ uri: imageUris[1] }}
              style={styles.quarterImage}
              contentFit="cover"
            />
          </View>
          <View style={styles.gridRow}>
            <Image
              source={{ uri: imageUris[2] }}
              style={styles.quarterImage}
              contentFit="cover"
            />
            <Image
              source={{ uri: imageUris[3] }}
              style={styles.quarterImage}
              contentFit="cover"
            />
          </View>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.brown} />
      </View>
    );
  }

  if (!entry) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>Entry not found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => router.back()}
        >
          <Ionicons name="close" size={28} color={Colors.charcoal} />
        </TouchableOpacity>
        <View style={styles.headerButtons}>
          <TouchableOpacity style={styles.headerButton}>
            <Ionicons name="bookmark-outline" size={24} color={Colors.charcoal} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerButton}>
            <Ionicons name="ellipsis-horizontal" size={24} color={Colors.charcoal} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Paginated Content */}
      <Pager
        ref={pagerRef}
        style={styles.pagerView}
        initialPage={0}
        onPageSelected={(e) => setCurrentPage(e.nativeEvent.position)}
      >
        {pages.map((page, index) => {
          if (page.type === 'text') {
            return (
              <View key={index} style={styles.pageContainer}>
                {renderTextPage(page.content, index === 0)}
              </View>
            );
          } else {
            const imageUris = JSON.parse(page.content);
            return (
              <View key={index} style={styles.pageContainer}>
                {renderImagePage(imageUris)}
              </View>
            );
          }
        })}
      </Pager>

      {/* Footer */}
      <View style={styles.footer}>
        <TouchableOpacity
          onPress={() => pagerRef.current?.setPage(Math.max(0, currentPage - 1))}
          disabled={currentPage === 0}
          style={styles.footerButton}
        >
          <Ionicons
            name="chevron-back"
            size={24}
            color={currentPage === 0 ? Colors.lightGray : Colors.charcoal}
          />
        </TouchableOpacity>

        <Text style={styles.pageNumber}>Page {currentPage + 1}</Text>

        <TouchableOpacity
          onPress={() => pagerRef.current?.setPage(Math.min(pages.length - 1, currentPage + 1))}
          disabled={currentPage === pages.length - 1}
          style={styles.footerButton}
        >
          <Ionicons
            name="chevron-forward"
            size={24}
            color={currentPage === pages.length - 1 ? Colors.lightGray : Colors.charcoal}
          />
        </TouchableOpacity>
      </View>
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
  errorText: {
    fontFamily: Fonts.sans,
    fontSize: 16,
    color: Colors.gray,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.margin,
    paddingTop: 60,
    paddingBottom: 16,
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 16,
  },
  headerButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pagerView: {
    flex: 1,
  },
  pageContainer: {
    flex: 1,
  },
  page: {
    flex: 1,
    paddingHorizontal: Spacing.margin,
  },
  textPage: {
    flex: 1,
    justifyContent: 'flex-start',
  },
  dateLabel: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.brown,
    textAlign: 'center',
    letterSpacing: 1.5,
    marginBottom: 16,
  },
  pageTitle: {
    fontFamily: Fonts.serif,
    fontSize: 32,
    color: Colors.charcoal,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 40,
  },
  divider: {
    width: 60,
    height: 1,
    backgroundColor: Colors.brown,
    alignSelf: 'center',
    marginBottom: 32,
  },
  textContent: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dropCap: {
    fontFamily: Fonts.serif,
    fontSize: 64,
    color: Colors.brown,
    lineHeight: 64,
    marginRight: 8,
    marginTop: -4,
  },
  bodyText: {
    fontFamily: Fonts.sans,
    fontSize: 16,
    color: Colors.charcoal,
    lineHeight: 28,
    flex: 1,
    textAlign: 'justify',
  },
  imagePage: {
    flex: 1,
    position: 'relative',
  },
  imageDateBadge: {
    position: 'absolute',
    top: 16,
    left: 16,
    backgroundColor: Colors.cream,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    zIndex: 10,
  },
  imageDateText: {
    fontFamily: Fonts.sans,
    fontSize: 10,
    color: Colors.brown,
    letterSpacing: 1,
  },
  fullImage: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
  },
  imageTitleOverlay: {
    position: 'absolute',
    bottom: 32,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  imageTitle: {
    fontFamily: Fonts.serif,
    fontSize: 28,
    color: Colors.cream,
    textAlign: 'center',
    marginBottom: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  gridRow: {
    flexDirection: 'row',
    flex: 1,
    gap: 8,
  },
  smallRow: {
    flex: 0.5,
  },
  halfImage: {
    flex: 1,
    borderRadius: 16,
  },
  largeImage: {
    flex: 1,
    borderRadius: 16,
  },
  quarterImage: {
    flex: 1,
    borderRadius: 16,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.margin,
    paddingVertical: 24,
    borderTopWidth: 1,
    borderTopColor: Colors.lightGray,
  },
  footerButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pageNumber: {
    fontFamily: Fonts.serifItalic,
    fontSize: 14,
    color: Colors.gray,
  },
});
