import { useEffect, useState } from 'react';

import back from '../../../assets/brand/hands-back.webp';
import human from '../../../assets/brand/hand-human.webp';
import robot from '../../../assets/brand/hand-robot.webp';
import whole from '../../../assets/brand/hands.webp';

const PICTURES = [back, human, robot].map((p) => p.uri);

/**
 * The person's hand and NaVi's reach in from either side and touch, just as the ball lands in the logo.
 * They wait until both are here. The finished picture is the original artwork, which arrives meanwhile.
 * The parts and their places come from scripts/make-hands.py.
 */
export function Hands() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let gone = false;
    const load = (src: string) => {
      const img = new Image();
      img.src = src;
      return img.decode().catch(() => undefined);
    };
    void Promise.all(PICTURES.map(load)).then(() => !gone && setReady(true));
    return () => {
      gone = true;
    };
  }, []);

  return (
    <div className={`absolute inset-0 overflow-hidden ${ready ? 'navi-reach' : ''}`}>
      <img src={back.uri} alt="" className="absolute inset-0 size-full" />
      {ready && (
        <>
          <img src={human.uri} alt="" className="navi-hand-human absolute top-[38.789%] left-0 w-[49.641%]" />
          <img src={robot.uri} alt="" className="navi-hand-robot absolute top-[55.792%] left-[51.077%] w-[48.923%]" />
          <img src={whole.uri} alt="" className="navi-touch absolute inset-0 size-full" />
          <div className="navi-flash absolute top-[64.6%] left-[50.2%] aspect-square w-[34%] -translate-1/2 rounded-full bg-[radial-gradient(closest-side,#fff,#ffffffb3_22%,#bfe0ff59_50%,transparent)] opacity-0" />
          <div className="navi-touch absolute inset-0">
            <div className="absolute top-[64.6%] left-[50.2%] size-[17%] -translate-1/2 animate-spark rounded-full bg-[radial-gradient(closest-side,#fff,#ffffff8c_28%,transparent)] motion-reduce:animate-none" />
          </div>
        </>
      )}
    </div>
  );
}
