import { useRouter } from 'expo-router';

import { AuthForm } from '@/components/AuthForm';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { useSession } from '@/providers/SessionProvider';

export default function SignUp() {
  const { signUp } = useSession();
  const router = useRouter();

  return (
    <Screen keyboard edges={['bottom']}>
      <AuthForm
        title="Create your account"
        subtitle="Your account keeps your conversations and check-ins private to you."
        submitLabel="Create account"
        passwordAutoComplete="new-password"
        onSubmit={async (email, password) => {
          const { needsEmailConfirmation } = await signUp(email, password);
          if (needsEmailConfirmation) {
            return `Almost done! We sent a confirmation link to ${email}. Open the link, then come back here and log in.`;
          }
        }}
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
