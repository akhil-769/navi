import { Image } from 'react-native';

import logo from '../../assets/brand/logo.webp';

/** The NaVi logo. The vector original is assets/brand/logo.svg. */
export function Logo({ size = 88 }: { size?: number }) {
  return (
    <Image
      source={logo}
      style={{ height: size, width: size * (888 / 348) }}
      resizeMode="contain"
      accessibilityRole="image"
      accessibilityLabel="NaVi logo"
    />
  );
}
