import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Supabase configuration from environment
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase environment variables');
}

// Create singleton Supabase client
let supabaseInstance: SupabaseClient | null = null;

/**
 * Get or create the Supabase client instance
 */
export const getSupabase = (): SupabaseClient => {
  if (!supabaseInstance) {
    supabaseInstance = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
      global: {
        headers: {
          'x-app-name': 'lumina-journal',
        },
      },
    });
  }
  return supabaseInstance;
};

/**
 * Initialize Supabase connection and ensure bucket exists
 */
export const initSupabase = async (): Promise<void> => {
  try {
    const supabase = getSupabase();

    // Check if bucket exists, create if not
    const { data: buckets, error: listError } = await supabase.storage.listBuckets();

    if (listError) {
      console.warn('Could not list buckets:', listError.message);
      return;
    }

    const bucketExists = buckets?.some(b => b.name === 'journal-images');

    if (!bucketExists) {
      console.log('Creating journal-images bucket...');
      const { error: createError } = await supabase.storage.createBucket('journal-images', {
        public: true,
        fileSizeLimit: 52428800, // 50MB
        allowedMimeTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic', 'image/heif'],
      });

      if (createError) {
        // Bucket might already exist (race condition), ignore 409 errors
        if (!createError.message.includes('already exists') && createError.message !== 'The resource already exists') {
          console.warn('Could not create bucket:', createError.message);
        }
      } else {
        console.log('Bucket created successfully');
      }
    }

    console.log('Supabase initialized successfully');
  } catch (error) {
    // Don't throw errors during initialization - app should still work
    console.warn('Supabase initialization warning:', error);
  }
};
