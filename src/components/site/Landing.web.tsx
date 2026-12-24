import './site.css';

import { useFonts } from 'expo-font';
import { useRouter } from 'expo-router';
import { MotionConfig } from 'motion/react';
import { useRef } from 'react';

import { BlurFade } from '@/components/magicui/blur-fade';
import { Marquee } from '@/components/magicui/marquee';
import { RippleButton } from '@/components/magicui/ripple-button';
import { ScrollProgress } from '@/components/magicui/scroll-progress';
import { ShimmerButton } from '@/components/magicui/shimmer-button';
import { TextReveal } from '@/components/magicui/text-reveal';
import { WordRotate } from '@/components/magicui/word-rotate';
import { config } from '@/constants/config';
import { useSession } from '@/providers/SessionProvider';

import hands from '../../../assets/brand/hands.webp';
import logoLight from '../../../assets/brand/logo-light.webp';
import logo from '../../../assets/brand/logo.webp';
import handFont from '../../../assets/fonts/NaViHand-Regular.ttf';
import { Conversation } from './Conversation';
import { EVERYDAY, HONEST, PASSING_THOUGHTS, PROMISE, UNDERNEATH } from './content';
import { Pause } from './Pause';

/** The website's front page. Built with Magic UI components (src/components/magicui). */
export function Landing() {
  useFonts({ 'NaViHand-Regular': handFont });
  const router = useRouter();
  const scroller = useRef<HTMLDivElement>(null);
  const { notice, clearNotice } = useSession();
  const begin = () => router.push('/sign-up');

  return (
    <MotionConfig reducedMotion="user">
    <div ref={scroller} className="navi-site absolute inset-0 overflow-x-hidden overflow-y-auto">
      <ScrollProgress container={scroller} className="h-1 from-[#c4101a] via-royal to-glow" />

      {notice && (
        <div role="alert" className="mx-auto flex max-w-3xl items-center gap-4 bg-white px-6 py-3">
          <p className="flex-1">{notice}</p>
          <button type="button" onClick={clearNotice} aria-label="Dismiss" className="size-12 rounded-full text-2xl hover:bg-mist">
            ×
          </button>
        </div>
      )}

      {/* A person says "I'm fine"; NaVi reaches back. The artwork always meets in the middle of the page. */}
      <header className="@container-[size] relative h-[max(100svh,41rem)] overflow-hidden bg-mist">
        <div aria-hidden className="absolute bottom-0 left-1/2 aspect-[1672/941] w-[max(100cqw,177.7cqh)] -translate-x-1/2">
          <img src={hands.uri} alt="" className="block size-full" />
          <div className="absolute top-[64.6%] left-[50.2%] size-[17%] -translate-1/2 animate-spark rounded-full bg-[radial-gradient(closest-side,#fff,#ffffff8c_28%,transparent)] motion-reduce:animate-none" />
        </div>

        <div className="relative z-10 flex h-full flex-col items-center px-6 pt-[3.5cqh] pb-[3.5cqh] text-center">
          <img src={logo.uri} alt="NaVi" width={888} height={348} className="h-auto w-[min(clamp(13rem,42cqh,27rem),78cqw)]" />
          <p className="font-strong text-lg leading-snug text-royal md:text-xl">{config.tagline}</p>
          <BlurFade delay={0.25} duration={0.9} offset={14} blur="10px">
            <h1 className="mt-[1.6cqh] font-display text-[min(clamp(3rem,11.5cqh,6.4rem),16cqw)] leading-none whitespace-nowrap tracking-[-0.02em]">“I’m fine.”</h1>
          </BlurFade>
          <BlurFade delay={1.1} duration={0.9}>
            {/* The rotating line is decoration; the paragraph below the picture carries the meaning. */}
            <div aria-hidden className="mt-[1cqh] flex h-16 items-start justify-center font-hand text-[1.45rem] leading-[1.35] text-royal md:text-[clamp(1.5rem,4.2cqh,2.1rem)]">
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
          </BlurFade>

          <div className="mt-auto flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row">
            <ShimmerButton
              onClick={begin}
              background="#0b1f4b"
              shimmerColor="#8cc4ff"
              shimmerDuration="4s"
              shimmerSize="0.1em"
              className="min-h-14 w-full max-w-80 px-10 font-strong text-lg text-white sm:w-auto">
              <span className="relative z-10">Get Started</span>
            </ShimmerButton>
            <RippleButton
              onClick={() => router.push('/sign-in')}
              rippleColor="#7fb2ea"
              className="min-h-14 w-full max-w-80 rounded-full border border-royal/40 bg-white/90 px-7 font-strong text-lg hover:bg-white sm:w-auto">
              I already have an account
            </RippleButton>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-4xl px-6 py-16 text-center md:py-24">
        <p className="font-strong text-[1.5rem] leading-[1.4] text-balance md:text-[2.1rem]">
          Some things are hard to say to anyone. NaVi is an AI companion for the part after “I’m fine”. It listens first, in English,{' '}
          <span lang="te">తెలుగు</span>, Tenglish or <span lang="hi">हिन्दी</span>.
        </p>
        <p className="mt-5 text-base text-muted">
          Free, for adults aged {config.minimumAge}+. NaVi is a supportive companion, not a medical service.
        </p>
      </section>

      <div aria-hidden className="bg-linear-to-r from-dawn to-mist py-4">
        <Marquee pauseOnHover repeat={3} className="[--duration:70s] [--gap:3.5rem]">
          {PASSING_THOUGHTS.map((t) => (
            <span key={t.text} lang={t.lang} className="font-hand text-2xl whitespace-nowrap text-ink">
              {t.text}
            </span>
          ))}
        </Marquee>
      </div>

      <main>
        <Conversation />

        <section className="bg-ink text-paper">
          <TextReveal container={scroller} className="h-[165vh] font-display">
            {PROMISE}
          </TextReveal>
        </section>

        <Pause />

        <section className="bg-linear-to-b from-dawn via-paper to-mist md:bg-linear-to-r">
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
              className="min-h-12 shrink-0 self-start rounded-full bg-ink px-7 font-strong text-paper hover:bg-royal">
              Get help now
            </button>
          </div>
        </section>
      </main>

      <footer className="bg-ink text-paper">
        <div className="mx-auto max-w-6xl px-6 pt-24 pb-10 md:pt-32">
          <img src={logoLight.uri} alt="" width={888} height={348} className="mb-10 -ml-1 h-auto w-44" />
          <p className="max-w-3xl font-display text-[clamp(2.6rem,7vw,5rem)] leading-[1.05] tracking-[-0.02em]">So, how are you really?</p>
          <ShimmerButton
            onClick={begin}
            background="#ffffff"
            shimmerColor="#2f7fe0"
            shimmerDuration="4s"
            shimmerSize="0.1em"
            className="mt-10 min-h-14 px-9 font-strong text-lg text-ink">
            <span className="relative z-10">Tell NaVi</span>
          </ShimmerButton>
          <nav aria-label="More" className="mt-20 flex flex-wrap gap-x-8 border-t border-paper/20 pt-6 text-base">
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
