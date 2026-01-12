/**
 * Cloud-synced database implementation using Supabase
 * This implementation stores data in Supabase Postgres and images in Supabase Storage
 */

import { getSupabase } from './supabase';
import * as ImageManipulator from 'expo-image-manipulator';
import { Platform } from 'react-native';

export interface JournalEntry {
  id: string; // UUID from Supabase
  user_id: string;
  title: string;
  content: string;
  images: string[]; // Array of cloud image URLs
  pages?: JournalPage[]; // JSONB array of pages
  created_at: string;
  updated_at: string;
}

export interface JournalPage {
  type: 'text' | 'image';
  content: string;
  pageNumber: number;
}

/**
 * Get the current user ID from AiPass session
 */
const getUserId = async (): Promise<string> => {
  const supabase = getSupabase();
  const { data: { session } } = await supabase.auth.getSession();

  if (!session?.user?.id) {
    // Fallback to a device-specific ID if no auth session
    // In production, this should require authentication
    return 'anonymous';
  }

  return session.user.id;
};

/**
 * Initialize cloud database
 */
export const initDatabase = async (): Promise<void> => {
  try {
    const supabase = getSupabase();

    // Test connection
    const { error } = await supabase.from('journal_entries').select('id').limit(1);

    if (error) {
      console.warn('Database connection warning:', error.message);
    } else {
      console.log('Cloud database connected successfully');
    }

    // Check if bucket exists
    const { data: buckets } = await supabase.storage.listBuckets();
    const bucketExists = buckets?.some(b => b.name === 'journal-images');

    if (!bucketExists) {
      console.log('Creating journal-images bucket...');
      const { error: bucketError } = await supabase.storage.createBucket('journal-images', {
        public: true,
        fileSizeLimit: 52428800, // 50MB
        allowedMimeTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic', 'image/heif'],
      });

      if (bucketError && !bucketError.message.includes('already exists')) {
        console.warn('Bucket creation warning:', bucketError.message);
      }
    }
  } catch (error) {
    console.warn('Init database warning:', error);
  }
};

/**
 * Upload image to Supabase Storage
 */
export const uploadImageToCloud = async (localUri: string, userId: string): Promise<string> => {
  try {
    const supabase = getSupabase();

    // Compress image before upload (reduce size for faster uploads)
    const manipulatedImage = await ImageManipulator.manipulateAsync(
      localUri,
      [{ resize: { width: 1920 } }], // Max width 1920px
      {
        compress: 0.8,
        format: ImageManipulator.SaveFormat.JPEG,
      }
    );

    // Generate unique filename
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(7);
    const filename = `${userId}/${timestamp}_${randomId}.jpg`;

    // Fetch the image as blob
    const response = await fetch(manipulatedImage.uri);
    const blob = await response.blob();

    // Convert blob to ArrayBuffer for Supabase
    const arrayBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = reject;
      reader.readAsArrayBuffer(blob);
    });

    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from('journal-images')
      .upload(filename, arrayBuffer, {
        contentType: 'image/jpeg',
        upsert: false,
      });

    if (error) {
      console.error('Upload error:', error);
      throw new Error(`Failed to upload image: ${error.message}`);
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('journal-images')
      .getPublicUrl(data.path);

    console.log('Image uploaded successfully:', publicUrl);
    return publicUrl;
  } catch (error) {
    console.error('Error uploading image to cloud:', error);
    throw error;
  }
};

/**
 * Save image locally (kept for backward compatibility, but now uploads to cloud)
 */
export const saveImageLocally = async (sourceUri: string): Promise<string> => {
  const userId = await getUserId();
  return uploadImageToCloud(sourceUri, userId);
};

/**
 * Create a new journal entry in the cloud
 */
export const createEntry = async (
  title: string,
  content: string,
  images: string[]
): Promise<string> => {
  try {
    const supabase = getSupabase();
    const userId = await getUserId();

    console.log('Creating cloud entry for user:', userId);

    // Paginate content
    const pages = paginateContent(content, images);

    // Create entry in Supabase
    const { data, error } = await supabase
      .from('journal_entries')
      .insert({
        user_id: userId,
        title,
        content,
        images: images, // JSONB array
        pages: pages, // JSONB array
      })
      .select()
      .single();

    if (error) {
      console.error('Create entry error:', error);
      throw new Error(`Failed to create entry: ${error.message}`);
    }

    console.log('Entry created successfully:', data.id);
    return data.id;
  } catch (error) {
    console.error('Error creating entry:', error);
    throw error;
  }
};

