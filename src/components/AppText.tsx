import { Text, type TextProps } from 'react-native';

import { colors, typography, type TypographyVariant } from '@/constants/theme';

type Props = TextProps & {
  variant?: TypographyVariant;
  color?: string;
  center?: boolean;
};

/** All text in the app goes through this so typography stays consistent. */
export function AppText({ variant = 'body', color = colors.text, center, style, ...rest }: Props) {
  return (
    <Text
      {...rest}
      style={[typography[variant], { color }, center && { textAlign: 'center' }, style]}
    />
  );
}
