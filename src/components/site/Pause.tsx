import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

import { MagicCard } from '@/components/magicui/magic-card';
import { Ripple } from '@/components/magicui/ripple';
import { cn } from '@/lib/utils';

const BUBBLES = 28;
const STEPS = [
  { text: 'Breathe in', seconds: 4, scale: 1.45 },
  { text: 'Hold', seconds: 2, scale: 1.45 },
  { text: 'And out', seconds: 6, scale: 1 },
];

const card = { gradientColor: '#dbe6d5', gradientFrom: '#8ba888', gradientTo: '#e6be74', gradientOpacity: 0.7, gradientSize: 260 };

/** Two of the app's calm toys, working right on the page. */
export function Pause() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-24 md:py-36">
      <div className="max-w-xl">
        <h2 className="font-display text-4xl leading-[1.12] md:text-5xl">Not in the mood to talk? Stay anyway.</h2>
        <p className="mt-5 text-muted">These work right here, no account needed. The app has a sand garden and a spinner too.</p>
      </div>
      <div className="mt-12 grid gap-5 md:grid-cols-[7fr_5fr]">
        <BubbleWrap />
        <Breathe />
      </div>
    </section>
  );
}

function BubbleWrap() {
  const [popped, setPopped] = useState<ReadonlySet<number>>(new Set());
  const done = popped.size === BUBBLES;
  return (
    <MagicCard {...card} className="rounded-[2.5rem]">
      <div className="p-6 md:p-10">
        <div className="flex min-h-12 items-center justify-between gap-4">
          <h3 className="font-strong text-xl">Bubble wrap</h3>
          {popped.size > 0 && (
            <button type="button" onClick={() => setPopped(new Set())} className="min-h-12 rounded-full px-4 font-strong text-base text-sage-deep hover:bg-mist">
              {done ? 'All popped. New sheet' : 'New sheet'}
            </button>
          )}
        </div>
        <div className="mt-5 grid grid-cols-7 gap-1.5 md:gap-3">
          {Array.from({ length: BUBBLES }, (_, i) => {
            const flat = popped.has(i);
            return (
              <button
                key={i}
                type="button"
                aria-label={flat ? `Bubble ${i + 1}, popped` : `Pop bubble ${i + 1}`}
                onClick={() => setPopped((p) => new Set(p).add(i))}
                className={cn(
                  'aspect-square rounded-full transition-[transform,box-shadow,background] duration-200',
                  flat
                    ? 'scale-90 bg-mist shadow-[inset_0_3px_7px_#22372c3d]'
                    : 'bg-[radial-gradient(circle_at_32%_26%,#fff,#c5d8bd_42%,#8ba888)] shadow-[0_5px_10px_-4px_#22372c73] hover:scale-105 active:scale-90',
                )}
              />
            );
          })}
        </div>
      </div>
    </MagicCard>
  );
}

function Breathe() {
  const reduced = useReducedMotion();
  const [step, setStep] = useState<number | null>(null);
  const now = step === null ? null : STEPS[step % STEPS.length];

  useEffect(() => {
    if (step === null) return;
    const t = setTimeout(() => setStep(step + 1), STEPS[step % STEPS.length].seconds * 1000);
    return () => clearTimeout(t);
  }, [step]);

  return (
    <MagicCard {...card} className="rounded-[2.5rem]">
      <div className="flex h-full flex-col p-6 md:p-10">
        <h3 className="flex min-h-12 items-center font-strong text-xl">One slow breath</h3>
        <button
          type="button"
          onClick={() => setStep(step === null ? 0 : null)}
          className="relative mt-5 flex min-h-72 w-full flex-1 items-center justify-center overflow-hidden rounded-3xl">
          <Ripple mainCircleSize={150} mainCircleOpacity={0.22} numCircles={3} className="mask-none [--duration:8s] [--foreground:#47694f] [&>div]:bg-sage/15 [&>div]:shadow-none" />
          <motion.span
            aria-hidden
            className="absolute size-36 rounded-full bg-[radial-gradient(circle_at_35%_28%,#fdf0cf,#e6be74_75%)]"
            animate={{ scale: reduced ? 1 : (now?.scale ?? 1) }}
            transition={{ duration: now?.seconds ?? 0.8, ease: 'easeInOut' }}
          />
          <span className="relative font-strong text-lg">{now ? now.text : 'Begin'}</span>
        </button>
        <p className="mt-4 min-h-7 text-center text-base text-muted">{now ? 'Tap to stop' : 'In for four, hold for two, out for six'}</p>
      </div>
    </MagicCard>
  );
}
