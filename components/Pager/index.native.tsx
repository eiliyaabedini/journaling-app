import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import PagerView from 'react-native-pager-view';

export interface PagerRef {
  setPage: (page: number) => void;
}

interface PagerProps {
  children: React.ReactNode[];
  initialPage?: number;
  onPageSelected?: (e: { nativeEvent: { position: number } }) => void;
  style?: any;
}

export const Pager = forwardRef<PagerRef, PagerProps>(
  ({ children, initialPage = 0, onPageSelected, style }, ref) => {
    const pagerRef = useRef<PagerView>(null);

    useImperativeHandle(ref, () => ({
      setPage: (page: number) => {
        pagerRef.current?.setPage(page);
      },
    }));

    return (
      <PagerView
        ref={pagerRef}
        style={style}
        initialPage={initialPage}
        onPageSelected={onPageSelected}
      >
        {children}
      </PagerView>
    );
  }
);

Pager.displayName = 'Pager';
