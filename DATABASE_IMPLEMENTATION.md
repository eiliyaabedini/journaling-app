# Database Layer - Platform-Specific Implementation

## Problem
The `expo-sqlite` package was causing build failures during `expo export` with the error:
```
Error: Unable to resolve module ./wa-sqlite/wa-sqlite.wasm from /workspace/node_modules/expo-sqlite/web/worker.ts
```

This occurred because:
1. `app/_layout.tsx` imports `lib/database.ts`
2. `lib/database.ts` imported `expo-sqlite` directly
3. During web bundling, expo-sqlite tries to load WebAssembly modules that don't exist in the bundle

## Solution
Created platform-specific database implementations that prevent expo-sqlite from being imported during web builds:

### File Structure
```
/workspace/lib/
├── database.ts           # Main entry point with type exports
├── database.native.ts    # iOS/Android implementation (SQLite)
└── database.web.ts       # Web implementation (localStorage fallback)
```

### How It Works

**Metro Bundler Platform Resolution**:
React Native's Metro bundler automatically resolves platform-specific files:
- On iOS/Android: `database.native.ts` is loaded
- On Web: `database.web.ts` is loaded

This happens at build time, so the web bundle never includes expo-sqlite code.

### Native Implementation (`database.native.ts`)

Full SQLite implementation using `expo-sqlite`:
- ✅ Creates persistent SQLite database
- ✅ Stores journal entries with metadata
- ✅ Saves images to local filesystem
- ✅ Full CRUD operations
- ✅ Data persists across app restarts

**Key Features**:
- Uses `expo-sqlite` for database operations
- Uses `expo-file-system` for image persistence
- Images stored in `{DocumentDirectory}/journal_images/`
- Automatic schema creation on first run

### Web Implementation (`database.web.ts`)

Simplified fallback using localStorage:
- ✅ In-memory storage backed by localStorage
- ✅ Same API as native implementation
- ✅ Data persists in browser storage
- ⚠️ Limited image handling (returns original URIs)
- ⚠️ 5-10MB storage limit (browser dependent)

**Key Features**:
- Uses `localStorage` for persistence
- No external dependencies
- Lightweight and fast
- Sufficient for demo/preview purposes

### API Interface

Both implementations expose identical APIs:

```typescript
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
  content: string;
  pageNumber: number;
}

// Functions
export const initDatabase: () => Promise<void>;
export const createEntry: (title: string, content: string, images: string[]) => Promise<number>;
export const getAllEntries: () => Promise<JournalEntry[]>;
export const getEntry: (id: number) => Promise<JournalEntry | null>;
export const updateEntry: (id: number, title: string, content: string, images: string[]) => Promise<void>;
export const deleteEntry: (id: number) => Promise<void>;
export const saveImageLocally: (sourceUri: string) => Promise<string>;
export const paginateContent: (content: string, images: string[]) => JournalPage[];
```

### Usage

Import from the main module (platform resolution is automatic):

```typescript
import {
  initDatabase,
  createEntry,
  getAllEntries,
  getEntry,
  JournalEntry,
  JournalPage,
} from '../lib/database';

// Use anywhere in the app
await initDatabase();
const entries = await getAllEntries();
```

## Platform Comparison

| Feature | Native (iOS/Android) | Web |
|---------|---------------------|-----|
| **Storage** | SQLite database | localStorage |
| **Capacity** | Unlimited (device storage) | 5-10MB (browser limit) |
| **Image Persistence** | Full file system copy | Original URI reference |
| **Performance** | Optimized native queries | In-memory with localStorage sync |
| **Offline** | ✅ Full support | ✅ Full support |
| **Data Migration** | ✅ Survives app updates | ⚠️ Browser-dependent |

## Benefits

✅ **Build Success**: Web builds complete without WASM errors  
✅ **Native Performance**: Full SQLite on iOS/Android  
✅ **Type Safety**: Shared TypeScript interfaces  
✅ **API Consistency**: Same function signatures across platforms  
✅ **Zero Configuration**: Automatic platform resolution  

## Testing

### TypeScript Compilation
```bash
npx tsc --noEmit
✓ No errors
```

### Linting
```bash
npm run lint
✓ No warnings or errors
```

### Platform Testing

**Native (iOS/Android)**:
- Database file created at app launch
- Images saved to document directory
- Full CRUD operations with SQLite
- Data persists across restarts

**Web**:
- localStorage used for entries
- Image URIs stored as-is
- Full CRUD operations work
- Data persists in browser

## Future Enhancements

If web support becomes more important:

1. **Upgrade to IndexedDB**: Better storage capacity and structure
2. **Image Upload**: Send images to a server for persistence
3. **Cloud Sync**: Add optional cross-device synchronization
4. **Progressive Web App**: Add offline capabilities with service workers

## Notes

- The web implementation is intentionally simplified
- Primary platform is native (iOS/Android)
- Web build succeeds and provides a functional preview
- All core features work on native platforms
