import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { createEntry, saveImageLocally } from '../lib/database';
import { generateTitle } from '../lib/ai';
import { Colors, Fonts, Spacing } from '../constants/theme';

interface Page {
  id: string;
  type: 'text' | 'image';
  textContent: string;
  imageUris: string[];
}

export default function CreateScreen() {
  const router = useRouter();
  const [pages, setPages] = useState<Page[]>([
    { id: '1', type: 'text', textContent: '', imageUris: [] },
  ]);
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [generatingTitle, setGeneratingTitle] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const textInputRef = useRef<TextInput>(null);

  const currentPage = pages[currentPageIndex];

  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener('keyboardDidShow', () => {
      setKeyboardVisible(true);
    });
    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardVisible(false);
    });

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);

  // Auto-focus on text input when navigating to an empty text page
  useEffect(() => {
    if (currentPage.type === 'text' && currentPage.textContent === '' && !currentPage.imageUris.length) {
      setTimeout(() => {
        textInputRef.current?.focus();
      }, 300);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPageIndex]);

  const updateCurrentPage = (updates: Partial<Page>) => {
    setPages(prev =>
      prev.map((page, index) =>
        index === currentPageIndex ? { ...page, ...updates } : page
      )
    );
  };

  const addPage = () => {
    const newPage: Page = {
      id: Date.now().toString(),
      type: 'text',
      textContent: '',
      imageUris: [],
    };
    setPages([...pages, newPage]);
    setCurrentPageIndex(pages.length);
  };

  const deletePage = () => {
    if (pages.length === 1) {
      Alert.alert('Cannot Delete', 'You must have at least one page.');
      return;
    }

    Alert.alert(
      'Delete Page',
      'Are you sure you want to delete this page?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            const newPages = pages.filter((_, index) => index !== currentPageIndex);
            setPages(newPages);
            setCurrentPageIndex(Math.max(0, currentPageIndex - 1));
          },
        },
      ]
    );
  };

  const pickImages = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission Required', 'Please grant permission to access your photos.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        quality: 0.8,
        selectionLimit: 4,
      });

      if (!result.canceled && result.assets) {
        const newImages = result.assets.map(asset => asset.uri);

        // If this was an empty text page, convert it to image page
        if (currentPage.textContent === '' && currentPage.imageUris.length === 0) {
          updateCurrentPage({ type: 'image', imageUris: newImages });
        } else {
          updateCurrentPage({
            imageUris: [...currentPage.imageUris, ...newImages].slice(0, 4),
          });
        }
      }
    } catch (error) {
      console.error('Error picking images:', error);
      Alert.alert('Error', 'Failed to pick images');
    }
  };

  const removeImage = (imageIndex: number) => {
    const newImages = currentPage.imageUris.filter((_, i) => i !== imageIndex);
    updateCurrentPage({ imageUris: newImages });

    // If no more images and it's an image page, convert back to text page
    if (newImages.length === 0 && currentPage.type === 'image') {
      updateCurrentPage({ type: 'text' });
    }
  };

  const handleGenerateTitle = async () => {
    // Gather all text content
    const allText = pages
      .filter(p => p.type === 'text' && p.textContent.trim())
      .map(p => p.textContent)
      .join(' ');

    if (allText.trim() === '') {
      Alert.alert('No Content', 'Please write some content first to generate a title.');
      return;
    }

    setGeneratingTitle(true);
    try {
      const generatedTitle = await generateTitle(allText);
      setTitle(generatedTitle);
    } catch (error) {
      console.error('Error generating title:', error);
      Alert.alert('Error', 'Failed to generate title');
    } finally {
      setGeneratingTitle(false);
    }
  };

  const handleSave = async () => {
    // Check if there's any content
    const hasContent = pages.some(
      page => page.textContent.trim() !== '' || page.imageUris.length > 0
    );

    if (!hasContent) {
      Alert.alert('No Content', 'Please add some content before saving.');
      return;
    }

    setLoading(true);
    try {
      console.log('Starting cloud save process...');

      // Collect all images from all pages
      const allImages: string[] = [];
      for (const page of pages) {
        if (page.imageUris.length > 0) {
          allImages.push(...page.imageUris);
        }
      }

      // Upload images to cloud
      let cloudImageUrls: string[] = [];
      if (allImages.length > 0) {
        console.log('Uploading images to cloud...');
        cloudImageUrls = await Promise.all(
          allImages.map(async (uri, index) => {
            console.log(`Uploading image ${index + 1}/${allImages.length}...`);
            return saveImageLocally(uri);
          })
        );
        console.log('Images uploaded successfully to cloud');
      }

      // Generate content for database (combine all text pages)
      const contentText = pages
        .filter(p => p.type === 'text')
        .map(p => p.textContent)
        .join('\n\n');

      // Auto-generate title if not set
      let finalTitle = title.trim();
      if (!finalTitle) {
        const firstTextPage = pages.find(p => p.type === 'text' && p.textContent.trim());
        if (firstTextPage) {
          const words = firstTextPage.textContent.trim().split(' ');
          finalTitle = words.slice(0, 5).join(' ') + (words.length > 5 ? '...' : '');
        } else {
          finalTitle = 'Untitled Story';
        }
      }

      // Create entry in cloud database
      console.log('Creating entry in cloud database...');
      const entryId = await createEntry(finalTitle, contentText, cloudImageUrls);
      console.log('Entry created successfully with ID:', entryId);

      setLoading(false);
      router.replace('/');

      setTimeout(() => {
        Alert.alert(
          'Success',
          'Your story has been saved to the cloud.',
          [{ text: 'OK', style: 'default' }]
        );
      }, 300);
    } catch (error) {
      setLoading(false);
      console.error('Error saving entry:', error);

      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      Alert.alert(
        'Save Failed',
        `Unable to save your story. ${errorMessage}\n\nPlease check your internet connection and try again.`,
        [{ text: 'OK', style: 'default' }]
      );
    }
  };

  const goToPreviousPage = () => {
    if (currentPageIndex > 0) {
      setCurrentPageIndex(currentPageIndex - 1);
    }
  };

  const goToNextPage = () => {
    if (currentPageIndex < pages.length - 1) {
      setCurrentPageIndex(currentPageIndex + 1);
    }
  };

  const isEmptyChoiceModePage =
    currentPage.textContent === '' && currentPage.imageUris.length === 0;

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerButton} onPress={() => router.back()}>
          <Ionicons name="close" size={28} color={Colors.charcoal} />
        </TouchableOpacity>

        {/* Title Input (only show if not on choice mode page) */}
        {!isEmptyChoiceModePage && (
          <View style={styles.titleContainer}>
            <TextInput
              style={styles.titleInput}
              placeholder="Untitled"
              placeholderTextColor={Colors.gray}
              value={title}
              onChangeText={setTitle}
              maxLength={50}
            />
            {generatingTitle ? (
              <ActivityIndicator size="small" color={Colors.brown} />
            ) : (
              <TouchableOpacity onPress={handleGenerateTitle}>
                <Ionicons name="sparkles" size={20} color={Colors.brown} />
              </TouchableOpacity>
            )}
          </View>
        )}

        {isEmptyChoiceModePage && <View style={{ flex: 1 }} />}

        <TouchableOpacity style={styles.headerButton} onPress={handleSave} disabled={loading}>
          {loading ? (
            <ActivityIndicator size="small" color={Colors.brown} />
          ) : (
            <Text style={styles.doneText}>DONE</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Page Content */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.content}
      >
        {isEmptyChoiceModePage ? (
          // Choice Mode: Empty state with centered text input and image grid
          <View style={styles.choiceMode}>
            <View style={styles.choiceModeContent}>
              {/* Centered Text Input */}
              <View style={[styles.textInputSection, keyboardVisible && styles.expandedTextSection]}>
                <TextInput
                  ref={textInputRef}
                  style={styles.centeredTextInput}
                  placeholder="Begin your story..."
                  placeholderTextColor={Colors.gray}
                  value={currentPage.textContent}
                  onChangeText={text => updateCurrentPage({ textContent: text })}
                  multiline
                  textAlign="center"
                />
              </View>

              {/* Divider and Image Section (hide when keyboard is visible) */}
              {!keyboardVisible && (
                <>
                  <View style={styles.dividerSection}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>— or —</Text>
                    <View style={styles.dividerLine} />
                  </View>

                  <View style={styles.imageGridSection}>
                    <TouchableOpacity style={styles.addImageButton} onPress={pickImages}>
                      <Ionicons name="images-outline" size={48} color={Colors.brown} />
                      <Text style={styles.addImageText}>Add Photos</Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </View>
          </View>
        ) : (
          // Content Mode: Show existing content
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {currentPage.type === 'text' ? (
              <TextInput
                ref={textInputRef}
                style={styles.textContentInput}
                placeholder="Continue your story..."
                placeholderTextColor={Colors.gray}
                value={currentPage.textContent}
                onChangeText={text => updateCurrentPage({ textContent: text })}
                multiline
                textAlignVertical="top"
              />
            ) : (
              <View style={styles.imageContent}>
                {currentPage.imageUris.map((uri, index) => (
                  <View key={index} style={styles.imageContainer}>
                    <Image source={{ uri }} style={styles.imagePreview} contentFit="cover" />
                    <TouchableOpacity
                      style={styles.removeImageButton}
                      onPress={() => removeImage(index)}
                    >
                      <Ionicons name="close-circle" size={24} color={Colors.white} />
                    </TouchableOpacity>
                  </View>
                ))}

                {currentPage.imageUris.length < 4 && (
                  <TouchableOpacity style={styles.addMoreImagesButton} onPress={pickImages}>
                    <Ionicons name="add" size={32} color={Colors.brown} />
                  </TouchableOpacity>
                )}
              </View>
            )}
          </ScrollView>
        )}
      </KeyboardAvoidingView>

      {/* Footer: Page Navigation */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.footerButton}
          onPress={goToPreviousPage}
          disabled={currentPageIndex === 0}
        >
          <Ionicons
            name="chevron-back"
            size={24}
            color={currentPageIndex === 0 ? Colors.lightGray : Colors.charcoal}
          />
        </TouchableOpacity>

        <View style={styles.pageInfo}>
          <Text style={styles.pageNumber}>
            Page {currentPageIndex + 1} of {pages.length}
          </Text>
        </View>

        <View style={styles.footerRightButtons}>
          <TouchableOpacity style={styles.footerButton} onPress={deletePage}>
            <Ionicons name="trash-outline" size={20} color={Colors.charcoal} />
          </TouchableOpacity>

          {currentPageIndex === pages.length - 1 ? (
            <TouchableOpacity style={styles.footerButton} onPress={addPage}>
              <Ionicons name="add-circle-outline" size={24} color={Colors.brown} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.footerButton}
              onPress={goToNextPage}
              disabled={currentPageIndex === pages.length - 1}
            >
              <Ionicons
                name="chevron-forward"
                size={24}
                color={currentPageIndex === pages.length - 1 ? Colors.lightGray : Colors.charcoal}
              />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.margin,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.lightGray,
  },
  headerButton: {
    width: 60,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
  },
  titleInput: {
    flex: 1,
    fontFamily: Fonts.serif,
    fontSize: 18,
    color: Colors.charcoal,
    textAlign: 'center',
  },
  doneText: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: Colors.brown,
    fontWeight: '600',
    letterSpacing: 1,
  },
  content: {
    flex: 1,
  },
  choiceMode: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  choiceModeContent: {
    width: '100%',
    maxWidth: 600,
    paddingHorizontal: Spacing.margin,
  },
  textInputSection: {
    minHeight: 200,
    justifyContent: 'center',
  },
  expandedTextSection: {
    minHeight: 400,
  },
  centeredTextInput: {
    fontFamily: Fonts.serif,
    fontSize: 24,
    color: Colors.charcoal,
    textAlign: 'center',
    lineHeight: 36,
  },
  dividerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 40,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.lightGray,
  },
  dividerText: {
    fontFamily: Fonts.serifItalic,
    fontSize: 14,
    color: Colors.gray,
    marginHorizontal: 16,
    fontStyle: 'italic',
  },
  imageGridSection: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  addImageButton: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    borderWidth: 2,
    borderColor: Colors.brown,
    borderStyle: 'dashed',
    borderRadius: 16,
    minWidth: 200,
  },
  addImageText: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: Colors.brown,
    marginTop: 12,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.margin,
    paddingBottom: 100,
  },
  textContentInput: {
    fontFamily: Fonts.serif,
    fontSize: 18,
    color: Colors.charcoal,
    lineHeight: 30,
    minHeight: 300,
  },
  imageContent: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  imageContainer: {
    width: '48%',
    aspectRatio: 1,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: Colors.lightGray,
    position: 'relative',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  removeImageButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 12,
  },
  addMoreImagesButton: {
    width: '48%',
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.brown,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.white,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.margin,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.lightGray,
    backgroundColor: Colors.cream,
  },
  footerButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pageInfo: {
    flex: 1,
    alignItems: 'center',
  },
  pageNumber: {
    fontFamily: Fonts.serifItalic,
    fontSize: 12,
    color: Colors.gray,
    fontStyle: 'italic',
  },
  footerRightButtons: {
    flexDirection: 'row',
    gap: 8,
  },
});
