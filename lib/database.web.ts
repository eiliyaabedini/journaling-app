// Web fallback implementation using localStorage
// This provides a simplified storage layer for web builds
// Primary platform is native (iOS/Android)

export interface JournalEntry {
  id: number;
  title: string;
  content: string;
  images: string; // JSON array of image URIs
  createdAt: string;
  updatedAt: string;
}

export interface JournalPage {
  type: 'text' | 'image';
  content: string; // Text content or JSON array of image URIs
  pageNumber: number;
}

const STORAGE_KEY = 'lumina_journal_entries';
let nextId = 1;
let initialized = false;

// In-memory storage for web (could be upgraded to IndexedDB)
let entries: JournalEntry[] = [];

const loadFromStorage = (): void => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      entries = JSON.parse(stored);
      // Find the highest ID to set nextId
      if (entries.length > 0) {
        nextId = Math.max(...entries.map(e => e.id)) + 1;
      }
    }
  } catch (error) {
    console.error('Error loading from localStorage:', error);
    entries = [];
  }
};

const saveToStorage = (): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch (error) {
    console.error('Error saving to localStorage:', error);
  }
};

export const initDatabase = async (): Promise<void> => {
  if (!initialized) {
    loadFromStorage();
    initialized = true;
    console.log('Web database initialized (localStorage fallback)');
  }
};

export const createEntry = async (
  title: string,
  content: string,
  images: string[]
): Promise<number> => {
  const now = new Date().toISOString();
  const newEntry: JournalEntry = {
    id: nextId++,
    title,
    content,
    images: JSON.stringify(images),
    createdAt: now,
    updatedAt: now,
  };

  entries.push(newEntry);
  saveToStorage();

  return newEntry.id;
};

export const getAllEntries = async (): Promise<JournalEntry[]> => {
  // Sort by createdAt DESC
  return [...entries].sort((a, b) =>
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
};

export const getEntry = async (id: number): Promise<JournalEntry | null> => {
  return entries.find(e => e.id === id) || null;
};

export const updateEntry = async (
  id: number,
  title: string,
  content: string,
  images: string[]
): Promise<void> => {
  const index = entries.findIndex(e => e.id === id);
  if (index !== -1) {
    entries[index] = {
      ...entries[index],
      title,
      content,
      images: JSON.stringify(images),
      updatedAt: new Date().toISOString(),
    };
    saveToStorage();
  }
};

export const deleteEntry = async (id: number): Promise<void> => {
  entries = entries.filter(e => e.id !== id);
  saveToStorage();
};

export const saveImageLocally = async (sourceUri: string): Promise<string> => {
  // On web, we can't actually save files locally in the same way
  // Just return the original URI (in a real app, you might upload to a server)
  console.warn('Web: Image saving is limited. Returning original URI.');
  return sourceUri;
};

// Helper function to paginate content (same logic as native)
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
