import { Platform, useWindowDimensions } from 'react-native';

import { PHONE_WIDTH } from '@/constants/theme';

/** The width NaVi is drawn at. In a browser this is never wider than a phone (see PhoneFrame). */
export function useAppWidth(): number {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' ? Math.min(width, PHONE_WIDTH) : width;
}
