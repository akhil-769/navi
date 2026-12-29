import { Hands } from './Hands';

import './site.css';

/** Beside the login and setup forms on laptops: the two hands, asking the question the forms lead to. */
export function ArtPanel() {
  return (
    <aside className="navi-site @container-[size] relative h-full w-[46%] shrink-0 overflow-hidden bg-mist">
      <div aria-hidden className="absolute bottom-0 left-1/2 aspect-[1672/941] w-[max(100cqw,177.7cqh)] -translate-x-1/2">
        <Hands />
      </div>
      <p className="relative z-10 mx-auto max-w-[24rem] px-8 pt-[13cqh] text-center font-display text-[clamp(2.4rem,7.4cqh,4rem)] leading-[1.08] text-balance">
        So, how are you really?
      </p>
    </aside>
  );
}
