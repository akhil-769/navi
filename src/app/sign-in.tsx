import { useRouter } from 'expo-router';
import { useState } from 'react';

import { AuthForm } from '@/components/AuthForm';
import { CheckEmail } from '@/components/CheckEmail';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { useSession } from '@/providers/SessionProvider';

export default function SignIn() {
  const { signIn } = useSession();
  const router = useRouter();
  const [unconfirmed, setUnconfirmed] = useState<{ email: string; password: string } | null>(null);

  return (
    <Screen keyboard edges={['bottom']}>
      {unconfirmed ? (
        <CheckEmail {...unconfirmed} justSent={false} onBack={() => setUnconfirmed(null)} />
      ) : (
        <AuthForm
          title="Welcome back"
          subtitle="Log in to continue with NaVi."
          submitLabel="Log in"
          onSubmit={async (email, password) => {
            if ((await signIn(email, password)).needsEmailConfirmation) setUnconfirmed({ email, password });
          }}
          onForgot={(email) => router.push({ pathname: '/forgot-password', params: { email } })}
          footer={<PrimaryButton title="New here? Create an account" variant="ghost" onPress={() => router.replace('/sign-up')} />}
        />
      )}
    </Screen>
  );
}
