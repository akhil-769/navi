import { Platform, useWindowDimensions } from 'react-native';

import { PHONE_WIDTH, SIDEBAR_WIDTH, WIDE_FROM } from '@/constants/theme';

/** True in a laptop-sized browser window, where NaVi fills the screen with a side menu and columns. */
export function useWide(): boolean {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= WIDE_FROM;
}

/** The width a main page is drawn at: beside the menu on laptops, never wider than a phone on tablets. */
export function useAppWidth(): number {
  const { width } = useWindowDimensions();
  const wide = useWide();
  if (Platform.OS !== 'web') return width;
  return wide ? width - SIDEBAR_WIDTH : Math.min(width, PHONE_WIDTH);
}
