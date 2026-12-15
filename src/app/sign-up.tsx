import { useRouter } from 'expo-router';

import { AuthForm } from '@/components/AuthForm';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { useSession } from '@/providers/SessionProvider';

export default function SignUp() {
  const { signUp, isPreview } = useSession();
  const router = useRouter();

  return (
    <Screen keyboard edges={['bottom']}>
      <AuthForm
        title="Create your account"
        subtitle="Your account keeps your conversations and check-ins private to you."
        submitLabel="Create account"
        onSubmit={signUp}
        isPreview={isPreview}
        footer={
          <PrimaryButton
            title="Already have an account? Log in"
            variant="ghost"
            onPress={() => router.replace('/sign-in')}
          />
        }
      />
    </Screen>
  );
}
