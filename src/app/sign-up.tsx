import { useRouter } from 'expo-router';
import { useState } from 'react';

import { AuthForm } from '@/components/AuthForm';
import { CheckEmail } from '@/components/CheckEmail';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { useSession } from '@/providers/SessionProvider';

export default function SignUp() {
  const { signUp } = useSession();
  const router = useRouter();
  const [waiting, setWaiting] = useState<{ email: string; password: string } | null>(null);

  return (
    <Screen keyboard edges={['bottom']}>
      {waiting ? (
        <CheckEmail {...waiting} justSent onBack={() => setWaiting(null)} />
      ) : (
        <AuthForm
          title="Create your account"
          subtitle="Your account keeps your conversations and check-ins private to you."
          submitLabel="Create account"
          isNew
          onSubmit={async (email, password) => {
            if ((await signUp(email, password)).needsEmailConfirmation) setWaiting({ email, password });
          }}
          onForgot={(email) => router.push({ pathname: '/forgot-password', params: { email } })}
          footer={<PrimaryButton title="Already have an account? Log in" variant="ghost" onPress={() => router.replace('/sign-in')} />}
        />
      )}
    </Screen>
  );
}
