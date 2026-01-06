import * as SQLite from 'expo-sqlite';
import { Paths, File, Directory } from 'expo-file-system';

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

let db: SQLite.SQLiteDatabase | null = null;

export const initDatabase = async (): Promise<void> => {
  try {
    db = await SQLite.openDatabaseAsync('lumina_journal.db');

    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS entries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        images TEXT,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );
    `);

    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
};

export const createEntry = async (
  title: string,
  content: string,
  images: string[]
): Promise<number> => {
  if (!db) throw new Error('Database not initialized');

  const now = new Date().toISOString();
  const imageJson = JSON.stringify(images);

  const result = await db.runAsync(
    'INSERT INTO entries (title, content, images, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)',
    title,
    content,
    imageJson,
    now,
    now
  );

  return result.lastInsertRowId;
};

export const getAllEntries = async (): Promise<JournalEntry[]> => {
  if (!db) throw new Error('Database not initialized');

  const rows = await db.getAllAsync<JournalEntry>(
    'SELECT * FROM entries ORDER BY createdAt DESC'
  );

  return rows;
};

export const getEntry = async (id: number): Promise<JournalEntry | null> => {
  if (!db) throw new Error('Database not initialized');

  const row = await db.getFirstAsync<JournalEntry>(
    'SELECT * FROM entries WHERE id = ?',
    id
  );

  return row || null;
};

export const updateEntry = async (
  id: number,
  title: string,
  content: string,
  images: string[]
): Promise<void> => {
  if (!db) throw new Error('Database not initialized');

  const now = new Date().toISOString();
  const imageJson = JSON.stringify(images);

  await db.runAsync(
    'UPDATE entries SET title = ?, content = ?, images = ?, updatedAt = ? WHERE id = ?',
    title,
    content,
    imageJson,
    now,
    id
  );
};

export const deleteEntry = async (id: number): Promise<void> => {
  if (!db) throw new Error('Database not initialized');

  await db.runAsync('DELETE FROM entries WHERE id = ?', id);
};

export const saveImageLocally = async (sourceUri: string): Promise<string> => {
  const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.jpg`;

  // Create directory if it doesn't exist
  const imagesDir = new Directory(Paths.document, 'journal_images');
  if (!imagesDir.exists) {
    await imagesDir.create();
  }

  // Create the destination file
  const destFile = new File(imagesDir, fileName);
  const sourceFile = new File(sourceUri);

  // Copy the image
  await sourceFile.copy(destFile);

  return destFile.uri;
};

// Helper function to paginate content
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
