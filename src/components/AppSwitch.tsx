import { Platform, Switch, type SwitchProps } from 'react-native';

import { colors } from '@/constants/theme';

/** The on/off switch, in NaVi's colours everywhere (browsers need their own setting for the "on" knob). */
export function AppSwitch(props: SwitchProps) {
  return (
    <Switch
      trackColor={{ true: colors.sageDeep, false: colors.control }}
      thumbColor={colors.white}
      {...(Platform.OS === 'web' ? ({ activeThumbColor: colors.white } as object) : null)}
      {...props}
    />
  );
}
