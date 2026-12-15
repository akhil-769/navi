import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

import { colors } from '@/constants/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

type Props = {
  /** Ionicons name. Plain strings from content files are accepted. */
  name: IconName | (string & {});
  size?: number;
  color?: string;
};

export function Icon({ name, size = 22, color = colors.forest }: Props) {
  return <Ionicons name={name as IconName} size={size} color={color} />;
}
