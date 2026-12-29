import { useState } from 'react';

import { AnimatedList } from '@/components/magicui/animated-list';
import { cn } from '@/lib/utils';

import { EXAMPLES } from './content';

/** Pick something to say and read how NaVi is written to answer it. Openly labelled as examples. */
export function Conversation() {
  const [picked, setPicked] = useState(0);
  const { id, said, reply, lang } = EXAMPLES[picked];

  return (
    <section className="mx-auto grid max-w-6xl gap-10 px-6 py-24 md:grid-cols-[5fr_7fr] md:gap-16 md:py-36">
      <div>
        <h2 className="font-display text-4xl leading-[1.12] md:text-5xl">Say it the way you’d actually say it.</h2>
        <p className="mt-5 max-w-md text-muted">
          Mix languages, leave it unfinished, push back. Pick one to read how NaVi answers.
        </p>
        <div className="mt-8 flex flex-wrap gap-2.5" role="group" aria-label="Example messages">
          {EXAMPLES.map((e, i) => (
            <button
              key={e.id}
              type="button"
              lang={e.lang}
              aria-pressed={i === picked}
              onClick={() => setPicked(i)}
              className={cn(
                'min-h-12 rounded-full bg-white border border-royal/45 px-5 font-strong text-base transition-colors duration-200 hover:bg-mist',
                i === picked && 'border-ink bg-ink text-white hover:bg-ink',
              )}>
              {e.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-h-[25rem] flex-col justify-end rounded-[2.5rem] rounded-br-lg bg-mist p-5 md:min-h-[27rem] md:p-9">
        <div aria-live="polite" className="flex flex-1 flex-col justify-center">
          <AnimatedList key={id} delay={650} className="flex-col-reverse gap-5">
            <div className="flex justify-end">
              <p lang={lang} className="max-w-[85%] rounded-3xl rounded-br-md bg-ink px-6 py-4 text-paper">
                {said}
              </p>
            </div>
            <p lang={lang} className="max-w-[92%] rounded-3xl rounded-bl-md bg-paper px-6 py-5 text-[1.2rem] leading-relaxed">
              {reply}
            </p>
          </AnimatedList>
        </div>
        <p className="mt-6 text-[0.95rem] text-[#3b4a6b]">
          Written examples from the set that guides NaVi’s tone. In the app, an AI writes each reply, so yours will be
          different and can sometimes be wrong.
        </p>
      </div>
    </section>
  );
}
