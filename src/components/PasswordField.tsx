import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { TextField } from '@/components/TextField';
import { colors, MIN_TOUCH } from '@/constants/theme';

type Props = {
  label?: string;
  /** A password being chosen, rather than one typed to log in. */
  isNew?: boolean;
  value: string;
  onChangeText: (text: string) => void;
  error?: string | null;
  onSubmitEditing?: () => void;
};

/** A password box with a way to see what was typed. */
export function PasswordField({ label = 'Password', isNew = false, ...rest }: Props) {
  const [shown, setShown] = useState(false);
  return (
    <View>
      <TextField
        label={label}
        secureTextEntry={!shown}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete={isNew ? 'new-password' : 'password'}
        textContentType={isNew ? 'newPassword' : 'password'}
        placeholder={isNew ? 'At least 8 characters, with a number' : 'Your password'}
        {...rest}
      />
      <Pressable onPress={() => setShown((s) => !s)} accessibilityRole="button" style={styles.toggle}>
        <AppText variant="label" color={colors.royal}>
          {shown ? 'Hide password' : 'Show password'}
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  toggle: { alignSelf: 'flex-end', minHeight: MIN_TOUCH, justifyContent: 'center' },
});
