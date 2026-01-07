import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { ScrollView, View, StyleSheet, Dimensions } from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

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
    const scrollViewRef = useRef<ScrollView>(null);
    const [currentPage, setCurrentPage] = useState(initialPage);

    useImperativeHandle(ref, () => ({
      setPage: (page: number) => {
        scrollViewRef.current?.scrollTo({
          x: page * SCREEN_WIDTH,
          animated: true,
        });
        setCurrentPage(page);
      },
    }));

    const handleScroll = (event: any) => {
      const offsetX = event.nativeEvent.contentOffset.x;
      const page = Math.round(offsetX / SCREEN_WIDTH);

      if (page !== currentPage) {
        setCurrentPage(page);
        onPageSelected?.({
          nativeEvent: { position: page },
        });
      }
    };

    return (
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScroll}
        scrollEventThrottle={16}
        style={style}
        contentOffset={{ x: initialPage * SCREEN_WIDTH, y: 0 }}
      >
        {React.Children.map(children, (child, index) => (
          <View key={index} style={styles.page}>
            {child}
          </View>
        ))}
      </ScrollView>
    );
  }
);

Pager.displayName = 'Pager';

const styles = StyleSheet.create({
  page: {
    width: SCREEN_WIDTH,
  },
});
