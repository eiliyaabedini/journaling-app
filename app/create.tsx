import React, { useState } from 'react';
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
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { createEntry, saveImageLocally } from '../lib/database';
import { generateTitle, analyzeImage } from '../lib/ai';
import { Colors, Fonts, Spacing } from '../constants/theme';

export default function CreateScreen() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [generatingTitle, setGeneratingTitle] = useState(false);
  const [analyzingImage, setAnalyzingImage] = useState(false);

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
        setImages([...images, ...newImages].slice(0, 4));

        // Auto-analyze first image if content is empty
        if (content.trim() === '' && newImages.length > 0) {
          handleAnalyzeImage(newImages[0]);
        }
      }
    } catch (error) {
      console.error('Error picking images:', error);
      Alert.alert('Error', 'Failed to pick images');
    }
  };

  const removeImage = (index: number) => {
    const newImages = images.filter((_, i) => i !== index);
    setImages(newImages);
  };

  const handleGenerateTitle = async () => {
    if (content.trim() === '') {
      Alert.alert('No Content', 'Please write some content first to generate a title.');
      return;
    }

    setGeneratingTitle(true);
    try {
      const generatedTitle = await generateTitle(content);
      setTitle(generatedTitle);
    } catch (error) {
      console.error('Error generating title:', error);
      Alert.alert('Error', 'Failed to generate title');
    } finally {
      setGeneratingTitle(false);
    }
  };

  const handleAnalyzeImage = async (imageUri: string) => {
    setAnalyzingImage(true);
    try {
      const caption = await analyzeImage(imageUri);
      // Add caption to content if it's not already there
      if (content.trim() === '') {
        setContent(caption);
      } else {
        setContent(content + '\n\n' + caption);
      }
    } catch (error) {
      console.error('Error analyzing image:', error);
    } finally {
      setAnalyzingImage(false);
    }
  };

  const handleSave = async () => {
    // Validate inputs
    if (title.trim() === '') {
      Alert.alert(
        'Title Required',
        'Please provide a title for your journal entry.',
        [{ text: 'OK', style: 'default' }]
      );
      return;
    }

    if (content.trim() === '') {
      Alert.alert(
        'Content Required',
        'Please write some content for your journal entry.',
        [{ text: 'OK', style: 'default' }]
      );
      return;
    }

    setLoading(true);
    try {
      console.log('Starting cloud save process...');
      console.log('Title:', title);
      console.log('Content length:', content.length);
      console.log('Number of images:', images.length);

      // Upload images to cloud storage (if any)
      let cloudImageUrls: string[] = [];
      if (images.length > 0) {
        console.log('Uploading images to cloud...');
        cloudImageUrls = await Promise.all(
          images.map(async (uri, index) => {
            console.log(`Uploading image ${index + 1}/${images.length}...`);
            return saveImageLocally(uri); // This now uploads to cloud
          })
        );
        console.log('Images uploaded successfully to cloud');
      }

      // Create entry in cloud database
      console.log('Creating entry in cloud database...');
      const entryId = await createEntry(title.trim(), content.trim(), cloudImageUrls);
      console.log('Entry created successfully with ID:', entryId);

      // Navigate back to timeline
      setLoading(false);

      // Use replace instead of back to ensure clean navigation
      router.replace('/');

      // Show success message after navigation
      setTimeout(() => {
        Alert.alert(
          'Success',
          'Your journal entry has been saved to the cloud.',
          [{ text: 'OK', style: 'default' }]
        );
      }, 300);
    } catch (error) {
      setLoading(false);
      console.error('Error saving entry:', error);

      // More detailed error message
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      Alert.alert(
        'Save Failed',
        `Unable to save your journal entry. ${errorMessage}\n\nPlease check your internet connection and try again.`,
        [{ text: 'OK', style: 'default' }]
      );
    }
  };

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
        <Text style={styles.headerTitle}>New Entry</Text>
        <TouchableOpacity
          style={styles.headerButton}
          onPress={handleSave}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color={Colors.brown} />
          ) : (
            <Ionicons name="checkmark" size={28} color={Colors.brown} />
          )}
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Title Input */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionLabel}>Title</Text>
              <TouchableOpacity
                onPress={handleGenerateTitle}
                disabled={generatingTitle}
                style={styles.aiButton}
              >
                {generatingTitle ? (
                  <ActivityIndicator size="small" color={Colors.brown} />
                ) : (
                  <>
                    <Ionicons name="sparkles" size={16} color={Colors.brown} />
                    <Text style={styles.aiButtonText}>AI Suggest</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.titleInput}
              placeholder="A poetic title..."
              placeholderTextColor={Colors.gray}
              value={title}
              onChangeText={setTitle}
              maxLength={100}
            />
          </View>

          {/* Content Input */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Content</Text>
            <TextInput
              style={styles.contentInput}
              placeholder="Begin your story..."
              placeholderTextColor={Colors.gray}
              value={content}
              onChangeText={setContent}
              multiline
              textAlignVertical="top"
            />
          </View>

          {/* Images Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionLabel}>Images (Max 4)</Text>
              {analyzingImage && (
                <ActivityIndicator size="small" color={Colors.brown} />
              )}
            </View>

            <View style={styles.imagesGrid}>
              {images.map((uri, index) => (
                <View key={index} style={styles.imageContainer}>
                  <Image
                    source={{ uri }}
                    style={styles.imagePreview}
                    contentFit="cover"
                  />
                  <TouchableOpacity
                    style={styles.removeImageButton}
                    onPress={() => removeImage(index)}
                  >
                    <Ionicons name="close-circle" size={24} color={Colors.white} />
                  </TouchableOpacity>
                </View>
              ))}

              {images.length < 4 && (
                <TouchableOpacity
                  style={styles.addImageButton}
                  onPress={pickImages}
                >
                  <Ionicons name="add" size={32} color={Colors.brown} />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Preview Button */}
          {title && content && (
            <TouchableOpacity style={styles.previewButton}>
              <Ionicons name="eye-outline" size={20} color={Colors.brown} />
              <Text style={styles.previewButtonText}>Preview Layout</Text>
            </TouchableOpacity>
          )}

          <View style={styles.spacer} />
        </ScrollView>
      </KeyboardAvoidingView>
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
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: Fonts.serif,
    fontSize: 24,
    color: Colors.charcoal,
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.margin,
  },
  section: {
    marginBottom: 32,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionLabel: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.brown,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  aiButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: Colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.brown,
  },
  aiButtonText: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.brown,
  },
  titleInput: {
    fontFamily: Fonts.serif,
    fontSize: 28,
    color: Colors.charcoal,
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.lightGray,
  },
  contentInput: {
    fontFamily: Fonts.sans,
    fontSize: 16,
    color: Colors.charcoal,
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: 16,
    minHeight: 200,
    borderWidth: 1,
    borderColor: Colors.lightGray,
    lineHeight: 24,
  },
  imagesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  imageContainer: {
    width: '48%',
    aspectRatio: 1,
    position: 'relative',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
    backgroundColor: Colors.lightGray,
  },
  removeImageButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 12,
  },
  addImageButton: {
    width: '48%',
    aspectRatio: 1,
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.brown,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.brown,
    marginTop: 16,
  },
  previewButtonText: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: Colors.brown,
  },
  spacer: {
    height: 40,
  },
});
