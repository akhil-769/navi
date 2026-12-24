import './site.css';

import { useFonts } from 'expo-font';
import { useRouter } from 'expo-router';
import { MotionConfig } from 'motion/react';
import { useRef } from 'react';

import { BlurFade } from '@/components/magicui/blur-fade';
import { LightRays } from '@/components/magicui/light-rays';
import { Marquee } from '@/components/magicui/marquee';
import { RippleButton } from '@/components/magicui/ripple-button';
import { ScrollProgress } from '@/components/magicui/scroll-progress';
import { ShimmerButton } from '@/components/magicui/shimmer-button';
import { TextReveal } from '@/components/magicui/text-reveal';
import { WordRotate } from '@/components/magicui/word-rotate';
import { config } from '@/constants/config';
import { useSession } from '@/providers/SessionProvider';

import displayFont from '../../../assets/fonts/YoungSerif-Regular.ttf';
import { Conversation } from './Conversation';
import { EVERYDAY, HONEST, PASSING_THOUGHTS, PROMISE, UNDERNEATH } from './content';
import { ListeningForm } from './ListeningForm';
import { Pause } from './Pause';

/** The website's front page. Built with Magic UI components (src/components/magicui). */
export function Landing() {
  useFonts({ 'YoungSerif-Regular': displayFont });
  const router = useRouter();
  const scroller = useRef<HTMLDivElement>(null);
  const { notice, clearNotice } = useSession();
  const begin = () => router.push('/sign-up');

  return (
    <MotionConfig reducedMotion="user">
    <div ref={scroller} className="navi-site absolute inset-0 overflow-x-hidden overflow-y-auto">
      <ScrollProgress container={scroller} className="h-1 from-sage via-sage-deep to-honey" />

      <header className="relative overflow-hidden">
        <LightRays color="#f0cf8a" count={6} blur={44} speed={18} length="95vh" className="[&_.mix-blend-screen]:mix-blend-multiply" />
        <div className="relative z-10 mx-auto flex max-w-6xl flex-wrap items-baseline justify-between gap-x-6 px-6 pt-7">
          <p className="font-display text-3xl">NaVi</p>
          <p className="text-base text-muted">{config.tagline}</p>
        </div>

        {notice && (
          <div role="alert" className="relative mx-auto mt-5 max-w-6xl px-6">
            <div className="flex items-center gap-4 rounded-2xl bg-white px-5 py-3">
              <p className="flex-1">{notice}</p>
              <button type="button" onClick={clearNotice} aria-label="Dismiss" className="size-12 rounded-full text-2xl hover:bg-mist">
                ×
              </button>
            </div>
          </div>
        )}

        <div className="relative mx-auto grid max-w-6xl items-center px-6 pt-8 pb-20 md:min-h-[calc(100dvh-6rem)] md:grid-cols-[7fr_5fr] md:pt-0">
          <div className="absolute -top-5 -right-14 w-[min(16rem,34vh)] md:static md:order-2 md:w-[125%] md:max-w-none md:justify-self-center">
            <ListeningForm />
          </div>
          <div className="relative z-10 pt-[min(13rem,21vh)] md:pt-0">
            <BlurFade duration={0.9} offset={14} blur="10px">
              <h1 className="font-display text-[clamp(3rem,16.4vw,4.6rem)] md:text-[clamp(6rem,13vw,9.5rem)] leading-[0.95] tracking-[-0.035em]">“I’m fine.”</h1>
            </BlurFade>
            <BlurFade delay={0.7} duration={0.9}>
              {/* The rotating line is decoration; the sentence below carries the meaning. */}
              <div aria-hidden className="mt-3 flex h-20 items-start font-display text-[1.6rem] leading-[1.35] text-sage-deep md:h-20 md:text-[2.1rem]">
                <WordRotate
                  words={UNDERNEATH.map((u) => u.text)}
                  duration={3800}
                  motionProps={{
                    initial: { opacity: 0, y: 18, filter: 'blur(6px)' },
                    animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
                    exit: { opacity: 0, y: -14, filter: 'blur(6px)' },
                    transition: { duration: 0.55, ease: 'easeOut' },
                  }}
                />
              </div>
              <p className="mt-4 max-w-[31rem] text-[1.2rem]">
                Some things are hard to say to anyone. NaVi is an AI companion for the part after “I’m fine”. It listens first,
                in English, <span lang="te">తెలుగు</span>, Tenglish or <span lang="hi">हिन्दी</span>.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <ShimmerButton
                  onClick={begin}
                  background="#22372c"
                  shimmerColor="#e6be74"
                  shimmerDuration="4s"
                  shimmerSize="0.1em"
                  className="min-h-14 px-9 font-strong text-lg text-cream">
                  <span className="relative z-10">Get Started</span>
                </ShimmerButton>
                <RippleButton
                  onClick={() => router.push('/sign-in')}
                  rippleColor="#8ba888"
                  className="min-h-14 rounded-full border border-sage-deep/50 bg-cream/70 px-7 font-strong text-lg hover:bg-mist">
                  I already have an account
                </RippleButton>
              </div>
              <p className="mt-5 text-base text-muted">
                Free, for adults aged {config.minimumAge}+. NaVi is a supportive companion, not a medical service.
              </p>
            </BlurFade>
          </div>
        </div>
      </header>

      <div aria-hidden className="border-y border-border bg-cream-deep py-3">
        <Marquee pauseOnHover repeat={3} className="[--duration:70s] [--gap:3.5rem]">
          {PASSING_THOUGHTS.map((t) => (
            <span key={t.text} lang={t.lang} className="font-display text-2xl whitespace-nowrap text-sage-deep">
              {t.text}
            </span>
          ))}
        </Marquee>
      </div>

      <main>
        <Conversation />

        <section className="bg-leaf text-cream">
          <TextReveal container={scroller} className="h-[165vh] font-display">
            {PROMISE}
          </TextReveal>
        </section>

        <Pause />

        <section className="bg-cream-deep">
          <div className="mx-auto max-w-6xl px-6 py-24 md:py-32">
            <h2 className="max-w-xl font-display text-4xl leading-[1.12] md:text-5xl">Small enough for an ordinary Tuesday.</h2>
            <dl className="mt-12 grid gap-x-16 gap-y-10 md:grid-cols-2">
              {EVERYDAY.map((e) => (
                <div key={e.title}>
                  <dt className="font-strong text-[1.35rem] leading-snug">{e.title}</dt>
                  <dd className="mt-2 max-w-md text-muted">{e.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 py-24 md:py-36">
          <h2 className="font-display text-4xl leading-[1.12] md:text-5xl">What NaVi won’t pretend.</h2>
          <ul className="mt-12">
            {HONEST.map((h) => (
              <li key={h.title} className="grid gap-2 border-t border-border py-8 md:grid-cols-2 md:gap-16">
                <h3 className="font-display text-2xl leading-snug md:text-[1.8rem]">{h.title}</h3>
                <p className="max-w-lg text-muted">{h.text}</p>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-col gap-5 rounded-3xl bg-mist p-7 md:flex-row md:items-center md:justify-between md:p-9">
            <p className="max-w-2xl">
              If you are in danger or thinking about harming yourself, please don’t wait for an app. In India, call{' '}
              <a href="tel:112" className="font-strong underline">112</a>, or talk to a Tele-MANAS counsellor on{' '}
              <a href="tel:14416" className="font-strong underline">14416</a>, free at any hour.
            </p>
            <button
              type="button"
              onClick={() => router.push('/crisis-support')}
              className="min-h-12 shrink-0 self-start rounded-full bg-leaf px-7 font-strong text-cream hover:bg-sage-deep">
              Get help now
            </button>
          </div>
        </section>
      </main>

      <footer className="bg-leaf text-cream">
        <div className="mx-auto max-w-6xl px-6 pt-24 pb-10 md:pt-32">
          <p className="max-w-3xl font-display text-[clamp(2.6rem,7vw,5rem)] leading-[1.05] tracking-[-0.02em]">So, how are you really?</p>
          <ShimmerButton
            onClick={begin}
            background="#fcf7eb"
            shimmerColor="#e6be74"
            shimmerDuration="4s"
            shimmerSize="0.1em"
            className="mt-10 min-h-14 px-9 font-strong text-lg text-leaf">
            <span className="relative z-10">Tell NaVi</span>
          </ShimmerButton>
          <nav aria-label="More" className="mt-20 flex flex-wrap gap-x-8 border-t border-cream/20 pt-6 text-base">
            <button type="button" className="min-h-12 underline-offset-4 hover:underline" onClick={() => router.push('/privacy')}>Privacy</button>
            <button type="button" className="min-h-12 underline-offset-4 hover:underline" onClick={() => router.push('/about')}>About NaVi</button>
            <button type="button" className="min-h-12 underline-offset-4 hover:underline" onClick={() => router.push('/crisis-support')}>Crisis support</button>
          </nav>
        </div>
      </footer>
    </div>
    </MotionConfig>
  );
}
