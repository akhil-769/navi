import { AnimatedLogo } from '@/components/logo/AnimatedLogo';

/** The NaVi logo on the website, where it draws itself. Logo.tsx is the phone app's still picture. */
export function Logo({ size = 88 }: { size?: number }) {
  return <AnimatedLogo small={size < 60} style={{ height: size, width: size * (888 / 348) }} />;
}
