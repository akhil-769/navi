import { useRouter } from 'expo-router';

import { AuthForm } from '@/components/AuthForm';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { useSession } from '@/providers/SessionProvider';

export default function SignIn() {
  const { signIn } = useSession();
  const router = useRouter();

  return (
    <Screen keyboard edges={['bottom']}>
      <AuthForm
        title="Welcome back"
        subtitle="Log in to continue with NaVi."
        submitLabel="Log in"
        onSubmit={signIn}
        footer={
          <PrimaryButton
            title="New here? Create an account"
            variant="ghost"
            onPress={() => router.replace('/sign-up')}
          />
        }
      />
    </Screen>
  );
}
