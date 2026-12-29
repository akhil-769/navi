import './journey.css';
import './logo.css';

import { useId, useRef, useState } from 'react';

import { ARC_LINE, PARTS } from './parts';

/** Website only: the NaVi logo, drawing itself once. Pointing at it or tapping it plays it again. */
export function AnimatedLogo({ className = '', small = false, style }: { className?: string; small?: boolean; style?: React.CSSProperties }) {
  const id = useId();
  const [play, setPlay] = useState(0);
  const startedAt = useRef(0);
  const again = () => {
    // Let a drawing finish before starting another (on phones a tap also counts as pointing).
    if (performance.now() - startedAt.current < 2500) return;
    startedAt.current = performance.now();
    setPlay((p) => p + 1);
  };
  const url = (name: string) => `url(#${id}${name})`;

  return (
    <svg
      role="img"
      aria-label="NaVi logo"
      viewBox="0 6 888 348"
      className={`navi-logo ${small ? 'navi-logo-small' : ''} ${className}`}
      style={style}
      onPointerEnter={again}
      onClick={again}>
      <defs>
        <linearGradient id={`${id}red`} x1="0" y1="100" x2="0" y2="345" gradientUnits="userSpaceOnUse">
          <stop stopColor="#E5090C" />
          <stop offset="1" stopColor="#7A0308" />
        </linearGradient>
        <linearGradient id={`${id}tail`} x1="430" y1="0" x2="560" y2="0" gradientUnits="userSpaceOnUse">
          <stop stopColor="#0B2A6F" stopOpacity="0" />
          <stop offset="1" stopColor="#0B2A6F" />
        </linearGradient>
        <linearGradient id={`${id}navy`} x1="0" y1="178" x2="0" y2="320" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1450A8" />
          <stop offset="1" stopColor="#071F5C" />
        </linearGradient>
        <linearGradient id={`${id}arc`} x1="313" y1="130" x2="835" y2="60" gradientUnits="userSpaceOnUse">
          <stop stopColor="#071F5C" />
          <stop offset=".75" stopColor="#1450A8" />
          <stop offset="1" stopColor="#2B8CFF" />
        </linearGradient>
        <radialGradient id={`${id}ball`} cx=".42" cy=".32" r=".7">
          <stop stopColor="#DDF1FF" />
          <stop offset=".28" stopColor="#4FA8FF" />
          <stop offset="1" stopColor="#0B3E9E" />
        </radialGradient>
      </defs>
      <g key={play}>
        <mask id={`${id}ribbon`} maskUnits="userSpaceOnUse" x="-20" y="60" width="700" height="320">
          <path className="navi-logo-ribbon" d="M-40 220L260 220L640 220" pathLength={1} strokeDasharray="1 1" stroke="#fff" strokeWidth={330} fill="none" />
        </mask>
        <mask id={`${id}reveal`} maskUnits="userSpaceOnUse" x="340" y="-10" width="540" height="170">
          <path className="navi-logo-arc" d={ARC_LINE} pathLength={1} strokeDasharray="1 1" stroke="#fff" strokeWidth={56} strokeLinejoin="round" fill="none" />
        </mask>
        <g mask={url('ribbon')} fillRule="evenodd">
          <path d={PARTS.n} fill={url('red')} />
          <path d={PARTS.n} fill={url('tail')} />
        </g>
        <path className="navi-logo-letter" style={{ animationDelay: '0.5s' }} d={PARTS.a} fill={url('navy')} fillRule="evenodd" />
        <path className="navi-logo-letter" style={{ animationDelay: '0.68s' }} d={PARTS.v} fill={url('red')} />
        <path className="navi-logo-letter" style={{ animationDelay: '0.86s' }} d={PARTS.i} fill={url('navy')} />
        <path mask={url('reveal')} d={PARTS.arc} fill={url('arc')} />
        <circle className="navi-logo-ring" cx="841" cy="146" r="27" fill="none" stroke="#2B8CFF" strokeWidth="5" />
        <circle className="navi-logo-ball" cx="841" cy="146" r="27" fill={url('ball')} />
      </g>
    </svg>
  );
}
