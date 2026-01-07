import { useEffect, useState } from 'react';
import * as Font from 'expo-font';

export const useFonts = () => {
  const [fontsLoaded, setFontsLoaded] = useState(false);

  useEffect(() => {
    const loadFonts = async () => {
      try {
        await Font.loadAsync({
          'CormorantGaramond-Regular': require('../assets/fonts/CormorantGaramond-Regular.ttf'),
          'CormorantGaramond-Bold': require('../assets/fonts/CormorantGaramond-Bold.ttf'),
          'CormorantGaramond-Italic': require('../assets/fonts/CormorantGaramond-Italic.ttf'),
          'Lato-Regular': require('../assets/fonts/Lato-Regular.ttf'),
          'Lato-Bold': require('../assets/fonts/Lato-Bold.ttf'),
        });
        setFontsLoaded(true);
      } catch (error) {
        console.error('Error loading fonts:', error);
        setFontsLoaded(true); // Continue anyway with system fonts
      }
    };

    loadFonts();
  }, []);

  return fontsLoaded;
};
