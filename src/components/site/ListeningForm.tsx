import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { useEffect } from 'react';

import { Ripple } from '@/components/magicui/ripple';

/**
 * NaVi as a presence rather than a mascot: two soft living shapes (the app's own mark, grown organic)
 * that lean a little towards whoever is there. Decoration only; still under reduced motion.
 */
export function ListeningForm() {
  const reduced = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const x = useSpring(px, { stiffness: 40, damping: 18 });
  const y = useSpring(py, { stiffness: 40, damping: 18 });
  const farX = useTransform(x, (v) => v * 1.9);
  const farY = useTransform(y, (v) => v * 1.9);

  useEffect(() => {
    if (reduced) return;
    const lean = (e: PointerEvent) => {
      px.set((e.clientX / window.innerWidth - 0.5) * 44);
      py.set((e.clientY / window.innerHeight - 0.5) * 44);
    };
    window.addEventListener('pointermove', lean);
    return () => window.removeEventListener('pointermove', lean);
  }, [px, py, reduced]);

  return (
    <div aria-hidden className="pointer-events-none relative aspect-square w-full">
      <Ripple
        mainCircleSize={330}
        mainCircleOpacity={0.75}
        numCircles={5}
        className="mask-[radial-gradient(closest-side,white_70%,transparent)] scale-[0.62] md:scale-100 [--duration:7s] [--foreground:#47694f] [&>div]:bg-sage/5 [&>div]:border-sage-deep/60! [&>div]:shadow-none"
      />
      <motion.div style={{ x, y }} className="absolute inset-[14%]">
        {/* The shadow stays still while the shape turns above it. */}
        <div className="absolute inset-x-[8%] top-[26%] -bottom-[8%] rounded-full bg-leaf/30 blur-3xl" />
        <div className="animate-morph relative size-full rounded-[58%_42%_47%_53%/46%_55%_45%_54%] bg-[radial-gradient(circle_at_32%_26%,#c5d8bd,#8ba888_46%,#47694f)] motion-reduce:animate-none" />
      </motion.div>
      <motion.div style={{ x: farX, y: farY }} className="absolute right-[7%] bottom-[17%] size-[38%]">
        <div className="animate-morph size-full rounded-[58%_42%_47%_53%/46%_55%_45%_54%] bg-[radial-gradient(circle_at_35%_28%,#fdf0cf,#e6be74_62%,#cf9f4c)] opacity-90 [animation-delay:-6s] [animation-direction:reverse] motion-reduce:animate-none" />
      </motion.div>
    </div>
  );
}