/**
 * Get all journal entries for the current user
 */
export const getAllEntries = async (): Promise<JournalEntry[]> => {
  try {
    const supabase = getSupabase();
    const userId = await getUserId();

    const { data, error } = await supabase
      .from('journal_entries')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Get entries error:', error);
      throw new Error(`Failed to fetch entries: ${error.message}`);
    }

    // Transform database format to app format
    return (data || []).map(entry => ({
      id: entry.id,
      user_id: entry.user_id,
      title: entry.title,
      content: entry.content,
      images: Array.isArray(entry.images) ? entry.images : [],
      pages: entry.pages || [],
      created_at: entry.created_at,
      updated_at: entry.updated_at,
    }));
  } catch (error) {
    console.error('Error getting entries:', error);
    return [];
  }
};

/**
 * Get a single journal entry by ID
 */
export const getEntry = async (id: string): Promise<JournalEntry | null> => {
  try {
    const supabase = getSupabase();
    const userId = await getUserId();

    const { data, error } = await supabase
      .from('journal_entries')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (error) {
      console.error('Get entry error:', error);
      return null;
    }

    return {
      id: data.id,
      user_id: data.user_id,
      title: data.title,
      content: data.content,
      images: Array.isArray(data.images) ? data.images : [],
      pages: data.pages || [],
      created_at: data.created_at,
      updated_at: data.updated_at,
    };
  } catch (error) {
    console.error('Error getting entry:', error);
    return null;
  }
};

/**
 * Update an existing journal entry
 */
export const updateEntry = async (
  id: string,
  title: string,
  content: string,
  images: string[]
): Promise<void> => {
  try {
    const supabase = getSupabase();
    const userId = await getUserId();

    const pages = paginateContent(content, images);

    const { error } = await supabase
      .from('journal_entries')
      .update({
        title,
        content,
        images: images,
        pages: pages,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      console.error('Update entry error:', error);
      throw new Error(`Failed to update entry: ${error.message}`);
    }

    console.log('Entry updated successfully');
  } catch (error) {
    console.error('Error updating entry:', error);
    throw error;
  }
};

/**
 * Delete a journal entry
 */
export const deleteEntry = async (id: string): Promise<void> => {
  try {
    const supabase = getSupabase();
    const userId = await getUserId();

    // Get entry to delete associated images
    const entry = await getEntry(id);

    // Delete images from storage
    if (entry && entry.images.length > 0) {
      const imagePaths = entry.images.map(url => {
        // Extract path from public URL
        const match = url.match(/journal-images\/(.+)$/);
        return match ? match[1] : null;
      }).filter(Boolean) as string[];

      if (imagePaths.length > 0) {
        await supabase.storage.from('journal-images').remove(imagePaths);
      }
    }

    // Delete entry from database
    const { error } = await supabase
      .from('journal_entries')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      console.error('Delete entry error:', error);
      throw new Error(`Failed to delete entry: ${error.message}`);
    }

    console.log('Entry deleted successfully');
  } catch (error) {
    console.error('Error deleting entry:', error);
    throw error;
  }
};

/**
 * Helper function to paginate content
 */
export const paginateContent = (
  content: string,
  images: string[]
): JournalPage[] => {
  const pages: JournalPage[] = [];
  const paragraphs = content.split('\n\n').filter(p => p.trim());

  // Calculate text pages (roughly 600 chars per page for mobile)
  const charsPerPage = 600;
  let currentText = '';
  let pageNumber = 1;

  for (const paragraph of paragraphs) {
    if ((currentText + paragraph).length > charsPerPage && currentText) {
      pages.push({
        type: 'text',
        content: currentText.trim(),
        pageNumber: pageNumber++,
      });
      currentText = paragraph + '\n\n';
    } else {
      currentText += paragraph + '\n\n';
    }
  }

  if (currentText.trim()) {
    pages.push({
      type: 'text',
      content: currentText.trim(),
      pageNumber: pageNumber++,
    });
  }

  // Add image pages
  if (images.length > 0) {
    pages.push({
      type: 'image',
      content: JSON.stringify(images),
      pageNumber: pageNumber,
    });
  }

  return pages;
};
