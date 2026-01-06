# Pager Component - Platform-Specific Implementation

## Problem
The `react-native-pager-view` package was causing build failures during `expo export` with the error:
```
Importing native-only module "react-native/Libraries/Utilities/codegenNativeCommands" on web
```

This occurred because `react-native-pager-view` attempts to import native-only modules that don't exist on the web platform.

## Solution
Created a platform-specific wrapper component that uses different implementations based on the platform:

### File Structure
```
/workspace/components/Pager/
├── index.tsx           # Main entry point with type exports
├── index.native.tsx    # iOS/Android implementation using react-native-pager-view
└── index.web.tsx       # Web implementation using ScrollView
```

### How It Works

1. **Metro Bundler Resolution**: React Native's Metro bundler automatically resolves platform-specific files based on their extensions:
   - On iOS/Android: `index.native.tsx` is loaded
   - On Web: `index.web.tsx` is loaded

2. **Native Implementation** (`index.native.tsx`):
   - Uses `react-native-pager-view` for native horizontal paging
   - Provides smooth page-flipping animations
   - Full native performance

3. **Web Implementation** (`index.web.tsx`):
   - Uses React Native's `ScrollView` with horizontal paging
   - Implements the same API as the native version
   - Falls back gracefully for web browsers

### API
Both implementations expose the same interface:

```typescript
export interface PagerRef {
  setPage: (page: number) => void;
}

interface PagerProps {
  children: React.ReactNode[];
  initialPage?: number;
  onPageSelected?: (e: { nativeEvent: { position: number } }) => void;
  style?: any;
}
```

### Usage
The component is used in `app/story/[id].tsx`:

```typescript
import { Pager, PagerRef } from '../../components/Pager';

const pagerRef = useRef<PagerRef>(null);

<Pager
  ref={pagerRef}
  initialPage={0}
  onPageSelected={(e) => setCurrentPage(e.nativeEvent.position)}
>
  {pages.map((page, index) => (
    <View key={index}>
      {/* Page content */}
    </View>
  ))}
</Pager>
```

## Benefits

✅ **Build Success**: Web builds now complete without native module errors
✅ **Feature Parity**: Horizontal page flipping works identically on all platforms
✅ **Type Safety**: Full TypeScript support across all implementations
✅ **Performance**: Native performance on iOS/Android, optimized ScrollView on web
✅ **Editorial Design**: Maintains the premium, book-like reading experience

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
- **iOS/Android**: Uses `react-native-pager-view` with native animations
- **Web**: Uses `ScrollView` with horizontal paging
- **All platforms**: Maintains the editorial aesthetic with proper page transitions
