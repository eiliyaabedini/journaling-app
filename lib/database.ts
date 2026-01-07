// Platform-specific database implementation
// Metro bundler automatically resolves to the correct platform file:
// - database.native.ts on iOS/Android (uses Supabase cloud sync)
// - database.web.ts on Web (uses localStorage fallback)

export type { JournalEntry, JournalPage } from './database.native';
export {
  initDatabase,
  createEntry,
  getAllEntries,
  getEntry,
  updateEntry,
  deleteEntry,
  saveImageLocally,
  paginateContent,
  uploadImageToCloud,
} from './database.native';
